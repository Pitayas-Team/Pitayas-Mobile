// ═══════ PITAYAS TRANSFER — MODUŁ ═══════
// To samo co pitayas.eu/transfer, ale w aplikacji: pliki idą prosto z urządzenia na urządzenie (WebRTC), zaszyfrowane
// od końca do końca. Serwer tylko łączy obie strony. Rdzeń (szyfrowanie, połączenie, protokół) to pt.js — ten sam plik co
// Pitayas-Transfer/public/transfer.js (kopiuje go `npm run channel`), więc telefon i strona zawsze się dogadają.
// Szybki kod (6 cyfr, 2 minuty) tylko łączy urządzenia; klucz uzgadniają same, a nadawca potwierdza kod kontrolny (opis w pt.js).
// Odebrane pliki zapisujemy na bieżąco w telefonie (Filesystem), nie w pamięci. Transfer trwa też po wyjściu z modułu.
(() => {
    const BASE = document.currentScript.src.replace(/[^/]*$/, '');
    const Cap = window.Capacitor;
    const NATIVE = Boolean(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
    const FS = NATIVE ? Cap.Plugins.Filesystem : null;
    const SERVER = (() => { try { return localStorage.getItem('pitayas-transfer-server') || 'https://pitayas.eu/transfer/'; } catch { return 'https://pitayas.eu/transfer/'; } })();
    const KEY = 'pitayas-transfer';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const plural = (n) => `${n} ${n === 1 ? 'plik' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'pliki' : 'plików'}`;
    const errText = (e) => (e && e.message) || String(e);

    let el = null, api = null, P = null, cfg = null;
    const received = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } })();
    const saveReceived = () => { try { localStorage.setItem(KEY, JSON.stringify(received.slice(0, 100))); } catch {} };

    // Jeden transfer naraz. view: home | send | recv; step: idle | wait | join | offer | run | done | fail
    const idle = () => ({ view: 'home', step: 'idle', text: '', files: [], link: '', code: '', sas: '', quick: '', quickEnd: 0, ask: '', done: 0, total: 0, manifest: null });
    let S = idle(), gen = 0, live = {};
    const busy = () => ['wait', 'join', 'offer', 'run'].includes(S.step);
    const set = (patch) => { Object.assign(S, patch); render(); };

    // ───── Pliki rdzenia (raz, przy pierwszym otwarciu) ─────
    const loads = {};
    const load = (file, ready) => (ready() ? Promise.resolve() : loads[file] || (loads[file] = new Promise((ok, no) => {
        const js = document.createElement('script');
        js.src = BASE + file; js.dataset.module = 'transfer';
        js.onload = ok;
        js.onerror = () => { delete loads[file]; no(new Error(`Brak pliku ${file} — zaktualizuj moduł`)); };
        document.body.appendChild(js);
    })));
    async function prepare() {
        if (!window.RTCPeerConnection || !(window.crypto && crypto.subtle)) throw new Error('Ten telefon nie obsługuje bezpośrednich, szyfrowanych połączeń. Zaktualizuj system.');
        await load('pt.js', () => window.PT);
        P = window.PT;
        P.setBase(SERVER);
        cfg = await P.getConfig().catch(() => { throw new Error('Nie mogę połączyć się z Pitayas Transfer. Sprawdź internet.'); });
        if (!cfg.enabled) throw new Error('Pitayas Transfer jest chwilowo wyłączony. Spróbuj później.');
    }

    function awake(on) {
        const k = api && api.Plugins.KeepAwake;
        if (k) (on ? k.keepAwake() : k.allowSleep()).catch(() => {});
    }
    // Zamyka połączenia bieżącego transferu
    function drop() {
        gen++;
        clearTimeout(live.timer);
        clearInterval(live.tickQuick);
        if (live.poll) live.poll.stop();
        for (const p of live.peers ? live.peers.values() : []) { try { p.close(); } catch {} }
        if (live.peer) { try { live.peer.close(); } catch {} }
        if (live.room && live.token && !live.locked) P.api('close', { room: live.room, token: live.token }).catch(() => {});
        live = {};
        awake(false);
    }
    function fail(text) { drop(); set({ step: 'fail', text }); }
    function cancel() {
        try { if (live.sender) live.sender.cancel(); if (live.fr) live.fr.cancel(); } catch {}
        // chwila, żeby „przerwano” doszło do drugiej strony, zanim zamkniemy połączenie
        const wait = live.sender || live.fr ? 300 : 0;
        gen++;
        setTimeout(() => { drop(); S = idle(); render(); }, wait);
    }
    // Postęp bez przerysowania ekranu
    function meter() {
        let t0 = 0, b0 = 0, speed = 0, last = 0;
        return (done) => {
            const now = Date.now();
            S.done = done;
            if (!t0) { t0 = now; b0 = done; }
            if (now - last < 200 && done < S.total) return;
            last = now;
            if (now - t0 > 1000) { speed = (done - b0) / ((now - t0) / 1000); if (now - t0 > 5000) { t0 = now; b0 = done; } }
            S.speed = speed;
            paint();
        };
    }
    function paint() {
        if (!el) return;
        const bar = el.querySelector('.tr-bar i'), txt = el.querySelector('.tr-prog');
        if (!bar) return;
        bar.style.width = `${S.total ? Math.min(100, (S.done / S.total) * 100) : 100}%`;
        txt.textContent = `${P.fmtSize(S.done)} z ${P.fmtSize(S.total)}${S.speed > 0 && S.done < S.total ? ` · ${P.fmtSize(S.speed)}/s · zostało ${P.fmtTime((S.total - S.done) / S.speed)}` : ''}`;
    }

    // ═══════ WYSYŁANIE ═══════
    async function startSend(files) {
        if (!files.length) return;
        drop();
        const my = ++gen;
        S = { ...idle(), view: 'send', step: 'wait', files, total: files.reduce((a, f) => a + f.size, 0), text: 'Przygotowuję kod…' };
        render();
        try {
            await prepare();
            await load('qr.js', () => window.PQR);
            const r = await P.api('room');
            if (my !== gen) { P.api('close', { room: r.id, token: r.token }).catch(() => {}); return; }
            const key = P.newKey(), keys = await P.deriveKeys(r.id, key);
            live = { room: r.id, token: r.token, key, keys, peers: new Map() };
            awake(true);
            live.poll = P.startPolling({ room: r.id, role: 'sender', id: 's', token: r.token }, (m) => onSenderMsg(my, m), (e) => { if (my === gen && S.step === 'wait') fail(`Ten kod wygasł. ${errText(e)}`); });
            set({ link: P.linkFor(r.id, key), code: P.fmtCode(r.id, key), text: 'Czekam, aż drugie urządzenie zeskanuje kod.' });
        } catch (e) { if (my === gen) fail(errText(e)); }
    }
    // Szybki kod: serwer daje 6 cyfr na 2 minuty; gdy ktoś je wpisze, porównujesz kod kontrolny i dopiero wtedy idzie klucz
    async function quickCode() {
        const my = gen, { room, token, key } = live;
        try {
            const r = await P.api('quick', { room, token });
            if (my !== gen) return;
            live.quick = new P.QuickSender({
                room, key,
                signal: (cid, data) => P.api('send', { room, role: 'sender', id: 's', token, to: cid, data }),
                onsas: (sas) => { if (my !== gen) return; clearInterval(live.tickQuick); if (navigator.vibrate) navigator.vibrate(20); set({ ask: sas, quick: '' }); },
            });
            set({ quick: r.code, quickEnd: Date.now() + r.ttl * 1000 });
            clearInterval(live.tickQuick);
            live.tickQuick = setInterval(() => {
                if (Date.now() < S.quickEnd) return paintQuick();
                clearInterval(live.tickQuick);
                if (!(live.quick && live.quick.cid)) set({ quick: '', text: 'Szybki kod wygasł. Możesz wygenerować nowy.' });
            }, 1000);
        } catch (e) { if (my === gen) api.toast(errText(e), 'err'); }
    }
    function paintQuick() {
        const n = el && el.querySelector('.tr-left');
        if (!n) return;
        const left = Math.max(0, Math.ceil((S.quickEnd - Date.now()) / 1000));
        n.textContent = `Ważny jeszcze ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    }
    async function onSenderMsg(my, m) {
        if (my !== gen || live.peer) return;
        const { room, token, keys, peers } = live, cid = m.from;
        if (P.isQuick(m.data)) { if (live.quick) await live.quick.handle(cid, m.data); return; }
        const msg = await P.open(keys, `r>s|${room}|${cid}`, m.data);
        if (!msg || my !== gen) return;
        if (msg.t !== 'hello') { const p = peers.get(cid); if (p) await p.handle(msg); return; }
        if (peers.has(cid) || peers.size >= 6) return;
        const peer = new P.Peer({
            role: 'sender', ice: cfg.ice, keys,
            signal: async (obj) => P.api('send', { room, role: 'sender', id: 's', token, to: cid, data: await P.seal(keys, `s>r|${room}|${cid}`, obj) }),
            onsecure: (sec, sas) => senderSecure(my, cid, peer, sec, sas),
            onfail: (text) => { if (my !== gen) return; peers.delete(cid); if (live.peer === peer) fail(text); else if (!live.peer) set({ text: `${text} Czekam na kolejną próbę.` }); },
        });
        peers.set(cid, peer);
        set({ text: 'Drugie urządzenie dołączyło, łączę…' });
        peer.offer().catch((e) => peer.fail(errText(e)));
    }
    async function senderSecure(my, cid, peer, sec, sas) {
        if (my !== gen || live.peer) return peer.close();
        live.peer = peer; live.locked = true;
        live.poll.stop();
        for (const p of live.peers.values()) if (p !== peer) p.close();
        const { room, token } = live;
        P.api('lock', { room, token, winner: cid }).catch(() => {});
        let finished = false;
        const tick = meter();
        const sender = live.sender = new P.FileSender(sec, S.files, {
            onstart: () => { if (my === gen) { set({ step: 'run', text: 'Wysyłam' }); tick(0); } },
            onprogress: (d) => { if (my === gen) tick(d); },
        });
        sec.onclose = () => { if (!finished && my === gen) fail(errText(sec.error || 'Połączenie zostało przerwane.')); };
        clearInterval(live.tickQuick);
        set({ step: 'offer', sas: live.quickOk ? '' : sas, quick: '', ask: '', text: 'Połączono. Zatwierdź pliki na drugim urządzeniu.' });
        try { await sender.offer(); } catch (e) { if (my === gen) fail(errText(e)); return; }
        sender.done.then(() => {
            finished = true;
            if (my !== gen) return;
            P.api('done', { room, token, bytes: S.total, files: S.files.length }).catch(() => {});
            P.api('close', { room, token }).catch(() => {});
            drop();
            if (navigator.vibrate) navigator.vibrate(20);
            set({ step: 'done', text: `Wysłano: ${plural(S.files.length)}, ${P.fmtSize(S.total)}.` });
        }, (e) => { finished = true; if (my === gen) fail(errText(e)); });
    }

    // ═══════ ODBIERANIE ═══════
    async function join(input) {
        try { await load('pt.js', () => window.PT); P = window.PT; } catch (e) { return fail(errText(e)); }
        const quick = P.parseQuick(input), c = quick ? {} : P.parseCode(input);
        if (!c) return api.toast('Wpisz 6 cyfr szybkiego kodu albo wklej cały link', 'err');
        drop();
        const my = ++gen;
        S = { ...idle(), view: 'recv', step: 'join', text: 'Łączę z nadawcą…' };
        render();
        try {
            await prepare();
            let keys = quick ? null : await P.deriveKeys(c.room, c.key);
            const j = quick ? await P.api('quick-join', { code: quick }) : await P.api('join', { room: c.room });
            if (my !== gen) return;
            const room = quick ? j.room : c.room, cid = j.cid, token = j.token;
            const signal = async (obj) => P.api('send', { room, role: 'receiver', id: cid, token, data: await P.seal(keys, `r>s|${room}|${cid}`, obj) });
            const waitFor = (ms, text) => { clearTimeout(live.timer); live.timer = setTimeout(() => { if (my === gen && S.step === 'join') fail(text); }, ms); };
            const NO_ANSWER = 'Nadawca nie odpowiada. Sprawdź, czy ma jeszcze otwarty ekran z kodem.';
            const connect = async () => {
                const peer = live.peer = new P.Peer({ role: 'receiver', ice: cfg.ice, keys, signal, onsecure: (sec, sas) => receiverSecure(my, peer, sec, quick ? '' : sas), onfail: (text) => { if (my === gen) fail(text); } });
                waitFor(25000, NO_ANSWER);
                await signal({ t: 'hello' });
            };
            const qr = quick ? new P.QuickReceiver({
                room, signal: (data) => P.api('send', { room, role: 'receiver', id: cid, token, data }),
                onsas: (sas) => { if (my !== gen) return; set({ ask: sas, text: 'Potwierdź ten kod na urządzeniu nadawcy' }); waitFor(120000, 'Nadawca nie potwierdził kodu.'); },
                onkey: async (key) => { keys = await P.deriveKeys(room, key); if (my !== gen) return; set({ ask: '', text: 'Łączę z nadawcą…' }); await connect(); },
                onreject: () => { if (my === gen) fail('Nadawca odrzucił to urządzenie.'); },
            }) : null;
            live.poll = P.startPolling({ room, role: 'receiver', id: cid, token }, async (m) => {
                if (my !== gen) return;
                if (P.isQuick(m.data)) { if (qr) await qr.handle(m.data).catch(() => { if (my === gen) fail('Nie udało się uzgodnić klucza. Spróbuj jeszcze raz.'); }); return; }
                if (!keys || !live.peer) return;
                const peer = live.peer, msg = await P.open(keys, `s>r|${room}|${cid}`, m.data);
                if (msg && my === gen) { clearTimeout(live.timer); await peer.handle(msg).catch((e) => peer.fail(errText(e))); }
            }, (e) => { if (my === gen && S.step === 'join') fail(errText(e)); });
            awake(true);
            waitFor(25000, NO_ANSWER);
            if (qr) await qr.start(); else await connect();
        } catch (e) { if (my === gen) fail(errText(e)); }
    }
    function receiverSecure(my, peer, sec, sas) {
        if (my !== gen) return peer.close();
        clearTimeout(live.timer);
        live.poll.stop();
        let finished = false;
        const tick = meter();
        live.fr = new P.FileReceiver(sec, {
            onmanifest: (m) => { if (my === gen) set({ step: 'offer', manifest: m, total: m.total, text: '' }); },
            onprogress: (d) => { if (my === gen) tick(d); },
            onfinish: () => {
                finished = true;
                if (my !== gen) return;
                const n = S.manifest.files.length;
                awake(false);
                if (navigator.vibrate) navigator.vibrate(20);
                set({ step: 'done', text: `Odebrano: ${plural(n)}, ${P.fmtSize(S.total)}.` });
                setTimeout(() => { if (my === gen) drop(); }, 1500);
            },
            onerror: (e) => { finished = true; if (my === gen) fail(errText(e)); },
        });
        live.tick = tick;
        sec.onclose = () => { if (!finished && my === gen) fail(errText(sec.error || 'Połączenie z nadawcą zostało przerwane.')); };
        set({ sas, text: 'Połączono. Czekam na listę plików…' });
    }
    async function accept() {
        const my = gen;
        try {
            const sinks = FS ? phoneSinks() : await P.prepareSinks(S.manifest.files);
            if (!sinks || my !== gen) return;
            set({ step: 'run', text: 'Odbieram' });
            live.tick(0);
            await live.fr.accept(sinks);
        } catch (e) { if (my === gen) fail(`Nie mogę zapisać plików: ${errText(e)}`); }
    }

    // Zapis w telefonie kawałkami po ok. 1,5 MB (base64 przez most natywny); nieudany plik jest usuwany
    const DIR = Cap && Cap.getPlatform && Cap.getPlatform() === 'android' && !Cap.PITAYAS_TAURI ? 'Pitayas/Transfer' : 'Transfer';
    function b64(u) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
    async function freePath(name) {
        const dot = name.lastIndexOf('.'), a = dot > 0 ? name.slice(0, dot) : name, b = dot > 0 ? name.slice(dot) : '';
        for (let i = 1; i < 200; i++) {
            const path = `${DIR}/${i === 1 ? name : `${a} (${i})${b}`}`;
            try { await FS.stat({ directory: 'DOCUMENTS', path }); } catch { return path; }
        }
        return `${DIR}/${Date.now()}-${name}`;
    }
    function phoneSinks() {
        const CH = 3 * 512 * 1024;
        return {
            mode: 'phone',
            async open(i, name, size, type) {
                const path = await freePath(P.safeName(name));
                await FS.writeFile({ directory: 'DOCUMENTS', path, data: '', recursive: true });
                let parts = [], len = 0;
                const flush = async () => {
                    if (!len) return;
                    const u = new Uint8Array(len);
                    let o = 0;
                    for (const p of parts) { u.set(p, o); o += p.length; }
                    parts = []; len = 0;
                    await FS.appendFile({ directory: 'DOCUMENTS', path, data: b64(u) });
                };
                return {
                    async write(u) { parts.push(u); len += u.length; if (len >= CH) await flush(); },
                    async close() {
                        await flush();
                        received.unshift({ id: `${Date.now().toString(36)}${i}`, name: path.split('/').pop(), path, size, type, at: Date.now() });
                        saveReceived();
                    },
                    async abort() { parts = []; len = 0; try { await FS.deleteFile({ directory: 'DOCUMENTS', path }); } catch {} },
                };
            },
        };
    }

    // ───── Odebrane pliki: zapisz, udostępnij, usuń ─────
    const uriOf = async (f) => (await FS.getUri({ directory: 'DOCUMENTS', path: f.path })).uri;
    async function saveFile(f) {
        try { const r = await Cap.Plugins.PitayasFiles.save({ path: await uriOf(f), name: f.name }); api.toast(`Zapisano w ${r.folder}`); }
        catch (e) { api.toast(errText(e), 'err'); }
    }
    async function shareFile(f) {
        try {
            const uri = await uriOf(f);
            if (Cap.isPluginAvailable('Share')) return await Cap.Plugins.Share.share({ title: f.name, files: [uri] });
            if (!navigator.canShare) return api.toast('Zapis poza aplikację wymaga nowszej wersji aplikacji Pitayas', 'err');
            const file = new File([await (await fetch(Cap.convertFileSrc(uri))).blob()], f.name, { type: f.type || 'application/octet-stream' });
            await navigator.share({ files: [file] });
        } catch (e) { if (!/cancel|abort/i.test(`${e && e.name} ${errText(e)}`)) api.toast(errText(e), 'err'); }
    }
    async function removeFile(f) {
        if (!(await window.pitayasConfirm(`Usunąć „${f.name}” z telefonu?`, 'Usuń', true))) return;
        try { await FS.deleteFile({ directory: 'DOCUMENTS', path: f.path }); } catch {}
        received.splice(received.indexOf(f), 1);
        saveReceived();
        render();
    }

    // ───── Skanowanie kodu QR ─────
    let scan = null;
    function stopScan() {
        if (!scan) return;
        const s = scan;
        scan = null;
        clearTimeout(s.timer);
        if (s.stream) s.stream.getTracks().forEach((t) => t.stop());
        s.box.remove();
    }
    async function startScan() {
        stopScan();
        const box = document.createElement('div');
        box.className = 'tr-scan md-player';   // md-player: rdzeń chowa wtedy szklane przyciski
        box.innerHTML = '<video playsinline muted></video><i></i><p>Skieruj aparat na kod QR</p><button class="btn ghost">Anuluj</button>';
        const s = scan = { box, stream: null, timer: 0 };
        box.querySelector('button').onclick = stopScan;
        document.body.appendChild(box);
        try {
            await load('jsqr.js', () => window.jsQR);
            s.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
            if (scan !== s) return s.stream.getTracks().forEach((t) => t.stop());
            const v = box.querySelector('video'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
            v.srcObject = s.stream;
            await v.play();
            const look = () => {
                if (scan !== s) return;
                if (v.videoWidth) {
                    const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
                    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
                    x.drawImage(v, 0, 0, c.width, c.height);
                    const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
                    if (r && r.data && /#[0-9A-Z]{34}$/i.test(r.data)) { if (navigator.vibrate) navigator.vibrate(20); stopScan(); return join(r.data); }
                }
                s.timer = setTimeout(look, 160);
            };
            look();
        } catch (e) {
            if (scan !== s) return;
            stopScan();
            api.toast(e && e.name === 'NotAllowedError' ? 'Brak zgody na aparat — włącz ją w ustawieniach telefonu albo wklej link' : `Aparat: ${errText(e)}`, 'err');
        }
    }

    // ═══════ WYGLĄD ═══════
    const ic = (p) => `<svg viewBox="0 0 24 24">${p}</svg>`;
    const I = {
        up: ic('<path d="M12 19V5M6 11l6-6 6 6"/>'), down: ic('<path d="M12 5v14M6 13l6 6 6-6"/>'), file: ic('<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>'),
    };
    const fileRows = (list) => `<div class="tr-files">${list.slice(0, 30).map((f) => `<div>${I.file}<span>${esc(f.name)}</span><small>${P ? P.fmtSize(f.size) : ''}</small></div>`).join('')}${list.length > 30 ? `<p class="hint">i jeszcze ${list.length - 30}</p>` : ''}</div>`;
    const sasRow = () => (S.sas ? `<p class="tr-sas">Kod kontrolny <b>${esc(S.sas)}</b><small>Powinien być taki sam na obu urządzeniach</small></p>` : '');
    const progress = () => '<div class="tr-bar"><i></i></div><p class="tr-prog"></p>';

    function homeHtml() {
        return `
            <div class="tr-two">
              <button data-a="pick">${I.up}<b>Wyślij</b><small>Wybierz pliki, a drugie urządzenie zeskanuje kod</small></button>
              <button data-a="recv">${I.down}<b>Odbierz</b><small>Wpisz szybki kod, zeskanuj kod QR albo wklej link</small></button>
            </div>
            ${received.length && FS ? `<div class="set-label">Odebrane</div><div class="tr-got">${received.map((f) => `
              <div><span><b>${esc(f.name)}</b><small>${new Date(f.at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })}</small></span>
                <div class="tr-act">${Cap.isPluginAvailable('PitayasFiles') ? `<button class="chip" data-save="${f.id}">Zapisz</button>` : ''}<button class="chip ghost" data-share="${f.id}">Udostępnij</button><button class="chip ghost danger" data-del="${f.id}">Usuń</button></div></div>`).join('')}</div>` : ''}
            <p class="hint">Pliki idą prosto między urządzeniami i są zaszyfrowane, serwer ich nie widzi. Na komputerze otwórz pitayas.eu/transfer. Obie strony muszą mieć otwarty Transfer do końca.</p>`;
    }
    function sendHtml() {
        if (S.step === 'wait' && S.ask) return `
            <div class="tr-card"><p class="tr-text">Czy na drugim urządzeniu widać ten sam kod?</p><b class="tr-digits">${esc(S.ask)}</b></div>
            <button class="btn" data-a="askyes">Tak, wyślij</button><button class="btn ghost" data-a="askno">Nie, odrzuć</button>`;
        if (S.step === 'wait' && S.quick) return `
            <div class="tr-card"><p class="tr-text">Wpisz ten kod na drugim urządzeniu</p><b class="tr-digits">${esc(P.fmtQuick(S.quick))}</b><p class="tr-prog tr-left"></p></div>
            ${fileRows(S.files)}<button class="btn ghost" data-a="noquick">Pokaż kod QR</button><button class="btn ghost" data-a="cancel">Anuluj</button>`;
        if (S.step === 'wait') return `
            <div class="tr-card">
              ${S.link ? `<canvas class="tr-qr"></canvas>` : '<div class="spinner"></div>'}
              <p class="tr-text">${esc(S.text)}</p>
              ${S.link && cfg.quick ? '<button class="btn" data-a="quick">Szybki kod na 2 minuty</button>' : ''}
              ${S.link ? `<div class="tr-act wide"><button class="btn ghost" data-a="copy">Kopiuj link</button>${navigator.share ? '<button class="btn ghost" data-a="sharelink">Wyślij link</button>' : ''}</div>` : ''}
            </div>${fileRows(S.files)}<button class="btn ghost" data-a="cancel">Anuluj</button>`;
        return stateHtml(S.files);
    }
    function recvHtml() {
        if (S.step === 'idle') return `
            <form class="tr-join"><label for="trQuick">Szybki kod (6 cyfr)</label><input id="trQuick" class="tr-six" name="code" inputmode="numeric" maxlength="7" placeholder="000 000" autocomplete="off"></form>
            <button class="btn" data-a="scan">Skanuj kod QR</button>
            <form class="tr-join"><label for="trLink">Albo link od nadawcy</label><input id="trLink" name="code" placeholder="https://pitayas.eu/transfer/…" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="btn ghost" type="submit">Połącz</button></form>
            <button class="btn ghost" data-a="home">Wróć</button>`;
        if (S.step === 'join') return `<div class="tr-card">${S.ask ? '' : '<div class="spinner"></div>'}<p class="tr-text">${esc(S.text)}</p>${S.ask ? `<b class="tr-digits">${esc(S.ask)}</b>` : ''}</div>${sasRow()}<button class="btn ghost" data-a="cancel">Anuluj</button>`;
        if (S.step === 'offer') return `
            <p class="tr-text left">${plural(S.manifest.files.length)}, razem ${P.fmtSize(S.total)}</p>${fileRows(S.manifest.files)}${sasRow()}
            <button class="btn" data-a="accept">Odbierz</button><button class="btn ghost" data-a="cancel">Odrzuć</button>`;
        return stateHtml(S.manifest ? S.manifest.files : []);
    }
    function stateHtml(files) {
        const run = S.step === 'run';
        return `
            <div class="tr-card">
              ${S.step === 'done' ? '<div class="tr-ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' : S.step === 'offer' ? '<div class="spinner"></div>' : ''}
              <p class="tr-text${S.step === 'fail' ? ' err' : ''}">${esc(S.text)}</p>${run ? progress() : ''}
            </div>
            ${run || S.step === 'offer' ? sasRow() : ''}${files.length ? fileRows(files) : ''}
            ${run || S.step === 'offer' ? '<button class="btn ghost" data-a="cancel">Przerwij</button>'
                : `${S.step === 'fail' && S.view === 'send' ? '<button class="btn" data-a="retry">Spróbuj ponownie</button>' : S.step === 'fail' ? '<button class="btn" data-a="recv">Spróbuj ponownie</button>' : ''}<button class="btn ghost" data-a="home">${S.step === 'done' && S.view === 'recv' && FS ? 'Pokaż odebrane pliki' : 'Wróć'}</button>`}`;
    }

    function render() {
        if (!el) return;
        el.innerHTML = `${S.view === 'send' ? sendHtml() : S.view === 'recv' ? recvHtml() : homeHtml()}<input type="file" multiple hidden>`;
        const pick = el.querySelector('input[type=file]');
        pick.onchange = () => startSend([...pick.files]);
        el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => act(b.dataset.a, pick)));
        const by = (attr, fn) => el.querySelectorAll(`[data-${attr}]`).forEach((b) => (b.onclick = () => fn(received.find((f) => f.id === b.dataset[attr]))));
        by('save', saveFile); by('share', shareFile); by('del', removeFile);
        el.querySelectorAll('.tr-join').forEach((form) => (form.onsubmit = (e) => { e.preventDefault(); join(form.elements.code.value); }));
        const six = el.querySelector('.tr-six');   // szósta cyfra łączy od razu
        if (six) six.oninput = () => { const d = six.value.replace(/\D/g, '').slice(0, 6); six.value = d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d; if (d.length === 6) { six.blur(); join(d); } };
        paintQuick();
        const qr = el.querySelector('.tr-qr');
        if (qr) drawQr(qr, S.link);
        paint();
    }
    function act(a, pick) {
        if (a === 'pick') return pick.click();
        if (a === 'recv') { drop(); S = { ...idle(), view: 'recv' }; return render(); }
        if (a === 'home') { drop(); S = idle(); return render(); }
        if (a === 'cancel') return cancel();
        if (a === 'retry') return startSend(S.files);
        if (a === 'accept') return accept();
        if (a === 'quick') return quickCode();
        if (a === 'noquick') return set({ quick: '', text: 'Czekam, aż drugie urządzenie zeskanuje kod.' });
        if (a === 'askyes') { live.quickOk = true; set({ ask: '', quick: '', link: '', text: 'Łączę z drugim urządzeniem…' }); return live.quick.confirm().catch((e) => fail(errText(e))); }
        if (a === 'askno') { live.quick.reject(); live.quick = null; return set({ ask: '', quick: '', text: 'Odrzucono. Wygeneruj nowy szybki kod albo użyj kodu QR.' }); }
        if (a === 'scan') return startScan();
        if (a === 'sharelink') return navigator.share({ title: 'Pitayas Transfer', url: S.link }).catch(() => {});
        if (a === 'copy') return navigator.clipboard.writeText(S.link).then(() => api.toast('Skopiowano link'), () => api.toast('Nie udało się skopiować', 'err'));
    }
    function drawQr(canvas, text) {
        const q = window.PQR.create(text, { errorCorrectionLevel: 'M' });
        const n = q.modules.size, d = q.modules.data, quiet = 3, sc = 8, px = (n + quiet * 2) * sc;
        canvas.width = canvas.height = px;
        const c = canvas.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, px, px); c.fillStyle = '#121116';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x]) c.fillRect((x + quiet) * sc, (y + quiet) * sc, sc, sc);
    }

    Pitayas.register({
        id: 'transfer',
        mount(body, moduleApi) {
            api = moduleApi;
            el = body;
            el.classList.add('tr-mod');
            load('pt.js', () => window.PT).then(() => { P = P || window.PT; render(); }).catch(() => {});
            render();
        },
        unmount() {
            stopScan();
            if (busy()) api.toast('Transfer trwa dalej — nie zamykaj aplikacji');
            else if (S.step === 'done' || S.step === 'fail') S = idle();
            el = null;
        },
    });
})();
