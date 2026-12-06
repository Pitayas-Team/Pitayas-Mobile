// ═══════ PITAYAS OSINT — MODUŁ ═══════
//  • Osoby — katalog osób (dane, konta i linki, notatki, zdjęcie). Działa bez komputera; po zalogowaniu na konto Pitayas
//    zapisuje się na account.pitayas.eu i jest ten sam na telefonach i w Pitayas Osint na komputerze (sync.js — ten sam
//    plik co Pitayas-Osint/shared/sync.js, kopiowany przy `npm run channel`).
//  • Szukaj — wyszukiwanie uruchamia Pitayas Osint na komputerze (port 8199, ta sama sieć, to samo konto Pitayas):
//    ~940 serwisów, e-mail, telefon, domena, IP, imię i nazwisko. Telefon pokazuje podsumowanie, konta, profile i tropy.
(() => {
    const BASE = document.currentScript.src.replace(/[^/]*$/, '');
    const Cap = window.Capacitor;
    const Plugins = (Cap && Cap.Plugins) || {};
    const KEY = 'pitayas-osint';
    const DEFAULT_SYNC = 'https://account.pitayas.eu/';

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const nowIso = () => new Date().toISOString();
    const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
    const initials = (n) => String(n || '?').split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase();
    const ago = (iso) => { if (!iso) return ''; const s = Math.round((Date.now() - new Date(iso)) / 1000); return s < 60 ? 'przed chwilą' : s < 3600 ? `${Math.round(s / 60)} min temu` : new Date(iso).toLocaleString('pl-PL'); };
    const host = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

    const ID_TYPES = [['username', 'Nazwa użytkownika'], ['email', 'E-mail'], ['phone', 'Telefon'], ['name', 'Imię i nazwisko'], ['domain', 'Domena / strona'], ['ip', 'Adres IP'], ['other', 'Inne']];
    const typeLabel = (t) => (ID_TYPES.find((x) => x[0] === t) || [t, t])[1];
    const FACTS = [['names', 'Imiona i nazwy', 'name'], ['usernames', 'Nazwy użytkownika', 'username'], ['emails', 'E-maile', 'email'], ['phones', 'Telefony', 'phone'],
        ['locations', 'Miejscowości', ''], ['addresses', 'Adresy', ''], ['companies', 'Firmy, organizacje, dostawcy', ''], ['dates', 'Daty', ''],
        ['websites', 'Strony i profile', ''], ['ips', 'Adresy IP', 'ip'], ['bios', 'Opisy z profili', ''], ['other', 'Inne', '']];

    // Prosta rozpoznawarka (komputer i tak sprawdza dokładnie)
    function guessType(v) {
        v = String(v || '').trim();
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'email';
        if (/^\+?[\d\s()-]{7,}$/.test(v) && v.replace(/\D/g, '').length >= 7) return 'phone';
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return 'ip';
        if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(v) && !/\s/.test(v)) return 'domain';
        if (/\s/.test(v)) return 'name';
        return 'username';
    }

    // ───── Dane na telefonie ─────
    const db = (() => {
        let d = null;
        try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
        return Object.assign({ people: [], deleted: {} }, d || {});
    })();
    const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ people: db.people, deleted: db.deleted, sync: db.sync })); } catch {} };

    // Zdjęcia osób w IndexedDB (localStorage ma za mało miejsca): id → { at, data } (JPEG base64)
    const photos = new Map();
    const idb = (() => {
        let p = null;
        const open = () => p || (p = new Promise((ok, no) => {
            const r = indexedDB.open('pitayas-osint', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('photos');
            r.onsuccess = () => ok(r.result);
            r.onerror = () => no(r.error);
        }));
        const tx = async (mode, fn) => {
            const d = await open();
            return new Promise((ok, no) => { const t = d.transaction('photos', mode); const req = fn(t.objectStore('photos')); t.oncomplete = () => ok(req && req.result); t.onerror = () => no(t.error); });
        };
        return {
            async load() {
                const d = await open();
                return new Promise((ok) => {
                    const out = new Map();
                    const c = d.transaction('photos').objectStore('photos').openCursor();
                    c.onsuccess = () => { const cur = c.result; if (cur) { out.set(cur.key, cur.value); cur.continue(); } else ok(out); };
                    c.onerror = () => ok(out);
                });
            },
            put: (id, v) => tx('readwrite', (s) => s.put(v, id)).catch(() => {}),
            del: (id) => tx('readwrite', (s) => s.delete(id)).catch(() => {}),
        };
    })();
    const photosReady = idb.load().then((m) => { m.forEach((v, k) => photos.set(k, v)); }).catch(() => {});
    const photoUrl = (id) => (photos.get(id) ? `data:image/jpeg;base64,${photos.get(id).data}` : '');

    function clean(p) {
        const uniq = (arr, key) => arr.filter((x, i) => arr.findIndex((y) => key(y) === key(x)) === i);
        const now = nowIso();
        return {
            ...p,
            name: String(p.name || '').trim() || 'Bez nazwy',
            note: String(p.note || ''),
            tags: [...new Set((p.tags || []).map((t) => String(t).trim()).filter(Boolean))],
            identifiers: uniq((p.identifiers || []).map((i) => ({ type: i.type || 'other', value: String(i.value || '').trim(), note: String(i.note || ''), addedAt: i.addedAt || now })).filter((i) => i.value), (i) => `${i.type}:${i.value.toLowerCase()}`),
            links: uniq((p.links || []).map((l) => ({ url: String(l.url || '').trim(), title: String(l.title || ''), note: String(l.note || ''), addedAt: l.addedAt || now })).filter((l) => /^https?:\/\//i.test(l.url)), (l) => l.url.replace(/\/+$/, '').toLowerCase()),
            createdAt: p.createdAt || now,
            updatedAt: now,
        };
    }
    const person = (id) => db.people.find((p) => p.id === id);
    function savePerson(p) {
        const c = clean(p);
        db.people = [...db.people.filter((x) => x.id !== c.id), c];
        persist();
        changed();
        return c;
    }
    function removePerson(id) {
        db.people = db.people.filter((x) => x.id !== id);
        db.deleted[id] = nowIso();
        photos.delete(id);
        idb.del(id);
        persist();
        changed();
    }
    async function setPhoto(id, file) {
        const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Nie udało się wczytać zdjęcia')); i.src = URL.createObjectURL(file); });
        const max = 240, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        const at = nowIso();
        const v = { at, data: c.toDataURL('image/jpeg', 0.72).split(',')[1] };
        photos.set(id, v);
        await idb.put(id, v);
        const p = person(id);
        if (p) savePerson({ ...p, photoAt: at });
    }

    // ───── Synchronizacja z kontem Pitayas ─────
    let api = null, el = null, sync = null, syncState = db.sync || null, syncTimer = null;
    const S = () => window.PitayasOsintSync;
    const syncServer = () => {
        const a = api && api.account();
        if (!a) return '';
        // Konto Pitayas: dane osób trzymamy na account.pitayas.eu (ten sam serwer i te same sesje co admin.pitayas.eu)
        return /\/\/admin\.pitayas\.eu\/?$/.test(a.server) ? DEFAULT_SYNC : a.server;
    };
    let syncLoaded = null;
    function loadSync() {
        if (window.PitayasOsintSync) return Promise.resolve();
        if (syncLoaded) return syncLoaded;
        syncLoaded = new Promise((ok, no) => {
            const js = document.createElement('script');
            js.src = `${BASE}sync.js`; js.dataset.module = 'osint';
            js.onload = ok; js.onerror = () => { syncLoaded = null; no(new Error('Brak pliku sync.js')); };
            document.body.appendChild(js);
        });
        return syncLoaded;
    }
    async function syncClient() {
        if (sync) return sync;
        await loadSync();
        await photosReady;
        sync = S().createClient({
            server: syncServer,
            token: () => (api && api.account() ? api.account().token : ''),
            local: {
                snapshot: () => ({ people: db.people, deleted: db.deleted }),
                apply(merged) {
                    const next = S().mergePeople({ people: db.people, deleted: db.deleted }, merged);
                    const ids = new Set(next.people.map((p) => p.id));
                    for (const p of db.people) if (!ids.has(p.id)) { photos.delete(p.id); idb.del(p.id); }
                    db.people = next.people;
                    db.deleted = next.deleted;
                    persist();
                    if (el && view.page !== 'person') render();
                },
                photos() { const o = {}; for (const p of db.people) { const ph = photos.get(p.id); if (ph) o[p.id] = ph; } return o; },
                async setPhotos(map) { for (const [id, v] of Object.entries(map)) { photos.set(id, v); await idb.put(id, v); } if (el) render(); },
            },
        });
        sync.onStatus((s) => { syncState = s; db.sync = s; persist(); drawSync(); });
        return sync;
    }
    async function runSync() {
        if (!api || !api.account()) { drawSync(); return; }
        try { await (await syncClient()).run(); } catch (err) { syncState = { state: 'error', error: err.message }; drawSync(); }
    }
    function changed() {
        if (!api || !api.account()) return;
        syncClient().then((c) => c.soon()).catch(() => {});
    }
    function syncText() {
        if (!api || !api.account()) return 'Tylko na tym telefonie — zaloguj się na konto Pitayas, aby mieć osoby na wszystkich urządzeniach.';
        const s = syncState || {};
        if (s.state === 'syncing') return 'Synchronizuję z kontem Pitayas…';
        if (s.state === 'error') return `Błąd synchronizacji: ${s.error}`;
        if (s.state === 'ok') return `Na koncie Pitayas · zsynchronizowano ${ago(s.at)}`;
        return 'Na koncie Pitayas';
    }
    function drawSync() {
        const n = el && el.querySelector('[data-sync-text]');
        if (n) { n.textContent = syncText(); n.classList.toggle('err', Boolean(syncState && syncState.state === 'error' && api && api.account())); }
    }

    // ───── Komputer (Pitayas Osint, port 8199) ─────
    let pcInfo = null, probeTimer = null;
    async function pc(path, body, timeout = 12000) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeout);
        const a = api.account();
        try {
            const r = await fetch(api.url(path), {
                method: body === undefined ? 'GET' : 'POST',
                headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(a ? { Authorization: `Bearer ${a.token}` } : {}) },
                body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: ctrl.signal,
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
            return data;
        } catch (err) {
            if (err.name === 'AbortError') throw new Error('Komputer nie odpowiada');
            throw err;
        } finally { clearTimeout(timer); }
    }
    async function probePc() {
        const was = pcInfo && pcInfo.app;
        pcInfo = api && api.pc() && api.port() ? await api.probe(api.url('/info'), true) : null;
        if (pcInfo && pcInfo.app !== 'osint') pcInfo = null;
        if (Boolean(pcInfo) !== Boolean(was) && el && view.tab === 'search') render();
    }

    // ───── Wyszukiwanie ─────
    let sr = null;   // { run, query, type, typeLabel, accounts, profiles, sections, facts, pivots, progress, done, error }
    async function startSearch(query, type) {
        query = String(query || '').trim();
        if (!query) return;
        if (!api.account()) { api.toast('Zaloguj się na konto Pitayas (to samo co w Pitayas Osint na komputerze)', 'err'); return; }
        if (sr && sr.run && !sr.done) pc(`/cancel?run=${sr.run}`, {}).catch(() => {});
        sr = { query, type: type || '', typeLabel: '', accounts: [], profiles: [], sections: {}, order: [], facts: null, pivots: [], progress: null, done: false, error: '', run: null };
        view.tab = 'search'; view.page = 'results';
        render();
        try {
            const r = await pc('/search', { query, type: type || undefined });
            sr.run = r.run;
            poll(sr);
        } catch (err) { sr.error = err.message; sr.done = true; render(); }
    }
    async function poll(cur) {
        let after = 0, fails = 0;
        while (sr === cur && !cur.done) {
            try {
                const r = await pc(`/events?run=${cur.run}&after=${after}`, undefined, 30000);
                fails = 0;
                after = r.next;
                r.events.forEach((ev) => handle(cur, ev));
                if (r.done) cur.done = true;
                if (sr === cur) scheduleRender();
            } catch (err) {
                if (++fails >= 4) { cur.error = err.message; cur.done = true; scheduleRender(); }
                else await new Promise((ok) => setTimeout(ok, 1500));
            }
        }
    }
    function handle(cur, ev) {
        switch (ev.kind) {
            case 'meta': cur.type = ev.type; cur.typeLabel = ev.typeLabel; break;
            case 'section':
                if (!cur.sections[ev.id]) cur.order.push(ev.id);
                cur.sections[ev.id] = { title: ev.title, state: ev.state, data: ev.data, error: ev.error };
                break;
            case 'account': cur.accounts.push(ev.item); break;
            case 'ext-result': if (ev.item && /^https?:/.test(ev.item.url || '')) cur.accounts.push({ site: ev.item.site, url: ev.item.url, catLabel: ev.tool === 'maigret' ? 'Maigret' : ev.tool === 'holehe' ? 'Konta na e-mail (Holehe)' : ev.tool }); break;
            case 'progress': cur.progress = ev; break;
            case 'facts': cur.facts = ev.facts; break;
            case 'profile': cur.profiles.push(ev.item); break;
            case 'pivots': cur.pivots = ev.items || []; break;
            case 'done': cur.done = true; break;
            case 'fatal': cur.error = ev.error; cur.done = true; break;
        }
    }
    let renderTimer = null;
    function scheduleRender() { if (!renderTimer) renderTimer = setTimeout(() => { renderTimer = null; if (el && view.page === 'results') render(); }, 350); }

    // ───── Widok ─────
    const view = { tab: 'people', page: 'list', id: null, q: '' };
    const openUrl = (url) => {
        if (!/^https?:\/\//i.test(url)) return;
        if (Plugins.InAppBrowser) Plugins.InAppBrowser.openInExternalBrowser({ url }).catch(() => window.open(url, '_blank'));
        else window.open(url, '_blank');
    };
    const avatar = (p, big) => (photoUrl(p.id) ? `<img class="os-av${big ? ' big' : ''}" src="${photoUrl(p.id)}" alt="">` : `<span class="os-av${big ? ' big' : ''}">${esc(initials(p.name))}</span>`);

    function render() {
        if (!el) return;
        const tabs = `<div class="os-tabs"><button data-tab="people" class="${view.tab === 'people' ? 'on' : ''}">Osoby</button><button data-tab="search" class="${view.tab === 'search' ? 'on' : ''}">Szukaj</button></div>`;
        const body = view.tab === 'people' ? (view.page === 'person' && person(view.id) ? pagePerson(person(view.id)) : pageList()) : view.page === 'results' && sr ? pageResults() : pageSearch();
        el.innerHTML = tabs + body;
        bind();
    }

    function pageList() {
        const q = view.q.toLowerCase();
        const list = db.people.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
            .filter((p) => !q || `${p.name} ${p.tags.join(' ')} ${p.identifiers.map((i) => i.value).join(' ')}`.toLowerCase().includes(q));
        return `
          <div class="os-sync"><span data-sync-text>${esc(syncText())}</span>${api.account() ? '<button class="os-link" data-act="sync">Synchronizuj</button>' : '<button class="os-link" data-act="login">Zaloguj się</button>'}</div>
          <div class="os-row"><input type="search" data-q placeholder="Szukaj w katalogu" value="${esc(view.q)}" autocomplete="off"><button class="os-btn" data-act="new">Nowa</button></div>
          <div class="os-list">${list.map((p) => `<button class="os-card" data-open="${esc(p.id)}">${avatar(p)}<span class="os-card-t"><b>${esc(p.name)}</b>
            <small>${esc(p.identifiers.slice(0, 3).map((i) => i.value).join(' · ') || 'brak danych')}</small>
            ${p.tags.length ? `<span class="os-tags">${p.tags.map((t) => `<i>${esc(t)}</i>`).join('')}</span>` : ''}</span></button>`).join('')
            || `<p class="hint">${db.people.length ? 'Nic nie pasuje.' : 'Katalog jest pusty. Dodaj osobę przyciskiem „Nowa” albo z wyników wyszukiwania („Dodaj do osoby”).'}</p>`}</div>`;
    }

    function pagePerson(p) {
        return `
          <button class="os-back" data-act="back">‹ Osoby</button>
          <div class="os-top"><label class="os-photo">${avatar(p, true)}<input type="file" accept="image/*" data-photo hidden></label>
            <div class="os-top-t"><input class="os-name" data-f="name" value="${esc(p.name)}" autocomplete="off">
              <input data-f="tags" placeholder="Etykiety, po przecinku" value="${esc(p.tags.join(', '))}" autocomplete="off">
              <small>Zmieniono ${esc(new Date(p.updatedAt).toLocaleString('pl-PL'))}</small></div></div>
          <section class="os-panel"><div class="os-h">Dane <span>${p.identifiers.length}</span></div>
            ${p.identifiers.map((i, n) => `<div class="os-item"><span class="os-item-t"><b>${esc(i.value)}</b><small>${esc(typeLabel(i.type))}${i.note ? ` · ${esc(i.note)}` : ''}</small></span>
              ${i.type !== 'other' ? `<button class="os-ic" data-search-id="${n}" title="Szukaj">⌕</button>` : ''}<button class="os-ic del" data-del-id="${n}" title="Usuń">✕</button></div>`).join('') || '<p class="hint">Brak — dodaj nazwę użytkownika, e-mail, numer…</p>'}
            <form class="os-row" data-form="id"><select name="type"><option value="auto">Rozpoznaj</option>${ID_TYPES.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>
              <input name="value" placeholder="np. jan@wp.pl" autocapitalize="off" autocomplete="off"><button class="os-btn" type="submit">+</button></form></section>
          <section class="os-panel"><div class="os-h">Konta i linki <span>${p.links.length}</span></div>
            ${p.links.map((l, n) => `<div class="os-item"><button class="os-item-t os-a" data-url="${esc(l.url)}"><b>${esc(l.title || host(l.url))}</b><small>${esc(host(l.url))}${l.note ? ` · ${esc(l.note)}` : ''}</small></button>
              <button class="os-ic del" data-del-link="${n}" title="Usuń">✕</button></div>`).join('') || '<p class="hint">Brak — dodaj link albo użyj „Dodaj do osoby” w wynikach.</p>'}
            <form class="os-row" data-form="link"><input name="url" inputmode="url" placeholder="https://…" autocapitalize="off" autocomplete="off"><button class="os-btn" type="submit">+</button></form></section>
          <section class="os-panel"><div class="os-h">Notatki</div><textarea data-f="note" rows="5" placeholder="Co wiadomo o tej osobie, skąd, kiedy sprawdzone…">${esc(p.note)}</textarea></section>
          <button class="btn danger-btn" data-act="delete">Usuń osobę</button>
          <p class="hint">${esc(syncText())}</p>`;
    }

    function pageSearch() {
        const a = api.account();
        const state = !a ? '<p class="hint warn">Zaloguj się na konto Pitayas — tym samym, co w Pitayas Osint na komputerze. <button class="os-link" data-act="login">Zaloguj się</button></p>'
            : !api.pc() ? '<p class="hint warn">Dodaj komputer w ustawieniach aplikacji Pitayas (ten, na którym działa Pitayas Osint).</p>'
            : pcInfo ? `<p class="os-pc on">● Pitayas Osint na komputerze${pcInfo.host ? ` (${esc(pcInfo.host)})` : ''}${pcInfo.account ? ` · konto ${esc(pcInfo.account)}` : ' · nie zalogowano na komputerze'}</p>`
            : '<p class="os-pc">○ Nie widzę Pitayas Osint na komputerze — uruchom aplikację i włącz „Wyszukiwania z telefonu” w jej Ustawieniach (port 8199).</p>';
        return `
          <section class="os-panel">
            <div class="os-h">Co chcesz sprawdzić?</div>
            <form class="os-row" data-form="search"><input name="q" type="search" placeholder="Jan Kowalski, jkowalski, jan@wp.pl, 600 123 456" autocapitalize="off" autocomplete="off" value="${esc(sr ? sr.query : '')}">
              <button class="os-btn" type="submit" ${a && pcInfo ? '' : 'disabled'}>Szukaj</button></form>
            <p class="hint">Nazwa użytkownika, e-mail, telefon, domena, adres IP albo imię i nazwisko. Sprawdza komputer — wszystkie źródła naraz.</p>
          </section>
          ${state}
          ${sr ? '<button class="btn ghost" data-act="results">Ostatnie wyniki</button>' : ''}`;
    }

    // Podsumowanie: wszystko, co znalazły źródła — w jednym miejscu
    function summary(cur) {
        const f = cur.facts || {};
        const total = FACTS.reduce((n, [k]) => n + (f[k] || []).length, 0) + (f.avatars || []).length;
        const cats = {};
        cur.accounts.forEach((a) => { cats[a.catLabel || 'Inne'] = (cats[a.catLabel || 'Inne'] || 0) + 1; });
        const stats = [[cur.accounts.length, 'kont'], [cur.profiles.length, 'profili'], [(f.emails || []).length, 'e-maili'], [(f.phones || []).length, 'telefonów'], [(f.locations || []).length, 'miejsc']].filter(([n]) => n);
        if (!total && !stats.length) return cur.done ? '<section class="os-panel"><div class="os-h">Podsumowanie</div><p class="hint">Źródła nic nie znalazły.</p></section>' : '';
        const typed = (x) => x.sources.length === 1 && x.sources[0] === 'wpisano';
        const TRUSTED = /GitHub|GitLab|Gravatar|Wikidata|Reddit|panel wiedzy|RDAP|tellows/i;
        const score = (x) => x.sources.length * 10 + (x.sources.some((s) => TRUSTED.test(s)) ? 5 : 0);
        const best = (k) => (f[k] || []).filter((x) => !typed(x)).sort((a, b) => score(b) - score(a))[0];
        const top = [['Imię / nazwa', 'names'], ['Miejscowość', 'locations'], ['Adres', 'addresses'], ['E-mail', 'emails'], ['Telefon', 'phones'], ['Firma', 'companies'], ['Data', 'dates']]
            .map(([l, k]) => [l, best(k)]).filter(([, x]) => x);
        return `<section class="os-panel os-sum"><div class="os-h">Podsumowanie <span>${total}</span></div>
          ${top.length ? `<div class="os-best">${top.map(([l, x]) => `<div><span>${esc(l)}</span><b>${esc(x.value)}</b><small>${x.sources.length} ${x.sources.length === 1 ? 'źródło' : 'źródła'}</small></div>`).join('')}</div>` : ''}
          ${stats.length ? `<div class="os-stats">${stats.map(([n, l]) => `<span><b>${n}</b>${l}</span>`).join('')}</div>` : ''}
          ${(f.avatars || []).length ? `<div class="os-avs">${f.avatars.slice(0, 12).map((x) => `<img src="${esc(x.value)}" alt="" loading="lazy" data-url="${esc(x.value)}" onerror="this.remove()">`).join('')}</div>` : ''}
          ${FACTS.filter(([k]) => (f[k] || []).length).map(([k, label, st]) => `<div class="os-fact"><div class="os-fact-h">${esc(label)} <span>${f[k].length}</span></div>
            ${f[k].map((x) => {
                const src = `<small>${esc(x.sources.slice(0, 3).join(', '))}${x.sources.length > 3 ? ` +${x.sources.length - 3}` : ''}</small>`;
                if (st) return `<button class="os-fv" data-search="${esc(x.value)}" data-type="${st}"><b>${esc(x.value)}</b>${src}</button>`;
                if (k === 'websites') return `<button class="os-fv" data-url="${esc(/^https?:/i.test(x.value) ? x.value : `https://${x.value}`)}"><b>${esc(host(x.value))}</b>${src}</button>`;
                if (k === 'locations' || k === 'addresses') return `<button class="os-fv" data-url="https://www.openstreetmap.org/search?query=${encodeURIComponent(x.value)}"><b>${esc(x.value)}</b>${src}</button>`;
                return `<div class="os-fv"><b>${esc(x.value)}</b>${src}</div>`;
            }).join('')}</div>`).join('')}
          ${Object.keys(cats).length ? `<div class="os-fact"><div class="os-fact-h">Konta według rodzaju</div><div class="os-tags">${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<i>${esc(c)} ${n}</i>`).join('')}</div></div>` : ''}
          <p class="hint">To tropy, nie dowody — konto o tej samej nazwie nie musi należeć do tej samej osoby.</p></section>`;
    }

    // Pozostałe sekcje (e-mail, telefon, domena…) — ogólny podgląd danych
    function plain(v, depth = 0) {
        if (v == null || v === '' || depth > 2) return '';
        if (Array.isArray(v)) {
            if (!v.length) return '';
            if (v.every((x) => typeof x !== 'object')) return esc(v.slice(0, 20).join(', '));
            return `<div class="os-sub">${v.slice(0, 25).map((x) => {
                if (x && typeof x === 'object' && x.url) return `<button class="os-a" data-url="${esc(x.url)}">${esc(x.title || x.name || x.site || host(x.url))}${x.snippet ? `<small>${esc(String(x.snippet).slice(0, 160))}</small>` : ''}</button>`;
                return `<div>${plain(x, depth + 1)}</div>`;
            }).join('')}</div>`;
        }
        if (typeof v === 'object') {
            return Object.entries(v).filter(([k, x]) => x !== null && x !== '' && x !== false && !/^(raw|html|buffer)$/i.test(k)).slice(0, 25)
                .map(([k, x]) => { const s = plain(x, depth + 1); return s ? `<div class="os-kv"><span>${esc(k)}</span><span>${s}</span></div>` : ''; }).join('');
        }
        return typeof v === 'string' && /^https?:\/\//.test(v) ? `<button class="os-a" data-url="${esc(v)}">${esc(host(v))}</button>` : esc(String(v));
    }

    function pageResults() {
        const c = sr;
        const pr = c.progress;
        const head = `
          <button class="os-back" data-act="new-search">‹ Nowe wyszukiwanie</button>
          <section class="os-panel"><div class="os-q"><b>${esc(c.query)}</b><small>${esc(c.typeLabel || typeLabel(c.type) || '')}${c.done ? ' · gotowe' : ' · szukam…'}</small></div>
            ${pr && pr.total ? `<div class="os-bar"><i style="width:${Math.round((pr.done / pr.total) * 100)}%"></i></div><small class="os-mut">${pr.done}/${pr.total} serwisów · znaleziono ${c.accounts.length}</small>` : ''}
            ${c.error ? `<p class="hint warn">${esc(c.error)}</p>` : ''}
            <div class="os-row">${c.done ? '' : '<button class="os-btn ghost" data-act="stop">Zatrzymaj</button>'}<button class="os-btn" data-act="to-person" ${c.type ? '' : 'disabled'}>Dodaj do osoby</button></div></section>`;
        const accounts = c.accounts.length ? `<section class="os-panel"><div class="os-h">Konta w serwisach <span>${c.accounts.length}</span></div>
            ${c.accounts.map((a) => `<button class="os-item os-a" data-url="${esc(a.url)}"><span class="os-item-t"><b>${esc(a.site)}</b><small>${esc(a.catLabel || '')}${a.sure ? ' · pewne' : ''} · ${esc(host(a.url))}</small></span></button>`).join('')}</section>` : '';
        const profiles = c.profiles.length ? `<section class="os-panel"><div class="os-h">Profile — dane publiczne <span>${c.profiles.length}</span></div>
            ${c.profiles.map((p) => `<button class="os-prof os-a" data-url="${esc(p.url)}">${p.avatar ? `<img src="${esc(p.avatar)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
              <span><b>${esc(p.site)}${p.name ? ` · ${esc(p.name)}` : ''}</b>${p.location ? `<small>📍 ${esc(p.location)}</small>` : ''}${p.bio ? `<small>${esc(String(p.bio).slice(0, 200))}</small>` : ''}
              ${[...(p.emails || []), ...(p.phones || [])].map((x) => `<small>${esc(x)}</small>`).join('')}</span></button>`).join('')}</section>` : '';
        const skip = new Set(['accounts', 'profiles']);
        const sections = c.order.filter((id) => !skip.has(id)).map((id) => {
            const s = c.sections[id];
            const body = s.state === 'loading' ? '<p class="hint">Sprawdzam…</p>' : s.state === 'error' ? `<p class="hint warn">${esc(s.error || 'Nie udało się')}</p>` : plain(s.data) || '<p class="hint">Brak danych.</p>';
            return `<details class="os-panel os-sec"><summary>${esc(s.title)}<span>${s.state === 'loading' ? '…' : s.state === 'error' ? '!' : ''}</span></summary>${body}</details>`;
        }).join('');
        const pivots = c.pivots.length ? `<section class="os-panel"><div class="os-h">Szukaj dalej</div><div class="os-tags">${c.pivots.map((p) => `<button class="os-chip" data-search="${esc(p.value)}" data-type="${esc(p.type)}">${esc(p.value)} <small>${esc(p.label || '')}</small></button>`).join('')}</div></section>` : '';
        return head + summary(c) + accounts + profiles + sections + pivots;
    }

    // „Dodaj do osoby”: wpisana dana + konta + zebrane dane
    async function addToPerson() {
        const c = sr;
        const names = db.people.slice().sort((a, b) => a.name.localeCompare(b.name, 'pl'));
        const pick = await chooser(names);
        if (pick === undefined) return;
        const f = c.facts || {};
        const map = { names: 'name', usernames: 'username', emails: 'email', phones: 'phone' };
        const ids = [{ type: c.type === 'image' ? 'other' : c.type, value: c.query, note: `dodano z wyszukiwania ${new Date().toLocaleDateString('pl-PL')}` },
            ...Object.entries(map).flatMap(([k, t]) => (f[k] || []).filter((x) => !(x.sources.length === 1 && x.sources[0] === 'wpisano')).map((x) => ({ type: t, value: x.value, note: `źródło: ${x.sources.slice(0, 3).join(', ')}` })))];
        const links = [...c.accounts.map((a) => ({ url: a.url, title: a.site })), ...(c.profiles || []).map((p) => ({ url: p.url, title: p.site, note: [p.name, p.location].filter(Boolean).join(' · ') })),
            ...(f.websites || []).map((x) => ({ url: /^https?:/i.test(x.value) ? x.value : `https://${x.value}`, title: x.sources[0] || '' }))];
        const notes = [...(f.locations || []).map((x) => `Miejscowość: ${x.value} (${x.sources.join(', ')})`), ...(f.other || []).map((x) => `${x.value} (${x.sources.join(', ')})`)];
        const base = pick ? person(pick) : { id: uuid(), name: c.type === 'name' ? c.query : ((f.names || [])[0] || {}).value || c.query };
        const p = savePerson({
            ...base,
            identifiers: [...(base.identifiers || []), ...ids],
            links: [...(base.links || []), ...links],
            note: notes.length ? `${base.note ? `${base.note}\n` : ''}Z wyszukiwania „${c.query}” (${new Date().toLocaleDateString('pl-PL')}):\n${notes.join('\n')}` : base.note,
        });
        api.toast(`Dodano do: ${p.name}`);
    }
    function chooser(list) {
        return new Promise((ok) => {
            const box = document.createElement('div');
            box.className = 'os-modal';
            box.innerHTML = `<div class="os-modal-in"><div class="os-h">Dodaj do osoby</div>
              <button class="os-item os-pick" data-pick=""><span class="os-item-t"><b>+ Nowa osoba</b></span></button>
              ${list.map((p) => `<button class="os-item os-pick" data-pick="${esc(p.id)}">${avatar(p)}<span class="os-item-t"><b>${esc(p.name)}</b><small>${p.identifiers.length} danych</small></span></button>`).join('')}
              <button class="btn ghost" data-pick-cancel>Anuluj</button></div>`;
            document.body.appendChild(box);
            box.onclick = (e) => {
                const b = e.target.closest('[data-pick],[data-pick-cancel]');
                if (!b && e.target !== box) return;
                box.remove();
                ok(b && b.hasAttribute('data-pick') ? b.dataset.pick : undefined);
            };
        });
    }

    let saveTimer = null;
    function bind() {
        el.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { view.tab = b.dataset.tab; view.page = view.tab === 'search' && sr ? 'results' : 'list'; if (view.tab === 'search') probePc(); render(); }));
        el.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => { view.page = 'person'; view.id = b.dataset.open; render(); el.scrollTop = 0; }));
        el.querySelectorAll('[data-url]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); openUrl(b.dataset.url); }));
        el.querySelectorAll('[data-search]').forEach((b) => (b.onclick = () => startSearch(b.dataset.search, b.dataset.type)));
        const q = el.querySelector('[data-q]');
        if (q) q.oninput = () => { view.q = q.value; const pos = q.selectionStart; render(); const n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(pos, pos); };
        el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
            const act = b.dataset.act;
            if (act === 'login') return api.openLogin();
            if (act === 'sync') { runSync(); return; }
            if (act === 'new') { const p = savePerson({ id: uuid(), name: 'Nowa osoba' }); view.page = 'person'; view.id = p.id; render(); const n = el.querySelector('.os-name'); if (n) { n.focus(); n.select(); } return; }
            if (act === 'back') { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; const x = person(view.id); if (x) savePerson(x); } view.page = 'list'; render(); return; }
            if (act === 'delete') {
                const p = person(view.id);
                if (!p || !(await window.pitayasConfirm(`Usunąć „${p.name}”? Zniknie też z innych urządzeń.`, 'Usuń', true))) return;
                removePerson(p.id); view.page = 'list'; render(); return;
            }
            if (act === 'new-search') { view.page = 'list'; render(); return; }
            if (act === 'results') { view.page = 'results'; render(); return; }
            if (act === 'stop') { if (sr && sr.run) pc(`/cancel?run=${sr.run}`, {}).catch(() => {}); return; }
            if (act === 'to-person') return addToPerson();
        }));
        // Karta osoby
        const p = view.page === 'person' && person(view.id);
        if (p) {
            el.querySelectorAll('[data-f]').forEach((inp) => (inp.oninput = () => {
                const cur = person(view.id);
                if (!cur) return;
                const v = inp.dataset.f === 'tags' ? inp.value.split(',').map((t) => t.trim()).filter(Boolean) : inp.value;
                Object.assign(cur, { [inp.dataset.f]: v });
                clearTimeout(saveTimer);
                saveTimer = setTimeout(() => { saveTimer = null; const x = person(view.id); if (x) savePerson(x); }, 500);
            }));
            const ph = el.querySelector('[data-photo]');
            if (ph) ph.onchange = async () => { const file = ph.files && ph.files[0]; if (!file) return; try { await setPhoto(p.id, file); render(); } catch (err) { api.toast(err.message, 'err'); } };
            el.querySelectorAll('[data-del-id]').forEach((b) => (b.onclick = () => { const cur = person(view.id); cur.identifiers.splice(+b.dataset.delId, 1); savePerson(cur); render(); }));
            el.querySelectorAll('[data-del-link]').forEach((b) => (b.onclick = () => { const cur = person(view.id); cur.links.splice(+b.dataset.delLink, 1); savePerson(cur); render(); }));
            el.querySelectorAll('[data-search-id]').forEach((b) => (b.onclick = () => { const i = person(view.id).identifiers[+b.dataset.searchId]; startSearch(i.value, i.type); }));
        }
        el.querySelectorAll('[data-form]').forEach((f) => (f.onsubmit = (e) => {
            e.preventDefault();
            const kind = f.dataset.form;
            if (kind === 'search') { startSearch(f.elements.q.value); return; }
            const cur = person(view.id);
            if (!cur) return;
            if (kind === 'id') {
                const value = f.elements.value.value.trim();
                if (!value) return;
                const t = f.elements.type.value;
                cur.identifiers.push({ type: t === 'auto' ? guessType(value) : t, value });
            } else {
                let url = f.elements.url.value.trim();
                if (!url) return;
                if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
                cur.links.push({ url, title: '' });
            }
            clearTimeout(saveTimer);
            savePerson(cur);
            render();
        }));
    }

    Pitayas.register({
        id: 'osint',

        mount(body, moduleApi, barSlot) {
            api = moduleApi;
            el = body;
            el.classList.add('os-mod');
            barSlot.innerHTML = '<button class="bar-btn" data-glass="arrow.clockwise" title="Synchronizuj"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></button>';
            barSlot.firstElementChild.onclick = () => { runSync(); probePc(); };
            photosReady.then(() => { if (el) render(); });
            render();
            runSync();
            probePc();
            probeTimer = setInterval(probePc, 8000);
            syncTimer = setInterval(runSync, 60000);
        },

        resume() { if (el) { runSync(); probePc(); } },

        unmount() {
            clearInterval(probeTimer);
            clearInterval(syncTimer);
            if (saveTimer) {   // niezapisane pisanie
                clearTimeout(saveTimer);
                saveTimer = null;
                const cur = view.page === 'person' && person(view.id);
                if (cur) savePerson(cur);
            }
            el = null;
        },
    });
})();
