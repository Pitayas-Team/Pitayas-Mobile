// ═══════ MANGO CAM — MODUŁ DLA PITAYAS MOBILE ═══════
// Aparat telefonu → H.264 (sprzętowo, WebCodecs) → WebSocket do Mango Cam na komputerze (port 2138, albo kabel przez adb).
// Kod nadawania jest wspólny ze stroną w przeglądarce: streamer.js (MangoStreamer).
// Praca w tle: po wyjściu z modułu (ekran startowy, inny moduł) kamera nadaje dalej, a na ekranie zostaje
// mała pigułka „Mango Cam nadaje” — dotknięcie wraca do modułu, × zatrzymuje.
(() => {
    let el = null, api = null, cam = null, pill = null, bgVideo = null, usbOn = false;
    let full = null, dimEl = null, dimTimer = null;   // podgląd na cały ekran i wygaszenie ekranu podczas nadawania
    // Elementy modułu leżą w jego ekranie albo — podczas nadawania — w nakładce „cały ekran”
    const q = (sel) => (el ? (el.querySelector(sel) || (full && full.querySelector(sel))) : null);
    const set = (sel, fn) => { const n = q(sel); if (n) fn(n); };
    const KEYS = ['facing', 'quality', 'fps', 'mode'];
    const ls = {
        get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
        set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    };
    const load = () => { try { return JSON.parse(localStorage.getItem('mango-cam-settings')) || {}; } catch { return {}; } };
    const save = (s) => ls.set('mango-cam-settings', JSON.stringify(s));
    const bgAllowed = () => ls.get('mango-cam-bg', '1') === '1';
    const dimAuto = () => ls.get('mango-cam-dim', '1') === '1';
    const dimAfter = () => Math.max(10, +ls.get('mango-cam-dim-after', '60') || 60);

    let lastStatus = ['Gotowy do połączenia', ''], lastState = 'idle';
    function status(text, tone) { lastStatus = [text, tone || '']; set('.status', (s) => { s.textContent = text; s.className = `status ${tone || ''}`; }); syncPill(); }

    const PLATFORM = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web';
    const IOS_PORT = 8196, LOOP = 'http://127.0.0.1:2138';
    let cable = false;   // Android: komputer przekierował port kablem (adb reverse) — Mango Cam odpowiada na 127.0.0.1
    const getLink = () => ls.get('mango-cam-link', 'auto');
    const isMango = (i) => Boolean(i && i.app === 'mango-cam');
    async function detectCable() {
        cable = PLATFORM !== 'ios' && isMango(await api.probe(`${LOOP}/info`, true));
        return cable;
    }
    function useUsb() { const l = getLink(); return l === 'usb' || (l === 'auto' && (cable || (PLATFORM === 'ios' && !api.pc()))); }   // iPhone bez dodanego komputera: kabel
    function where() {
        if (useUsb()) return PLATFORM === 'ios' ? 'Kabel USB (iPhone) · komputer łączy się sam' : 'Kabel USB (Android)';
        const pc = api.pc();
        return pc ? `${pc.name || pc.host} · port ${api.port()}` : 'Wybierz komputer albo włącz kabel';
    }
    const showWhere = () => set('.where', (w) => { w.textContent = where(); });

    async function start() {
        // Android: kabel mógł zostać podłączony po otwarciu modułu — sprawdzamy jeszcze raz
        if (PLATFORM !== 'ios' && getLink() !== 'wifi') await detectCable();
        if (!useUsb() && !api.pc()) {
            showWhere();
            return status(PLATFORM === 'ios'
                ? 'Wybierz „Kabel USB” w polu Połączenie albo dodaj komputer (Wi‑Fi).'
                : 'Nie wykryto kabla — w Mango Cam na komputerze kliknij „Połącz kablem” (debugowanie USB musi być włączone) albo dodaj komputer przez Wi‑Fi.', 'err');
        }
        if (useUsb()) {
            if (PLATFORM === 'ios') {
                // iPhone nie ma „adb reverse” — to komputer łączy się z telefonem; wtyczka PitayasUsb przekazuje dane na 127.0.0.1
                const usb = api.Plugins.PitayasUsb;
                if (!usb) return status('Kabel na iPhonie wymaga nowszej aplikacji Pitayas (0.2.5+).', 'err');
                try { await usb.start({ port: IOS_PORT }); usbOn = true; } catch (e) { return status(`Nie mogę nasłuchiwać: ${e.message || e}`, 'err'); }
                showWhere();
                return cam.start(`ws://127.0.0.1:${IOS_PORT}/`, JSON.stringify({ role: 'app' }));
            }
            showWhere();
            return cam.start('ws://127.0.0.1:2138/ws');
        }
        if (!api.pc()) return api.switcher();
        showWhere();
        cam.start(api.url('/ws', 'ws'));
    }

    function stopAll(msg, tone) {
        if (cam && cam.running) cam.stop(msg, tone);
        if (usbOn) { usbOn = false; try { api.Plugins.PitayasUsb && api.Plugins.PitayasUsb.stop(); } catch {} }
        hidePill();
    }

    // ───── Obrót i kadr (ustawiane na komputerze; telefon pokazuje to samo w podglądzie) ─────
    function showView() {
        if (!el || !cam) return;
        const v = cam.view || {};
        set('.rot-v', (n) => { n.textContent = `${v.rotate || 0}°`; });
        set('.fit-v', (n) => { n.textContent = v.fit === 'cover' ? 'wypełniony' : 'cały obraz'; });
        set('.flip-v', (n) => { n.textContent = v.flip ? 'wł.' : 'wył.'; });
        if (cam.ws) {
            q('.preview').classList.remove('portrait');
            // Podgląd jak u siebie w lustrze (przedni aparat) — odbicie z ustawień odwraca go jeszcze raz
            MangoStreamer.applyView(q('.preview'), q('video'), v, (cam.S.facing === 'user') !== Boolean(v.flip));
        }
    }
    const rotate = () => { if (!cam || !cam.send({ type: 'view', turn: true })) api.toast('Obrót działa, gdy kamera jest połączona z komputerem.', 'err'); };
    const toggleFlip = () => { if (!cam || !cam.send({ type: 'view', flip: !(cam.view && cam.view.flip) })) api.toast('Odbicie zmienisz, gdy kamera jest połączona z komputerem.', 'err'); };
    const toggleFit = () => { if (!cam || !cam.send({ type: 'view', fit: cam.view.fit === 'cover' ? 'contain' : 'cover' })) api.toast('Kadr zmienisz, gdy kamera jest połączona z komputerem.', 'err'); };

    // ───── Podgląd na cały ekran (podczas nadawania) ─────
    const ICON = {
        dim: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
        rot: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.6"/><path d="M20 3v5.6h-5.6"/></svg>',
        cam: '<svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/></svg>',
        set: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
        stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    };
    function enterFull() {
        if (full || !el) return;
        full = document.createElement('div');
        full.className = 'mcam-full';
        full.dataset.coreUi = '';
        full.innerHTML = `<div class="ftop"><span class="fstats"></span></div>
          <div class="fbar">
            <button data-f="dim">${ICON.dim}<span>Wygaś</span></button>
            <button data-f="rot">${ICON.rot}<span>Obróć</span></button>
            <button data-f="cam">${ICON.cam}<span>Aparat</span></button>
            <button data-f="set">${ICON.set}<span>Ustawienia</span></button>
            <button data-f="stop" class="stop">${ICON.stop}<span>Zatrzymaj</span></button>
          </div>
          <div class="fsheet"><div class="fsheet-head"><b>Ustawienia Mango Cam</b><button data-f="close" title="Zamknij"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>`;
        const pv = el.querySelector('.preview'), panel = el.querySelector('.panel');
        full.insertBefore(pv, full.firstChild);
        full.querySelector('.fsheet').appendChild(panel);
        document.body.appendChild(full);
        const v = pv.querySelector('video'); if (v) v.play().catch(() => {});
        full.querySelector('.fbar').onclick = (e) => {
            const b = e.target.closest('[data-f]'); if (!b) return;
            const f = b.dataset.f;
            if (f === 'dim') dimNow();
            else if (f === 'rot') rotate();
            else if (f === 'cam') cam.update({ facing: cam.S.facing === 'user' ? 'environment' : 'user' });
            else if (f === 'set') full.classList.add('sheet');
            else if (f === 'stop') stopAll();
        };
        full.querySelector('[data-f=close]').onclick = () => full.classList.remove('sheet');
        full.addEventListener('pointerdown', armDim, true);
        armDim();
        showView();
    }
    function exitFull() {
        clearTimeout(dimTimer);
        if (dimEl) { dimEl.remove(); dimEl = null; }
        if (!full) return;
        const pv = full.querySelector('.preview'), panel = full.querySelector('.panel');
        if (el) { if (pv) el.insertBefore(pv, el.firstChild); if (panel) el.appendChild(panel); const v = pv && pv.querySelector('video'); if (v) v.play().catch(() => {}); }
        full.remove();
        full = null;
    }
    // Wygaszenie: czarny ekran nad podglądem (kamera nadaje dalej), dotknięcie wybudza
    function dimNow() {
        if (dimEl || !cam || !cam.running) return;
        clearTimeout(dimTimer);
        dimEl = document.createElement('div');
        dimEl.className = 'mcam-dim';
        dimEl.dataset.coreUi = '';
        dimEl.innerHTML = '<span><i></i>Mango Cam nadaje · dotknij, aby wybudzić</span>';
        dimEl.onclick = () => { dimEl.remove(); dimEl = null; armDim(); };
        document.body.appendChild(dimEl);
    }
    function armDim() {
        clearTimeout(dimTimer);
        if (!full || dimEl || !dimAuto()) return;
        dimTimer = setTimeout(() => { if (full && !full.classList.contains('sheet')) dimNow(); else armDim(); }, dimAfter() * 1000);
    }

    // ───── Pigułka „nadaje w tle” ─────
    function syncPill() {
        if (!pill) return;
        const live = lastState === 'live';
        pill.querySelector('i').className = live ? 'on' : '';
        pill.querySelector('span').textContent = live ? 'Mango Cam nadaje' : (lastState === 'idle' ? 'Mango Cam' : 'Mango Cam łączy…');
    }
    function showPill() {
        if (!pill) {
            pill = document.createElement('div');
            pill.className = 'mcam-pill';
            pill.dataset.coreUi = '';
            pill.innerHTML = '<button class="mcam-pill-open" title="Wróć do Mango Cam"><i></i><span></span></button><button class="mcam-pill-stop" title="Zatrzymaj kamerę"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
            pill.querySelector('.mcam-pill-open').onclick = () => {
                // Kafelek modułu na ekranie startowym otwiera go przez rdzeń; bez kafelka — lista aplikacji
                const tile = document.querySelector('#tiles [data-open="mangocam"]');
                if (tile && tile.offsetParent) tile.click(); else if (api) api.switcher();
            };
            pill.querySelector('.mcam-pill-stop').onclick = () => stopAll('Zatrzymano', '');
            document.body.appendChild(pill);
        }
        syncPill();
    }
    function hidePill() { if (pill) { pill.remove(); pill = null; } if (bgVideo) { bgVideo.remove(); bgVideo = null; } }

    // Kolory Mango (pomarańcz) tylko na ekranie tego modułu — po wyjściu wracają barwy Pitayas
    const MANGO = { '--m-accent': '#ff9a1a', '--m-accent-ink': '#1a1206', '--m-accent-soft': 'rgba(255,154,26,.14)', '--m-bg': '#121110', '--m-panel': '#1b1a18', '--m-item': '#242220', '--m-field': '#171614', '--m-line': '#2a2723', '--m-line-strong': '#37332d' };
    const tint = (on) => { const r = document.documentElement.style; for (const [k, v] of Object.entries(MANGO)) on ? r.setProperty(k, v) : r.removeProperty(k); };

    // Wywołania zwrotne streamera — działają też, gdy ekranu modułu nie ma (praca w tle)
    function callbacks() {
        return {
            onStatus: status,
            onStats: (t) => { set('.stats', (n) => { n.textContent = t; }); if (full) full.querySelector('.fstats').textContent = t; },
            onCaps: () => { if (el) MangoStreamer.mountControls(cam, q('.hw')); },
            onView: showView,
            // Komputer steruje wygaszaczem: dim — teraz / wybudź, auto + after — samo i po ilu sekundach
            onScreen: (m) => {
                if (typeof m.auto === 'boolean') ls.set('mango-cam-dim', m.auto ? '1' : '0');
                if (m.after) ls.set('mango-cam-dim-after', String(m.after));
                if (el && (typeof m.auto === 'boolean' || m.after)) {
                    set('[name=dim]', (n) => { n.checked = dimAuto(); });
                    set('[name=dimAfter]', (n) => { n.value = String(dimAfter()); });
                }
                if (m.dim === true) dimNow();
                else if (m.dim === false) { if (dimEl) { dimEl.remove(); dimEl = null; } armDim(); }
                else armDim();
            },
            onSettings: (S) => { if (el) for (const k of KEYS) set(`[name=${k}]`, (n) => { n.value = String(S[k]); }); save(S); showView(); },
            keepAwake: (on) => { const k = api && api.Plugins.KeepAwake; if (k) (on ? k.keepAwake() : k.allowSleep()).catch(() => {}); },
            onState: (st) => {
                lastState = st;
                if (st === 'idle') hidePill(); else syncPill();
                if (!el) return;
                const on = st !== 'idle';
                if (on) enterFull(); else exitFull();
                q('.preview').classList.toggle('on', on);
                q('.live').classList.toggle('sending', st === 'live');
                q('.live span').textContent = st === 'live' ? 'NA ŻYWO' : 'ŁĄCZENIE';
                const b = q('.go'); b.textContent = on ? 'Zatrzymaj' : 'Uruchom kamerę'; b.classList.toggle('stop', on);
                if (st === 'starting') { const t = cam.trackSettings(); q('.preview').classList.toggle('portrait', (t.height || 0) > (t.width || 1)); }
                if (st === 'live') { const pc = api.pc(); status(`Nadaję do ${useUsb() ? 'komputera (kabel)' : (pc && (pc.name || pc.host)) || 'komputera'}`, 'ok'); showView(); }
                if (st === 'idle') { const p = q('.preview'), v = q('video'); p.style.aspectRatio = ''; v.removeAttribute('style'); }
            },
        };
    }

    const def = {
        id: 'mangocam',
        // Kropka „działa” przy Wi‑Fi (wybrany komputer) albo przy kablu Androida (127.0.0.1)
        probe: async (a) => {
            if (isMango(await a.probe(`${LOOP}/info`, true))) return true;
            try { return a.pc() ? isMango(await a.probe(a.url('/info'), true)) : false; } catch { return false; }
        },

        mount(body, moduleApi, barSlot) {
            api = moduleApi;
            el = body;
            tint(true);
            el.classList.add('mcam-mod');
            const s = Object.assign({ facing: 'environment', quality: '1080', fps: 30, mode: 'auto' }, load());
            el.innerHTML = `
              <div class="preview">
                <video autoplay playsinline muted></video>
                <div class="live"><i></i><span>ŁĄCZENIE</span></div>
                <div class="ph"><svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>Kamera wyłączona</div>
              </div>
              <div class="panel">
                <div class="row2">
                  <button class="tool rot" title="Obraca obraz, który dostaje kamera na komputerze"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.6"/><path d="M20 3v5.6h-5.6"/></svg><span>Obróć <b class="rot-v">0°</b></span></button>
                  <button class="tool fit" title="Cały obraz z pasami albo wypełniony kadr kamery"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 10H6v-2M16 10h2V8M8 14H6v2M16 14h2v2"/></svg><span>Kadr: <b class="fit-v">cały obraz</b></span></button>
                  <button class="tool flip" title="Odbicie lustrzane obrazu, który dostaje kamera na komputerze"><svg viewBox="0 0 24 24"><path d="M12 3v18"/><path d="M9 7L4 17h5zM15 7l5 10h-5z"/></svg><span>Odbicie: <b class="flip-v">wył.</b></span></button>
                  <button class="tool dimnow" title="Czarny ekran — kamera nadaje dalej"><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><span>Wygaś ekran</span></button>
                </div>
                <div class="dimrow">
                  <label class="chk"><input type="checkbox" name="dim"><span><b>Wygaszaj ekran samo</b><small>Podczas nadawania ekran robi się czarny, kamera działa dalej. Dotknij, aby wybudzić.</small></span></label>
                  <div><label>Po</label><select name="dimAfter"><option value="15">15 s</option><option value="30">30 s</option><option value="60">1 min</option><option value="120">2 min</option><option value="300">5 min</option></select></div>
                </div>
                <div><label>Połączenie</label><select name="link"><option value="auto">Automatycznie</option><option value="usb">Kabel USB</option><option value="wifi">Wi‑Fi</option></select></div>
                <div class="row3">
                  <div><label>Aparat</label><select name="facing"><option value="environment">Tylny</option><option value="user">Przedni</option></select></div>
                  <div><label>Jakość</label><select name="quality"><option value="1080">1080p</option><option value="720">720p</option><option value="480">480p</option></select></div>
                  <div><label>Kl/s</label><select name="fps"><option value="30">30</option><option value="60">60</option><option value="24">24</option><option value="15">15</option></select></div>
                </div>
                <details><summary>Zaawansowane ▾</summary>
                  <div><label>Kodowanie</label><select name="mode"><option value="auto">Automatycznie (H.264, gdy się da)</option><option value="h264">H.264 — sprzętowe, mało danych</option><option value="jpeg">JPEG — zgodność</option></select></div>
                  <label class="chk"><input type="checkbox" name="bg"><span><b>Działaj w tle</b><small>Po wyjściu z modułu (ekran startowy, inny moduł) kamera nadaje dalej. Gdy schowasz całą aplikację Pitayas albo zgasisz ekran, system wstrzymuje aparat — wznowi się sam po powrocie.</small></span></label>
                </details>
                <div class="hw"></div>
                <button class="go">Uruchom kamerę</button>
                <div class="status">Gotowy do połączenia</div>
                <div class="stats"></div>
                <div class="where"></div>
              </div>`;
            barSlot.innerHTML = '<button class="bar-btn" data-act="rot" title="Obróć obraz"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.6"/><path d="M20 3v5.6h-5.6"/></svg></button>'
                + '<button class="bar-btn" data-act="flip" title="Zmień aparat"><svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/></svg></button>';
            barSlot.querySelector('[data-act=rot]').onclick = rotate;
            barSlot.querySelector('[data-act=flip]').onclick = () => cam.update({ facing: q('[name=facing]').value === 'user' ? 'environment' : 'user' });
            q('.tool.rot').onclick = rotate;
            q('.tool.fit').onclick = toggleFit;
            q('.tool.flip').onclick = toggleFlip;
            q('.tool.dimnow').onclick = () => (cam && cam.running ? dimNow() : api.toast('Wygaszanie działa, gdy kamera nadaje.', 'err'));
            q('[name=dim]').checked = dimAuto();
            q('[name=dim]').onchange = () => { ls.set('mango-cam-dim', q('[name=dim]').checked ? '1' : '0'); armDim(); };
            q('[name=dimAfter]').value = String(dimAfter());
            if (!q('[name=dimAfter]').value) q('[name=dimAfter]').value = '60';
            q('[name=dimAfter]').onchange = () => { ls.set('mango-cam-dim-after', q('[name=dimAfter]').value); armDim(); };

            if (cam && cam.running) {
                // Kamera nadawała w tle — wracamy do niej, bez ponownego uruchamiania aparatu
                Object.assign(cam.o, callbacks());
                cam.attachVideo(q('video'));
                if (bgVideo) { bgVideo.remove(); bgVideo = null; }
                if (pill) { pill.remove(); pill = null; }
                cam.o.onState(lastState);
                status(...lastStatus);
                cam.o.onCaps();
            } else {
                cam = new MangoStreamer(Object.assign({ video: q('video'), settings: s }, callbacks()));
            }
            for (const k of KEYS) q(`[name=${k}]`).value = String(cam.S[k]);
            q('.go').onclick = () => (cam.running ? stopAll() : start());
            for (const k of KEYS) q(`[name=${k}]`).onchange = () => cam.update({ [k]: q(`[name=${k}]`).value });
            q('[name=link]').value = getLink();
            q('[name=link]').onchange = () => { ls.set('mango-cam-link', q('[name=link]').value); if (!cam.running) showWhere(); };
            q('[name=bg]').checked = bgAllowed();
            q('[name=bg]').onchange = () => ls.set('mango-cam-bg', q('[name=bg]').checked ? '1' : '0');
            showWhere();
            showView();
            detectCable().then(() => { if (el && !cam.running) showWhere(); });
        },

        // Aplikacja wróciła z tła — streamer sam wznawia aparat i połączenie (visibilitychange)
        resume() {},
        unmount() {
            tint(false);
            exitFull();
            el = null;
            if (cam && cam.running && bgAllowed()) {
                // Praca w tle: element wideo zostaje poza ekranem modułu (iPhone czyta z niego klatki), pigułka wraca do modułu
                bgVideo = document.createElement('video');
                bgVideo.className = 'mcam-bg-video';
                document.body.appendChild(bgVideo);
                cam.attachVideo(bgVideo);
                showPill();
                return;
            }
            stopAll();
        },
    };

    // Wspólny kod nadawania (streamer.js) leży obok module.js — rdzeń Pitayas ładuje tylko module.js, więc dołączamy go sami
    const here = (document.currentScript && document.currentScript.src) || '';
    const reg = () => Pitayas.register(def);
    if (window.MangoStreamer) return reg();
    const sc = document.createElement('script');
    sc.src = here.replace(/module\.js(\?.*)?$/, 'streamer.js$1');
    sc.dataset.module = 'mangocam';
    sc.onload = reg;
    document.body.appendChild(sc);
})();
