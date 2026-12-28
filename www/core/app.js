// ═══════ PITAYAS MOBILE — RDZEŃ ═══════
// Rdzeń aplikacji na telefon: komputery, moduły (Deck, Cam…) i aktualizacje.
// Powłoka (www/index.html) ładuje pobraną wersję rdzenia albo wbudowaną. Rdzeń i moduły
// aktualizują się z kanału aktualizacji (folder updates/ w repozytorium) bez nowego APK/IPA.
(() => {
const CORE_VERSION = '4.3.25';   // numer wewnętrzny (porównania, foldery) — rośnie zawsze; 4.x bo starsze telefony mają 4.x
const CORE_LABEL = '0.6.16';     // wersja pokazywana użytkownikowi (od teraz schemat 0.4.x)
const DEFAULT_SOURCE = 'https://raw.githubusercontent.com/Pitayas-Team/Pitayas-Mobile/main/updates/';
const DEFAULT_ACCOUNTS = 'https://admin.pitayas.eu/';

const $ = (id) => document.getElementById(id);
// Ostatnie błędy JS — widać je w Ustawieniach → Diagnostyka (łatwiej pomóc na odległość)
const jsErrors = [];
window.addEventListener('error', (e) => {
    jsErrors.unshift(`${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno})`);
    jsErrors.length = Math.min(jsErrors.length, 8);
    // Błąd widać od razu na ekranie głównym — zrzut ekranu wystarczy do naprawy
    const h = document.getElementById('homeHint');
    if (h) { h.textContent = `Błąd: ${jsErrors[0]}`; h.style.color = '#ff6b7f'; }
});
window.addEventListener('unhandledrejection', (e) => { jsErrors.unshift(`Promise: ${(e.reason && e.reason.message) || e.reason}`); jsErrors.length = Math.min(jsErrors.length, 8); });
const Plugins = (window.Capacitor && window.Capacitor.Plugins) || {};
const NATIVE = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const FS = NATIVE ? Plugins.Filesystem : null;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const ls = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
};

// „0.2.10” > „0.2.9”; dopisek „-beta” nie liczy się do porównania
function vcmp(a, b) {
    const pa = String(a || '0').split('-')[0].split('.').map(Number);
    const pb = String(b || '0').split('-')[0].split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d) return d > 0 ? 1 : -1;
    }
    return 0;
}

function toast(text, tone) {
    const t = $('toast');
    t.textContent = text;
    t.className = `toast show ${tone || ''}`;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.className = 'toast'), 2800);
}

// ─── Wygląd ───
document.body.insertAdjacentHTML('beforeend', `
  <div class="ptr" id="ptr" data-core-ui><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></div>
  <section class="view" id="home" data-core-ui>
    <header class="head">
      <img src="icons/pitayas.png" alt="" class="head-logo">
      <div class="head-title"><h1><span id="headTitle">Pitayas</span></h1></div>
      <button class="bar-btn" id="setBtn" title="Ustawienia"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>
    </header>

    <div class="banner" id="banner" hidden></div>

    <div class="tab" id="tabHome">
    <h2 class="hello" id="hello"></h2>
    <div id="news"></div>
    <div class="set-label">Ulubione <button class="link" id="favEdit">Edytuj</button></div>
    <div class="favs" id="tiles"></div>
    <button class="pc" id="pcBtn"><span class="dot" id="pcDot"></span><b id="pcName">Dodaj komputer</b><small id="pcState"></small></button>
    <p class="hint" id="homeHint"></p>
    </div>

    <div class="tab" id="tabModules" hidden></div>
    <div class="tab" id="tabAccount" hidden></div>
  </section>

  <nav class="navbar" id="navbar" data-core-ui>
    <i class="nav-ind"></i>
    <button class="nav-btn on" data-nav="home" id="nav-home" data-glass="house.fill"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg><span>Start</span></button>
    <button class="nav-btn" data-nav="modules" id="nav-modules" data-glass="square.grid.2x2.fill"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg><span>Moduły</span></button>
    <button class="nav-btn" data-nav="account" id="nav-account" data-glass="person.fill"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span>Konto</span></button>
  </nav>

  <div class="sheet" id="sheet" hidden data-core-ui>
    <div class="sheet-card">
      <div class="sheet-head"><button class="bar-btn" id="sheetBackBtn" data-glass="chevron.left" title="Wstecz"><svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></button><b id="sheetTitle"></b></div>
      <div id="sheetBody" class="sheet-body"></div>
    </div>
  </div>

  <div class="toast" id="toast" data-core-ui></div>
`);

// ═══════ KOMPUTERY ═══════
const pcs = ls.get('pitayas-pcs', { list: [], current: null });
const savePcs = () => ls.set('pitayas-pcs', pcs);
const current = () => pcs.list.find((p) => p.id === pcs.current) || pcs.list[0] || null;
const hostOf = (pc) => (pc.host.includes(':') && !pc.host.startsWith('[') ? `[${pc.host}]` : pc.host);   // IPv6 w nawiasach
const cleanHost = (text) => text.trim().replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '');

// ═══════ MODUŁY ═══════
// installed: { id: { id, name, description, version, port, files, path | url } } — path w pamięci telefonu,
// url tylko w przeglądarce (podgląd na komputerze), gdzie nie ma systemu plików.
const installed = ls.get('pitayas-modules', {});
// Aplikacja „Pitayas Watch” (komputer / telewizor): to samo jądro, ale bez ekranu modułów — Watch jest wbudowany i jest całą aplikacją
const APP_MODE = window.PITAYAS_APP || '';
if (APP_MODE === 'watch') {
    for (const id of Object.keys(installed)) if (id !== 'watch') delete installed[id];
    if (!installed.watch || installed.watch.url) {
        installed.watch = { id: 'watch', name: 'Pitayas Watch', description: 'Filmy i seriale', version: '0.0.0', minCore: '0.1.0', files: ['module.js', 'module.css', 'icon.png'], url: 'modules/watch/' };
    }
}
const saveInstalled = () => ls.set('pitayas-modules', JSON.parse(JSON.stringify(installed, (k, v) => (k === 'base' ? undefined : v))));
// Telefon nie ma już modułu Watch (jest osobną aplikacją na komputer/telewizor): usuwamy go z listy, jeśli został po starszej wersji
if (APP_MODE !== 'watch' && installed.watch) { delete installed.watch; saveInstalled(); }
// Pitaya Cam zastąpił Mango Cam: znika z telefonów, na których został po starszej wersji
if (installed.cam) { const p = installed.cam.path; delete installed.cam; saveInstalled(); if (p) setTimeout(() => removeDir(p), 3000); }
const defs = {};          // kod modułów po załadowaniu: Pitayas.register({...})
const online = {};

function portOf(pc, id) {
    const m = installed[id];
    return (pc && pc.ports && parseInt(pc.ports[id], 10)) || (m && m.port && m.port.default) || 0;
}

function makeApi(id) {
    return {
        id,
        native: NATIVE,
        Plugins,
        toast,
        pc: () => current(),
        host: () => hostOf(current()),
        port: () => portOf(current(), id),
        url: (path = '/', proto = 'http') => `${proto}://${hostOf(current())}:${portOf(current(), id)}${path}`,
        probe,
        close: () => showHome(),
        switcher: () => openSwitcher(),   // lista aplikacji — przejście do innego modułu
        cloud: () => settings.cloudSync !== false,
        openLogin: () => openLogin(),
        openSettings: () => openSettings(),
        shellUpdate: () => shellUpdate(),
        installShell: () => { const sh = shellUpdate(); if (sh) installShell(sh, true); },
        account: () => (account.token ? { user: account.user, token: account.token, server: accountServer() } : null),
        // Dostęp do aplikacji z panelu kont: { name, testersOnly, access } albo null, gdy aplikacji nie ma w panelu
        access: (appId) => (access[appId] ? { ...access[appId] } : null),
    };
}
// Moduł, który działa też bez komputera (port w module.json z "optional": true)
const needsPc = (m) => Boolean(m && m.port && !m.port.optional);

async function moduleBase(m) {
    if (m.url) return m.url;
    const r = await FS.getUri({ directory: 'DATA', path: m.path });
    return window.Capacitor.convertFileSrc(r.uri) + '/';
}

function injectModule(m) {
    return moduleBase(m).then((base) => new Promise((resolve) => {
        document.querySelectorAll(`[data-module="${m.id}"]`).forEach((el) => el.remove());
        if (m.files.includes('module.css')) {
            const css = document.createElement('link');
            css.rel = 'stylesheet'; css.href = `${base}module.css?v=${m.version}`; css.dataset.module = m.id;
            document.head.appendChild(css);
        }
        const js = document.createElement('script');
        js.src = `${base}module.js?v=${m.version}`; js.dataset.module = m.id;
        js.onload = js.onerror = () => resolve();
        document.body.appendChild(js);
        m.base = base;
    })).catch(() => {});
}

window.pitayasConfirm = (...args) => askConfirm(...args);   // dla modułów
window.Pitayas = {
    coreVersion: CORE_VERSION,
    register(def) {
        if (!def || !installed[def.id]) return;
        defs[def.id] = def;
        renderTiles();
    },
};

// ═══════ CZY APLIKACJE NA KOMPUTERZE DZIAŁAJĄ ═══════
async function probe(url, json) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
        const r = await fetch(url, { signal: ctrl.signal, cache: 'no-store', mode: json ? 'cors' : 'no-cors' });
        return json ? await r.json() : true;   // no-cors: odpowiedź nieczytelna, ale serwer odpowiedział
    } catch { return null; }
    finally { clearTimeout(timer); }
}

async function refreshStatus() {
    const pc = current();
    if (!pc) return;
    const ids = Object.keys(defs).filter((id) => defs[id].probe);
    const res = await Promise.all(ids.map((id) => Promise.resolve(defs[id].probe(makeApi(id))).catch(() => false)));
    if (pc !== current()) return;   // w międzyczasie wybrano inny komputer
    ids.forEach((id, i) => {
        online[id] = Boolean(res[i]);
        const dot = $(`dot-${id}`);
        if (dot) dot.className = `dot ${online[id] ? 'on' : 'off'}`;
    });
    // Kropka przy komputerze: zielona, gdy odpowiada choć jedna aplikacja, czerwona, gdy żadna
    if ($('pcDot')) $('pcDot').className = `dot ${ids.some((id) => online[id]) ? 'on' : ids.length ? 'off' : ''}`;
    $('pcState').textContent = ids.some((id) => online[id]) ? 'połączony' : ids.length ? 'nie odpowiada' : '';
    const off = ids.filter((id) => !online[id] && !isHidden(id) && needsPc(installed[id])).map((id) => installed[id].name);
    $('homeHint').textContent = off.length
        ? `Nie widzę: ${off.join(', ')} na ${pc.host}. Uruchom na komputerze i sprawdź, czy telefon jest w tej samej sieci.`
        : '';
}

// ═══════ EKRAN STARTOWY ═══════
// Ulubione moduły (ekran startowy). Dopóki nikt nic nie oznaczył, ulubione są wszystkie zainstalowane —
// po aktualizacji z ekranu startowego nic nie znika. Pierwsza zmiana gwiazdki zapisuje własną listę.
let favs = ls.get('pitayas-favs', null);
const byName = (a, b) => a.name.localeCompare(b.name);
const favIds = () => (Array.isArray(favs) ? favs : Object.values(installed).sort(byName).map((m) => m.id));
function toggleFav(id) {
    const list = favIds();
    favs = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    ls.set('pitayas-favs', favs);
    renderTiles();
    renderModules();
}

function renderTiles() {
    const list = favIds().map((id) => installed[id]).filter((m) => m && !isHidden(m.id));
    const any = Object.keys(installed).length > 0;
    $('favEdit').hidden = !list.length;
    $('tiles').innerHTML = list.map((m) => `
        <button class="fav${isSoon(m.id) ? ' soon' : ''}" data-open="${esc(m.id)}"><i><img src="${esc((m.base || '') + 'icon.png')}" alt=""></i><span>${esc(modName(m).replace(/^Pitayas? /, ''))}</span></button>`).join('') || `
        <button class="fav plus" data-modules><i><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></i><span>${any ? 'Wybierz' : 'Dodaj'}</span></button>`;
}

