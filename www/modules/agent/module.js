// ═══════ PITAYAS AGENT — MODUŁ (telefon) i WERSJA PRZEGLĄDARKOWA (agent.pitayas.eu) ═══════
// Osobisty asystent właściciela działa na serwerze (Pitayas-Agent, Rust) – tu jest tylko okno rozmowy. Ten sam plik ładuje
// aplikacja Pitayas (moduł OTA) i strona agent.pitayas.eu (powłoka web/ w Pitayas-Agent udaje API modułu).
//  • Rozmowa — pytania i polecenia; agent pisze też sam (przypomnienia, wydarzenia, maile, brief, „sam z siebie”) i prosi o zgodę.
//  • Dzień — plan bez pytania modelu: oś wydarzeń, przypomnienia, maile, Claude Code.
//  • Ustawienia — wygląd (twarz visi), profil, mózg, połączenia, powiadomienia, Claude Code, pamięć.
// Logowanie: token konta Pitayas (api.account()). Dostęp mają tylko konta wpisane na serwerze agenta (domyślnie administratorzy).
(() => {
    const BASE = document.currentScript.src.replace(/[^/]*$/, '');
    const Cap = window.Capacitor;
    const Plugins = (Cap && Cap.Plugins) || {};
    const WEB = Boolean(window.PITAYAS_AGENT_WEB);
    const DEFAULT_SERVER = 'https://agent.pitayas.eu/';
    const SERVER_KEY = 'pitayas-agent-server';
    const CACHE_KEY = 'pitayas-agent-cache';
    const COLORS = ['#F42D8F', '#ED288A', '#7CC242', '#8B6CF0', '#3D8BFD', '#F0A33A', '#E5E2EA'];
    const FIGURES = [['visitor', 'Gość'], ['keeper', 'Strażnik'], ['sprout', 'Kiełek'], ['sentinel', 'Wartownik'], ['lantern', 'Latarnia'], ['flame', 'Płomyk'], ['warden', 'Opiekun']];
    const FEELINGS = ['calm', 'warm', 'curious', 'unsure', 'delighted', 'startled', 'angry', 'deflated', 'docile', 'disdainful', 'neutral'];

    // ───── Ikony (cienka kreska, kolor z tekstu) ─────
    const ICONS = {
        chat: '<path d="M4 5h16v11H9l-5 4z"/>',
        day: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
        send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
        bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
        cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17"/>',
        mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
        spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
        code: '<path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
        x: '<path d="M6 6l12 12M18 6L6 18"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>',
        logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>',
    };
    const ic = (n, cls = '') => `<svg class="ag-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

    // ───── Twarz agenta: visi (github.com/joshkim456/visi, MIT) – rdzeń bez Reacta w visi.js, WebGL na <canvas> ─────
    // Jeden „store” (nastrój, czynność, gesty) na agenta, wiele widoków (nagłówek, panel boczny, powitanie, podgląd).
    // Używamy: postaci albo własnej pary głowa+ciało, kolców, obrotu barw i barw w kolorze agenta, nastroju spoczynkowego,
    // czynności (słucha/myśli/mówi/pracuje – przy pracy zwija się w kulę), 15 gestów i spojrzenia na wskazany element.
    const FIG_PARTS = { keeper: ['small', 'mountain'], visitor: ['capsule', 'slight'], sprout: ['big', 'slight'], sentinel: ['block', 'square'], lantern: ['pebble', 'column'], flame: ['drop', 'taper'], warden: ['dome', 'square'] };
    const face = (() => {
        let lib = null, loading = null, store = null, key = '', mounts = [], speakTimers = [], activity = 'idle', lookTimer = null, lastNod = 0;
        const thumbs = new Map();
        let thumbQueue = Promise.resolve();
        const listeners = new Set();
        const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
        const webgl = (() => { try { return Boolean(document.createElement('canvas').getContext('webgl')); } catch { return false; } })();
        function load() {
            if (lib || !webgl) return Promise.resolve(lib);
            if (!loading) loading = new Promise((ok) => {
                if (window.PitayasVisi) { lib = window.PitayasVisi; return ok(lib); }
                const sc = document.createElement('script');
                sc.src = `${BASE}visi.js?v=3`; sc.dataset.module = 'agent';
                sc.onload = () => { lib = window.PitayasVisi || null; ok(lib); };
                sc.onerror = () => ok(null);
                document.body.appendChild(sc);
            });
            return loading;
        }
        // Opcje createVisi z profilu agenta
        function options(p) {
            p = p || (state && state.profile) || {};
            const fig = FIGURES.some((f) => f[0] === p.figure) ? p.figure : 'visitor';
            const part = p.head && p.body ? { head: p.head, body: p.body } : { figure: fig };
            const colours = {};
            if (p.hue) colours.turn = Number(p.hue);
            if (p.visiTint) colours.tint = p.color || '#F42D8F';
            return {
                ...part,
                restingMood: FEELINGS.includes(p.restingMood) ? p.restingMood : 'calm',
                spikiness: typeof p.spikiness === 'number' ? p.spikiness : 0.3,
                followPointer: p.followPointer !== false,
                ballWhileWorking: p.ballWhileWorking !== false,
                ...(Object.keys(colours).length ? { colours } : {}),
            };
        }
        const keyOf = (o) => JSON.stringify(o);
        function ensureStore() {
            const o = options();
            const k = keyOf(o);
            if (store && k === key) return store;
            mounts.forEach((m) => { try { m.view.destroy(); } catch {} });
            mounts = [];
            key = k;
            try { store = lib.createVisi(o); } catch (e) { console.error(e); store = lib.createVisi({ figure: 'visitor' }); }
            setActivity(activity);
            return store;
        }
        const viewOpts = (c, target) => ({ framing: c.dataset.visi === 'face' ? 'face' : 'bust', still: reduced(), target: target || null });
        // Po każdej zmianie HTML: zwolnij widoki, których płótna zniknęły, i podepnij nowe
        function scan(root) {
            mounts = mounts.filter((m) => { if (document.contains(m.canvas)) return true; try { m.view.destroy(); } catch {} return false; });
            const list = root ? [...root.querySelectorAll('canvas[data-visi]')] : [];
            if (!list.length) return;
            load().then((l) => {
                if (!l) { list.forEach((c) => c.replaceWith(Object.assign(document.createElement('span'), { className: 'ag-av ag-letter', textContent: agentName().slice(0, 1).toUpperCase() }))); return; }
                ensureStore();
                for (const c of list) {
                    if (!document.contains(c) || mounts.some((m) => m.canvas === c)) continue;
                    try { mounts.push({ canvas: c, view: l.mount(c, store, viewOpts(c)) }); } catch (e) { console.error(e); }
                }
            });
        }
        function setActivity(a) {
            activity = a;
            listeners.forEach((f) => f(a));
            if (!store) return;
            try { ({ idle: () => store.idle(), listening: () => store.listen(), thinking: () => store.think(), speaking: () => store.speak(), working: () => store.work() })[a](); } catch {}
        }
        const clearSpeak = () => { speakTimers.forEach(clearTimeout); speakTimers = []; };
        return {
            scan,
            available: () => webgl,
            activity: () => activity,
            onChange: (f) => listeners.add(f),
            set(a) { clearSpeak(); if (a !== activity) setActivity(a); },
            feel(f, opts) { if (store && f) try { store.feel(f, opts || { hold: 4 }); } catch {} },
            // gest; bez nazwy visi sam wybiera (w trakcie mówienia)
            accent(n, opts) { if (store) try { n ? store.accent(n, opts) : store.accent(); } catch {} },
            spikes(v) { if (store) try { store.setSpikiness(v); } catch {} },
            // Przy pisaniu: lekkie kiwnięcie co kilka sekund – „słucham”
            typing(hasText) {
                if (!hasText) { if (activity === 'listening') setActivity('idle'); return; }
                if (activity !== 'listening') setActivity('listening');
                const now = Date.now();
                if (now - lastNod > 3500) { lastNod = now; this.accent('soft-nod'); }
            },
            // Odpowiedź: „mówi” zależnie od długości, gesty na kolejne zdania, potem spoczynek
            say(text, feeling, gesture) {
                clearSpeak();
                setActivity('speaking');
                if (feeling) this.feel(feeling, { hold: 5 });
                const t = String(text || '');
                const dur = Math.min(8000, 1300 + t.length * 35);
                speakTimers.push(setTimeout(() => this.accent(gesture || (feeling === 'delighted' ? 'up-nod' : feeling === 'unsure' ? 'tilt' : feeling === 'deflated' ? 'look-away' : 'small-beat')), 350));
                const beats = Math.min(3, (t.match(/[.!?:]\s/g) || []).length);
                for (let i = 1; i <= beats; i++) speakTimers.push(setTimeout(() => { if (activity === 'speaking') this.accent(); }, 350 + (dur / (beats + 1)) * i));
                speakTimers.push(setTimeout(() => setActivity('idle'), dur));
            },
            // Spojrzenie na element (np. „Zatwierdź”) – oczy pierwsze, głowa za nimi; po chwili wraca do śledzenia palca
            lookAt(elm, ms = 3500) {
                if (!elm) return;
                clearTimeout(lookTimer);
                mounts.forEach((m) => { try { m.view.update(viewOpts(m.canvas, { current: elm })); } catch {} });
                lookTimer = setTimeout(() => mounts.forEach((m) => { try { m.view.update(viewOpts(m.canvas)); } catch {} }), ms);
            },
            // Miniatury do galerii: każdą rysujemy raz na ukrytym płótnie, zapisujemy jako obrazek i zwalniamy WebGL
            // (kilkanaście żywych płócien naraz to za dużo dla telefonu)
            async thumb(opts) {
                const k = keyOf(opts);
                if (thumbs.has(k)) return thumbs.get(k);
                const l = await load();
                if (!l) return null;
                const job = thumbQueue.then(() => new Promise((ok) => {
                    const c = document.createElement('canvas');
                    c.style.cssText = 'position:fixed;left:-2000px;top:0;width:144px;height:144px;pointer-events:none';
                    document.body.appendChild(c);
                    let view = null;
                    const finish = (url) => {
                        try { if (view) view.destroy(); } catch {}
                        try { const gl = c.getContext('webgl'); const ext = gl && gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch {}
                        c.remove();
                        ok(url);
                    };
                    try { view = l.mount(c, l.createVisi({ ...opts, followPointer: false }), { framing: 'bust', still: true }); } catch { return finish(null); }
                    // rysunek visi powstaje w jego requestAnimationFrame; nasz zrzut po nim, w tej samej klatce
                    let n = 0;
                    const tick = () => { if (++n < 4) return requestAnimationFrame(tick); let url = null; try { url = c.toDataURL('image/png'); } catch {} finish(url); };
                    requestAnimationFrame(tick);
                }));
                thumbQueue = job.catch(() => null);
                const url = await job;
                if (url) thumbs.set(k, url);
                return url;
            },
            options,
            refresh() { if (lib && store && keyOf(options()) !== key) { ensureStore(); scan(el); } },
            destroy() { mounts.forEach((m) => { try { m.view.destroy(); } catch {} }); mounts = []; clearSpeak(); clearTimeout(lookTimer); },
        };
    })();
    const useFace = () => face.available() && (((state && state.profile) || {}).avatarType || 'visi') === 'visi';

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const server = () => {
        if (window.PITAYAS_AGENT_SERVER) return window.PITAYAS_AGENT_SERVER;
        const s = (localStorage.getItem(SERVER_KEY) || DEFAULT_SERVER).trim();
        return s.endsWith('/') ? s : `${s}/`;
    };
    const cache = (() => { try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch { return {}; } })();
    const saveCache = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ state: cache.state, messages: (cache.messages || []).slice(-60) })); } catch {} };

    let api = null, el = null, tab = 'chat', state = cache.state || null, messages = cache.messages || [], today = null;
    let error = '', sending = false, pollTimer = null, loadingToday = false, memories = null, calendars = null, draft = '';

    // ───── Serwer ─────
    async function call(path, body, timeoutMs = 30000) {
        const acc = api && api.account();
        if (!acc) throw Object.assign(new Error('Zaloguj się na konto Pitayas'), { status: 401 });
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), timeoutMs);
        try {
            const r = await fetch(server() + path.replace(/^\//, ''), {
                method: body === undefined ? 'GET' : 'POST', signal: ctl.signal,
                headers: { Authorization: `Bearer ${acc.token}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
                body: body !== undefined ? JSON.stringify(body) : undefined,
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) {
                if (r.status === 401 && api.signedOut) api.signedOut();
                throw Object.assign(new Error(d.error || `Błąd serwera (${r.status})`), { status: r.status });
            }
            return d;
        } catch (e) {
            if (e.name === 'AbortError') throw new Error('Serwer agenta nie odpowiedział na czas');
            if (e instanceof TypeError) throw new Error('Brak połączenia z serwerem agenta');
            throw e;
        } finally { clearTimeout(t); }
    }
    const openExternal = (url) => {
        // Google nie pozwala logować się w okienku wewnątrz aplikacji – zawsze zewnętrzna przeglądarka
        if (Plugins.InAppBrowser) Plugins.InAppBrowser.openInExternalBrowser({ url }).catch(() => window.open(url, '_blank'));
        else window.open(url, '_blank', 'noopener');
    };

    async function loadState() {
        try {
            state = await call('api/state');
            error = '';
            cache.state = state; saveCache();
        } catch (e) { error = e.message; if (e.status === 401 || e.status === 403) state = null; }
        render();
    }
    async function loadMessages(full) {
        try {
            const last = messages.length ? messages[messages.length - 1].id : 0;
            const d = await call(full || !last ? 'api/messages' : `api/messages?after=${Math.floor(last)}`);
            const fresh = d.messages || [];
            if (typeof d.busy === 'boolean' && d.busy !== sending) { sending = d.busy; if (d.busy) waitReply(); if (tab === 'chat') renderChat(); }
            applyProgress(d.busy ? d.progress : null);
            if (full || !last) messages = fresh;
            else if (fresh.length) messages = messages.filter((m) => Number.isInteger(m.id)).concat(fresh.filter((m) => !messages.some((x) => x.id === m.id)));
            else return;
            cache.messages = messages; saveCache();
            react(fresh, full || !last);
            if (tab === 'chat') renderChat();
        } catch (e) { if (!messages.length) { error = e.message; render(); } }
    }

    // Co agent właśnie robi: myśli (twarz myśli) albo używa narzędzia (twarz zwija się w kulę: „Sprawdzam: Kalendarz…”)
    let progress = null;
    function applyProgress(pg) {
        const was = JSON.stringify(progress);
        progress = pg && pg.stage ? pg : null;
        if (JSON.stringify(progress) === was) return;
        if (progress) face.set(progress.stage === 'tool' ? 'working' : 'thinking');
        paintStatus();
    }

    // Twarz reaguje na nowe wiadomości: nastrój z serwera (meta.feel) albo domyślny dla rodzaju wiadomości
    let lastSeen = 0;
    function react(fresh, initial) {
        const newest = fresh.filter((m) => m.role !== 'user' && m.id > lastSeen);
        fresh.forEach((m) => { if (m.id > lastSeen) lastSeen = m.id; });
        if (initial || !newest.length) { if (!sending && face.activity() === 'thinking') face.set('idle'); return; }
        const m = newest[newest.length - 1];
        const st = (m.meta && m.meta.status) || '';
        const feel = (m.meta && FEELINGS.includes(m.meta.feel) && m.meta.feel)
            || (m.kind === 'error' ? 'deflated' : m.kind === 'approval' ? (st === 'done' ? 'delighted' : 'unsure') : m.kind === 'notice' ? 'curious' : 'warm');
        face.say(m.content, feel, m.meta && m.meta.gesture);
        if (m.kind === 'notice' || m.kind === 'approval') setTimeout(() => face.accent('glance'), 400);
    }

    // ───── Pomocnicze ─────
    const agentName = () => (state && state.profile && state.profile.name) || 'Pitaya';
    const agentColor = () => (state && state.profile && state.profile.color) || '#F42D8F';
    const ownerName = () => {
        const p = (state && state.profile) || {}, u = (state && state.user) || {};
        return (p.ownerName || u.name || u.login || '').split(' ')[0];
    };
    function avatar(size, framing = 'bust', cls = '') {
        const p = (state && state.profile) || {};
        const sz = size ? `style="width:${size}px;height:${size}px"` : '';
        if (useFace()) return `<canvas class="ag-av ag-visi ${cls}" data-visi="${framing}" ${sz} role="img" aria-label="Twarz agenta"></canvas>`;
        if (p.avatar && p.avatarType !== 'letter') return `<img class="ag-av ag-photo ${cls}" ${sz} src="${esc(p.avatar)}" alt="">`;
        const ink = /^#(E5E2EA|7CC242|F0A33A)$/i.test(agentColor()) ? '#121116' : '#fff';
        return `<span class="ag-av ag-letter ${cls}" style="${size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;` : ''}background:${esc(agentColor())};color:${ink}">${esc(agentName().slice(0, 1).toUpperCase())}</span>`;
    }
    // Prosty markdown: **pogrubienie**, `kod`, punkty, numeracja, linki
    function md(text) {
        let h = esc(text);
        h = h.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/`([^`\n]+)`/g, '<code>$1</code>');
        h = h.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" data-ext="1">$1</a>');
        const out = [];
        let list = null;
        for (const l of h.split('\n')) {
            const m = l.match(/^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/);
            if (m) { const type = m[1] ? 'ol' : 'ul'; if (!list || list.type !== type) { list = { type, items: [] }; out.push(list); } list.items.push(m[2]); continue; }
            list = null;
            out.push(l.trim() ? `<p>${l}</p>` : '');
        }
        return out.map((x) => (typeof x === 'string' ? x : `<${x.type}>${x.items.map((i) => `<li>${i}</li>`).join('')}</${x.type}>`)).join('');
    }
    const hm = (d) => new Date(d).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    function dayKey(d) { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; }
    function dayLabel(d) {
        const t0 = new Date(); t0.setHours(0, 0, 0, 0);
        const x = new Date(d); x.setHours(0, 0, 0, 0);
        const diff = Math.round((x - t0) / 86400000);
        return diff === 0 ? 'Dziś' : diff === -1 ? 'Wczoraj' : diff === 1 ? 'Jutro' : x.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
    }
    // Status pod imieniem – w pierwszej osobie, bez rodzaju gramatycznego
    function statusText() {
        if (sending && progress && progress.stage === 'tool') return `Sprawdzam: ${progress.label || 'dane'}…`;
        if (sending) return 'Myślę…';
        const a = face.activity();
        if (a === 'listening') return 'Słucham';
        if (a === 'speaking') return 'Odpowiadam';
        if (a === 'working') return 'Pracuję…';
        return 'Jestem tutaj';
    }
    function paintStatus() {
        if (!el) return;
        el.querySelectorAll('.ag-status').forEach((s) => { s.textContent = statusText(); s.dataset.busy = sending || face.activity() === 'working' ? '1' : ''; });
    }
    face.onChange(paintStatus);
    const brainLine = () => {
        const b = (state && state.brain) || {};
        if (b.gemini) return 'Gemini (darmowy)' + (b.ollama ? ', zapas: model na serwerze' : '');
        if (b.ollama) return `Model na serwerze (${b.ollamaModel}) — wolniejszy`;
        return 'Brak modelu';
    };

    // ───── Szkielet ─────
    const NAV = [['chat', 'Rozmowa', 'chat'], ['today', 'Dzień', 'day'], ['settings', 'Ustawienia', 'gear']];
    function render() {
        if (!el) return;
        const acc = api.account();
        el.classList.toggle('ag-web', WEB);
        if (!acc || !state) {
            const title = !acc ? 'Twój agent czeka' : error ? 'Nie mogę się połączyć' : 'Łączę…';
            const text = !acc ? 'Zaloguj się kontem Pitayas, żeby porozmawiać ze swoim agentem.' : esc(error || '');
            if (acc && error) face.feel('deflated', { hold: 6 });
            el.innerHTML = `<div class="ag-empty">${avatar(180, 'bust', 'ag-hero')}<h2>${title}</h2><p>${text}</p>
                ${!acc ? '<button class="ag-btn" data-act="login">Zaloguj się</button>' : error ? '<button class="ag-btn ghost" data-act="retry">Spróbuj ponownie</button>' : ''}</div>`;
            face.scan(el);
            return;
        }
        el.innerHTML = `
            <aside class="ag-side">
                <div class="ag-id">${avatar(0, 'face', 'ag-face-sm')}${avatar(0, 'bust', 'ag-face-lg')}
                    <div class="ag-id-t"><b>${esc(agentName())}</b><span class="ag-status"></span></div></div>
                <nav class="ag-nav">${NAV.map(([id, n, i]) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}">${ic(i)}<span>${n}</span></button>`).join('')}</nav>
                ${WEB ? `<button class="ag-out" data-act="logout">${ic('logout')}<span>Wyloguj</span></button>` : ''}
            </aside>
            <main class="ag-main"><div class="ag-page ag-page-${tab}"></div></main>`;
        if (tab === 'chat') renderChat();
        else if (tab === 'today') renderToday();
        else renderSettings();
        paintStatus();
        face.scan(el);
    }

    // ───── Rozmowa ─────
    function msgHtml(m) {
        if (m.role === 'user') return `<div class="ag-m me"><div class="ag-bub">${md(m.content)}</div>${(m.meta || {}).via === 'discord' ? '<small class="ag-via">z Discorda</small>' : ''}</div>`;
        if (m.kind === 'approval') {
            const st = (m.meta && m.meta.status) || 'pending';
            const label = { done: ['check', 'Zatwierdzone i zrobione'], approved: ['check', 'Zatwierdzone'], rejected: ['x', 'Odrzucone'], error: ['alert', 'Nie udało się'] }[st];
            return `<div class="ag-m card ask"><div class="ag-card-h">${ic('alert')}<span>Potrzebuję twojej zgody</span></div><div class="ag-txt">${md(m.content)}</div>
                ${st === 'pending' ? `<div class="ag-appr"><button class="ag-btn" data-appr="${m.meta.approval}" data-ok="1">Zatwierdź</button><button class="ag-btn ghost" data-appr="${m.meta.approval}" data-ok="0">Odrzuć</button></div>`
                    : `<div class="ag-done ${st}">${ic(label[0])}${label[1]}</div>`}</div>`;
        }
        if (m.kind === 'error') return `<div class="ag-m err">${ic('alert')}<span>${esc(m.content)}</span></div>`;
        if (m.kind === 'notice') {
            const k = (m.meta && m.meta.kind) || '';
            const [icon, title] = { event: ['cal', 'Kalendarz'], mail: ['mail', 'Poczta'], reminder: ['bell', 'Przypomnienie'], brief: ['day', 'Plan dnia'], task: ['code', 'Claude Code'], proactive: ['spark', 'Z własnej inicjatywy'] }[k] || ['bell', 'Powiadomienie'];
            return `<div class="ag-m card note"><div class="ag-card-h">${ic(icon)}<span>${title}</span><time>${hm(m.created)}</time></div><div class="ag-txt">${md(m.content)}</div></div>`;
        }
        const tools = (m.meta && m.meta.tools) || [];
        const prov = String((m.meta && m.meta.provider) || '');
        const who = prov === 'szybko' ? 'od razu' : PROVIDERS[prov.split(':')[0]] || '';
        return `<div class="ag-m bot"><div class="ag-txt">${md(m.content)}</div>${tools.length || who ? `<div class="ag-tools">${tools.map((t) => `<span>${esc(t)}</span>`).join('')}${who ? `<em>${esc(who)}</em>` : ''}</div>` : ''}</div>`;
    }
    function renderChat() {
        const page = el && el.querySelector('.ag-page');
        if (!page) return;
        const input = page.querySelector('textarea');
        if (input) draft = input.value;
        const b = state.brain || {};
        let lastDay = '';
        const list = messages.map((m) => {
            const k = dayKey(m.created);
            const sep = k !== lastDay ? `<div class="ag-sep"><span>${esc(dayLabel(m.created))}</span></div>` : '';
            lastDay = k;
            return sep + msgHtml(m);
        }).join('');
        const hi = ownerName() ? `Cześć, ${esc(ownerName())}` : 'Cześć';
        const hello = !messages.length ? `<div class="ag-hello">${avatar(170, 'bust', 'ag-hero')}<h2>${hi}</h2><p>W czym pomóc? Mogę sprawdzić plan dnia, ustawić przypomnienie, przejrzeć maile albo zajrzeć do projektów.</p>
            <div class="ag-sugg">${[['day', 'Co mam dziś w planie?'], ['bell', 'Przypomnij mi jutro o 9:00 o…'], ['mail', 'Czy mam ważne maile?'], ['code', 'Co słychać w moich projektach?']]
                .map(([i, s]) => `<button data-sugg="${esc(s)}">${ic(i)}<span>${esc(s)}</span></button>`).join('')}</div></div>` : '';
        const con = state.connections || {};
        const anyKey = ['claude', 'codex', 'geminicli', 'groq', 'cerebras', 'openrouter', 'gemini'].some((k) => con[k] && con[k].connected) || b.serverGemini;
        const tip = brainMode(state.settings) === 'cloud' && !anyKey ? `<button class="ag-tip" data-tab="settings">${ic('spark')}<span>Wybrane są twoje konta AI, ale żadne nie jest połączone — odpowiadam modelem z serwera. Połącz Claude, ChatGPT albo Gemini w ustawieniach.</span></button>` : '';
        page.innerHTML = `<div class="ag-chat">${hello}${list}${sending ? `<div class="ag-m bot"><div class="ag-typing"><i></i><i></i><i></i></div></div>` : ''}</div>
            <div class="ag-compose">${tip}<div class="ag-field"><textarea rows="1" placeholder="Napisz wiadomość…" maxlength="4000">${esc(draft)}</textarea>
            <button class="ag-send" data-act="send" ${sending ? 'disabled' : ''} aria-label="Wyślij">${ic('send')}</button></div></div>`;
        const ta = page.querySelector('textarea');
        autosize(ta);
        ta.oninput = () => { draft = ta.value; autosize(ta); if (!sending) face.typing(Boolean(ta.value.trim())); };
        ta.onblur = () => { if (!sending && face.activity() === 'listening') face.set('idle'); };
        ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && (WEB || !('ontouchstart' in window))) { e.preventDefault(); send(); } };
        scrollDown();
        paintStatus();
        face.scan(el);
        const ask = [...page.querySelectorAll('[data-appr][data-ok="1"]')].pop();
        if (ask && ask.dataset.appr !== lookedAt) { lookedAt = ask.dataset.appr; setTimeout(() => face.lookAt(ask, 3500), 700); }
    }
    let lookedAt = '';
    function autosize(ta) { ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`; }
    function scroller() {
        if (!el) return null;
        const view = el.closest('.view');
        if (view) return view;
        const main = el.querySelector('.ag-main');   // szeroki ekran strony: przewija się tylko prawa część
        if (main && getComputedStyle(main).overflowY === 'auto') return main;
        return document.scrollingElement;
    }
    function scrollDown() { const sc = scroller(); requestAnimationFrame(() => { if (sc) sc.scrollTop = sc.scrollHeight; }); }
    async function send(text) {
        const ta = el.querySelector('.ag-compose textarea');
        const t = (text || (ta && ta.value) || '').trim();
        if (!t || sending) return;
        sending = true;
        face.set('thinking');
        draft = '';
        if (ta) ta.value = '';
        messages.push({ id: (messages.length ? Math.floor(messages[messages.length - 1].id) : 0) + 0.5, role: 'user', kind: 'chat', content: t, created: new Date().toISOString() });
        renderChat();
        try {
            await call('api/chat', { text: t });   // serwer odpowiada od razu, a pracuje dalej sam (można zamknąć okno)
        } catch (e) {
            api.toast(e.message, 'err');
            sending = false;
            face.set('idle');
        }
        await loadMessages(true);
        renderChat();
        if (sending) waitReply();
    }
    // Czekanie na odpowiedź: co 2,5 s nowe wiadomości, aż serwer skończy
    let waitTimer = null;
    function waitReply() {
        if (waitTimer) return;
        waitTimer = setInterval(async () => {
            if (!el) { clearInterval(waitTimer); waitTimer = null; return; }
            await loadMessages();
            if (!sending) { clearInterval(waitTimer); waitTimer = null; paintStatus(); }
        }, 2500);
    }

    // ───── Dzień ─────
    async function loadToday() {
        if (loadingToday) return;
        loadingToday = true;
        try { today = await call('api/today', undefined, 45000); } catch (e) { today = { error: e.message }; }
        loadingToday = false;
        if (tab === 'today') renderToday();
    }
    const ago = (min) => (min < 2 ? 'przed chwilą' : min < 60 ? `${min} min temu` : min < 1440 ? `${Math.round(min / 60)} h temu` : `${Math.round(min / 1440)} dni temu`);
    function section(title, body, extra = '') { return `<section class="ag-sec"><h3>${title}${extra}</h3>${body}</section>`; }
    function renderToday() {
        const page = el && el.querySelector('.ag-page');
        if (!page) return;
        const now = new Date();
        const head = `<header class="ag-dayhead"><small>${esc(now.toLocaleDateString('pl-PL', { weekday: 'long' }))}</small><h2>${esc(now.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }))}</h2>
            <button class="ag-icbtn" data-act="today" aria-label="Odśwież">${ic('refresh')}</button></header>`;
        if (!today) { page.innerHTML = `${head}<p class="ag-quiet">Wczytuję…</p>`; loadToday(); return; }
        if (today.error) { page.innerHTML = `${head}<p class="ag-quiet err">${esc(today.error)}</p>`; return; }
        const con = (state && state.connections) || {};
        const parts = [];
        if (Array.isArray(today.events)) {
            const groups = {};
            today.events.forEach((e) => { const k = dayLabel(e.start); (groups[k] = groups[k] || []).push(e); });
            const nowMs = Date.now();
            const body = Object.keys(groups).length ? Object.entries(groups).map(([k, list]) => `<div class="ag-subday">${esc(k)}</div><ol class="ag-line">${list.map((e) => {
                const past = !e.allDay && new Date(e.end || e.start).getTime() < nowMs;
                return `<li class="${past ? 'past' : ''}"><time>${e.allDay ? 'cały dzień' : hm(e.start)}</time><div><b>${esc(e.title)}</b>${e.location || e.calendar ? `<small>${esc([e.location, e.calendar].filter(Boolean).join(' · '))}</small>` : ''}</div></li>`;
            }).join('')}</ol>`).join('') : '<p class="ag-quiet">Kalendarz na dziś i jutro jest pusty.</p>';
            parts.push(section('Kalendarz', body));
        } else if (today.events && today.events.error) parts.push(section('Kalendarz', `<p class="ag-quiet err">${esc(today.events.error)}</p>`));
        else if (!con.google || !con.google.connected) parts.push(section('Kalendarz', '<button class="ag-tip" data-tab="settings">' + ic('cal') + '<span>Połącz Google w ustawieniach, a pokażę tu plan dnia.</span></button>'));
        const rem = today.reminders || [];
        parts.push(section('Przypomnienia', rem.length ? `<ul class="ag-list">${rem.map((r) => `<li><span class="ag-pill">${esc(r.when)}</span><b>${esc(r.text)}</b><button class="ag-icbtn sm" data-rem="${r.id}" aria-label="Usuń">${ic('x')}</button></li>`).join('')}</ul>`
            : '<p class="ag-quiet">Nic nie czeka. Napisz np. „przypomnij mi w piątek o 18 o treningu”.</p>'));
        const mails = [].concat(Array.isArray(today.gmail) ? today.gmail.map((m) => ({ ...m, src: 'Gmail' })) : [], Array.isArray(today.mail) ? today.mail.map((m) => ({ ...m, src: 'Poczta' })) : []);
        if (Array.isArray(today.gmail) || Array.isArray(today.mail)) {
            parts.push(section('Nieprzeczytane', mails.length ? `<ul class="ag-list">${mails.map((m) => `<li><div><b>${esc(m.subject || '(bez tematu)')}</b><small>${esc(String(m.from || '').replace(/<.*>/, '').replace(/"/g, '').trim())} · ${m.src}</small></div></li>`).join('')}</ul>`
                : '<p class="ag-quiet">Skrzynka czysta.</p>'));
        }
        const cl = today.claude || [], tasks = today.tasks || [];
        if (cl.length || tasks.length) {
            parts.push(section('Claude Code', `<ul class="ag-list">${tasks.map((t) => `<li><i class="ag-dot ${t.status === 'running' ? 'on' : t.status === 'error' ? 'err' : 'ok'}"></i><div><b>${esc(t.project)}: ${esc(t.prompt)}</b><small>zlecone przez agenta · ${t.status === 'running' ? 'w toku' : t.status === 'done' ? 'gotowe' : 'błąd'}</small></div></li>`).join('')}
                ${cl.map((c) => `<li><i class="ag-dot ${c.active ? 'on' : ''}"></i><div><b>${esc(c.title || c.prompt || c.project)}</b><small>${c.active ? 'pracuje teraz' : ago(c.minutesAgo)}</small></div></li>`).join('')}</ul>`));
        }
        page.innerHTML = head + parts.join('');
    }

    // ───── Ustawienia ─────
    function toggle(name, on, label, hint) {
        return `<label class="ag-row ag-tg"><div class="ag-row-t"><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div><input type="checkbox" data-n="${name}" ${on ? 'checked' : ''}><i></i></label>`;
    }
    function connRow(id, title, desc) {
        const c = (state.connections || {})[id] || {};
        const off = !c.connected && c.available === false;
        const btn = c.connected ? `<button class="ag-link" data-disc="${id}">Rozłącz</button>` : off ? '' : `<button class="ag-link strong" data-conn="${id}">Połącz</button>`;
        const sub = c.connected ? `<span class="ok">Połączono${c.info ? ` · ${esc(c.info)}` : ''}</span>` : off ? 'Jeszcze nie włączone na serwerze' : desc;
        return `<div class="ag-row"><div class="ag-row-t"><b>${title}</b><small>${sub}</small></div>${btn}</div><div class="ag-connform" data-form="${id}" hidden></div>`;
    }
    // Haiku – oszczędnie, Sonnet – mądrzej (więcej limitu); zmiana = ponowne połączenie z innym modelem
    function claudeModel() {
        const c = (state.connections || {}).claude || {};
        if (!c.connected) return '';
        const cur = /sonnet/i.test(c.info || '') ? 'sonnet' : 'haiku';
        return `<div class="ag-row"><div class="ag-row-t"><b>Model</b><small>${cur === 'sonnet' ? 'Sonnet: mądrzejsze odpowiedzi, zużywa więcej limitu' : 'Haiku: szybki i oszczędny'}</small></div>
            <div class="ag-seg">${[['haiku', 'Haiku'], ['sonnet', 'Sonnet']].map(([v, l]) => `<button data-cmodel="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    }
    const group = (title, rows, note = '') => `<section class="ag-sec"><h3>${title}</h3><div class="ag-group">${rows}</div>${note ? `<p class="ag-foot">${note}</p>` : ''}</section>`;
    // Bot Discord agenta: stan, dodanie bota, kto może pisać, wiadomości od osób bez dostępu (bot im nie odpowiada)
    async function discordState(d) {
        const box = el && el.querySelector('#agDc');
        if (!box) return;
        if (!d) { try { d = await call('api/discord'); } catch { return; } }
        if (!d || !d.configured) return;
        box.hidden = false;
        const name = esc(d.name || 'Pitaya Agent');
        const allowed = d.allowed || [], inbox = (d.inbox || []).slice().reverse();
        const head = d.ready
            ? `<div class="ag-row-t"><b>Bot ${name} gotowy</b><small>Pisz do niego prywatnie na Discordzie — odpowiem tam, a rozmowa zapisze się tutaj.</small></div>
               <div class="ag-chips quiet"><button data-test="discord">Wyślij próbną wiadomość</button></div>`
            : `<div class="ag-row-t"><b>Dodaj bota ${name}</b><small>Discord pozwala botowi pisać prywatnie dopiero, gdy dodasz go do swojego konta albo na swój serwer. Potem napisz do niego albo wyślij próbną wiadomość.</small></div>
               <div class="ag-chips quiet"><button data-dcinvite="${esc(d.inviteUser || '')}">Dodaj do konta</button><button data-dcinvite="${esc(d.inviteServer || '')}">Dodaj na serwer</button><button data-test="discord">Wyślij próbną</button></div>`;
        const who = allowed.length
            ? `<div class="ag-row-t"><b>Mogą też pisać</b><small>Mają osobną rozmowę — bez twojego kalendarza, poczty, Notion i projektów.</small></div>
               <div class="ag-dc-list">${allowed.map((x) => `<div class="ag-dc-item"><span>${esc(x.name || x.id)}</span><button class="ag-link" data-dcremove="${esc(x.id)}">Zabierz dostęp</button></div>`).join('')}</div>`
            : `<div class="ag-row-t"><small>Tylko ty możesz rozmawiać z agentem. Gdy ktoś inny napisze do bota, bot nie odpowie, a wiadomość pojawi się tutaj — możesz wtedy dać tej osobie dostęp.</small></div>`;
        const byPerson = {};
        inbox.forEach((m) => { (byPerson[m.id] = byPerson[m.id] || { name: m.name, msgs: [] }).msgs.push(m); });
        const inb = Object.keys(byPerson).length
            ? `<div class="ag-row-t"><b>Pisali do bota (bez dostępu)</b><small>Bot im nie odpowiedział.</small></div>
               <div class="ag-dc-list">${Object.entries(byPerson).map(([id, p]) => `<div class="ag-dc-item col"><b>${esc(p.name || id)}</b>
                   ${p.msgs.slice(0, 3).map((m) => `<small>„${esc(m.text)}”</small>`).join('')}
                   <div class="ag-chips quiet"><button data-dcallow="${esc(id)}" data-dcname="${esc(p.name || '')}">Daj dostęp</button><button data-dcdismiss="${esc(id)}">Usuń</button></div></div>`).join('')}</div>`
            : '';
        box.innerHTML = head + who + inb;
    }
    async function discordAccess(body) {
        try { const r = await call('api/discord', body); const d = await call('api/discord'); discordState(d); return r; } catch (e) { api.toast(e.message, 'err'); }
    }
    function renderSettings() {
        const page = el && el.querySelector('.ag-page');
        if (!page || !state) return;
        const p = state.profile || {}, s = state.settings || {}, n = s.notify || {};
        const b = state.brain || {};
        const type = p.avatarType || 'visi';
        page.innerHTML = `<div class="ag-set">
        <section class="ag-look">
            <div class="ag-stage">
                <button class="ag-look-face" data-act="avatar" aria-label="${useFace() ? 'Pomachaj' : 'Zmień zdjęcie'}">${avatar(176, 'bust')}</button>
                <div class="ag-stage-t"><b>${esc(agentName())}</b><small>${type === 'visi' ? `${esc(p.head && p.body ? 'Własna postać' : figName(p.figure))} · stuknij, a pomacha` : type === 'photo' ? 'Twoje zdjęcie' : 'Pierwsza litera imienia'}</small></div>
                ${type === 'visi' ? `<div class="ag-moods">${MOODS.map(([f, l]) => `<button data-try="${f}">${l}</button>`).join('')}</div>` : ''}
            </div>
            <div class="ag-seg">${[['visi', 'Postać'], ['photo', 'Zdjęcie'], ['letter', 'Litera']].map(([v, l]) => `<button data-avtype="${v}" class="${type === v ? 'on' : ''}" ${v === 'visi' && !face.available() ? 'disabled' : ''}>${l}</button>`).join('')}</div>
            ${type === 'visi' ? `<div class="ag-figs" role="listbox" aria-label="Postać agenta">${FIGURES.map(([v, l]) => { const on = !(p.head && p.body) && (p.figure || 'visitor') === v; return `<button role="option" aria-selected="${on}" data-figure="${v}" class="ag-fig ${on ? 'on' : ''}"><span class="ag-fig-img" data-thumb='${esc(JSON.stringify({ figure: v }))}'></span><span class="ag-fig-n">${l}</span></button>`; }).join('')}</div>` : ''}
            ${type === 'photo' ? `<div class="ag-chips quiet"><button data-act="avatar-pick">Wybierz zdjęcie</button>${p.avatar ? '<button data-act="avatar-del">Usuń zdjęcie</button>' : ''}</div>` : ''}
            <div class="ag-colorrow"><span>Kolor</span><div class="ag-colors">${COLORS.map((c) => `<button data-color="${c}" class="${c.toLowerCase() === String(p.color || '').toLowerCase() ? 'on' : ''}" style="--c:${c}" aria-label="Kolor ${c}"></button>`).join('')}</div></div>
            <input type="file" accept="image/*" id="agFile" hidden>
        </section>
        ${type === 'visi' ? customize(p) : ''}
        ${group('Profil', `
            <label class="ag-row ag-in"><span>Imię agenta</span><input id="agName" maxlength="30" value="${esc(p.name || '')}" placeholder="Pitaya"></label>
            <label class="ag-row ag-in"><span>Jak zwracać się do ciebie</span><input id="agOwner" maxlength="40" value="${esc(p.ownerName || '')}" placeholder="np. Adam"></label>
            <label class="ag-row ag-in col"><span>Charakter i styl</span><textarea id="agPers" maxlength="800" rows="3" placeholder="np. Mów krótko i z humorem. Rano motywuj, wieczorem bądź spokojny.">${esc(p.personality || '')}</textarea></label>
            <div class="ag-row end"><button class="ag-btn sm" data-act="profile">Zapisz profil</button></div>`)}
        ${group('Mózg', `${[['local', 'Tylko serwer', `Model ${b.ollamaModel || 'lokalny'} na twoim serwerze — za darmo, prywatnie, nic nie wychodzi na zewnątrz`], ['cloud', 'Claude', 'Twoje konto Claude przez Claude Code na serwerze, bez kluczy API. Gdy skończy się limit, odpowiadam modelem z serwera']]
            .map(([v, l, h]) => `<label class="ag-row ag-radio"><div class="ag-row-t"><b>${l}</b><small>${h}</small></div><input type="radio" name="agBrain" value="${v}" ${brainMode(s) === v ? 'checked' : ''}><i></i></label>`).join('')}
            ${brainMode(s) === 'cloud' ? `${connRow('claude', 'Claude', 'Konto Claude przez Claude Code na serwerze')}
                ${claudeModel()}
                ${['codex', 'geminicli'].filter((k) => (state.connections || {})[k] && state.connections[k].connected).map((k) => connRow(k, PROVIDERS[k] + ' (zapas)', '')).join('')}
                ${['groq', 'cerebras', 'openrouter', 'gemini'].filter((k) => (state.connections || {})[k] && state.connections[k].connected).map((k) => connRow(k, PROVIDERS[k] + ' (klucz API)', '')).join('')}` : ''}`,
            brainMode(s) === 'cloud' ? 'Liczy się do limitu twojego konta Claude. Typowe polecenia (przypomnienia, plan dnia, maile, pogoda, muzyka) rozpoznaję sama, bez AI.'
                : 'Typowe polecenia (przypomnienia, „zapamiętaj”, plan dnia, maile, muzyka, projekty) rozpoznaję sama — odpowiadam od razu, bez modelu.')}
        ${group('Połączenia', `${connRow('google', 'Google', 'Kalendarze i Gmail jednym logowaniem')}
            ${connRow('imap', 'Poczta', 'Własna skrzynka przez IMAP, np. mail.pitayas.eu')}
            ${connRow('notion', 'Notion', 'Klucz integracji z notion.so/profile/integrations')}
            ${connRow('spotify', 'Spotify', 'Co gra i sterowanie (wymaga Premium)')}
            ${state.connections.google && state.connections.google.connected ? '<div class="ag-row"><button class="ag-link" data-act="calendars">Wybierz widoczne kalendarze</button></div><div id="agCals"></div>' : ''}`)}
        ${group('Powiadomienia', `${toggle('app', n.app !== false, 'W aplikacji Pitayas', 'Powiadomienia na telefonie (Android ok. co 15 min, iPhone gdy system pozwoli)')}
            ${toggle('discord', !!n.discord, 'Na Discordzie', 'Od razu, prywatna wiadomość od bota Pitaya Agent. Możesz też do niego pisać — rozmowa zapisuje się tutaj')}
            <div class="ag-row col" id="agDc" hidden></div>
            <div class="ag-row ag-tg2">${toggle('morningOn', !!n.morning, 'Poranny plan dnia', '')}<input type="time" id="agMorning" value="${esc(n.morning || '07:30')}"></div>
            <div class="ag-row ag-tg2">${toggle('eveningOn', !!n.evening, 'Wieczorne podsumowanie', '')}<input type="time" id="agEvening" value="${esc(n.evening || '21:00')}"></div>
            <label class="ag-row"><div class="ag-row-t"><b>Przed wydarzeniem</b></div><select id="agEvMin">${[0, 5, 10, 15, 30, 60].map((m) => `<option value="${m}" ${Number(n.eventMinutes) === m ? 'selected' : ''}>${m ? `${m} min` : 'nie przypominaj'}</option>`).join('')}</select></label>
            ${toggle('mail', n.mail !== false, 'Nowe ważne maile', '')}
            ${toggle('narrate', n.narrate !== false, 'Podsumowania pisane przez AI', 'Brief i wiadomości „sam z siebie” jako krótkie podsumowanie (Claude, ChatGPT albo Gemini). Wyłączone: same fakty w punktach')}
            ${toggle('proactive', n.proactive !== false, 'Odzywaj się sam', 'O wybranych godzinach przeglądam kalendarz, maile i pamięć — piszę tylko, gdy jest coś ważnego')}
            ${n.proactive !== false ? `<div class="ag-row col"><div class="ag-hours">${[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22].map((h) => `<button data-hour="${h}" class="${(n.proactiveHours || []).includes(h) ? 'on' : ''}">${h}</button>`).join('')}</div></div>` : ''}
            <div class="ag-row"><div class="ag-chips quiet"><button data-test="notify">Wyślij próbne</button><button data-test="morning">Plan dnia teraz</button><button data-test="checkin">Sprawdź teraz</button></div></div>`)}
        ${group('Claude Code', [['off', 'Nie zlecaj zadań', 'Tylko podgląd projektów i sesji'], ['read', 'Tylko analiza', 'Bez zmian w plikach'], ['edit', 'Może zmieniać pliki', 'Zawsze po twojej zgodzie']]
            .map(([v, l, h]) => `<label class="ag-row ag-radio"><div class="ag-row-t"><b>${l}</b><small>${h}</small></div><input type="radio" name="agClaude" value="${v}" ${s.claude === v ? 'checked' : ''}><i></i></label>`).join(''),
            'Zlecone zadanie uruchamia Claude Code na serwerze i zużywa limit konta Claude.')}
        ${group('Pamięć', `<div id="agMem">${memories ? memList() : '<div class="ag-row"><small class="ag-quiet">Wczytuję…</small></div>'}</div>
            <div class="ag-row ag-add"><input id="agMemNew" maxlength="500" placeholder="Dodaj fakt, np. trening mam we wtorki o 18"><button class="ag-icbtn" data-act="mem-add" aria-label="Dodaj">${ic('plus')}</button></div>`,
            'To, co pamiętam zawsze. Dopisuję tu sam, gdy powiesz coś ważnego.')}
        ${group('Inne', `<label class="ag-row ag-in"><span>Strefa czasowa</span><input id="agTz" value="${esc(s.tz || 'Europe/Warsaw')}"></label>
            ${WEB ? '' : `<label class="ag-row ag-in"><span>Serwer agenta</span><input id="agServer" value="${esc(server())}"></label>`}
            <div class="ag-row end"><button class="ag-btn sm ghost" data-act="save-other">Zapisz</button></div>
            <div class="ag-row"><button class="ag-link danger" data-act="clear">Wyczyść rozmowę</button></div>
            ${WEB ? '<div class="ag-row"><button class="ag-link" data-act="logout">Wyloguj się</button></div>' : ''}`, `Serwer agenta ${esc(state.version || '?')}`)}
        </div>`;
        if (!memories) call('api/memories').then((d) => { memories = d.items || []; const m = el && el.querySelector('#agMem'); if (m) m.innerHTML = memList(); }).catch(() => {});
        page.querySelectorAll('[data-n]:not([data-n="visiTint"]), #agMorning, #agEvening, #agEvMin').forEach((i) => { i.onchange = saveNotify; });
        discordState();
        page.querySelectorAll('input[name=agClaude]').forEach((i) => { i.onchange = () => saveSettings({ claude: i.value }); });
        page.querySelectorAll('input[name=agBrain]').forEach((i) => { i.onchange = () => saveSettings({ brain: i.value }).then(() => renderSettings()); });
        page.querySelectorAll('[data-prof]').forEach((i) => { i.onchange = () => saveProfile({ [i.dataset.prof]: i.type === 'checkbox' ? i.checked : i.type === 'range' ? Number(i.value) / (i.dataset.scale ? Number(i.dataset.scale) : 1) : i.value }); });
        const sp = page.querySelector('[data-prof="spikiness"]'); if (sp) sp.oninput = () => face.spikes(Number(sp.value) / 100);
        const more = page.querySelector('.ag-more'); if (more) { more.addEventListener('toggle', () => { moreOpen = more.open; if (more.open) fillThumbs(more); }); if (more.open) setTimeout(() => fillThumbs(more), 300); }
        page.querySelector('#agFile').onchange = pickAvatar;
        fillThumbs(page.querySelector('.ag-figs') || page);
        const mn = page.querySelector('#agMemNew'); if (mn) mn.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addMemory(); } };
        face.scan(el);
    }
    const brainMode = (s) => ((s || {}).brain === 'cloud' || (s || {}).brain === 'gemini' ? 'cloud' : 'local');
    const PROVIDERS = { claude: 'Claude', codex: 'ChatGPT', geminicli: 'Gemini', groq: 'Groq', cerebras: 'Cerebras', openrouter: 'OpenRouter', gemini: 'Gemini', ollama: 'serwer' };
    const figName = (f) => (FIGURES.find((x) => x[0] === f) || FIGURES[0])[1];
    const HEADS = [['small', 'Mała'], ['capsule', 'Kapsuła'], ['big', 'Duża'], ['block', 'Klocek'], ['pebble', 'Kamyk'], ['drop', 'Kropla'], ['dome', 'Kopuła'], ['loaf', 'Bochenek']];
    const BODIES = [['mountain', 'Góra'], ['column', 'Kolumna'], ['square', 'Kanciaste'], ['longneck', 'Długa szyja'], ['slight', 'Smukłe'], ['shrug', 'Barczyste'], ['taper', 'Stożek']];
    const MOOD_NAMES = { calm: 'Spokój', warm: 'Ciepło', curious: 'Ciekawość', unsure: 'Niepewność', delighted: 'Radość', startled: 'Zaskoczenie', angry: 'Złość', deflated: 'Smutek', docile: 'Łagodność', disdainful: 'Wyniosłość', neutral: 'Bez emocji' };
    // Dostosuj postać: własna głowa i ciało (56 połączeń), kolce, odcień, nastrój spoczynkowy, zachowanie
    function customize(p) {
        const [h0, b0] = FIG_PARTS[p.figure] || FIG_PARTS.visitor;
        const head = p.head || h0, body = p.body || b0;
        const strip = (list, kind) => `<div class="ag-figs sm">${list.map(([v, l]) => { const on = (kind === 'head' ? head : body) === v;
            const o = kind === 'head' ? { head: v, body } : { head, body: v };
            return `<button class="ag-fig ${on ? 'on' : ''}" data-part="${kind}" data-v="${v}"><span class="ag-fig-img" data-thumb='${esc(JSON.stringify(o))}'></span><span class="ag-fig-n">${l}</span></button>`; }).join('')}</div>`;
        return `<details class="ag-more"${moreOpen ? ' open' : ''}><summary>${ic('spark')}<span>Dostosuj postać</span><small>głowa, ciało, kolce, barwy, nastrój</small></summary>
            <div class="ag-more-in">
            <h4>Głowa</h4>${strip(HEADS, 'head')}
            <h4>Ciało</h4>${strip(BODIES, 'body')}
            <div class="ag-group">
                <label class="ag-row ag-range"><div class="ag-row-t"><b>Kolce</b><small>Od gładkiej do najeżonej</small></div><input type="range" min="0" max="100" step="5" value="${Math.round((typeof p.spikiness === 'number' ? p.spikiness : 0.3) * 100)}" data-prof="spikiness" data-scale="100"></label>
                <label class="ag-row ag-range"><div class="ag-row-t"><b>Odcień</b><small>Obrót wszystkich barw</small></div><input type="range" min="-180" max="180" step="10" value="${Number(p.hue) || 0}" data-prof="hue"></label>
                ${toggleP('visiTint', !!p.visiTint, 'Barwy w kolorze agenta', 'Przybiera kolor wybrany wyżej')}
                <label class="ag-row"><div class="ag-row-t"><b>Nastrój na co dzień</b><small>Do niego wraca po każdej emocji</small></div><select data-prof="restingMood">${FEELINGS.map((f) => `<option value="${f}" ${(p.restingMood || 'calm') === f ? 'selected' : ''}>${MOOD_NAMES[f]}</option>`).join('')}</select></label>
                ${toggleP('followPointer', p.followPointer !== false, 'Patrzy na palec i kursor', '')}
                ${toggleP('ballWhileWorking', p.ballWhileWorking !== false, 'Zwija się w kulę przy pracy', 'Gdy sprawdza kalendarz, maile i inne')}
                ${p.head && p.body ? '<div class="ag-row"><button class="ag-link" data-act="figure-reset">Wróć do gotowej postaci</button></div>' : ''}
            </div></div></details>`;
    }
    const toggleP = (name, on, label, hint) => `<label class="ag-row ag-tg"><div class="ag-row-t"><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div><input type="checkbox" data-prof="${name}" ${on ? 'checked' : ''}><i></i></label>`;
    let moreOpen = false;
    const MOODS = [['delighted', 'Radość'], ['curious', 'Ciekawość'], ['warm', 'Ciepło'], ['unsure', 'Niepewność'], ['deflated', 'Smutek']];
    // Galeria postaci: miniatury dochodzą po kolei (pierwsza – wybrana)
    async function fillThumbs(root) {
        if (!root) return;
        const o = face.options();
        const look = { restingMood: 'warm', spikiness: o.spikiness, ...(o.colours ? { colours: o.colours } : {}) };
        const slots = [...root.querySelectorAll('[data-thumb]')].filter((x) => !x.firstChild).sort((a, b) => (b.closest('.on') ? 1 : 0) - (a.closest('.on') ? 1 : 0));
        for (const slot of slots) {
            let part = {};
            try { part = JSON.parse(slot.dataset.thumb); } catch {}
            const url = await face.thumb({ ...part, ...look });
            if (!document.contains(slot)) return;
            if (url) slot.innerHTML = `<img src="${url}" alt="">`;
            else slot.classList.add('none');
        }
    }
    const memList = () => (memories.length ? memories.map((m) => `<div class="ag-row"><div class="ag-row-t"><span>${esc(m.text)}</span></div><button class="ag-icbtn sm" data-mem="${m.id}" aria-label="Usuń">${ic('x')}</button></div>`).join('')
        : '<div class="ag-row"><small class="ag-quiet">Na razie pusto.</small></div>');

    async function saveSettings(body, quiet) {
        try { state = await call('api/settings', body); cache.state = state; saveCache(); if (!quiet) api.toast('Zapisano'); } catch (e) { api.toast(e.message, 'err'); }
    }
    function saveNotify() {
        const q = (s) => el.querySelector(s);
        const on = (n) => q(`[data-n="${n}"]`).checked;
        const was = ((state.settings || {}).notify || {}).proactive !== false;
        saveSettings({ notify: {
            app: on('app'), discord: on('discord'), mail: on('mail'), proactive: on('proactive'), narrate: on('narrate'),
            morning: on('morningOn') ? (q('#agMorning').value || '07:30') : null,
            evening: on('eveningOn') ? (q('#agEvening').value || '21:00') : null,
            eventMinutes: Number(q('#agEvMin').value),
        } }).then(() => { if (was !== on('proactive')) renderSettings(); });
    }
    async function saveProfile(extra) {
        const q = (s) => el.querySelector(s);
        const body = extra || { name: q('#agName').value, ownerName: q('#agOwner').value, personality: q('#agPers').value };
        try {
            const d = await call('api/profile', body);
            state.profile = d.profile; cache.state = state; saveCache();
            if (!extra) api.toast('Zapisano');
            const sc = scroller(), top = sc ? sc.scrollTop : 0;
            render();
            face.refresh();
            const sc2 = scroller(); if (sc2) sc2.scrollTop = top;   // zostajemy w tym samym miejscu ustawień
        } catch (e) { api.toast(e.message, 'err'); }
    }
    async function addMemory() {
        const i = el.querySelector('#agMemNew');
        if (!i || !i.value.trim()) return;
        try { memories = (await call('api/memories', { text: i.value })).items; i.value = ''; el.querySelector('#agMem').innerHTML = memList(); } catch (e) { api.toast(e.message, 'err'); }
    }
    // Zdjęcie awatara: kwadrat 256×256 JPEG z wycięciem ze środka
    function pickAvatar(ev) {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas'); c.width = c.height = 256;
            const s = Math.min(img.width, img.height);
            c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
            URL.revokeObjectURL(img.src);
            saveProfile({ avatar: c.toDataURL('image/jpeg', 0.86), avatarType: 'photo' });
        };
        img.onerror = () => api.toast('Nie udało się wczytać obrazka', 'err');
        img.src = URL.createObjectURL(f);
    }

    function connForm(id) {
        const f = el.querySelector(`[data-form="${id}"]`);
        if (!f) return;
        if (!f.hidden) { f.hidden = true; return; }
        f.hidden = false;
        if (['gemini', 'groq', 'cerebras', 'openrouter'].includes(id)) f.innerHTML = `<input id="cf1" placeholder="Klucz API ${PROVIDERS[id]}" autocomplete="off"><button class="ag-btn sm" data-save="${id}">Zapisz</button>`;
        if (id === 'notion') f.innerHTML = `<input id="cf1" placeholder="Klucz integracji (ntn_…)" autocomplete="off"><button class="ag-btn sm" data-save="notion">Zapisz</button>
            <small>W Notion na stronie, którą mam widzieć: ••• → Połączenia → wybierz swoją integrację.</small>`;
        if (id === 'imap') f.innerHTML = `<input id="cf1" placeholder="Serwer" value="mail.pitayas.eu"><input id="cf2" placeholder="Port" value="993" inputmode="numeric">
            <input id="cf3" placeholder="Login (adres e-mail)" autocomplete="off"><input id="cf4" type="password" placeholder="Hasło" autocomplete="off"><button class="ag-btn sm" data-save="imap">Połącz</button>`;
        const first = f.querySelector('input'); if (first && !first.value) first.focus();
    }
    async function connect(id) {
        if (['claude', 'codex', 'geminicli'].includes(id) || id.startsWith('claude:')) {
            const model = id.startsWith('claude:') ? id.slice(7) : undefined;
            if (model) id = 'claude';
            const f = el.querySelector(`[data-form="${id}"]`);
            if (f) { f.hidden = false; f.innerHTML = '<small>Sprawdzam logowanie…</small>'; }
            try {
                const d = await call(`api/connect/${id}`, model ? { model } : {}, 60000);
                if (d.login && f) {
                    f.innerHTML = `<small>${esc(d.login.info)}</small><a class="ag-link strong" data-ext href="${esc(d.login.url)}" target="_blank" rel="noopener">${esc(d.login.url)}</a>
                        <b class="ag-code">${esc(d.login.code)}</b><button class="ag-btn sm" data-conn="${id}">Gotowe</button>`;
                    return;
                }
                if (f) f.hidden = true;
                api.toast(model ? `Claude ${model === 'sonnet' ? 'Sonnet' : 'Haiku'}` : `${PROVIDERS[id]} połączony`); await loadState();
            } catch (e) { if (f) { f.innerHTML = `<small>${esc(e.message)}</small>`; } else api.toast(e.message, 'err'); }
            return;
        }
        if (id === 'google' || id === 'spotify') {
            try { const d = await call(`api/connect/${id}`, {}); openExternal(d.url); api.toast('Zaloguj się w nowym oknie, potem wróć tutaj'); } catch (e) { api.toast(e.message, 'err'); }
            return;
        }
        connForm(id);
    }
    async function saveConn(id) {
        const v = (s) => { const i = el.querySelector(s); return i ? i.value.trim() : ''; };
        const body = id === 'imap' ? { host: v('#cf1'), port: Number(v('#cf2')) || 993, user: v('#cf3'), pass: el.querySelector('#cf4').value }
            : ['gemini', 'groq', 'cerebras', 'openrouter'].includes(id) ? { key: v('#cf1') } : { token: v('#cf1') };
        try { await call(`api/connect/${id}`, body, 40000); api.toast('Połączono'); await loadState(); } catch (e) { api.toast(e.message, 'err'); }
    }

    // ───── Kliknięcia ─────
    async function onClick(ev) {
        const t = ev.target.closest('button, a[data-ext]');
        if (!t || !el.contains(t)) return;
        if (t.matches('a[data-ext]')) { ev.preventDefault(); openExternal(t.getAttribute('href')); return; }
        const d = t.dataset;
        if (d.tab) { if (d.tab === tab && tab !== 'today') return; tab = d.tab; if (tab === 'today') today = null; render(); if (tab === 'chat') loadMessages(); else { const sc = scroller(); if (sc) sc.scrollTop = 0; } return; }
        if (d.sugg) { const ta = el.querySelector('.ag-compose textarea'); if (/…$/.test(d.sugg)) { ta.value = d.sugg.replace(/…$/, ' '); draft = ta.value; ta.focus(); face.set('listening'); } else send(d.sugg); return; }
        if (d.color) return saveProfile({ color: d.color });
        if (d.avtype) { if (d.avtype === 'photo' && !((state.profile || {}).avatar)) el.querySelector('#agFile').click(); return saveProfile({ avatarType: d.avtype }); }
        if (d.figure) {
            el.querySelectorAll('.ag-figs:not(.sm) .ag-fig').forEach((b) => { const on = b.dataset.figure === d.figure; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
            await saveProfile({ figure: d.figure });
            setTimeout(() => face.say('', 'delighted'), 250);
            return;
        }
        if (d.try) { face.say('', d.try); return; }
        if (d.part) {
            const p = state.profile || {};
            const [h0, b0] = FIG_PARTS[p.figure] || FIG_PARTS.visitor;
            const head = d.part === 'head' ? d.v : (p.head || h0), body = d.part === 'body' ? d.v : (p.body || b0);
            moreOpen = true;
            return saveProfile({ head, body }).then(() => setTimeout(() => face.say('', 'delighted'), 250));
        }
        if (d.appr) {
            el.querySelectorAll(`[data-appr="${d.appr}"]`).forEach((x) => { x.disabled = true; });
            face.set('working');
            try { await call('api/approve', { id: Number(d.appr), ok: d.ok === '1' }, 60000); face.feel(d.ok === '1' ? 'delighted' : 'calm', { hold: 3 }); } catch (e) { api.toast(e.message, 'err'); face.feel('deflated', { hold: 4 }); }
            face.set('idle');
            await loadMessages(true);
            return renderChat();
        }
        if (d.hour) {
            const cur = new Set(((state.settings || {}).notify || {}).proactiveHours || []);
            const h = Number(d.hour);
            if (cur.has(h)) cur.delete(h); else cur.add(h);
            t.classList.toggle('on', cur.has(h));
            return saveSettings({ notify: { proactiveHours: [...cur] } }, true);
        }
        if (d.conn) return connect(d.conn);
        if (d.cmodel) { if (t.classList.contains('on')) return; return connect('claude:' + d.cmodel); }
        if (d.save) return saveConn(d.save);
        if (d.disc) {
            if (!(await window.pitayasConfirm('Rozłączyć tę usługę? Agent straci do niej dostęp.', 'Rozłącz', true))) return;
            try { await call(`api/disconnect/${d.disc}`, {}); await loadState(); } catch (e) { api.toast(e.message, 'err'); }
            return;
        }
        if (d.dcinvite) { openExternal(d.dcinvite); return; }
        if (d.dcallow) { await discordAccess({ allow: { id: d.dcallow, name: d.dcname || '' } }); api.toast('Ta osoba może teraz pisać do bota'); return; }
        if (d.dcremove) { if (!(await window.pitayasConfirm('Zabrać tej osobie dostęp do bota?', 'Zabierz', true))) return; await discordAccess({ remove: d.dcremove }); return; }
        if (d.dcdismiss) { await discordAccess({ dismiss: d.dcdismiss }); return; }
        if (d.test === 'discord') { try { await call('api/test', { what: 'discord' }, 30000); api.toast('Wysłano na Discorda'); discordState(); } catch (e) { api.toast(e.message, 'err'); } return; }
        if (d.test) {
            t.disabled = true;
            try { await call('api/test', { what: d.test }, 120000); api.toast(d.test === 'notify' ? 'Wysłano — sprawdź powiadomienia' : d.test === 'checkin' ? 'Sprawdzone — jeśli było coś ważnego, jest w rozmowie' : 'Plan dnia jest w rozmowie'); loadMessages(); } catch (e) { api.toast(e.message, 'err'); }
            t.disabled = false;
            return;
        }
        if (d.rem) { try { await call('api/reminders/delete', { id: Number(d.rem) }); today = null; renderToday(); } catch (e) { api.toast(e.message, 'err'); } return; }
        if (d.mem) { try { memories = (await call('api/memories/delete', { id: Number(d.mem) })).items; el.querySelector('#agMem').innerHTML = memList(); } catch (e) { api.toast(e.message, 'err'); } return; }
        if (d.cal) {
            const hidden = new Set((state.settings && state.settings.hiddenCalendars) || []);
            if (hidden.has(d.cal)) hidden.delete(d.cal); else hidden.add(d.cal);
            await saveSettings({ hiddenCalendars: [...hidden] }, true);
            calendars = (calendars || []).map((c) => ({ ...c, hidden: hidden.has(c.id) }));
            el.querySelector('#agCals').innerHTML = calList();
            return;
        }
        switch (d.act) {
            case 'login': return api.openLogin();
            case 'logout': return api.logout && api.logout();
            case 'retry': return loadState();
            case 'send': return send();
            case 'today': today = null; return renderToday();
            case 'profile': return saveProfile();
            case 'avatar':
                if (useFace()) { face.feel('delighted', { hold: 2 }); face.set('speaking'); setTimeout(() => face.set('idle'), 1500); return; }
                return el.querySelector('#agFile').click();
            case 'avatar-pick': return el.querySelector('#agFile').click();
            case 'avatar-del': return saveProfile({ avatar: '', avatarType: 'letter' });
            case 'figure-reset': moreOpen = true; return saveProfile({ head: '', body: '' });
            case 'mem-add': return addMemory();
            case 'calendars': {
                const box = el.querySelector('#agCals');
                box.innerHTML = '<div class="ag-row"><small class="ag-quiet">Wczytuję…</small></div>';
                try { calendars = (await call('api/calendars')).items || []; box.innerHTML = calList(); } catch (e) { box.innerHTML = `<div class="ag-row"><small class="ag-quiet err">${esc(e.message)}</small></div>`; }
                return;
            }
            case 'save-other': {
                const si = el.querySelector('#agServer');
                const srv = si ? si.value.trim() : '';
                if (srv && srv !== server()) { localStorage.setItem(SERVER_KEY, srv); state = null; messages = []; render(); return init(); }
                return saveSettings({ tz: el.querySelector('#agTz').value.trim() });
            }
            case 'clear':
                if (!(await window.pitayasConfirm('Wyczyścić całą rozmowę? Pamięć i ustawienia zostają.', 'Wyczyść', true))) return;
                try { await call('api/chat/clear', {}); messages = []; cache.messages = []; saveCache(); api.toast('Wyczyszczono'); } catch (e) { api.toast(e.message, 'err'); }
                return;
            default:
        }
    }
    const calList = () => (calendars || []).map((c) => `<label class="ag-row ag-tg"><div class="ag-row-t"><b><i class="ag-cal" style="background:${esc(c.color || '#888')}"></i>${esc(c.name)}</b>${c.primary ? '<small>główny</small>' : ''}</div>
        <input type="checkbox" ${c.hidden ? '' : 'checked'} data-calbox="${esc(c.id)}"><i></i></label>`).join('');
    function onChange(ev) {
        const box = ev.target.closest('[data-calbox]');
        if (!box) return;
        const hidden = new Set((state.settings && state.settings.hiddenCalendars) || []);
        if (box.checked) hidden.delete(box.dataset.calbox); else hidden.add(box.dataset.calbox);
        saveSettings({ hiddenCalendars: [...hidden] }, true);
    }

    async function init() {
        await loadState();
        if (state) await loadMessages(true);
    }

    Pitayas.register({
        id: 'agent',
        mount(body, moduleApi, barSlot) {
            api = moduleApi;
            el = body;
            el.classList.add('ag-mod');
            el.addEventListener('click', onClick);
            el.addEventListener('change', onChange);
            if (barSlot) {
                barSlot.innerHTML = `<button class="bar-btn" data-glass="arrow.clockwise" title="Odśwież"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></button>`;
                barSlot.firstElementChild.onclick = () => { if (tab === 'today') { today = null; renderToday(); } loadState().then(() => loadMessages(true)); };
            }
            render();
            init().then(() => { if (state && state.busy) { sending = true; renderChat(); waitReply(); } });
            pollTimer = setInterval(() => { if (!sending && state && !document.hidden) loadMessages(); }, 20000);
        },
        resume() { if (el) { loadState(); loadMessages(); } },
        unmount() {
            clearInterval(pollTimer);
            clearInterval(waitTimer); waitTimer = null;
            face.destroy();
            if (el) { el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); }
            el = null;
        },
    });
})();