// ─── Nowości (duże karty na Starcie) ───
// Lista z serwera kont (GET api/news; edycja: admin.pitayas.eu → Nowości w aplikacji albo Panel admina w telefonie).
// Dopóki serwer jej nie zna, zostaje zapas z manifest.json kanału (scripts/news.json). Karta znika po 14 dniach;
// gdy nie ma żadnego, w tym miejscu stoi twarz agenta (sama twarz, bez rozmowy).
const NEWS_DAYS = 14;
let news = ls.get('pitayas-news', null);   // null = jeszcze nie wiadomo (pierwsze uruchomienie), nic nie pokazujemy
const freshNews = () => (Array.isArray(news) ? news : []).filter((n) => n && n.title && Date.now() - new Date(n.date) < NEWS_DAYS * 864e5).slice(0, 6);
function newsDay(d) {
    const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
    const x = new Date(d), diff = Math.round((day(new Date()) - day(x)) / 864e5);
    return diff <= 0 ? 'dziś' : diff === 1 ? 'wczoraj' : x.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
}
const newsIcon = (n) => `${source()}news/${String(n.icon || 'mobile').replace(/^news\/|\.webp$/g, '')}.webp`;
let newsShown = '';
function renderNews() {
    if (APP_MODE === 'watch') return;
    const list = freshNews();
    const html = list.length ? `
        <div class="news">${list.map((n) => `
          <button class="news-card" data-news="${esc(n.id)}"><span>${esc(n.name)}, ${esc(newsDay(n.date))}</span><b>${esc(n.title)}</b><p>${esc(n.text)}</p><img src="${esc(newsIcon(n))}" alt=""></button>`).join('')}</div>
        ${list.length > 1 ? `<div class="news-dots">${list.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}`
        : news ? '<button class="quiet" id="quiet" title="Agent"><span class="quiet-face"></span><span>Na razie nic nowego. Dam znać, gdy coś się zmieni.</span></button>' : '';
    if (html !== newsShown) {   // odświeżanie w tle nie cofa przewiniętych kart
        newsShown = html;
        const box = $('news');
        agentFace.stop();
        box.innerHTML = html;
        box.querySelectorAll('img').forEach((im) => (im.onerror = () => { im.onerror = null; im.src = 'icons/pitayas.png'; }));
        box.querySelectorAll('[data-news]').forEach((b) => (b.onclick = () => openNews(list.find((n) => n.id === b.dataset.news))));
        const row = box.querySelector('.news'), dots = [...box.querySelectorAll('.news-dots i')];
        if (row && dots.length) {
            const mark = () => {
                const max = row.scrollWidth - row.clientWidth;
                row.nextElementSibling.hidden = max < 4;   // tablet: wszystkie karty widać naraz
                const k = max < 4 ? 0 : Math.round(row.scrollLeft / max * (dots.length - 1));
                dots.forEach((d, i) => d.classList.toggle('on', i === k));
            };
            row.addEventListener('scroll', mark, { passive: true });
            mark();
        }
        if ($('quiet')) $('quiet').onclick = () => agentFace.nod();
    }
    agentFace.sync();
}
function setNews(list) {
    news = Array.isArray(list) ? list : [];
    ls.set('pitayas-news', news);
    renderNews();
}
async function refreshNews() {
    try {
        const d = await accountFetch('api/news');
        if (!Array.isArray(d.items)) return;
        ls.set('pitayas-news-live', true);
        setNews(d.items);
    } catch {}   // brak sieci albo starszy serwer: zostaje ostatnia lista
}
// Karta prowadzi tam, gdzie ustawiono w panelu (target); bez celu otwiera opis
function openNews(n) {
    const t = String(n.target || '');
    if (/^https:\/\//.test(t)) {
        if (Plugins.InAppBrowser) return Plugins.InAppBrowser.openInExternalBrowser({ url: t }).catch(() => window.open(t, '_blank'));
        return window.open(t, '_blank');
    }
    if (t === 'tab:modules') return openModules();
    if (t === 'tab:account') return selectTab('account');
    if (t === 'roadmap') return openRoadmap();
    if (t.startsWith('module:')) {
        const id = t.slice(7);
        if (installed[id]) return openModule(id);
        toast('Najpierw pobierz ten moduł');
        return openModules();
    }
    openSheet(n.name, `<div class="news-full"><img src="${esc(newsIcon(n))}" alt=""><small>${esc(newsDay(n.date))}</small><h2>${esc(n.title)}</h2><p>${esc(n.more || n.text)}</p></div>`);
    $('sheetBody').querySelector('img').onerror = (e) => { e.target.onerror = null; e.target.src = 'icons/pitayas.png'; };
}

// Twarz agenta (visi.js w folderze rdzenia, wczytywana dopiero, gdy jest potrzebna). Postać i barwy jak w module Agent.
// Rysuje się tylko, gdy ją widać; bez WebGL zostaje ikona.
const agentFace = (() => {
    let loading = null, store = null, view = null, timer = 0;
    const load = () => loading || (loading = new Promise((ok) => {
        if (window.PitayasVisi) return ok(window.PitayasVisi);
        const js = document.createElement('script');
        js.src = `${(window.PITAYAS_CORE && window.PITAYAS_CORE.base) || 'core/'}visi.js?v=${CORE_VERSION}`;
        js.onload = () => ok(window.PitayasVisi || null);
        js.onerror = () => ok(null);
        document.body.appendChild(js);
    }));
    const look = () => {
        const c = ls.get('pitayas-agent-cache', {}), p = (c.state && c.state.profile) || {};
        const colours = p.hue ? { turn: Number(p.hue) } : {};
        if (p.visiTint) colours.tint = p.color || '#F42D8F';
        return { ...(p.head && p.body ? { head: p.head, body: p.body } : { figure: p.figure || 'visitor' }), restingMood: 'calm', spikiness: 0.3, ...(Object.keys(colours).length ? { colours } : {}) };
    };
    const box = () => document.querySelector('#quiet .quiet-face');
    const visible = () => box() && !$('home').hidden && tab === 'home';
    const stop = () => { clearTimeout(timer); if (view) { try { view.destroy(); } catch {} view = null; } if (box()) box().innerHTML = ''; };
    return {
        stop,
        sync() {
            if (!visible()) return stop();
            if (box().firstChild) return;
            const c = document.createElement('canvas');
            box().appendChild(c);
            load().then((lib) => {
                if (!c.isConnected) return;
                try {
                    if (!lib) throw new Error('brak visi');
                    try { store = store || lib.createVisi(look()); } catch { store = lib.createVisi({ figure: 'visitor' }); }
                    view = lib.mount(c, store, { framing: 'bust', still: matchMedia('(prefers-reduced-motion: reduce)').matches });
                } catch { c.replaceWith(Object.assign(new Image(), { src: moduleIcon('agent') || 'icons/pitayas.png', alt: '' })); }
            });
        },
        nod() {
            if (!view) return;
            try { store.speak(); clearTimeout(timer); timer = setTimeout(() => store.idle(), 1800); } catch {}
        },
    };
})();

function renderHello() {
    const h = new Date().getHours();
    const u = account.token && account.user;
    $('hello').textContent = `${h < 5 || h >= 18 ? 'Dobry wieczór' : 'Dzień dobry'}${u ? `, ${u.name || u.login}` : ''}`;
}

function renderHome() {
    const pc = current();
    $('pcName').textContent = pc ? pc.name || pc.host : 'Dodaj komputer';
    $('homeHint').textContent = '';
    $('pcState').textContent = '';
    renderNews();
    renderHello();
    renderTiles();
    renderModules();
    refreshStatus();
}

$('tiles').addEventListener('click', (e) => {
    if (e.target.closest('[data-modules]')) return openModules();
    const tile = e.target.closest('[data-open]');
    if (tile) openModule(tile.dataset.open);
});

// ═══════ PASEK NAWIGACJI I OPROWADZENIE ═══════
// Trzy zakładki ekranu głównego: Start (ulubione), Moduły, Konto. Nagłówek z dzwonkiem i Ustawieniami jest wspólny.
const TABS = { home: ['tabHome', 'Pitayas'], modules: ['tabModules', 'Moduły'], account: ['tabAccount', 'Konto'] };
let tab = 'home';
function selectTab(name) {
    closeSheet();
    if (activeView) showHome(true);
    const same = tab === name;
    tab = name;
    for (const [k, [id]] of Object.entries(TABS)) $(id).hidden = k !== name;
    $('headTitle').textContent = TABS[name][1];
    $('navbar').querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === name));
    $('navbar').style.setProperty('--i', Object.keys(TABS).indexOf(name));
    $('home').scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' });
    if (name === 'account') renderAccount();
    if (name === 'modules') renderModules();
    agentFace.sync();
    syncGlass();
}
$('navbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-nav]');
    if (!b) return;
    if (b.dataset.nav === 'modules') openModules(); else selectTab(b.dataset.nav);
});
// Zaznaczenie można też przeciągnąć palcem wzdłuż paska (jak w iOS)
(() => {
    const nav = $('navbar');
    let d = null;
    nav.addEventListener('pointerdown', (e) => { d = { id: e.pointerId, x: e.clientX, pos: null }; });
    nav.addEventListener('pointermove', (e) => {
        if (!d || e.pointerId !== d.id || (d.pos == null && Math.abs(e.clientX - d.x) < 8)) return;
        if (d.pos == null) { nav.setPointerCapture(d.id); nav.classList.add('drag'); }
        const r = nav.getBoundingClientRect(), n = Object.keys(TABS).length;
        d.pos = Math.max(0, Math.min(n - 1, (e.clientX - r.left) / r.width * n - 0.5));
        nav.style.setProperty('--i', d.pos);
    });
    const end = (e) => {
        if (!d || e.pointerId !== d.id) return;
        const pos = d.pos;
        d = null;
        nav.classList.remove('drag');
        if (pos == null) return;   // zwykłe dotknięcie obsługuje click
        const name = e.type === 'pointercancel' ? tab : Object.keys(TABS)[Math.round(pos)];
        if (name === tab) nav.style.setProperty('--i', Object.keys(TABS).indexOf(tab)); else if (name === 'modules') openModules(); else selectTab(name);
    };
    nav.addEventListener('pointerup', end);
    nav.addEventListener('pointercancel', end);
})();
$('favEdit').onclick = () => openModules();

const TOUR_STEPS = [
    { title: 'Witaj w Pitayas', text: 'Jedna aplikacja na telefonie, a w niej moduły: Deck, Mango Cam, Screen i inne. Pokażę Ci, gdzie co jest.' },
    { sel: '#pcBtn', title: 'Komputer', text: 'Tu wybierasz komputer, z którym łączy się telefon. Zielona kropka znaczy, że aplikacja na komputerze odpowiada. Zmienisz go też w Ustawieniach.' },
    { sel: '#tiles', title: 'Ulubione', text: 'Tu są Twoje ulubione moduły. Dotknij, żeby otworzyć. Ulubione wybierasz gwiazdką w zakładce „Moduły”.' },
    { sel: '#navbar', title: 'Pasek na dole', text: 'Start, Moduły i Konto przełączasz kciukiem. W „Moduły” pobierasz, otwierasz i usuwasz moduły. Cofniesz się przesunięciem od lewej krawędzi.' },
    { sel: '#bellBtn', title: 'Powiadomienia i ustawienia', text: 'Dzwonek pokazuje wiadomości od Pitayas. Ustawienia są obok, w prawym górnym rogu.' },
    { title: 'Gotowe', text: 'Oprowadzenie włączysz ponownie w Ustawieniach → „Oprowadzenie po aplikacji”.' },
];
function startTour(done) {
    if ($('tour')) return;
    selectTab('home');
    let i = 0;
    const el = document.createElement('div');
    el.className = 'tour';
    el.id = 'tour';
    el.dataset.coreUi = '';
    document.body.appendChild(el);
    const end = () => {
        document.querySelectorAll('.tour-hl').forEach((n) => n.classList.remove('tour-hl'));
        el.remove();
        ls.set('pitayas-tour', true);
        if (done) done();
    };
    const draw = () => {
        const st = TOUR_STEPS[i];
        document.querySelectorAll('.tour-hl').forEach((n) => n.classList.remove('tour-hl'));
        const t = st.sel && document.querySelector(st.sel);
        if (t && t.offsetParent) { t.classList.add('tour-hl'); t.scrollIntoView({ block: 'nearest' }); }
        // Wyróżniony element w dolnej części ekranu: opis przechodzi na górę, żeby się nie zasłaniały (pasek na dole mieści się pod opisem)
        el.classList.toggle('top', Boolean(t && t.offsetParent && st.sel !== '#navbar' && t.getBoundingClientRect().bottom > innerHeight * 0.5));
        const last = i === TOUR_STEPS.length - 1;
        el.innerHTML = `<div class="tour-card">
            <div class="tour-dots">${TOUR_STEPS.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('')}</div>
            <b>${esc(st.title)}</b><p>${esc(st.text)}</p>
            <div class="tour-act">${last ? '' : '<button class="chip ghost" data-t="skip">Pomiń</button>'}<button class="chip" data-t="next">${last ? 'Zaczynamy' : 'Dalej'}</button></div></div>`;
    };
    el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]');
        if (!b) return;
        if (b.dataset.t === 'skip' || i >= TOUR_STEPS.length - 1) return end();
        i += 1;
        draw();
    });
    draw();
}

// Przełączanie: z jednego modułu prosto do innego (bez wracania na ekran startowy)
function openSwitcher() {
    const list = Object.values(installed).filter((m) => !isHidden(m.id) && defs[m.id] && !(watchModeOn() && m.id === 'watch')).sort((a, b) => a.name.localeCompare(b.name));
    openSheet('Aplikacje', `<div class="switch-grid">${list.map((m) => `
        <button class="switch-app${activeView && activeView.id === m.id ? ' on' : ''}" data-switch="${esc(m.id)}">
          <img src="${esc((m.base || '') + 'icon.png')}" alt=""><span>${esc(modName(m).replace(/^Pitayas? /, ''))}</span>
        </button>`).join('')}
        <button class="switch-app" data-switch=""><span class="switch-home"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg></span><span>${watchModeOn() ? 'Watch' : 'Start'}</span></button></div>`);
    $('sheetBody').querySelectorAll('[data-switch]').forEach((b) => (b.onclick = () => {
        const id = b.dataset.switch;
        closeSheet();
        if (activeView && activeView.id === id) return;
        showHome(Boolean(id));
        if (id) openModule(id);
    }));
}

function openModule(id) {
    // Przerwa techniczna (status.pitayas.eu): moduł naprawdę stoi, dopóki trwa
    if (maint[id]) { refreshAccess(); return toast(`Przerwa techniczna: ${maint[id]}`, 'err'); }
    if (isSoon(id)) return toast('Ten moduł będzie dostępny wkrótce', 'err');
    if (isHidden(id)) return toast('Ten moduł jest teraz niedostępny', 'err');
    if (!current() && needsPc(installed[id])) return openPcs();   // Deck, Cam potrzebują komputera; Convert nie
    const def = defs[id];
    if (!def) return toast('Moduł się nie wczytał — zaktualizuj go w „Moduły”.', 'err');
    if (def.open) return def.open(makeApi(id));
    if (def.mount) openView(id);
}

// Moduł z własnym ekranem: rdzeń daje pasek z „wstecz”, moduł wypełnia resztę
let activeView = null;
function openView(id) {
    const def = defs[id];
    const view = document.createElement('section');
    view.className = 'view';
    view.dataset.coreUi = '';
    view.innerHTML = `
        <header class="bar">
          <button class="bar-btn" data-back id="viewBack" data-glass="chevron.left" title="Wstecz"><svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></button>
          <div class="bar-title">${esc(modName(installed[id]))}</div>
          <div class="bar-slot"></div>
          <button class="bar-btn" data-switcher data-glass="square.grid.2x2" title="Aplikacje"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg></button>
        </header>
        <div class="view-body"></div>`;
    view.querySelector('[data-back]').onclick = () => showHome();
    if (id === 'watch' && watchModeOn()) {
        // Ekran główny trybu Watch: zamiast „wstecz” — Ustawienia (tam wyłączysz tryb Watch i wrócisz do zwykłego ekranu)
        const b = view.querySelector('[data-back]');
        b.title = 'Ustawienia';
        b.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
        b.removeAttribute('data-glass');
        b.onclick = () => openSettings();
    }
    view.querySelector('[data-switcher]').onclick = openSwitcher;
    if (APP_MODE === 'watch') view.querySelector('[data-switcher]').remove();
    document.body.appendChild(view);
    $('home').hidden = true;
    agentFace.sync();
    activeView = { id, view };
    def.mount(view.querySelector('.view-body'), makeApi(id), view.querySelector('.bar-slot'));
}

function showHome(force) {
    // Tryb Watch: Watch jest ekranem głównym — „wstecz” z innego modułu wraca do niego, a z niego nigdzie
    if (!force && watchModeOn()) {
        if (activeView && activeView.id === 'watch') return;
        if (activeView) { const { id, view } = activeView; activeView = null; try { defs[id] && defs[id].unmount && defs[id].unmount(); } catch {} view.remove(); }
        return openModule('watch');
    }
    if (activeView) {
        const { id, view } = activeView;
        activeView = null;
        try { defs[id] && defs[id].unmount && defs[id].unmount(); } catch {}
        view.remove();
    }
    $('home').hidden = false;
    renderHome();
}

// ═══════ STRONY (Ustawienia, Moduły, Komputery, Konto, Panel admina) ═══════
// Pełny ekran: nagłówek z przyciskiem „wstecz” stoi, przewija się tylko treść. Wstecz = poprzednia strona
// (onBack) albo ekran startowy. To samo robi przesunięcie od lewej krawędzi i przycisk „wstecz” w Androidzie.
let sheetBack = null;
function openSheet(title, html, onBack) {
    $('sheetTitle').textContent = title;
    $('sheetBody').innerHTML = html;
    $('sheet').hidden = false;
    sheetBack = typeof onBack === 'function' ? onBack : null;
    $('sheet').classList.toggle('nested', Boolean(sheetBack));   // pod stroną zagnieżdżoną nie prześwituje ekran startowy
    $('sheetBody').scrollTop = 0;
}
function closeSheet() { $('sheet').hidden = true; sheetBack = null; }
const goBack = () => (sheetBack ? sheetBack() : closeSheet());
document.addEventListener('click', (e) => { if (e.target.closest('#sheetBackBtn')) goBack(); });

// ─── Komputery ───
function openPcs(back) {
    if (typeof back !== 'function') back = null;
    if (!pcs.list.length) return editPc(null);
    const cur = current();
    openSheet('Komputery', `
        <div class="pc-list">${pcs.list.map((p) => `
          <div class="pc-item ${cur && p.id === cur.id ? 'active' : ''}" data-id="${esc(p.id)}">
            <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>
            <div class="pc-text"><b>${esc(p.name || p.host)}</b><small>${esc(p.host)}</small></div>
            <button class="bar-btn" data-edit title="Edytuj"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>
          </div>`).join('')}</div>
        <button class="btn ghost" id="pcAdd">+ Dodaj komputer</button>`, back);
    $('pcAdd').onclick = () => editPc(null);
    $('sheetBody').querySelectorAll('.pc-item').forEach((el) => {
        const pc = pcs.list.find((p) => p.id === el.dataset.id);
        el.onclick = (e) => {
            if (e.target.closest('[data-edit]')) return editPc(pc);
            pcs.current = pc.id;
            savePcs();
            renderHome();
            back ? back() : closeSheet();
        };
    });
}

function editPc(pc) {
    const withPort = Object.values(installed).filter((m) => m.port);
    openSheet(pc ? 'Edytuj komputer' : 'Dodaj komputer', `
        <form class="pc-form" id="pcForm">
          <div><label for="fName">Nazwa</label><input id="fName" placeholder="np. Komputer w pokoju" autocomplete="off" value="${esc(pc ? pc.name : '')}"></div>
          <div><label for="fHost">Adres komputera</label><input id="fHost" placeholder="np. 192.168.1.20" inputmode="url" autocapitalize="off" autocomplete="off" required value="${esc(pc ? pc.host : '')}"></div>
          ${withPort.length ? `<div class="row">${withPort.map((m) => `
            <div><label for="fPort-${esc(m.id)}">${esc(m.port.label || m.name)}</label>
              <input id="fPort-${esc(m.id)}" data-port="${esc(m.id)}" type="number" inputmode="numeric" placeholder="${esc(m.port.default)}" value="${esc(pc && pc.ports && pc.ports[m.id] || '')}"></div>`).join('')}</div>` : ''}
          <p class="hint">Adres pokazuje Pitaya Deck (kod QR) i Mango Cam na komputerze. Telefon musi być w tej samej sieci Wi‑Fi albo Tailscale.</p>
          <div class="row">
            ${pc ? '<button type="button" class="btn ghost danger" id="pcDelete">Usuń</button>' : '<span></span>'}
            <button type="submit" class="btn">Zapisz</button>
          </div>
        </form>`, pcs.list.length ? openPcs : null);
    if (!pc) setTimeout(() => $('fHost').focus(), 250);
    $('pcForm').onsubmit = (e) => {
        e.preventDefault();
        const host = cleanHost($('fHost').value);
        if (!host) return toast('Wpisz adres komputera', 'err');
        const ports = Object.assign({}, pc && pc.ports);
        $('pcForm').querySelectorAll('[data-port]').forEach((i) => { ports[i.dataset.port] = parseInt(i.value, 10) || null; });
        const data = { name: $('fName').value.trim(), host, ports };
        if (pc) Object.assign(pc, data);
        else {
            const n = { id: Date.now().toString(36), ...data };
            pcs.list.push(n);
            pcs.current = n.id;
        }
        savePcs();
        closeSheet();
        renderHome();
    };
    if (pc) $('pcDelete').onclick = async () => {
        if (!(await askConfirm(`Usunąć „${pc.name || pc.host}”?`, 'Usuń', true))) return;
        pcs.list = pcs.list.filter((p) => p !== pc);
        if (pcs.current === pc.id) pcs.current = pcs.list[0] ? pcs.list[0].id : null;
        savePcs();
        renderHome();
        pcs.list.length ? openPcs() : closeSheet();
    };
}
$('pcBtn').onclick = openPcs;

// ═══════ AKTUALIZACJE ═══════
const settings = ls.get('pitayas-settings', { source: '', autoUpdate: true });
const source = () => {
    const s = (settings.source || DEFAULT_SOURCE).trim();
    return s.endsWith('/') ? s : `${s}/`;
};
let manifest = null;
// Zdalne przełączniki z kanału (scripts/flags.json): soon = moduły zablokowane do czasu nowej aplikacji,
// newApp = { state: 'soon' | 'ready', text, url } — informacja, że trzeba pobrać nową aplikację Pitayas
const flag = (k) => (manifest && manifest.flags ? manifest.flags[k] : ls.get('pitayas-flags', {})[k]);
// „Wkrótce”: ustawienie z panelu (serwer kont) albo flaga soon w kanale
const isSoon = (id) => modSet(id).state === 'soon' || (Array.isArray(flag('soon')) && flag('soon').includes(id));

let bundled = null;     // moduły wbudowane w aplikację (www/modules) — działają bez internetu
let shellVersion = '0.0.0';

// Dziennik aktualizacji (Ustawienia → Dziennik) — żeby było widać, co poszło nie tak na telefonie
const updateLog = ls.get('pitayas-update-log', []);
function logUpdate(text, error) {
    updateLog.unshift({ t: new Date().toISOString(), text, error: Boolean(error) });
    updateLog.length = Math.min(updateLog.length, 30);
    ls.set('pitayas-update-log', updateLog);
}
const errText = (err) => (err && err.message) || String(err);

async function loadBundled() {
    try {
        const r = await fetch(`modules/index.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const list = (await r.json()).modules || [];
        bundled = list.map((m) => ({ ...m, src: new URL(m.base, location.href).href, bundled: true }));
    } catch { bundled = []; }   // starsza aplikacja bez wbudowanych modułów
}

// Lista do wyboru: kanał + wbudowane; przy tej samej wersji wbudowany (nie potrzebuje internetu)
function available() {
    const map = new Map();
    for (const m of manifest ? manifest.modules || [] : []) map.set(m.id, { ...m, src: `${source()}${m.base}` });
    for (const m of bundled || []) {
        const net = map.get(m.id);
        if (!net || vcmp(m.version, net.version) >= 0) map.set(m.id, m);
    }
    return [...map.values()].filter((m) => APP_MODE === 'watch' || m.id !== 'watch');
}
let coreReady = null, coreReadyLabel = '';   // pobrana nowsza wersja rdzenia czeka na ponowne uruchomienie

async function fetchManifest() {
    try {
        const r = await fetch(`${source()}manifest.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        manifest = await r.json();
        ls.set('pitayas-flags', manifest.flags || {});
        if (!ls.get('pitayas-news-live', false)) setNews(manifest.news);
        const off = Boolean(manifest.flags && manifest.flags.glass === false);
        if (off !== ls.get('pitayas-glass-off', false)) {
            ls.set('pitayas-glass-off', off);
            if (off && typeof disableGlass === 'function') disableGlass(new Error('wyłączone zdalnie'));
        }
        return manifest;
    } catch (err) {
        logUpdate(`Lista aktualizacji: ${errText(err)}`, true);
        throw err;
    }
}

function toBase64(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
}

// Pobiera pliki do nowego folderu i dopiero gdy wszystkie są na miejscu, zwraca ścieżkę.
// Stara wersja działa do końca, więc przerwane pobieranie niczego nie psuje.
async function downloadTo(dir, src, files) {
    try { await FS.rmdir({ directory: 'DATA', path: dir, recursive: true }); } catch {}
    for (const f of files) {
        let r;
        try { r = await fetch(`${src}${f}`, { cache: 'no-store' }); } catch (err) { throw new Error(`${f}: ${errText(err)}`); }
        if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
        try {
            await FS.writeFile({ directory: 'DATA', path: `${dir}/${f}`, data: toBase64(await r.arrayBuffer()), recursive: true });
        } catch (err) { throw new Error(`zapis ${f}: ${errText(err)}`); }
    }
    return dir;
}

async function removeDir(dir) {
    if (!FS || !dir) return;
    try { await FS.rmdir({ directory: 'DATA', path: dir, recursive: true }); } catch {}
}

const coreUpdate = () => manifest && manifest.core && vcmp(manifest.core.version, CORE_VERSION) > 0
    && vcmp(shellVersion, manifest.core.minShell) >= 0 ? manifest.core : null;
// Aplikacja Pitayas Watch na komputerze: nowa wersja z GitHuba (Pitayas-Team/Pitayas-Watch) przez wbudowany aktualizator
let watchShell = null;
async function checkWatchShell() {
    if (APP_MODE !== 'watch' || !window.__TAURI__) return;
    try {
        const r = await window.__TAURI__.core.invoke('pitaya_update_check');
        watchShell = r && r.ok && r.hasUpdate ? { version: r.latestVersion, page: r.url, auto: Boolean(r.canAutoInstall), kind: r.installKind } : null;
    } catch {}
}
async function installWatchShell(shell, manual) {
    if (shellBusy) return;
    shellBusy = true;
    const T = window.__TAURI__;
    toast(`Pobieram Pitayas Watch ${shell.version}…`);
    let off = null;
    try { off = await T.event.listen('pitaya:update-progress', (e) => { const p = e.payload || {}, n = p.percent != null ? p.percent : p.pct; if (n >= 0 && n <= 100) toast(`Pobieram Pitayas Watch ${shell.version} — ${Math.round(n)}%`); }); } catch {}
    try {
        const r = await T.core.invoke('pitaya_update_apply');
        if (r && r.ok && r.restart) { toast('Zainstalowano nową wersję — uruchamiam ponownie'); setTimeout(() => T.core.invoke('pitaya_update_restart'), 1500); }
        else if (r && r.ok) toast('Otworzyłem stronę wydania — pobierz stamtąd');
        else toast((r && r.error) || 'Aktualizacja nie powiodła się', 'err');
    } catch (err) { toast(errText(err), 'err'); }
    if (off) off();
    shellBusy = false;
}
const shellUpdate = () => APP_MODE === 'watch' ? watchShell : manifest && manifest.shell && NATIVE && vcmp(manifest.shell.version, shellVersion) > 0 ? manifest.shell : null;
const moduleUpdates = () => available().filter((m) => installed[m.id] && vcmp(m.version, installed[m.id].version) > 0 && compatible(m));
const compatible = (m) => vcmp(CORE_VERSION, m.minCore) >= 0;

async function installCore(entry) {
    if (!FS) throw new Error('Aktualizacja rdzenia działa tylko w aplikacji na telefonie');
    const prev = ls.get('pitayas-core', null);
    const dir = await downloadTo(`pitayas/core/${entry.version}`, `${source()}${entry.base}`, entry.files);
    ls.set('pitayas-core', { version: entry.version, path: dir });
    try { localStorage.removeItem('pitayas-core-failed'); } catch {}
    if (prev && prev.path !== dir) removeDir(prev.path);
    coreReady = entry.version; coreReadyLabel = entry.label || entry.version;
}

async function installModule(entry) {
    const prev = installed[entry.id];
    const info = {
        id: entry.id, name: entry.name, description: entry.description, version: entry.version,
        port: entry.port || null, files: entry.files,
    };
    // Wbudowany moduł w przeglądarce czytamy prosto z folderu aplikacji; w telefonie kopiujemy go jak pobrany
    if (FS) info.path = await downloadTo(`pitayas/modules/${entry.id}/${entry.version}`, entry.src, entry.files);
    else info.url = entry.src;
    installed[entry.id] = info;
    saveInstalled();
    if (prev && prev.path && prev.path !== info.path) removeDir(prev.path);
    await injectModule(info);
    logUpdate(`${entry.name} ${entry.version}${entry.bundled ? ' (wbudowany)' : ''}`);
    renderHome();
}

async function removeModule(id) {
    const m = installed[id];
    if (!m) return;
    delete installed[id];
    delete defs[id];
    saveInstalled();
    document.querySelectorAll(`[data-module="${id}"]`).forEach((el) => el.remove());
    removeDir(m.path);
    renderHome();
}

function renderBanner() {
    const b = $('banner');
    const mods = moduleUpdates();
    const core = coreUpdate();
    const shell = shellUpdate();
    if (coreReady) {
        b.innerHTML = `<span>Rdzeń ${esc(coreReadyLabel)} pobrany</span><button class="chip" id="bReload">Uruchom ponownie</button>`;
    } else if (core || mods.length) {
        const names = [core && `Rdzeń ${core.label || core.version}`, ...mods.map((m) => `${m.name} ${m.version}`)].filter(Boolean);
        b.innerHTML = `<span>Aktualizacje: ${esc(names.join(', '))}</span><button class="chip" id="bUpdate">Aktualizuj</button>`;
    } else if (flag('newApp') && flag('newApp').state && !(window.Capacitor && window.Capacitor.PITAYAS_TAURI)) {   // tylko w starej aplikacji
        const n = flag('newApp');
        const ready = n.state === 'ready' && n.url;
        b.innerHTML = `<span>${esc(n.text || (ready ? 'Pobierz nową aplikację Pitayas — ta wersja nie dostaje już nowości' : 'Nadchodzi nowa aplikacja Pitayas — gdy będzie gotowa, trzeba będzie ją pobrać'))}</span>${ready ? '<button class="chip" id="bNewApp">Pobierz</button>' : ''}`;
    } else if (shell) {
        b.innerHTML = `<span>Nowa wersja aplikacji ${esc(shell.version)}</span><button class="chip" id="bShell">${IS_ANDROID ? 'Zainstaluj' : 'Pobierz'}</button>`;
    } else {
        b.hidden = true;
        return;
    }
    b.hidden = false;
    if ($('bReload')) $('bReload').onclick = () => location.reload();
    if ($('bUpdate')) $('bUpdate').onclick = () => updateAll(true);
    if ($('bShell')) $('bShell').onclick = () => openShellDownload(shell);
    if ($('bNewApp')) $('bNewApp').onclick = () => openShellPage({ page: flag('newApp').url, url: flag('newApp').url });
}

const IS_ANDROID = Boolean(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android');
function openShellDownload(shell) {
    if (APP_MODE === 'watch') return installWatchShell(shell, true);
    // Android (aplikacja 0.2.7+): pobieramy APK w aplikacji i od razu otwieramy instalator systemu
    if (IS_ANDROID && shell.android && device()) return installShell(shell, true);
    openShellPage(shell);
}
function openShellPage(shell) {
    const platform = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform();
    const url = (platform === 'ios' ? shell.ios : shell.android) || shell.page;
    if (!url) return toast('Brak pliku dla tego telefonu', 'err');
    if (Plugins.InAppBrowser) Plugins.InAppBrowser.openInExternalBrowser({ url }).catch(() => window.open(url, '_blank'));
    else window.open(url, '_blank');
}
let shellBusy = false;
async function installShell(shell, manual) {
    if (APP_MODE === 'watch') return installWatchShell(shell, manual);
    if (shellBusy) return;
    shellBusy = true;
    const b = $('banner');
    const show = (text) => { b.hidden = false; b.innerHTML = `<span>${esc(text)}</span>`; };
    show(`Pobieram aplikację ${shell.version}…`);
    let sub = null;
    try { sub = await device().addListener('apkProgress', (e) => { if (e.percent >= 0) show(`Pobieram aplikację ${shell.version} — ${e.percent}%`); }); } catch {}
    try {
        await device().installApk({ url: shell.android });
        show(`Zainstaluj aplikację ${shell.version} w oknie systemu`);
    } catch (err) {
        const msg = (err && err.message) || String(err);
        if (/not implemented|nie jest zaimplementowan/i.test(msg)) { if (manual) openShellPage(shell); }   // starsza aplikacja — strona wydania
        else if (manual || (err && err.code !== 'PERMISSION')) toast(msg, 'err');
        setTimeout(renderBanner, 1500);
    } finally {
        shellBusy = false;
        if (sub && sub.remove) sub.remove();
    }
}
// Automatyczne aktualizacje: nowa aplikacja na Androidzie pobiera się sama i otwiera instalator (raz na wersję;
// potwierdzenie „Zainstaluj” zawsze należy do użytkownika — tak działa Android)
async function autoShell() {
    if (APP_MODE === 'watch') {
        // AppImage podmienia się sam; RPM/DEB wymaga hasła, więc tylko podpowiadamy
        if (watchShell && watchShell.kind === 'appimage' && watchShell.auto && settings.autoUpdate && ls.get('pitayas-shell-auto', '') !== watchShell.version) { ls.set('pitayas-shell-auto', watchShell.version); installWatchShell(watchShell, false); }
        return;
    }
    const shell = shellUpdate();
    if (!shell || !IS_ANDROID || !shell.android || !device() || !settings.autoUpdate) return;
    if (ls.get('pitayas-shell-auto', '') === shell.version) return;
    try { const r = await device().canInstall(); if (!r || !r.allowed) return; } catch { return; }
    ls.set('pitayas-shell-auto', shell.version);
    installShell(shell, false);
}

let updating = false;
async function updateAll(manual) {
    if (updating) return;
    updating = true;
    // Każda część osobno — błąd jednego modułu nie blokuje rdzenia ani pozostałych
    const failed = [];
    try {
        const core = coreUpdate();
        if (core && FS) {
            try { await installCore(core); logUpdate(`Rdzeń ${core.label || core.version} — zadziała po ponownym uruchomieniu`); }
            catch (err) { failed.push('rdzeń'); logUpdate(`Rdzeń ${core.label || core.version}: ${errText(err)}`, true); }
        }
        for (const m of moduleUpdates()) {
            try { await installModule(m); }
            catch (err) { failed.push(m.name); logUpdate(`${m.name} ${m.version}: ${errText(err)}`, true); }
        }
        if (failed.length) toast(`Nie udało się zaktualizować: ${failed.join(', ')} — szczegóły w Ustawieniach`, 'err');
        else if (manual) toast(coreReady ? 'Gotowe — uruchom ponownie, by użyć nowego rdzenia' : 'Wszystko aktualne');
    } finally {
        updating = false;
        renderBanner();
    }
}

async function checkUpdates(manual) {
    try {
        await fetchManifest();
    } catch (err) {
        if (manual) toast(`Nie mogę sprawdzić aktualizacji: ${errText(err)}`, 'err');
        // Bez internetu i tak można przejść na nowsze moduły wbudowane w aplikację
        if (moduleUpdates().length) await updateAll(manual);
        renderBanner();
        return false;
    }
    if (settings.autoUpdate || manual) await updateAll(manual);
    await checkWatchShell();
    renderBanner();
    autoShell();
    return true;
}

// ═══════ KONTO PITAYAS ═══════
// Logowanie loginem albo przez Discord na serwerze kont (admin.pitayas.eu). Serwer mówi, które moduły
// są tylko dla testerów i czy to konto ma do nich dostęp. Bez logowania widać moduły dla wszystkich.
// „Zapamiętaj logowanie”: na tym urządzeniu (token w pamięci aplikacji) albo tylko do zamknięcia aplikacji (token w pamięci sesji).
// Hasła aplikacja nigdy nie zapisuje — przechowywany jest tylko token logowania, który można w każdej chwili unieważnić wylogowaniem.
const account = (() => {
    const a = ls.get('pitayas-account', { token: '', user: null, server: '' });
    if (a.remember === false) {
        let t = '';
        try { t = sessionStorage.getItem('pitayas-session-token') || ''; } catch {}
        a.token = t;
        if (!t) a.user = null;
    }
    return a;
})();
let rememberPref = true;
const saveAccount = () => {
    if (account.remember === false) {
        try { sessionStorage.setItem('pitayas-session-token', account.token || ''); } catch {}
        ls.set('pitayas-account', { ...account, token: '', user: null });
    } else ls.set('pitayas-account', account);
};
let access = ls.get('pitayas-access', {});    // { id: { testersOnly, access } } — ostatnia znana odpowiedź serwera
let maint = ls.get('pitayas-maint', {});      // { id: komunikat } — przerwy techniczne ustawione na status.pitayas.eu
const accountServer = () => {
    const s = (account.server || DEFAULT_ACCOUNTS).trim();
    return s.endsWith('/') ? s : `${s}/`;
};
const hasAccess = () => true;   // dostęp „tylko dla testerów” zniesiony: każdy moduł jest dla każdego
// Ukryta aplikacja: bez dostępu nie widać jej ani na ekranie głównym, ani w „Moduły”
// Ustawienia modułów z panelu (Moduły w aplikacji): off = nie ma go tu wcale, soon = widać, ale się nie otwiera; własna nazwa i opis
let modSets = ls.get('pitayas-mods', {});
const modSet = (id) => modSets[id] || {};
const isHidden = (id) => modSet(id).state === 'off';
const modName = (m) => modSet(m.id).name || m.name;
const modDesc = (m) => modSet(m.id).description || m.description;

async function accountFetch(path, body) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (account.token) headers.Authorization = `Bearer ${account.token}`;
        const r = await fetch(`${accountServer()}${path}`, {
            method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: ctrl.signal,
        });
        const data = await r.json().catch(() => ({}));
        if (r.status === 401 && account.token && path === 'api/access') logoutLocal();
        if (!r.ok) throw new Error(data.error_description || data.error || `HTTP ${r.status}`);
        return data;
    } finally { clearTimeout(timer); }
}

async function refreshAccess() {
    try {
        const d = await accountFetch('api/access');
        access = d.apps || {};
        ls.set('pitayas-access', access);
        maint = d.maintenance || {};
        ls.set('pitayas-maint', maint);
        if (d.modules) { modSets = d.modules; ls.set('pitayas-mods', modSets); }
        if (d.user) {
            const roleChanged = Boolean(account.user && account.user.admin) !== Boolean(d.user.admin) || (account.user && account.user.hasPassword) !== d.user.hasPassword;
            account.user = d.user; saveAccount();
            if (roleChanged && !$('sheet').hidden && $('sheetTitle').textContent === 'Ustawienia') openSettings();   // pojawia się Panel admina
        }
    } catch {}   // bez internetu zostaje ostatnia znana lista
    renderHome();
    renderAccount();
}

function setLogin(d) {
    account.remember = rememberPref;
    account.token = d.token;
    account.user = d.user;
    saveAccount();
    toast(`Zalogowano: ${d.user.name || d.user.login}`);
    renderHello();
    renderAccount();
    refreshAccess();
    refreshNotifs();
}

function logoutLocal() {
    account.token = '';
    account.user = null;
    saveAccount();
    renderHello();
    renderAccount();
    if (typeof syncRunner === 'function') syncRunner();
}

async function logout() {
    try { await accountFetch('api/logout', {}); } catch {}
    logoutLocal();
    await refreshAccess();
    if (!$('sheet').hidden || APP_MODE === 'watch') openSettings();   // z zakładki Konto zostajemy na miejscu
}

// Własne okno potwierdzenia: window.confirm() w nowej aplikacji bywa zablokowane (odpowiada „nie”), więc wylogowanie i usuwanie nie działały
function askConfirm(text, okLabel = 'OK', danger = false) {
    return new Promise((resolve) => {
        const d = document.createElement('div');
        d.className = 'dlg';
        d.setAttribute('data-core-ui', '');
        d.innerHTML = `<div class="dlg-card"><p>${esc(text)}</p>
          <div class="dlg-btns"><button class="btn ghost" data-no>Anuluj</button><button class="btn${danger ? ' stop' : ''}" data-yes>${esc(okLabel)}</button></div></div>`;
        const done = (v) => { d.remove(); resolve(v); };
        d.querySelector('[data-no]').onclick = () => done(false);
        d.querySelector('[data-yes]').onclick = () => done(true);
        d.onclick = (e) => { if (e.target === d) done(false); };
        document.body.appendChild(d);
    });
}

const DISCORD_ICON = `<svg viewBox="0 0 24 24"><path d="M19.6 5.3A17 17 0 0 0 15.4 4l-.5 1.1a15.6 15.6 0 0 0-5.8 0L8.6 4a17 17 0 0 0-4.2 1.3C1.7 9.3 1 13.2 1.3 17a17 17 0 0 0 5.2 2.6l1.1-1.8-1.8-.9.4-.3a12 12 0 0 0 11.6 0l.4.3-1.8.9 1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.3-3.1-11.7zM8.5 14.7c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1z"/></svg>`;
const BROWSER_NAME = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios') ? 'Safari' : 'przeglądarce';
const PRIVACY = `
  <p><b>Co przetwarzamy</b><br>Login, imię lub pseudonim (opcjonalnie), adres e-mail i hasło. Nic więcej nie zbieramy.</p>
  <p><b>Po co</b><br>Wyłącznie do działania konta: logowania, wysłania kodu potwierdzającego i synchronizacji między Twoimi telefonami. Nie sprzedajemy ich, nie przekazujemy nikomu, nie używamy do reklam ani profilowania.</p>
  <p><b>Jak chronimy</b><br>Połączenie jest szyfrowane (HTTPS). Hasło zapisujemy wyłącznie jako nieodwracalny skrót — nawet administrator go nie odczyta. Dane synchronizacji są na serwerze zaszyfrowane (AES-256-GCM); klucz leży na serwerze Pitayas, więc to nie jest szyfrowanie „od końca do końca”.</p>
  <p><b>Hasła do Netflixa i innych serwisów</b><br>Nigdy do nas nie trafiają — logujesz się bezpośrednio na stronie serwisu, a my zapamiętujemy tylko, że konto jest połączone.</p>
  <p><b>E-mail</b><br>Używamy go tylko do kodów potwierdzających i ważnych wiadomości o koncie.</p>
  <p><b>Twoje dane</b><br>Synchronizację w chmurze wyłączysz w Koncie, a swoje dane z serwera możesz usunąć tamże. O usunięcie całego konta poproś administratora Pitayas.</p>`;
function openPrivacy(back) { openSheet('Prywatność i dane', `<div class="privacy-text">${PRIVACY}</div>`, back || openSettings); }

function openRegister() {
    openSheet('Nowe konto', `
        <div class="login-hero"><img src="icons/pitayas.png" alt=""><h2>Utwórz konto <span>Pitayas</span></h2>
          <p>Jedno konto na wszystkich telefonach: powiadomienia od Pitayas.</p></div>
        <form class="pc-form login-form" id="rgForm">
          <div class="field plain"><input id="rgName" placeholder="Imię lub pseudonim (opcjonalnie)" autocomplete="nickname"></div>
          <div class="field plain"><input id="rgEmail" type="email" placeholder="Adres e-mail (wyślemy kod)" autocapitalize="off" autocomplete="email" required></div>
          <div class="field plain"><input id="rgLogin" placeholder="Login (2–40 znaków)" autocapitalize="off" autocomplete="username" required></div>
          <div class="field plain"><input id="rgPass" type="password" placeholder="Hasło (min. 8 znaków)" autocomplete="new-password" minlength="8" required></div>
          <div class="field plain"><input id="rgPass2" type="password" placeholder="Powtórz hasło" autocomplete="new-password" required></div>
          <details class="privacy-box"><summary>Co przetwarzamy i jak chronimy dane</summary><div class="privacy-text">${PRIVACY}</div></details>
          <label class="check-row"><input type="checkbox" id="rgOk" required> <span>Rozumiem, jak Pitayas przetwarza moje dane, i zgadzam się na to.</span></label>
          <label class="check-row"><input type="checkbox" id="rgRemember" checked> <span>Zapamiętaj logowanie na tym urządzeniu</span></label>
          <button type="submit" class="btn">Utwórz konto</button>
        </form>`, openLogin);
    $('rgForm').onsubmit = async (e) => {
        e.preventDefault();
        if ($('rgPass').value !== $('rgPass2').value) return toast('Hasła nie są takie same', 'err');
        rememberPref = $('rgRemember').checked;
        const btn = $('rgForm').querySelector('.btn');
        btn.disabled = true;
        try {
            const r = await accountFetch('api/register', { login: $('rgLogin').value.trim(), name: $('rgName').value.trim(), email: $('rgEmail').value.trim(), password: $('rgPass').value });
            openConfirm(r.login, r.email);
        } catch (err) { toast(errText(err), 'err'); btn.disabled = false; }
    };
}

// Kod z e-maila: 6 cyfr; po poprawnym kodzie konto jest aktywne i od razu zalogowane
function openConfirm(login, email) {
    openSheet('Potwierdź e-mail', `
        <div class="login-hero"><img src="icons/pitayas.png" alt=""><h2>Wpisz <span>kod</span></h2>
          <p>Wysłaliśmy 6-cyfrowy kod na adres ${esc(email || 'podany w rejestracji')}. Kod działa 15 minut — zajrzyj też do spamu.</p></div>
        <form class="pc-form login-form" id="cfForm">
          <div class="field plain"><input id="cfCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" autocomplete="one-time-code" style="text-align:center;letter-spacing:8px;font-size:22px" required></div>
          <button type="submit" class="btn">Potwierdź</button>
          <button type="button" class="btn ghost" id="cfResend">Wyślij kod ponownie</button>
        </form>`, openLogin);
    setTimeout(() => $('cfCode') && $('cfCode').focus(), 250);
    $('cfForm').onsubmit = async (e) => {
        e.preventDefault();
        const btn = $('cfForm').querySelector('.btn');
        btn.disabled = true;
        try {
            setLogin(await accountFetch('api/register/confirm', { login, code: $('cfCode').value.trim() }));
            toast('Konto potwierdzone — jesteś zalogowany');
            afterLogin();
        } catch (err) { toast(errText(err), 'err'); btn.disabled = false; }
    };
    $('cfResend').onclick = async () => {
        try { await accountFetch('api/register/resend', { login }); toast('Wysłano nowy kod'); } catch (err) { toast(errText(err), 'err'); }
    };
}

// Po logowaniu (i „wstecz” z logowania): moduł, z którego przyszliśmy, albo zakładka Konto
function afterLogin() { return activeView && APP_MODE !== 'watch' ? closeSheet() : openAccount(); }
// p = przedrostek id: logowanie bywa jednocześnie w zakładce Konto i na osobnej stronie
const loginHtml = (p) => `
        <div class="login-hero">
          <img src="icons/pitayas.png" alt="">
          <h2>Konto <span>Pitayas</span></h2>
          <p>Zaloguj się, żeby dostawać powiadomienia od Pitayas.</p>
        </div>
        <button class="btn glass-btn" id="${p}Account">Zaloguj kontem Pitayas</button>
        <p class="hint login-foot">Otworzy się strona konta Pitayas. Zaloguj się tam hasłem albo przez Discord i kliknij „Zezwól” — aplikacja zaloguje się sama.</p>
        <label class="check-row"><input type="checkbox" id="${p}Remember" checked> <span>Zapamiętaj logowanie na tym urządzeniu</span></label>
        <button class="btn ghost" id="${p}Reg" type="button">Utwórz konto</button>`;
function bindLogin(p) {
    $(`${p}Reg`).onclick = openRegister;
    $(`${p}Account`).onclick = () => { rememberPref = $(`${p}Remember`).checked; loginDiscord(); };
}
function openLogin(back) {
    openSheet('', loginHtml('lg'), typeof back === 'function' ? back : afterLogin);
    bindLogin('lg');
}

// Discord: serwer daje jednorazowy kod, logowanie odbywa się w przeglądarce, aplikacja pyta serwer, czy już gotowe.
// Dzięki temu nie trzeba własnego adresu pitayas:// (to wymagałoby nowej aplikacji).
let discordPoll = null;
// Logowanie w okienku wewnątrz aplikacji (InAppBrowser WebView); bez wtyczki — przeglądarka
const WEBVIEW = {
    showToolbar: true, showURL: false, clearCache: false, clearSessionCache: false, mediaPlaybackRequiresUserAction: false,
    closeButtonText: 'Zamknij', toolbarPosition: 0, showNavigationButtons: false, leftToRight: false, customWebViewUserAgent: null,
    android: { allowZoom: false, hardwareBack: true, pauseMedia: true, isIsolated: false, successUrlPatterns: [] },
    iOS: { allowOverScroll: true, enableViewportScale: false, allowInLineMediaPlayback: false, surpressIncrementalRendering: false, viewStyle: 2, animationEffect: 2, allowsBackForwardNavigationGestures: true },
};
function openDiscordWindow(url) {
    const iab = Plugins.InAppBrowser;
    if (!iab) return window.open(url, '_blank');
    iab.openInWebView({ url, options: WEBVIEW })
        .catch(() => iab.openInExternalBrowser({ url }))
        .catch(() => window.open(url, '_blank'));
}
function closeDiscordWindow() {
    if (Plugins.InAppBrowser) Promise.resolve().then(() => Plugins.InAppBrowser.close()).catch(() => {});
}
// Logowanie kontem Pitayas: OAuth 2.0 dla urządzeń (RFC 8628) — okienko ze stroną konta → „Zezwól” (ten sam kod co tutaj).
async function loginDiscord() {
    let start;
    const platform = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || '';
    try {
        const d = await accountFetch('oauth/device_authorization', { client_id: 'pitayas-mobile', device: platform === 'ios' ? 'iPhone' : platform === 'android' ? 'Android' : 'telefon' });
        start = { code: d.device_code, check: d.user_code, url: d.verification_uri_complete };
    } catch (err) { return toast(`Logowanie: ${errText(err)}`, 'err'); }
    openDiscordWindow(start.url);
    openSheet('', `
        <div class="login-hero">
          <img src="icons/pitayas.png" alt="">
          <h2>Konto <span>Pitayas</span></h2>
          <p>Zaloguj się na stronie konta i kliknij „Zezwól” — aplikacja zaloguje się sama.${start.check ? ` Kod na stronie: <b>${String(start.check).replace(/[^\d-]/g, '')}</b>.` : ''}</p>
        </div>
        <div class="spinner"></div>
        <button class="btn glass-btn" id="dcSafari">Nie działa? Otwórz w ${BROWSER_NAME}</button>
        <p class="hint login-foot">Po zalogowaniu w ${BROWSER_NAME} wróć do aplikacji Pitayas.</p>
        <button class="btn ghost" id="dcCancel">Anuluj</button>`, afterLogin);
    $('dcSafari').onclick = () => {
        closeDiscordWindow();
        const iab = Plugins.InAppBrowser;
        if (iab) iab.openInExternalBrowser({ url: start.url }).catch(() => window.open(start.url, '_blank'));
        else window.open(start.url, '_blank');
    };
    $('dcCancel').onclick = () => { clearInterval(discordPoll); closeDiscordWindow(); afterLogin(); };
    const until = Date.now() + 10 * 60 * 1000;
    clearInterval(discordPoll);
    discordPoll = setInterval(async () => {
        if (Date.now() > until) { clearInterval(discordPoll); return toast('Logowanie wygasło — spróbuj jeszcze raz', 'err'); }
        try {
            const d = await accountFetch('oauth/token', { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: 'pitayas-mobile', device_code: start.code });
            clearInterval(discordPoll);
            closeDiscordWindow();
            setLogin({ token: d.access_token, user: d.user });
            if (!$('sheet').hidden) afterLogin();
        } catch (err) {
            if (err.message === 'authorization_pending') return;
            clearInterval(discordPoll);
            setTimeout(closeDiscordWindow, 4000);   // chwila na przeczytanie komunikatu w okienku
            toast(errText(err), 'err');
            if (!$('sheet').hidden) afterLogin();
        }
    }, 2000);
}

function accountHtml() {
    const u = account.token && account.user;
    return `<div><label>Konto Pitayas</label>
        ${u ? `<div class="mod-item"><div class="pc-text"><b>${esc(u.name || u.login)}</b><small>${esc(u.login)}${u.discord ? ' · Discord' : ''}</small></div>
                 <div class="mod-actions"><button class="chip ghost" id="aOut">Wyloguj</button></div></div>`
            : `<button class="account-btn" id="aLogin"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><div class="pc-text"><b>Zaloguj się</b><small>Login i hasło albo Discord — powiadomienia od Pitayas</small></div><svg viewBox="0 0 24 24" class="pc-chev"><path d="M9 6l6 6-6 6"/></svg></button>`}
      </div>`;
}

function bindAccount() {
    if ($('aOut')) $('aOut').onclick = () => { askConfirm('Wylogować z konta Pitayas?', 'Wyloguj', true).then((ok) => ok && logout()); };
    if ($('aOpen')) $('aOpen').onclick = openAccount;
    if ($('aLogin')) $('aLogin').onclick = () => openLogin(openSettings);
}

// ═══════ POWIADOMIENIA ═══════
// Wysyłane z panelu (admin.pitayas.eu → Powiadomienia) i automatycznie przy nowej aktualizacji.
// Bez nowej aplikacji nie ma powiadomień systemowych — pokazujemy je w aplikacji: przy starcie, po powrocie i co 5 minut.
let notifs = ls.get('pitayas-notifs', []);
const seen = new Set(ls.get('pitayas-notifs-seen', []));
const saveSeen = () => ls.set('pitayas-notifs-seen', [...seen].slice(-300));
const NOTIF_ICON = (n) => (n.level === 'critical' ? '⚠️' : n.kind === 'update' ? '⬇️' : '🔔');

// Aplikacja 0.2.0+: prawdziwe powiadomienia systemowe (LocalNotifications) i sprawdzanie w tle (BackgroundRunner)
const hasPlugin = (name) => Boolean(window.Capacitor && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable(name));
const RUNNER = 'com.pitayas.mobile.notifications';
const notified = new Set(ls.get('pitayas-notified', []));
const intId = (str) => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h) || 1; };

async function askNotifyPermission() {
    if (!hasPlugin('LocalNotifications')) return false;
    try {
        let p = await Plugins.LocalNotifications.checkPermissions();
        if (p.display === 'prompt' || p.display === 'prompt-with-rationale') p = await Plugins.LocalNotifications.requestPermissions();
        return p.display === 'granted';
    } catch { return false; }
}

// Runner w tle musi wiedzieć, kim jesteś i co już widziałeś — inaczej pokazałby to samo drugi raz
function syncRunner() {
    if (!hasPlugin('BackgroundRunner')) return;
    Plugins.BackgroundRunner.dispatchEvent({
        label: RUNNER, event: 'setAccount',
        details: { server: accountServer(), token: account.token || '', notified: [...notified].slice(-300) },
    }).catch(() => {});
}

async function systemNotify(list) {
    if (!list.length || !(await askNotifyPermission())) return false;
    try {
        await Plugins.LocalNotifications.schedule({ notifications: list.slice(0, 5).map((n) => ({
            id: intId(n.id), title: `${n.level === 'critical' ? '⚠️ ' : ''}${n.title}`, body: n.body || '', largeBody: n.body || '',
            threadIdentifier: 'pitayas', group: 'pitayas', extra: { pitayasId: n.id },
            // Android 0.2.8+: kolorowa ikona Pitayas obok treści (zasób w APK); iPhone zawsze pokazuje ikonę aplikacji
            ...(IS_ANDROID && vcmp(shellVersion, '0.2.8') >= 0 ? { largeIcon: 'ic_notif_large' } : {}),
        })) });
        return true;
    } catch { return false; }
}

async function refreshNotifs() {
    refreshNews();
    try {
        notifs = (await accountFetch('api/notifications')).notifications || [];
        ls.set('pitayas-notifs', notifs);
    } catch { return; }
    renderBell();
    const fresh = notifs.filter((n) => !seen.has(n.id));
    // Każde powiadomienie raz jako systemowe (też gdy aplikacja jest otwarta)
    const toSystem = fresh.filter((n) => !notified.has(n.id));
    const shown = await systemNotify(toSystem);
    notifs.forEach((n) => notified.add(n.id));
    ls.set('pitayas-notified', [...notified].slice(-300));
    syncRunner();
    const critical = fresh.find((n) => n.level === 'critical');
    if (critical) return showCritical(critical);
    const normal = fresh.filter((n) => n.level !== 'critical');
    if (normal.length && !(shown && toSystem.length)) showNotifBanner(normal[0], normal.length);
}
// Wtyczki natywne nie mogą wywrócić rdzenia — każde wywołanie osobno, w try
const safely = (fn) => { try { const r = fn(); if (r && r.catch) r.catch(() => {}); } catch (err) { jsErrors.unshift(`Wtyczka: ${errText(err)}`); } };
if (hasPlugin('LocalNotifications')) safely(() => Plugins.LocalNotifications.addListener('localNotificationActionPerformed', () => setTimeout(openNotifs, 300)));
if (hasPlugin('BackgroundRunner')) safely(() => Plugins.BackgroundRunner.addListener('backgroundRunnerNotificationReceived', () => setTimeout(openNotifs, 300)));

function renderBell() {
    const b = $('bellBtn');
    if (!b) return;
    const unread = notifs.filter((n) => !seen.has(n.id)).length;
    b.querySelector('.badge').textContent = unread > 9 ? '9+' : unread;
    b.dataset.badge = unread ? (unread > 9 ? '9+' : String(unread)) : '';
    b.classList.toggle('has', unread > 0);
    syncGlass();
}

function showNotifBanner(n, count) {
    document.querySelectorAll('.notif-pop').forEach((x) => x.remove());
    const pop = document.createElement('button');
    pop.className = 'notif-pop glass';
    pop.dataset.coreUi = '';
    pop.innerHTML = `<span class="ni">${NOTIF_ICON(n)}</span><span class="nt"><b>${esc(n.title)}</b><small>${esc(count > 1 ? `+${count - 1} więcej · dotknij, by zobaczyć` : n.body.split('\n')[0])}</small></span>`;
    pop.onclick = () => { pop.remove(); openNotifs(); };
    document.body.appendChild(pop);
    requestAnimationFrame(() => pop.classList.add('show'));
    setTimeout(() => { pop.classList.remove('show'); setTimeout(() => pop.remove(), 400); }, 6000);
}

function showCritical(n) {
    if (document.querySelector('.critical')) return;
    const box = document.createElement('div');
    box.className = 'critical';
    box.dataset.coreUi = '';
    box.innerHTML = `<div class="critical-card glass">
        <div class="critical-icon">⚠️</div>
        <small>Ważne powiadomienie</small>
        <h2>${esc(n.title)}</h2>
        <p>${esc(n.body)}</p>
        <button class="btn">Rozumiem</button>
      </div>`;
    box.querySelector('.btn').onclick = () => {
        seen.add(n.id); saveSeen();
        box.remove();
        renderBell();
        refreshNotifs();   // kolejne krytyczne albo zwykłe
    };
    if (navigator.vibrate) navigator.vibrate([60, 60, 60]);
    document.body.appendChild(box);
}

function openNotifs(fromSettings) {
    openSheet('Powiadomienia', notifs.length ? `<div class="set-label">Ostatnie 30 dni</div><div class="notif-list">${notifs.map((n) => `
        <div class="notif ${n.level === 'critical' ? 'crit' : ''} ${seen.has(n.id) ? '' : 'new'}">
          <span class="ni">${NOTIF_ICON(n)}</span>
          <div class="nt"><b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}<small>${esc(new Date(n.createdAt).toLocaleString('pl-PL'))}</small></div>
        </div>`).join('')}</div>` : '<p class="hint" style="text-align:center">Brak powiadomień.</p>', fromSettings === true ? openSettings : null);
    notifs.forEach((n) => { if (n.level !== 'critical') seen.add(n.id); });
    saveSeen();
    renderBell();
}

// ─── Moduły do pobrania ───
async function openModules() {
    selectTab('modules');
    refreshAccess();   // zmiany z panelu od razu, bez ponownego otwierania aplikacji
    const box = $('tabModules');
    if (!available().length) box.innerHTML = '<div class="spinner"></div>';
    try { await fetchManifest(); } catch (err) {   // zawsze świeża lista, nie ta sprzed godziny
        if (!available().length && !Object.keys(installed).length) {
            box.innerHTML = `<p class="hint">Nie mogę pobrać listy modułów (${esc(err.message || err)}). Sprawdź internet albo źródło aktualizacji w Ustawieniach.</p>
              <button class="btn ghost" id="mRetry">Spróbuj ponownie</button>`;
            $('mRetry').onclick = openModules;
            return;
        }
    }
    renderModules();
}

const installing = new Set();   // pobierane teraz — odświeżenie listy w tle nie odblokowuje przycisku
function renderModules() {
    if (tab !== 'modules') return;
    const box = $('tabModules');
    const avail = available().filter((m) => !isHidden(m.id));
    const ids = new Set(avail.map((m) => m.id));
    const local = Object.values(installed).filter((m) => !ids.has(m.id) && !isHidden(m.id));   // wycofane z kanału, ale zainstalowane
    const row = (m) => {
        const have = installed[m.id];
        const newer = have && vcmp(m.version, have.version) > 0;
        const ok = compatible(m);
        const action = !ids.has(m.id) ? '<span class="mod-pill lock">Wycofany</span>' : isSoon(m.id) ? '<span class="mod-pill lock">Wkrótce</span>'
            : !ok ? `<span class="mod-pill">Rdzeń ${esc(m.minCore)}+</span>`
            : installing.has(m.id) ? '<button class="mod-get" disabled>Pobieranie…</button>'
            : !have ? `<button class="mod-get" data-install="${esc(m.id)}">Pobierz</button>`
            : newer ? `<button class="mod-get upd" data-install="${esc(m.id)}">Aktualizuj</button>`
            : '<span class="mod-pill ok">✓ Aktualny</span>';
        const icon = have && have.base ? `${have.base}icon.png` : `${m.src}icon.png`;
        const ver = have ? `${esc(have.version)}${newer ? ` → ${esc(m.version)}` : ''}` : esc(m.version);
        return `
          <div class="mod-card">
            <${have ? `button class="mod-open" data-open="${esc(m.id)}"` : 'div class="mod-open"'}>
              <img class="mod-ic" src="${esc(icon)}" alt="" onerror="this.style.visibility='hidden'">
              <span class="mod-t"><b>${esc(modName(m))}</b><span class="mod-d">${esc(modDesc(m))}</span>
                <small>Wersja ${ver}${m.port && !m.port.optional ? ' · potrzebuje komputera' : ''}</small></span>
            </${have ? 'button' : 'div'}>
            <div class="mod-a">${action}${have ? `<div class="mod-tools">
              <button class="mod-del mod-fav${favIds().includes(m.id) ? ' on' : ''}" data-fav="${esc(m.id)}" aria-pressed="${favIds().includes(m.id)}" title="Ulubiony"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/></svg></button>
              <button class="mod-del" data-remove="${esc(m.id)}" title="Usuń"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>` : ''}</div>
          </div>`;
    };
    const all = [...avail, ...local];
    const mine = all.filter((m) => installed[m.id]);
    const rest = all.filter((m) => !installed[m.id]);
    box.innerHTML = (mine.length ? `<div class="set-label">Zainstalowane</div><div class="mod-group">${mine.map(row).join('')}</div>` : '')
        + (rest.length ? `<div class="set-label">Do pobrania</div><div class="mod-group">${rest.map(row).join('')}</div>` : '')
        + (!all.length ? '<p class="hint">Brak modułów w kanale aktualizacji.</p>' : '')
        + '<p class="hint mod-foot">Gwiazdka dodaje moduł do ulubionych na ekranie Start.</p>';
    box.querySelectorAll('[data-install]').forEach((b) => (b.onclick = async () => {
        const entry = avail.find((m) => m.id === b.dataset.install);
        installing.add(entry.id);
        b.disabled = true; b.textContent = 'Pobieranie…';
        try { await installModule(entry); toast(`${entry.name} ${entry.version} gotowy`); }
        catch (err) { logUpdate(`${entry.name} ${entry.version}: ${errText(err)}`, true); toast(`Nie udało się pobrać: ${errText(err)}`, 'err'); }
        installing.delete(entry.id);
        renderModules();
        renderBanner();
    }));
    box.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openModule(b.dataset.open)));
    box.querySelectorAll('[data-fav]').forEach((b) => (b.onclick = () => toggleFav(b.dataset.fav)));
    box.querySelectorAll('[data-remove]').forEach((b) => (b.onclick = async () => {
        const m = installed[b.dataset.remove];
        if (!(await askConfirm(`Usunąć moduł ${m.name}?`, 'Usuń', true))) return;
        await removeModule(m.id);
        toast(`Usunięto ${m.name}`);
        renderModules();
    }));
}

// ─── Ustawienia ───
function setRow(icon, title, value, opts = {}) {
    const tag = opts.id ? 'button' : 'div';
    return `<${tag} class="set-row${opts.id ? ' tap' : ''}"${opts.id ? ` id="${opts.id}"` : ''}>${icon}<span class="set-t">${title}${opts.sub ? `<small>${opts.sub}</small>` : ''}</span>${value != null ? `<span class="set-v">${value}</span>` : ''}${'toggle' in opts ? `<span class="ios-sw"><input type="checkbox" id="${opts.toggleId}" ${opts.toggle ? 'checked' : ''}><i></i></span>` : ''}${opts.id ? '<svg viewBox="0 0 24 24" class="set-chev"><path d="M9 6l6 6-6 6"/></svg>' : ''}</${tag}>`;
}
function setIcon(k, color) { return `<span class="set-ic" style="background:${color}"><svg viewBox="0 0 24 24">${SET_ICON_PATHS[k]}</svg></span>`; }
const SET_ICON_PATHS = {"user":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6\"/>","refresh":"<path d=\"M21 12a9 9 0 1 1-3-6.7L21 8\"/><path d=\"M21 3v5h-5\"/>","auto":"<path d=\"M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8\"/>","phone":"<rect x=\"7\" y=\"2\" width=\"10\" height=\"20\" rx=\"2\"/><path d=\"M11 18h2\"/>","core":"<rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"3\"/><path d=\"M9 9h6v6H9z\"/>","box":"<path d=\"M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8\"/>","bell":"<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0\"/>","code":"<path d=\"M8 6l-6 6 6 6M16 6l6 6-6 6\"/>","dl":"<path d=\"M12 4v11M7 10l5 5 5-5M5 20h14\"/>"};

// Tryb Pitayas Watch (tylko dla zalogowanych): aplikacja startuje od razu w module Watch.
// Wyjście z modułu („Wstecz”) pokazuje zwykły ekran główny, więc do Ustawień zawsze da się wrócić.
// Komputer / telewizor (Fedora): aplikacja startuje jak Stremio — od razu w Watch, bez ekranu z kafelkami (wyłączysz w Ustawieniach)
const IS_DESKTOP = Boolean(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'linux');
const watchModeOn = () => (IS_DESKTOP && settings.watchMode !== false && installed.watch && hasAccess('watch')) || Boolean(settings.watchMode && account.token && account.user && installed.watch && hasAccess('watch'));
async function setWatchMode(on) {
    settings.watchMode = on;
    ls.set('pitayas-settings', settings);
    if (!on) { closeSheet(); showHome(true); return toast('Tryb Watch wyłączony — wróciłeś do zwykłego ekranu'); }
    try {
        if (!installed.watch) {
            const entry = available().find((m) => m.id === 'watch');
            if (!entry) throw new Error('Moduł Pitayas Watch nie jest jeszcze dostępny — sprawdź aktualizacje');
            if (!hasAccess('watch')) throw new Error('To konto nie ma dostępu do Pitayas Watch');
            await installModule(entry);
        }
        closeSheet();
        showHome(true);
        openModule('watch');
    } catch (err) {
        settings.watchMode = false;
        ls.set('pitayas-settings', settings);
        if ($('sWatch')) $('sWatch').checked = false;
        toast(err.message || String(err), 'err');
    }
}

function openSettings() {
    const shell = shellUpdate();
    const u = account.token && account.user;
    const unread = notifs.filter((n) => !seen.has(n.id)).length;
    const pc = current();
    const cu = coreUpdate();
    const pending = [coreReady ? `Rdzeń ${coreReadyLabel} czeka na restart` : cu ? `Rdzeń ${cu.label || cu.version}` : '', ...moduleUpdates().map((m) => `${m.name} ${m.version}`)].filter(Boolean);
    const upToDate = !pending.length && !shell;
    openSheet('Ustawienia', `
        ${u ? `<div class="acc-row">
                 <button class="acc-main" id="aOpen"><span class="set-av">${esc((u.name || u.login).trim().slice(0, 1).toUpperCase())}</span>
                   <span class="set-pt"><b>${esc(u.name || u.login)}</b><small>Konto Pitayas${u.admin ? ' · Administrator' : ''}</small></span>
                   <svg viewBox="0 0 24 24" class="set-chev"><path d="M9 6l6 6-6 6"/></svg></button>
                 <button class="bar-btn out-btn" id="aOut" title="Wyloguj"><svg viewBox="0 0 24 24"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/></svg></button>
               </div>`
            : `<button class="account-btn" id="aLogin">${setIcon('user', 'var(--m-accent)')}<div class="pc-text"><b>Zaloguj się</b><small>Konto Pitayas: powiadomienia</small></div><svg viewBox="0 0 24 24" class="pc-chev"><path d="M9 6l6 6-6 6"/></svg></button>`}

        ${u && u.admin ? `<div class="set-label">Administracja</div><div class="set-group">
          ${setRow(setIcon('code', '#4cc38a'), 'Panel admina', null, { id: 'sAdmin', sub: 'Konta, aplikacje, strona, powiadomienia' })}
        </div>` : ''}

        <div class="set-label">Aplikacje</div>
        <div class="set-group">
          ${setRow(setIcon('phone', '#5b6170'), 'Komputer', esc(pc ? pc.name || pc.host : 'nie wybrano'), { id: 'sPc', sub: 'Z którym komputerem łączy się telefon' })}
          ${setRow(setIcon('box', '#a77bff'), 'Moduły', esc(String(Object.keys(installed).length)), { id: 'sMods', sub: 'Pobierz, aktualizuj i usuwaj' })}
          ${setRow(setIcon('bell', '#ff9f45'), 'Powiadomienia', unread ? `<span class="set-badge">${unread}</span>` : '', { id: 'sNotifs' })}
          ${setRow(setIcon('refresh', '#ff4fa6'), 'Co dalej', null, { id: 'sRoad', sub: 'Plany rozwoju Pitayas' })}
          ${setRow(setIcon('phone', '#3a8ef0'), 'Oprowadzenie po aplikacji', null, { id: 'sTour', sub: 'Krótki przewodnik krok po kroku' })}
        </div>

        <div class="set-label">Aktualizacje</div>
        <div class="set-group">
          ${setRow(setIcon('refresh', upToDate ? '#4cc38a' : '#3a8ef0'), upToDate ? 'Wszystko aktualne' : 'Dostępne aktualizacje', coreReady ? 'Uruchom ponownie' : '',
              { id: 'sCheck', sub: upToDate ? 'Dotknij, żeby sprawdzić teraz' : esc(pending.join(', ') || 'Dotknij, żeby zainstalować') })}
          ${shell ? setRow(setIcon('dl', '#3fa8ff'), `Nowa aplikacja ${esc(shell.version)}`, null, { id: 'sShell', sub: IS_ANDROID || APP_MODE === 'watch' ? 'Pobierz i zainstaluj' : 'Wymaga ponownej instalacji' }) : ''}
          ${APP_MODE === 'watch' ? setRow(setIcon('phone', '#ff4fa6'), 'Tryb telewizora', null, { toggle: document.documentElement.classList.contains('ui-tv'), toggleId: 'sTvUi', sub: 'Pełny ekran, duży interfejs, obsługa pilotem. Wyłączony: okno dla komputera' }) : ''}
          ${setRow(setIcon('auto', '#7ddc5a'), 'Aktualizuj automatycznie', null, { toggle: settings.autoUpdate, toggleId: 'sAuto', sub: IS_ANDROID ? 'Rdzeń, moduły i aplikacja' : 'Rdzeń i moduły w tle' })}
        </div>
        ${ls.get('pitayas-core-failed', false) ? '<p class="hint warn">Pobrany rdzeń nie uruchomił się — działa wbudowany. Spróbuj zaktualizować ponownie.</p>' : ''}

        <div class="set-label">O aplikacji</div>
        <div class="set-group">
          ${setRow(setIcon('phone', '#5b6170'), 'Aplikacja', esc(shellVersion))}
          ${setRow(setIcon('core', '#5b6170'), 'Rdzeń', `${esc(CORE_LABEL)}${coreReady ? ` → ${esc(coreReadyLabel)}` : ''}`)}
          ${Object.values(installed).filter((m) => !isHidden(m.id)).map((m) => setRow(`<img class="set-ic img" src="${esc((m.base || '') + 'icon.png')}" alt="">`, esc(modName(m)), esc(m.version))).join('')}
        </div>

        <div class="set-group">${setRow(setIcon('code', '#3a3646'), 'Zaawansowane', null, { id: 'sDev', sub: 'Źródło aktualizacji, diagnostyka, dziennik' })}</div>`);
    if (APP_MODE === 'watch') for (const id of ['sPc', 'sMods', 'sRoad', 'sTour', 'sWatch']) { const el = $(id); const row = el && (el.closest('.set-row') || el); if (row) row.remove(); }
    bindAccount();
    if ($('sTvUi')) $('sTvUi').onchange = () => window.pitayasSetUi($('sTvUi').checked ? 'tv' : 'pc');
    $('sAuto').onchange = () => { settings.autoUpdate = $('sAuto').checked; ls.set('pitayas-settings', settings); };
    if ($('sWatch')) $('sWatch').onchange = () => setWatchMode($('sWatch').checked);
    $('sCheck').onclick = async () => {
        if (coreReady) return location.reload();
        const v = $('sCheck').querySelector('.set-v');
        if (v) v.innerHTML = '<span class="mini-spin"></span>';
        await checkUpdates(true);
        if (!$('sheet').hidden && $('sCheck')) openSettings();
    };
    if (shell) $('sShell').onclick = () => openShellDownload(shell);
    $('sPc').onclick = () => openPcs(openSettings);
    $('sNotifs').onclick = () => openNotifs(true);
    $('sRoad').onclick = () => openRoadmap(openSettings);
    if ($('sTour')) $('sTour').onclick = () => { closeSheet(); startTour(); };
    $('sMods').onclick = () => openModules();
    $('sDev').onclick = openDeveloper;
    if ($('sAdmin')) $('sAdmin').onclick = openAdmin;
    refreshAccess();   // rola konta (admin) bierze się z serwera — odświeżamy przy każdym otwarciu
}

// ═══════ CO DALEJ (mapa drogowa) ═══════
// Plan z panelu admina (admin.pitayas.eu → Plan / Panel admina w aplikacji); ta sama lista co na pitayas.eu.
const RM_LABEL = { progress: 'W trakcie', planned: 'Planowane', done: 'Wydane' };
// Termin: „soon” → Wkrótce, data RRRR-MM-DD → „15 grudnia 2026”, starszy tekst bez zmian
const fmtEta = (e) => (!e ? '' : e === 'soon' ? 'Wkrótce' : /^\d{4}-\d{2}-\d{2}$/.test(e) ? new Date(`${e}T12:00:00`).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : e);
const roadmapCard = (it) => `
    <div class="rm-item ${esc(it.status)}"><span class="rm-dot"></span>
      <div class="rm-body"><b>${esc(it.title)}</b>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}
        ${it.app || it.eta ? `<div class="rm-tags">${it.app ? `<span>${esc(it.app)}</span>` : ''}${it.eta ? `<span>${esc(fmtEta(it.eta))}</span>` : ''}</div>` : ''}</div>
    </div>`;
function roadmapHtml(items) {
    if (!items.length) return '<p class="hint">Plan jeszcze się pojawi — zajrzyj tu wkrótce.</p>';
    return ['progress', 'planned', 'done'].map((st) => {
        const list = items.filter((i) => i.status === st);
        return list.length ? `<div class="set-label">${RM_LABEL[st]} · ${list.length}</div><div class="rm-list">${list.map(roadmapCard).join('')}</div>` : '';
    }).join('');
}
async function openRoadmap(back) {
    const cached = ls.get('pitayas-roadmap', null);
    openSheet('Co dalej', cached ? roadmapHtml(cached) : '<div class="spinner"></div>', back);
    try {
        const d = await accountFetch('api/roadmap');
        ls.set('pitayas-roadmap', d.items || []);
        if (!$('sheet').hidden && $('sheetTitle').textContent === 'Co dalej') $('sheetBody').innerHTML = roadmapHtml(d.items || []);
    } catch (err) {
        if (!cached && !$('sheet').hidden && $('sheetTitle').textContent === 'Co dalej') $('sheetBody').innerHTML = `<p class="hint warn">Nie mogę pobrać planu (${esc(err.message || err)}).</p>`;
    }
}

// ═══════ PANEL ADMINA (admin.js, wczytywany dopiero przy pierwszym otwarciu) ═══════
// Ikona modułu: zainstalowany (z telefonu) albo z kanału aktualizacji; brak = null
const moduleIcon = (id) => {
    if (installed[id] && installed[id].base) return `${installed[id].base}icon.png`;
    const m = available().find((x) => x.id === id);
    return m ? `${m.src || (m.base ? `${source()}${m.base}` : '')}icon.png` : null;
};
window.PitayasCore = { RM_LABEL, fmtEta, roadmapCard, moduleIcon, $, esc, toast, openSheet, closeSheet, setRow, setIcon: (k, c) => setIcon(k, c), accountFetch: (p, b) => accountFetch(p, b), openSettings: () => adminBack(), refreshNews, refreshAccess: () => refreshAccess() };
let adminBack = () => openSettings();   // „wstecz” z panelu: Ustawienia albo zakładka Konto
function openAdmin(back) {
    adminBack = typeof back === 'function' ? back : openSettings;
    if (window.PitayasAdmin) return window.PitayasAdmin.open();
    const base = (window.PITAYAS_CORE && window.PITAYAS_CORE.base) || 'core/';
    const js = document.createElement('script');
    js.src = `${base}admin.js?v=${CORE_VERSION}`;
    js.onload = () => window.PitayasAdmin && window.PitayasAdmin.open();
    js.onerror = () => toast('Nie udało się wczytać panelu admina — zaktualizuj aplikację', 'err');
    document.body.appendChild(js);
}

// Konto: dane, e-mail, hasło, wylogowanie i usunięcie konta
// Telefon: zakładka na ekranie głównym; aplikacja Watch (bez zakładek): osobna strona
function openAccount() {
    if (APP_MODE !== 'watch') return selectTab('account');
    if (!account.token) return openSettings();
    openSheet('Konto', accountPage(), openSettings);
    bindAccountPage();
}
let accountShown = '';
function renderAccount() {
    if (APP_MODE === 'watch') return;
    const inUse = Boolean(account.token && account.user);
    const html = inUse ? accountPage() : loginHtml('tl');
    if (html === accountShown) return;   // odświeżanie w tle nie kasuje zaznaczeń
    accountShown = html;
    $('tabAccount').innerHTML = html;
    if (inUse) bindAccountPage(); else bindLogin('tl');
}
function accountPage() {
    const u = account.user || {};
    const cloud = APP_MODE === 'watch';   // synchronizacja biblioteki Watch jest tylko w aplikacji Watch na komputerze
    return `
        <div class="acc-hero"><span class="set-av big">${esc((u.name || u.login || '?').trim().slice(0, 1).toUpperCase())}</span>
          <b>${esc(u.name || u.login || '')}</b><small>${esc(u.login || '')}</small></div>
        <div class="set-label">Dane</div>
        <div class="set-group">
          ${setRow(setIcon('user', '#ff4fa6'), 'Nazwa', esc(u.name || 'nie ustawiono'), { id: 'accName' })}
          ${setRow(setIcon('user', '#ff4fa6'), 'Login', esc(u.login || ''), { id: 'accLogin' })}
          ${setRow(setIcon('bell', '#ff4fa6'), 'E-mail', esc(u.email || 'nie ustawiono'), { id: 'accEmail' })}
          ${setRow(setIcon('code', '#5865f2'), 'Discord', u.discord ? 'połączony' : 'nie')}
          ${setRow(setIcon('core', '#7ddc5a'), 'Rola', u.admin ? 'Administrator' : 'Użytkownik')}
        </div>
        <div class="set-group">${setRow(setIcon('user', '#3a8ef0'), u.hasPassword === false ? 'Ustaw hasło' : 'Zmień hasło', null, { id: 'accPass' })}${u.admin ? setRow(setIcon('code', '#4cc38a'), 'Panel admina', null, { id: 'accAdmin' }) : ''}</div>
        <div class="set-label">Dane i prywatność</div>
        <div class="set-group">
          ${cloud ? setRow(setIcon('auto', '#3a8ef0'), 'Synchronizacja w chmurze', null, { toggle: settings.cloudSync !== false, toggleId: 'accCloud', sub: 'Biblioteka i połączone serwisy w Twoim koncie, zaszyfrowane na serwerze. Wyłączone = dane zostają tylko na tym urządzeniu' }) : ''}
          ${setRow(setIcon('user', '#7ddc5a'), 'Zapamiętane logowanie', account.remember === false ? 'do zamknięcia aplikacji' : 'na tym urządzeniu', {})}
          ${setRow(setIcon('code', '#5b6170'), 'Co przetwarzamy', null, { id: 'accPriv', sub: 'Jakie dane zbieramy, po co i jak je chronimy' })}
          ${cloud ? setRow(setIcon('dl', '#ff6b6b'), 'Usuń dane z chmury', null, { id: 'accWipe', sub: 'Kasuje z serwera Twoją bibliotekę (na urządzeniu zostaje)' }) : ''}
        </div>
        <button class="btn danger-btn" id="accOut">Wyloguj</button>
        <button class="btn danger-btn" id="accDel">Usuń konto</button>`;
}
function bindAccountPage() {
    if ($('accCloud')) $('accCloud').onchange = () => { settings.cloudSync = $('accCloud').checked; ls.set('pitayas-settings', settings); toast(settings.cloudSync ? 'Synchronizacja włączona' : 'Synchronizacja wyłączona — dane zostają na urządzeniu'); };
    $('accPriv').onclick = () => openPrivacy(openAccount);
    if ($('accWipe')) $('accWipe').onclick = async () => {
        if (!(await askConfirm('Usunąć z serwera Twoją bibliotekę? Na urządzeniu zostanie.', 'Usuń', true))) return;
        try { const r = await fetch(`${accountServer()}api/sync/watch`, { method: 'DELETE', headers: { Authorization: `Bearer ${account.token}` } }); toast(r.ok ? 'Usunięto dane z chmury' : 'Nie udało się usunąć', r.ok ? '' : 'err'); } catch { toast('Brak połączenia', 'err'); }
    };
    $('accOut').onclick = async () => { if (await askConfirm('Wylogować z konta Pitayas?', 'Wyloguj', true)) logout(); };
    $('accPass').onclick = () => openPassword(openAccount);
    $('accEmail').onclick = () => openEmail(openAccount);
    $('accName').onclick = () => openProfileField('name', openAccount);
    $('accLogin').onclick = () => openProfileField('login', openAccount);
    $('accDel').onclick = () => openDeleteAccount(openAccount);
    if ($('accAdmin')) $('accAdmin').onclick = () => openAdmin(openAccount);
}

// Adres e-mail konta (do kontaktu; puste pole usuwa adres)
function openEmail(backTo = openAccount) {
    const u = account.user || {};
    openSheet('E-mail', `
        <div class="pc-form">
          <div><label for="emVal">Adres e-mail</label><input id="emVal" type="email" value="${esc(u.email || '')}" placeholder="np. ja@example.com" autocapitalize="off" autocomplete="email"></div>
          <button class="btn" id="emSave">Zapisz</button>
          <p class="hint">Adres służy do kontaktu w sprawie konta. Puste pole usuwa adres.</p>
        </div>`, backTo);
    $('emSave').onclick = async () => {
        $('emSave').disabled = true;
        try {
            const r = await accountFetch('api/email', { email: $('emVal').value.trim() });
            account.user = { ...u, ...r.user };
            saveAccount();
            toast('Zapisano adres e-mail');
            backTo();
        } catch (err) { toast(errText(err), 'err'); $('emSave').disabled = false; }
    };
}

// Nazwa (widoczna w aplikacjach) albo login konta — zapis przez POST api/profile; serwer zapisuje to w historii zmian konta
function openProfileField(field, backTo = openAccount) {
    const u = account.user || {};
    const login = field === 'login';
    openSheet(login ? 'Login' : 'Nazwa', `
        <div class="pc-form">
          <div><label for="pfVal">${login ? 'Login' : 'Imię lub nick'}</label><input id="pfVal" value="${esc(login ? u.login || '' : u.name || '')}" maxlength="${login ? 40 : 60}" autocapitalize="off" autocomplete="${login ? 'username' : 'nickname'}"></div>
          <button class="btn" id="pfSave">Zapisz</button>
          <p class="hint">${login ? 'Login: 2–40 znaków (litery, cyfry, . _ - @). Po zmianie logujesz się nowym loginem.' : 'Nazwa wyświetla się w aplikacjach Pitayas.'}</p>
        </div>`, backTo);
    $('pfSave').onclick = async () => {
        const v = $('pfVal').value.trim();
        if (login && !/^[\w.@-]{2,40}$/.test(v)) return toast('Login: 2–40 znaków, litery, cyfry, . _ - @', 'err');
        $('pfSave').disabled = true;
        try {
            const r = await accountFetch('api/profile', { [field]: v });
            account.user = { ...u, ...(r.user || {}) };
            saveAccount();
            accountShown = '';
            toast('Zapisano');
            backTo();
        } catch (err) { toast(errText(err), 'err'); $('pfSave').disabled = false; }
    };
}

// Usunięcie konta Pitayas z serwera (nieodwracalne; hasło wymagane, gdy konto je ma)
function openDeleteAccount(backTo = openAccount) {
    const u = account.user || {};
    openSheet('Usuń konto', `
        <div class="pc-form">
          <p class="hint">Konto „${esc(u.login || '')}” zostanie usunięte z serwera Pitayas razem z danymi. Tego nie da się cofnąć. Aplikacje i moduły na telefonie zostają.</p>
          ${u.hasPassword === false ? '' : '<div><label for="dlPass">Hasło do potwierdzenia</label><input id="dlPass" type="password" autocomplete="current-password"></div>'}
          <button class="btn stop" id="dlGo">Usuń konto na zawsze</button>
        </div>`, backTo);
    $('dlGo').onclick = async () => {
        if (u.hasPassword !== false && !$('dlPass').value) return toast('Wpisz hasło', 'err');
        if (!(await askConfirm('Na pewno usunąć konto? Tego nie da się cofnąć.', 'Usuń konto', true))) return;
        $('dlGo').disabled = true;
        try {
            await accountFetch('api/account/delete', { password: u.hasPassword === false ? '' : $('dlPass').value });
            logoutLocal();
            await refreshAccess();
            toast('Konto zostało usunięte');
            openAccount();
        } catch (err) { toast(errText(err), 'err'); $('dlGo').disabled = false; }
    };
}

// Własne hasło: obecne + nowe (2×). Pozostałe urządzenia zostają wylogowane, to zostaje zalogowane.
function openPassword(backTo = openAccount) {
    const u = account.user || {};
    const noPass = u.hasPassword === false;
    openSheet(noPass ? 'Ustaw hasło' : 'Zmień hasło', `
        <div class="pc-form">
          ${noPass ? '<p class="hint">Logujesz się przez Discord — możesz dodać hasło, żeby logować się też loginem.</p>'
            : '<div><label for="pwOld">Obecne hasło</label><input id="pwOld" type="password" autocomplete="current-password"></div>'}
          <div><label for="pwNew">Nowe hasło (min. 8 znaków)</label><input id="pwNew" type="password" autocomplete="new-password"></div>
          <div><label for="pwNew2">Powtórz nowe hasło</label><input id="pwNew2" type="password" autocomplete="new-password"></div>
          <button class="btn" id="pwSave">Zapisz hasło</button>
          <p class="hint">Inne urządzenia zostaną wylogowane.</p>
        </div>`, backTo);
    $('pwSave').onclick = async () => {
        const nw = $('pwNew').value;
        if (nw.length < 8) return toast('Nowe hasło: co najmniej 8 znaków', 'err');
        if (nw !== $('pwNew2').value) return toast('Hasła się różnią', 'err');
        $('pwSave').disabled = true;
        try {
            await accountFetch('api/password', { oldPassword: noPass ? '' : $('pwOld').value, newPassword: nw });
            account.user = { ...u, hasPassword: true };
            saveAccount();
            toast('Hasło zmienione');
            backTo();
        } catch (err) { toast(err.message || String(err), 'err'); $('pwSave').disabled = false; }
    };
}

// Developer: źródło aktualizacji, diagnostyka i dziennik — schowane, żeby nie straszyły w zwykłych ustawieniach
function openDeveloper() {
    const plug = (p) => (window.Capacitor && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable(p));
    openSheet('Developer', `
        <div class="set-label">Źródło aktualizacji</div>
        <div class="set-group pad">
          <input id="sSource" autocapitalize="off" inputmode="url" placeholder="${esc(DEFAULT_SOURCE)}" value="${esc(settings.source)}">
          <p class="hint">Puste = oficjalny kanał Pitayas na GitHubie. Do testów: adres lokalnego serwera z folderem updates/.</p>
        </div>

        <div class="set-label">Diagnostyka</div>
        <div class="set-group">
          ${[['LocalNotifications', 'Powiadomienia'], ['BackgroundRunner', 'Praca w tle'], ['PitayasGlass', 'Liquid Glass']].map(([p, n]) => setRow('', n, plug(p) ? '<span class="ok">✓</span>' : '<span class="no">✗</span>')).join('')}
          ${setRow('', 'Stan szkła', esc(glassState))}
          ${setRow('', 'Odświeżenia szkła', `${Math.round(glassCalls * 60000 / Math.max(1, Date.now() - glassCallsFrom))}/min`)}
          ${setRow('', 'Serwer kont', esc(accountServer().replace(/^https?:\/\//, '').replace(/\/$/, '')))}
        </div>

        <div id="devAndroid"></div>

        ${jsErrors.length ? `<div class="set-label">Błędy</div><div class="log">${jsErrors.map((e) => `<div class="err">${esc(e)}</div>`).join('')}</div>` : ''}

        <div class="set-label">Dziennik aktualizacji <button class="link" id="sClearLog">Wyczyść</button></div>
        <div class="log">${updateLog.length ? updateLog.map((e) => `<div class="${e.error ? 'err' : ''}"><small>${esc(new Date(e.t).toLocaleString('pl-PL'))}</small>${esc(e.text)}</div>`).join('') : '<div><small>Pusto</small></div>'}</div>`, openSettings);
    $('sSource').onchange = () => { settings.source = $('sSource').value.trim(); manifest = null; ls.set('pitayas-settings', settings); toast('Źródło zapisane'); };
    $('sClearLog').onclick = () => { updateLog.length = 0; ls.set('pitayas-update-log', updateLog); openDeveloper(); };
    renderDevAndroid();
}

// ═══════ ANDROID: aplikacja domowa, start po włączeniu, ekran (aplikacja 0.2.5+) ═══════
const device = () => (hasPlugin('PitayasDevice') ? Plugins.PitayasDevice : null);
let dimTimer = null, dimmed = false;
function applyScreenMode() {
    const d = device();
    if (!d) return;
    const mode = settings.screenMode || 'normal';
    d.keepScreenOn({ on: mode !== 'normal' }).catch(() => {});
    clearTimeout(dimTimer);
    if (dimmed) { dimmed = false; d.setBrightness({ value: -1 }).catch(() => {}); }
    // Przyciemnianie: po minucie bez dotyku jasność spada prawie do zera, ekran się nie wyłącza
    if (mode === 'dim') dimTimer = setTimeout(() => { dimmed = true; d.setBrightness({ value: 0.02 }).catch(() => {}); }, 60000);
}
['touchstart', 'keydown', 'pointerdown'].forEach((ev) => document.addEventListener(ev, () => { if ((settings.screenMode || 'normal') === 'dim') applyScreenMode(); }, { passive: true, capture: true }));

async function renderDevAndroid() {
    const box = $('devAndroid'), d = device();
    if (!box || !d) return;
    let st = {};
    try { st = await d.getState(); } catch {}
    const mode = settings.screenMode || 'normal';
    box.innerHTML = `
        <div class="set-label">Android</div>
        <div class="set-group">
          ${setRow(setIcon('phone', '#ff4fa6'), 'Aplikacja domowa', null, { toggle: st.home, toggleId: 'dHome', sub: st.defaultHome ? 'Pitayas jest ekranem głównym' : 'Startuje z telefonem jako ekran główny' })}
          ${setRow(setIcon('refresh', '#7ddc5a'), 'Uruchamiaj po włączeniu telefonu', null, { toggle: st.boot, toggleId: 'dBoot', sub: st.boot && !st.overlay ? 'Zezwól na „Wyświetlanie nad innymi aplikacjami”' : 'Bez ustawiania jako ekran główny' })}
          ${typeof st.fullscreen === 'boolean' ? setRow(setIcon('phone', '#3a8ef0'), 'Pełny ekran', null, { toggle: st.fullscreen, toggleId: 'dFull', sub: 'Bez paska stanu i nawigacji — przeciągnij od krawędzi, by je pokazać' }) : ''}
        </div>
        <div class="set-label">Ekran</div>
        <div class="seg">${[['normal', 'Normalnie'], ['on', 'Nie wygaszaj'], ['dim', 'Przyciemniaj']].map(([v, l]) => `<button data-mode="${v}" class="${mode === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <p class="hint">„Przyciemniaj” — ekran się nie wyłącza, po minucie bez dotyku jasność spada prawie do zera; dotknięcie przywraca jasność.</p>`;
    $('dHome').onchange = async () => { await d.setHome({ enabled: $('dHome').checked }).catch(() => {}); setTimeout(renderDevAndroid, 1500); };
    $('dBoot').onchange = async () => { await d.setBoot({ enabled: $('dBoot').checked }).catch(() => {}); setTimeout(renderDevAndroid, 1500); };
    if ($('dFull')) $('dFull').onchange = () => d.setFullscreen({ enabled: $('dFull').checked }).catch(() => {});
    box.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => {
        settings.screenMode = b.dataset.mode;
        ls.set('pitayas-settings', settings);
        applyScreenMode();
        renderDevAndroid();
    }));
}
$('setBtn').onclick = openSettings;
$('setBtn').insertAdjacentHTML('beforebegin', '<button class="bar-btn bell glass" id="bellBtn" title="Powiadomienia"><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><span class="badge"></span></button>');
$('setBtn').classList.add('glass');
$('bellBtn').onclick = openNotifs;
$('bellBtn').dataset.glass = 'bell';
$('setBtn').dataset.glass = 'gearshape';

// ═══════ LIQUID GLASS (iOS 26, aplikacja 0.2.0+) ═══════
// Natywna wtyczka PitayasGlass stawia prawdziwe szklane przyciski (UIButton .glass()) nad przyciskami HTML.
// Przycisk HTML zostaje pod spodem (niewidoczny) i to on obsługuje kliknięcie.
// Szkło leży NAD stroną, więc każdy ruch strony musi być powtórzony natywnie — zawsze o klatkę później (miganie).
// Dlatego szkło dostają tylko przyciski, które stoją w miejscu: pasek startu, pasek modułu, nagłówek okna.
// W trakcie gestu przeciągania szkło znika na chwilę (glassHold), a widać zwykłe matowe przyciski.
let glassBar = false;    // aplikacja 1.0.5+ (iOS 26): natywny pasek zakładek (UIGlassEffect), tap wraca z numerem zakładki
let glassTabs = false;   // wtyczka umie przyciski z napisem (titles): zakładki to trzy szklane kapsuły. UISegmentedControl nie ma szkła w tle, tylko szarą płytkę
let glassOn = false, glassFrame = 0, glassHold = false, glassState = 'brak wtyczki (aplikacja < 0.2.0)';
let glassLast = '', glassCalls = 0, glassCallsFrom = Date.now();
const GLASS_PLACES = '#home > .head, .navbar, .view > .bar, .sheet-head';
function setGlassHold(on) {
    if (glassHold === on) return;
    glassHold = on;
    syncGlass();
}
function syncGlass() {
    if (!glassOn || glassFrame) return;
    glassFrame = requestAnimationFrame(() => {
        glassFrame = 0;
        // Otwarte okienko zasłania ekran — wtedy szklane są tylko przyciski w okienku
        const blocked = glassHold || document.querySelector('.critical, .egg-lock, .egg-lab, .md-player, .notif-pop.show');
        const sheetOpen = !$('sheet').hidden;
        const scope = sheetOpen ? $('sheet') : document;
        const buttons = blocked ? [] : [...scope.querySelectorAll('[data-glass]')].filter((el) => {
            if (!el.closest(GLASS_PLACES) || (!sheetOpen && $('sheet').contains(el))) return false;
            if (el.offsetParent === null || el.disabled || (el.dataset.nav && (!(glassTabs || glassBar) || $('tour') || $('home').hidden))) return false;
            const view = el.closest('.view');
            return !view || !view.hidden;
        }).map((el, i) => {
            const r = el.getBoundingClientRect();
            if (!el.id) el.id = `glass${i}-${Date.now().toString(36)}`;
            if (el.dataset.nav && glassBar) {
                if (el.dataset.nav !== 'home') return null;   // jeden pasek za wszystkie trzy przyciski
                const b = $('navbar').getBoundingClientRect(), all = [...$('navbar').querySelectorAll('[data-nav]')];
                return { id: 'navbar', kind: 'bar', items: all.map((x) => x.querySelector('span').textContent), symbols: all.map((x) => x.dataset.glass), selected: Object.keys(TABS).indexOf(tab), tint: '#ff4fa6',
                    x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) };
            }
            if (el.dataset.nav) {
                const on = el.dataset.nav === tab, w = Math.round(r.width) - 8;
                return { id: el.id, symbol: w < 104 ? '' : el.dataset.glass, title: el.querySelector('span').textContent, x: Math.round(r.left) + 4, y: Math.round(r.top), w, h: Math.round(r.height), badge: '', style: on ? 'prominent' : 'normal', tint: on ? '#ff4fa6' : '' };
            }
            return { id: el.id, symbol: el.dataset.glass, title: '', x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), badge: el.dataset.badge || '', style: 'normal', tint: '' };
        }).filter((x) => x && x.w >= 4);
        const ids = new Set(buttons.map((x) => x.id));
        document.querySelectorAll('[data-glass]').forEach((el) => el.classList.toggle('glass-host', ids.has(el.id)));
        document.documentElement.classList.toggle('native-glass', !glassHold);
        $('navbar').classList.toggle('glass-host', ids.has('nav-home') || ids.has('navbar'));
        const payload = JSON.stringify(buttons);
        if (payload === glassLast) return;
        glassLast = payload;
        glassCalls++;
        Plugins.PitayasGlass.setButtons({ buttons }).then((r) => {
            if (buttons.length && (!r || typeof r.placed !== 'number' || r.placed < buttons.length)) disableGlass();
        }).catch(disableGlass);
    });
}
function disableGlass(err) {
    glassState = `wyłączone: ${err && err.message ? err.message : 'nie postawiło przycisków'}`;
    if (!glassOn) return;
    glassOn = false;
    document.documentElement.classList.remove('native-glass');
    document.querySelectorAll('.glass-host').forEach((el) => el.classList.remove('glass-host'));
    Plugins.PitayasGlass.setButtons({ buttons: [] }).catch(() => {});
}
// Wyłącznik awaryjny: "flags": { "glass": false } w updates/manifest.json wyłącza natywne szkło na wszystkich telefonach
// (rdzeń czyta kanał przy starcie, bez dotykania ekranu — działa nawet, gdyby szkło blokowało dotyk).
const GLASS_ENABLED = !ls.get('pitayas-glass-off', false);
if (!GLASS_ENABLED && hasPlugin('PitayasGlass')) {
    glassState = 'wyłączone (naprawiam)';
    safely(() => Plugins.PitayasGlass.setButtons({ buttons: [] }));
}
if (GLASS_ENABLED && hasPlugin('PitayasGlass')) {
    glassState = 'sprawdzam…';
    Plugins.PitayasGlass.isSupported().then((r) => {
        if (!r.supported) { glassState = 'niedostępne (iOS < 26)'; return; }
        glassOn = true;
        glassBar = Boolean(r.tabs);
        glassTabs = Boolean(r.titles && r.textStable);
        glassState = 'aktywne';
        Plugins.PitayasGlass.addListener('tap', (e) => {
            const el = document.getElementById(e.id);
            if (e.id === 'navbar') { const b = $('navbar').querySelectorAll('[data-nav]')[e.index]; if (b) b.click(); } else if (el) el.click();
        });
        // Przyciski szkła stoją w miejscu — przeliczamy tylko, gdy coś się pojawia/znika (bez przewijania i animacji)
        new MutationObserver(syncGlass).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
        addEventListener('resize', syncGlass);
        // Tuż po starcie iPhone zmienia wysokość strony bez zdarzenia „resize” i pasek zostawał za wysoko. Samo sprawdzenie jest
        // tanie: gdy nic się nie przesunęło, do wtyczki nic nie idzie.
        setInterval(syncGlass, 1000);
        syncGlass();
    }).catch(() => {});
}
if (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios') document.documentElement.classList.add('ios');

// ═══════ EASTER EGG: 5× logo ═══════
// Kod (egg.js) wczytujemy dopiero teraz — leży obok app.js, w tym samym folderze rdzenia
let logoTaps = [];
document.querySelector('.head-logo').addEventListener('click', () => {
    const now = Date.now();
    logoTaps = logoTaps.filter((t) => now - t < 1500).concat(now);
    if (logoTaps.length < 5) return;
    logoTaps = [];
    if (navigator.vibrate) navigator.vibrate(25);
    const start = () => window.PitayasEgg && window.PitayasEgg.start();
    if (window.PitayasEgg) return start();
    const base = (window.PITAYAS_CORE && window.PITAYAS_CORE.base) || 'core/';
    const js = document.createElement('script');
    js.src = `${base}egg.js?v=${CORE_VERSION}`;
    js.onload = start;
    document.body.appendChild(js);
});

// ═══════ ODŚWIEŻANIE: mocne przeciągnięcie w dół na ekranie startowym ═══════
// Sprawdza aktualizacje i przeładowuje aplikację (nowy rdzeń i moduły od razu w użyciu)
(() => {
    const PULL = 130;   // „mocno” — tyle trzeba przeciągnąć (po oporze), żeby odświeżyć
    const home = $('home'), ptr = $('ptr');
    let y0 = null, dist = 0, busy = false;
    const show = (d) => {
        ptr.style.transform = `translate(-50%, ${Math.min(d, PULL + 30) - 60}px) rotate(${d * 2.4}deg)`;
        ptr.style.opacity = Math.min(1, d / 60);
        ptr.classList.toggle('ready', d >= PULL);
    };
    home.addEventListener('touchstart', (e) => {
        if (busy || home.hidden || home.scrollTop > 0 || !$('sheet').hidden || e.touches.length > 1) return;
        y0 = e.touches[0].clientY; dist = 0;
        ptr.classList.remove('back');
    }, { passive: true });
    home.addEventListener('touchmove', (e) => {
        if (y0 == null) return;
        const dy = e.touches[0].clientY - y0;
        if (dy <= 0 || home.scrollTop > 0) { dist = 0; show(0); return; }
        dist = dy * 0.55;   // opór: palec musi przejechać ok. 240 px
        show(dist);
    }, { passive: true });
    const end = async () => {
        if (y0 == null) return;
        y0 = null;
        if (dist < PULL) { ptr.classList.add('back'); show(0); return; }
        busy = true;
        ptr.classList.add('spin');
        if (navigator.vibrate) navigator.vibrate(20);
        try { await Promise.race([checkUpdates(false), new Promise((r) => setTimeout(r, 6000))]); } catch {}
        location.reload();
    };
    home.addEventListener('touchend', end);
    home.addEventListener('touchcancel', () => { y0 = null; ptr.classList.add('back'); show(0); });
})();

// ═══════ GESTY JAK NA iPHONIE ═══════
// Przesunięcie od lewej krawędzi w prawo = wstecz (arkusz → poprzedni ekran / zamknij, moduł → start).
// Przeciągnięcie arkusza w dół (gdy jest przewinięty na górę) = zamknij.
(() => {
    const EDGE = 28;   // tyle px od lewej krawędzi musi zacząć się gest „wstecz”
    let g = null;      // { kind: 'back' | 'down', el, x0, y0, t0, d, locked }
    const ease = 'transform .25s cubic-bezier(.2,.8,.3,1), opacity .25s';
    // Szkło (iOS 26) nie nadąża za przeciąganym ekranem — na czas gestu je chowamy (setGlassHold)
    const hold = (on) => { if (typeof setGlassHold === 'function') setGlassHold(on); };
    const target = () => (!$('sheet').hidden ? $('sheet').querySelector('.sheet-card') : activeView ? activeView.view : null);
    // Przy cofaniu z modułu pod spodem widać ekran startowy
    const peekHome = (on) => { if (activeView && $('sheet').hidden) $('home').hidden = !on; };
    const reset = (el) => {
        el.style.transition = ease; el.style.transform = ''; el.style.opacity = '';
        setTimeout(() => { el.style.transition = ''; peekHome(false); hold(false); }, 260);
    };
    // Strona (Ustawienia, Panel admina…): poprzednia strona pojawia się od razu pod wyjeżdżającą kopią tej,
    // którą przesuwałeś — bez mrugnięcia ekranem startowym pod spodem (tak jak w iOS).
    const finishPage = (el, action) => {
        const ghost = document.createElement('div');
        ghost.className = 'sheet sheet-ghost';
        const card = el.cloneNode(true);
        card.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        card.style.transition = 'none';
        card.style.transform = el.style.transform || 'translateX(0px)';
        ghost.appendChild(card);
        document.body.appendChild(ghost);
        el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = '';
        action();   // poprzednia strona (albo ekran startowy) jest już pod spodem
        requestAnimationFrame(() => requestAnimationFrame(() => { card.style.transition = ease; card.style.transform = `translateX(${innerWidth}px)`; }));
        setTimeout(() => { ghost.remove(); hold(false); }, 280);
    };
    const finish = (el, transform, action) => {
        if (el.classList.contains('sheet-card')) return finishPage(el, action);
        el.style.transition = ease; el.style.transform = transform;
        setTimeout(() => {
            action();
            el.style.transition = ''; el.style.transform = ''; el.style.opacity = '';
            hold(false);
        }, 240);
    };
    const back = () => {
        if (!$('sheet').hidden) return goBack();
        if (activeView) showHome();
    };
    // iOS potrafi nie wysłać końca dotyku (system albo natywna warstwa szkła przejmie palec) — wtedy ekran
    // zostałby przesunięty. Strażnik: brak ruchu przez 0,7 s albo nowy dotyk = koniec gestu.
    let watchdog = 0;
    const arm = () => { clearTimeout(watchdog); watchdog = setTimeout(end, 700); };
    document.addEventListener('touchstart', (e) => {
        if (g && g.locked) end();
        g = null;
        if (e.touches.length > 1 || document.querySelector('.egg-lock') || (window.PitayasEgg && window.PitayasEgg.onClose)) return;
        const t = e.touches[0], el = target();
        if (!el) return;
        if (t.clientX <= EDGE) g = { kind: 'back', el };
        if (g) Object.assign(g, { x0: t.clientX, y0: t.clientY, t0: Date.now(), d: 0, locked: false });
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
        if (!g) return;
        const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0;
        if (!g.locked) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            // gest musi iść w swoim kierunku, inaczej oddajemy go przewijaniu / suwakom
            const ok = g.kind === 'back' ? dx > 0 && Math.abs(dx) > Math.abs(dy) : dy > 0 && Math.abs(dy) > Math.abs(dx) && $('sheetBody').scrollTop <= 0;
            if (!ok) { g = null; return; }
            g.locked = true;
            hold(true);
            if (g.kind === 'back') peekHome(true);
        }
        if (e.cancelable) e.preventDefault();
        arm();
        g.d = Math.max(0, g.kind === 'back' ? dx : dy);
        g.el.style.transition = 'none';
        g.el.style.transform = g.kind === 'back' ? `translateX(${g.d}px)` : `translateY(${g.d}px)`;
    }, { passive: false });
    function end() {
        clearTimeout(watchdog);
        if (!g) return;
        const { kind, el, d, t0, locked } = g;
        g = null;
        if (!locked) return;
        const size = kind === 'back' ? innerWidth : el.offsetHeight;
        const fast = d / Math.max(1, Date.now() - t0) > 0.6;   // szybki ruch wystarczy nawet na krótkim odcinku
        if (d > size * 0.33 || (fast && d > 40)) {
            if (navigator.vibrate) navigator.vibrate(8);
            finish(el, kind === 'back' ? `translateX(${innerWidth}px)` : `translateY(${size}px)`, kind === 'back' ? back : closeSheet);
        } else reset(el);
    }
    document.addEventListener('touchend', (e) => { if (!e.touches.length) end(); });
    document.addEventListener('touchcancel', () => { clearTimeout(watchdog); if (g && g.locked) reset(g.el); g = null; });
})();

// ═══════ PRZYCISK „WSTECZ” (Android) I PRACA W TLE ═══════
if (Plugins.App) {
    Plugins.App.addListener('backButton', () => {
        const lock = document.querySelector('.egg-lock');
        if (lock) return lock.remove();
        if (window.PitayasEgg && window.PitayasEgg.onClose) return window.PitayasEgg.onClose();
        if (!$('sheet').hidden) return sheetBack ? sheetBack() : closeSheet();
        if (activeView) return showHome();
        if (tab !== 'home') return selectTab('home');
        Plugins.App.minimizeApp();
    });
    Plugins.App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive && activeView && defs[activeView.id] && defs[activeView.id].pause) defs[activeView.id].pause();
        if (isActive && activeView && defs[activeView.id] && defs[activeView.id].resume) defs[activeView.id].resume();
        if (isActive && !activeView) { refreshStatus(); checkUpdates(false); refreshAccess(); }
        if (isActive) refreshNotifs();
    });
}

// ═══════ BLOKADA (zdalne wyłączenie aplikacji z panelu Pitayas) ═══════
// Sprawdzana tylko przy uruchomieniu: po wyłączeniu blokady wystarczy uruchomić aplikację na nowo.
async function checkRemoteLock() {
    try {
        const { lock } = await accountFetch('api/status');
        if (!lock || !lock.on) return;
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#121116;color:#f3f1f6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px;text-align:center;touch-action:none;user-select:none';
        const h = document.createElement('div'); h.style.cssText = 'font-size:22px;font-weight:700;color:#ff4fa6'; h.textContent = 'Aplikacja wyłączona';
        const p = document.createElement('div'); p.style.cssText = 'font-size:15px;opacity:.8;white-space:pre-wrap;max-width:420px'; p.textContent = lock.message || 'Aplikacja jest chwilowo niedostępna.';
        el.append(h, p);
        ['click', 'touchstart', 'touchmove', 'keydown', 'contextmenu'].forEach((t) => el.addEventListener(t, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false }));
        document.body.appendChild(el);
    } catch { /* brak sieci albo serwera — nie blokujemy */ }
}

// ═══════ START ═══════
checkRemoteLock();
renderHome();
renderAccount();
window.PITAYAS_CORE_OK = true;   // powłoka wie, że rdzeń się uruchomił
// Komputer bez modułu Watch: pobieramy go sami (czekamy, aż kanał aktualizacji się wczyta)
if (IS_DESKTOP && settings.watchMode !== false) {
    let tries = 0;
    const iv = setInterval(async () => {
        if (installed.watch || ++tries > 40) return clearInterval(iv);
        const entry = available().find((m) => m.id === 'watch');
        if (!entry) return;
        clearInterval(iv);
        try { await installModule(entry); showHome(true); openModule('watch'); } catch (err) { toast(errText(err), 'err'); }
    }, 1500);
}
// Dwa wyglądy aplikacji Watch: komputer (okno, mysz) i telewizor (pełny ekran, duży interfejs, pilot) — wybiera aplikacja, przełączasz w Ustawieniach
if (APP_MODE === 'watch') {
    document.documentElement.classList.add('app-watch');
    const setUi = (m) => { document.documentElement.classList.remove('ui-pc', 'ui-tv'); document.documentElement.classList.add(m === 'tv' ? 'ui-tv' : 'ui-pc'); };
    setUi('pc');
    if (window.PitayasDesktop) window.PitayasDesktop.uiMode().then(setUi).catch(() => {});
    window.pitayasSetUi = (m) => window.PitayasDesktop.setUiMode(m).then((r) => { setUi(r); return r; });
}
// Telewizor sparowany z telefonem dostaje konto Pitayas z telefonu
window.addEventListener('pitayas-tv-account', (e) => {
    const d = e.detail || {};
    if (!d.token || !d.user || !/^https:\/\//.test(d.server || '')) return;
    if (account.token === d.token) return;
    account.server = d.server;
    rememberPref = true;
    setLogin({ token: d.token, user: d.user });
});
// Pilot / klawiatura w aplikacji na komputerze: strzałki przesuwają zaznaczenie, Enter wybiera, Esc / Backspace wraca
if (IS_DESKTOP) {
    const SEL = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .tile, .set-row.tap';
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && el.offsetParent !== null && !el.disabled; };
    const scope = () => {
        if (!$('sheet').hidden) return $('sheet');
        return activeView ? activeView.view : $('home');
    };
    const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    function moveFocus(dir) {
        const items = [...scope().querySelectorAll(SEL)].filter(vis);
        if (!items.length) return;
        const cur = items.includes(document.activeElement) ? document.activeElement : null;
        if (!cur) { items[0].focus(); return; }
        const c = centre(cur.getBoundingClientRect());
        let best = null, bestScore = Infinity;
        for (const el of items) {
            if (el === cur) continue;
            const p = centre(el.getBoundingClientRect());
            const dx = p.x - c.x, dy = p.y - c.y;
            const along = dir === 'ArrowRight' ? dx : dir === 'ArrowLeft' ? -dx : dir === 'ArrowDown' ? dy : -dy;
            if (along <= 4) continue;
            const across = Math.abs(dir === 'ArrowRight' || dir === 'ArrowLeft' ? dy : dx);
            const score = along + across * 2.2;
            if (score < bestScore) { bestScore = score; best = el; }
        }
        if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }
    document.addEventListener('keydown', (e) => {
        const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && !['checkbox', 'button'].includes(t.type);
        if (e.key.startsWith('Arrow') && !typing) { e.preventDefault(); moveFocus(e.key); }
        else if (e.key === 'Enter' && t && t !== document.body && !typing && t.tagName !== 'BUTTON' && t.click) { e.preventDefault(); t.click(); }
        else if ((e.key === 'Escape' || (e.key === 'Backspace' && !typing) || e.key === 'BrowserBack') && !e.defaultPrevented) {
            e.preventDefault();
            if (!$('sheet').hidden) return goBack();
            const back = activeView && activeView.view.querySelector('[data-back2], .wt-back, [data-back]');
            if (back) back.click();
        }
    });
    const st = document.createElement('style');
    st.textContent = ':focus-visible { outline: 3px solid #ff4fa6 !important; outline-offset: 2px; border-radius: 10px; } button, .tile, .wt-card { cursor: pointer; }';
    document.head.appendChild(st);
    setTimeout(() => { const f = scope().querySelector(SEL); if (f && document.activeElement === document.body) f.focus(); }, 1200);
}
Promise.all(Object.values(installed).map(injectModule)).then(() => { renderTiles(); if (watchModeOn() && !activeView) openModule('watch'); });
setInterval(() => { if (!activeView && document.visibilityState === 'visible') refreshStatus(); }, 5000);
(Plugins.App && NATIVE ? Plugins.App.getInfo().then((i) => { shellVersion = i.version; }).catch(() => {}) : Promise.resolve())
    .then(loadBundled)
    .then(() => { applyScreenMode(); refreshAccess(); askNotifyPermission().finally(refreshNotifs); setInterval(refreshNotifs, 5 * 60 * 1000); return checkUpdates(false); })
    .then(() => {
        const next = () => {
            if (!Object.keys(installed).length) openModules();
            else if (!pcs.list.length && APP_MODE !== 'watch' && Object.values(installed).some((m) => needsPc(m) && !isHidden(m.id))) editPc(null);   // Media i Transfer nie potrzebują komputera
        };
        if (APP_MODE !== 'watch' && !ls.get('pitayas-tour', false)) startTour(next); else next();
    });
})();
