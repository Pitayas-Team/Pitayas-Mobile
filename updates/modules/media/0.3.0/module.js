// ═══════ PITAYAS MEDIA — MODUŁ ═══════
// Pobieranie filmów i muzyki prosto na telefon. Pitayas Media nie ma programu na komputer: w przeglądarce to pitayas.eu/media,
// a w telefonie ten moduł. Oba używają tego samego serwera (Pitayas-Media/web.js).
//  • Link — YouTube, Instagram, TikTok, Spotify… albo wpisana fraza (wyszukiwanie na YouTube), z edycją metadanych i okładki.
//    Serwer analizuje link (POST api/analyze) i daje jednorazowy adres pliku (POST api/ticket); wymaga konta z dostępem do Media,
//  • Filmy i seriale — wyszukiwarka (Cinemeta) + bezpośrednie linki z Pitaya Streams,
//  • Pobrane — pliki w telefonie. Zwykłe linki do pliku telefon pobiera sam (Filesystem.downloadFile, bez CORS).
(() => {
    const Cap = window.Capacitor;
    const NATIVE = Boolean(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
    const FS = NATIVE ? Cap.Plugins.Filesystem : null;
    const PLATFORM = Cap && Cap.getPlatform ? Cap.getPlatform() : 'web';
    const TAURI = Boolean(Cap && Cap.PITAYAS_TAURI);
    const CINEMETA = 'https://v3-cinemeta.strem.io';
    const DEFAULT_STREAMS = 'https://streams.rakunek.com';
    const KEY = 'pitayas-media';
    const FORMATS = { video: [['mp4', 'MP4'], ['mkv', 'MKV']], music: [['mp3', 'MP3'], ['flac', 'FLAC'], ['wav', 'WAV']] };
    const META_FIELDS = [['title', 'Tytuł', true, 'wide'], ['artist', 'Wykonawca', true], ['album', 'Album', false], ['albumArtist', 'Wykonawca albumu', false], ['year', 'Rok', true], ['trackNo', 'Nr utworu', false], ['genre', 'Gatunek', false]];
    const SP_KIND = { track: 'Utwór', album: 'Album', playlist: 'Playlista', artist: 'Wykonawca (popularne)' };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const size = (n) => (!n ? '' : n >= 1073741824 ? `${(n / 1073741824).toFixed(2)} GB` : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
    const errText = (err) => (err && err.message) || String(err);
    const safeName = (s) => String(s || 'plik').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150) || 'plik';

    // ───── Pamięć modułu ─────
    const store = (() => {
        let s = null;
        try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
        s = Object.assign({ streams: { server: '', token: '', login: '', logged: false, torrentio: '' }, phone: [] }, s || {});
        // Pobieranie przerwane zamknięciem aplikacji nie wznowi się samo
        s.phone.forEach((d) => { if (d.state === 'run') { d.state = 'err'; d.error = 'Przerwane — aplikacja została zamknięta'; } });
        return s;
    })();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
    const streamsServer = () => (store.streams.server || DEFAULT_STREAMS).replace(/\/+$/, '');

    let el = null, api = null, tab = 'link';
    const WEB = (() => { try { return localStorage.getItem('pitayas-media-server') || 'https://pitayas.eu/media/'; } catch { return 'https://pitayas.eu/media/'; } })();
    let webOnline = false, webToken = '', webAt = 0, webNote = '', webTimer = null;   // serwer wpuścił to konto (sprawdzane najwyżej co minutę)
    // Wyszukiwarka: lista → tytuł (sezony/odcinki) → linki
    const search = { q: '', results: null, loading: false, meta: null, season: null, target: null, streams: null, error: '' };
    // Link: wynik analizy na serwerze
    const link = {
        url: '', info: null, results: null, loading: false, format: 'mp4', height: 0, error: '',
        mode: store.mode === 'music' ? 'music' : 'video', meta: {}, dirty: false, write: true, coverMode: 'auto', coverUrl: '', selected: new Set(),
    };
    if (link.mode === 'music') link.format = 'mp3';
    const isAudio = () => FORMATS.music.some(([id]) => id === link.format);
    const isList = () => Boolean(link.info && link.info.kind === 'spotify' && link.info.tracks.length > 1);
    const fmtTime = (n) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;

    const q = (sel) => el && el.querySelector(sel);
    const qa = (sel) => (el ? [...el.querySelectorAll(sel)] : []);

    // ───── Serwer (pitayas.eu/media) ─────
    async function web(path, body, timeout = 15000) {
        const acc = api.account && api.account();
        if (!acc) throw new Error('Zaloguj się na konto Pitayas');
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeout);
        try {
            const r = await fetch(`${WEB}${path}`, {
                method: body ? 'POST' : 'GET', cache: 'no-store', signal: ctrl.signal, credentials: 'omit',
                headers: { Authorization: `Bearer ${acc.token}`, 'X-Pitaya': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
                body: body ? JSON.stringify(body) : undefined,
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
            return data;
        } catch (err) {
            if (err.name === 'AbortError') throw new Error('Serwer nie odpowiada');
            throw err;
        } finally { clearTimeout(timer); }
    }
    async function probeWeb(force) {
        const acc = api.account && api.account();
        const token = acc ? acc.token : '', was = webOnline, note = webNote;
        if (!token) { webOnline = false; webToken = ''; webNote = 'Zaloguj się, żeby pobierać'; }
        else if (force || token !== webToken || Date.now() - webAt > 60000) {
            webToken = token; webAt = Date.now();
            try { webOnline = Boolean((await web('auth/me')).user); webNote = webOnline ? '' : 'To konto nie ma dostępu do Media'; }
            catch (err) { webOnline = false; webNote = /zaloguj/i.test(errText(err)) ? 'To konto nie ma dostępu do Media' : 'Serwer Media nie odpowiada'; }
        }
        if (!el) return;
        renderBar();
        if (tab === 'link' && (was !== webOnline || note !== webNote)) renderPage();
    }
    // Jedno pobranie przez serwer: bilet, a potem zwykłe pobieranie pliku w telefonie
    async function webDownload(params, name) {
        const t = await web('api/ticket', params);
        return phoneDownload({ url: `${WEB}${t.path}`, name, from: 'Serwer Pitayas', again: { params, name } });
    }
    const webMeta = (m) => (m.write === false ? { mw: '0' } : { mt: m.title, ma: m.artist, mal: m.album, maa: m.albumArtist, my: m.year, mn: m.trackNo, mg: m.genre, mc: m.cover });

    // ───── Pobieranie na telefon ─────
    const byUrl = new Map();
    let progressHooked = false;
    function hookProgress() {
        if (progressHooked || !FS || !FS.addListener) return;
        progressHooked = true;
        FS.addListener('progress', (p) => {
            const d = byUrl.get(p.url);
            if (!d) return;
            d.bytes = p.bytes; d.total = p.contentLength > 0 ? p.contentLength : d.total;
            const row = el && el.querySelector(`[data-dl="${d.id}"]`);
            if (row) paintRow(row, d);
        });
    }

    function awake() {
        const k = api && api.Plugins.KeepAwake;
        if (!k) return;
        (store.phone.some((d) => d.state === 'run') ? k.keepAwake() : k.allowSleep()).catch(() => {});
    }

    // Android: Dokumenty/Pitayas/Media (widać w Plikach). iPhone: folder aplikacji — zapis do Plików przez „Udostępnij”.
    const target = () => (PLATFORM === 'android' ? { directory: 'DOCUMENTS', dir: 'Pitayas/Media' } : { directory: 'DOCUMENTS', dir: 'Media' });

    async function freePath(directory, dir, name) {
        const dot = name.lastIndexOf('.');
        const stem = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
        for (let i = 1; i < 100; i++) {
            const path = `${dir}/${i === 1 ? name : `${stem} (${i})${ext}`}`;
            try { await FS.stat({ directory, path }); } catch { return path; }
        }
        return `${dir}/${Date.now()}-${name}`;
    }

    async function phoneDownload({ url, name, from, again }) {
        name = safeName(name);
        if (!/\.[a-z0-9]{2,4}$/i.test(name)) name += '.mp4';
        if (!FS) {   // podgląd w przeglądarce: zwykłe pobranie
            window.open(url, '_blank');
            return;
        }
        hookProgress();
        const { directory, dir } = target();
        if (PLATFORM === 'android') { try { await FS.requestPermissions(); } catch {} }
        const d = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, url, again, from: from || '', directory, path: '', state: 'run', bytes: 0, total: 0, at: Date.now() };
        store.phone.unshift(d);
        store.phone = store.phone.slice(0, 100);
        save();
        api.toast(`Pobieram na telefon: ${name}`);
        if (tab === 'files') renderPage();
        awake();
        try {
            d.path = await freePath(directory, dir, name);
            byUrl.set(url, d);
            await FS.downloadFile({ url, directory, path: d.path, progress: true, recursive: true });
            const st = await FS.stat({ directory, path: d.path }).catch(() => null);
            d.state = 'done';
            d.total = d.bytes = (st && st.size) || d.total;
            api.toast(`Pobrano: ${d.name}`);
        } catch (err) {
            d.state = 'err';
            d.error = errText(err);
            api.toast(`Nie udało się pobrać: ${d.error}`, 'err');
        } finally {
            byUrl.delete(url);
            save();
            awake();
            if (tab === 'files') renderPage();
        }
    }

    async function fileUri(d) {
        return (await FS.getUri({ directory: d.directory, path: d.path })).uri;
    }

    // Android (aplikacja 1.0.5+): kopia w folderze Pobrane, widoczna w Plikach i Galerii
    const filesPlugin = () => Boolean(Cap && Cap.isPluginAvailable && Cap.isPluginAvailable('PitayasFiles'));
    async function saveFile(d) {
        try { const r = await Cap.Plugins.PitayasFiles.save({ path: await fileUri(d), name: d.name }); api.toast(`Zapisano w ${r.folder}`); }
        catch (err) { api.toast(errText(err), 'err'); }
    }
    async function shareFile(d) {
        try {
            const uri = await fileUri(d);
            if (Cap.isPluginAvailable('Share')) await Cap.Plugins.Share.share({ title: d.name, files: [uri] });
            else if (navigator.canShare) await webShare(d, uri);   // iPhone: arkusz „Udostępnij” z przeglądarki
            else api.toast(PLATFORM !== 'android' ? 'Ten telefon nie pozwala udostępnić pliku' : TAURI ? 'Ta wersja aplikacji na Androida nie umie jeszcze zapisać pliku poza Pitayas — odtworzysz go tutaj' : `Plik jest w Dokumenty/${d.path}`, 'err');
        } catch (err) {
            if (!/cancel|abort/i.test(errText(err))) api.toast(errText(err), 'err');
        }
    }

    // Arkusz „Udostępnij” musi się otworzyć tuż po dotknięciu, a duży plik wczytuje się dłużej. Dlatego gotowy plik
    // czeka w pamięci i gdy system odmówi, wystarczy dotknąć jeszcze raz.
    let shareReady = null;
    async function webShare(d, uri) {
        if (!shareReady || shareReady.id !== d.id) {
            if (d.total > 700 * 1048576) return api.toast('Plik jest za duży, żeby udostępnić go z aplikacji (najwyżej 700 MB)', 'err');
            api.toast('Przygotowuję plik…');
            const blob = await (await fetch(Cap.convertFileSrc(uri))).blob();
            const ext = (d.name.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
            const mime = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', mkv: 'video/x-matroska', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', flac: 'audio/flac', wav: 'audio/wav' }[ext.toLowerCase()] || blob.type || 'application/octet-stream';
            shareReady = { id: d.id, file: new File([blob], d.name, { type: mime }) };
        }
        const files = [shareReady.file];
        if (!navigator.canShare({ files })) { shareReady = null; return api.toast('Telefon nie pozwala udostępnić tego rodzaju pliku', 'err'); }
        try { await navigator.share({ files }); shareReady = null; }
        catch (err) {
            if (err && err.name === 'NotAllowedError') return api.toast('Plik gotowy — dotknij „Udostępnij” jeszcze raz');
            shareReady = null;
            throw err;
        }
    }

    async function playFile(d) {
        try {
            const src = Cap.convertFileSrc(await fileUri(d));
            const ov = document.createElement('div');
            ov.className = 'md-player';
            ov.innerHTML = `<video controls autoplay playsinline src="${esc(src)}"></video><button class="bar-btn" title="Zamknij"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
            ov.querySelector('button').onclick = () => { ov.querySelector('video').pause(); ov.remove(); };
            ov.querySelector('video').onerror = () => api.toast('Telefon nie odtworzy tego formatu — użyj „Udostępnij” i np. VLC', 'err');
            document.body.appendChild(ov);
        } catch (err) { api.toast(errText(err), 'err'); }
    }

    async function removeFile(d) {
        const q = `Usunąć „${d.name}”${d.state === 'done' ? ' z telefonu' : ''}?`;
        if (!(window.pitayasConfirm ? await window.pitayasConfirm(q, 'Usuń', true) : confirm(q))) return;   // własne okno: confirm() bywa zablokowane
        if (d.state === 'done' && d.path) { try { await FS.deleteFile({ directory: d.directory, path: d.path }); } catch {} }
        store.phone = store.phone.filter((x) => x !== d);
        save();
        renderPage();
    }

    // ───── Pitaya Streams ─────
    function cfgSegment() {
        const c = {};
        if (store.streams.token) c.t = store.streams.token;
        if (store.streams.torrentio) c.torrentioOptions = store.streams.torrentio;
        if (!Object.keys(c).length) return '';
        return `${btoa(unescape(encodeURIComponent(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}/`;
    }

    async function getJson(url, timeout = 25000) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeout);
        try {
            const r = await fetch(url, { signal: ctrl.signal });
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return await r.json();
        } catch (err) {
            throw err.name === 'AbortError' ? new Error('Serwer nie odpowiada') : err;
        } finally { clearTimeout(timer); }
    }

    async function doSearch() {
        const text = search.q.trim();
        if (!text) return;
        Object.assign(search, { loading: true, results: null, meta: null, streams: null, error: '' });
        renderPage();
        try {
            const enc = encodeURIComponent(text);
            const [movies, series] = await Promise.all(['movie', 'series'].map((t) =>
                getJson(`${CINEMETA}/catalog/${t}/top/search=${enc}.json`).then((d) => d.metas || []).catch(() => [])));
            // Na przemian filmy i seriale, żeby trafne wyniki obu rodzajów były u góry
            const out = [];
            for (let i = 0; i < Math.max(movies.length, series.length); i++) {
                if (movies[i]) out.push({ ...movies[i], type: 'movie' });
                if (series[i]) out.push({ ...series[i], type: 'series' });
            }
            search.results = out.filter((m) => /^tt\d+/.test(m.id)).slice(0, 40);
        } catch (err) { search.error = errText(err); }
        search.loading = false;
        renderPage();
    }

    async function openTitle(m) {
        Object.assign(search, { meta: { ...m, videos: null }, season: null, streams: null, error: '' });
        if (m.type === 'movie') return loadStreams({ type: 'movie', id: m.id, label: m.name });
        renderPage();
        try {
            const d = await getJson(`${CINEMETA}/meta/series/${m.id}.json`);
            const videos = ((d.meta && d.meta.videos) || []).filter((v) => v.season > 0 && v.episode > 0)
                .sort((a, b) => a.season - b.season || a.episode - b.episode);
            search.meta.videos = videos;
            search.season = videos.length ? videos[videos.length - 1].season : null;
        } catch (err) { search.error = errText(err); }
        renderPage();
    }

    async function loadStreams(t) {
        Object.assign(search, { target: t, streams: null, loading: true, error: '' });
        renderPage();
        try {
            const d = await getJson(`${streamsServer()}/${cfgSegment()}stream/${t.type}/${encodeURIComponent(t.id)}.json`, 60000);
            search.streams = (d.streams || []).filter((x) => x.url);   // tylko bezpośrednie linki, torrentów telefon nie pobierze
            if (d.error) search.error = d.error;
        } catch (err) { search.error = errText(err); search.streams = []; }
        search.loading = false;
        renderPage();
    }

    function streamName(s) {
        const hint = s.behaviorHints && s.behaviorHints.filename;
        if (hint) return hint;
        if (s.url) {
            try {
                const last = decodeURIComponent(new URL(s.url).pathname.split('/').pop() || '');
                if (/\.(mkv|mp4|avi|m4v|webm|mov|ts)$/i.test(last)) return last;
            } catch {}
        }
        const quality = (s.name || '').split('\n')[1] || '';
        return `${search.target.label}${quality ? ` ${quality}` : ''}.mkv`;
    }

    function streamAction(s) {
        const name = streamName(s);
        if (s.url) phoneDownload({ url: s.url, name, from: 'Pitaya Streams' });
    }

    // ───── Link ─────
    function setLinkMode(m) {
        link.mode = m;
        store.mode = m;
        save();
        if (!FORMATS[m].some(([id]) => id === link.format)) link.format = m === 'music' ? 'mp3' : 'mp4';
        if (link.info && link.info.kind === 'video' && !link.dirty) fillMeta();
        renderPage();
    }

    // Domyślne pola metadanych z wyniku analizy (do edycji przez użytkownika)
    function fillMeta() {
        const i = link.info;
        let m = {};
        if (i && i.kind === 'spotify' && i.tracks.length === 1) m = i.tracks[0];
        else if (i && i.kind === 'video') m = (isAudio() ? i.musicMeta : i.meta) || {};
        link.meta = {};
        META_FIELDS.forEach(([k]) => { link.meta[k] = m[k] == null || m[k] === 0 ? '' : String(m[k]); });
    }

    async function analyzeLink() {
        const text = link.url.trim();
        if (!text) return api.toast('Wpisz link albo to, czego szukasz', 'err');
        if (/^magnet:/i.test(text)) return api.toast('Torrentów nie da się pobrać na telefon', 'err');
        if (!webOnline) return api.toast(webNote || 'Serwer Media nie odpowiada', 'err');
        const isUrl = /^https?:\/\//i.test(text);
        Object.assign(link, { loading: true, info: null, results: null, error: '', dirty: false, coverMode: 'auto', coverUrl: '', selected: new Set() });
        renderPage();
        try {
            const ask = isUrl ? { url: text, q: text } : { q: text };
            const r = await web('api/analyze', ask, 120000);
            if (r.kind === 'search') {
                link.results = r.results || [];
                if (!link.results.length) link.error = `Nic nie znaleziono dla „${text}”`;
            } else {
                link.info = r;
                if (r.kind === 'spotify') {
                    r.tracks.forEach((t) => link.selected.add(t.id));
                    link.mode = 'music';
                    store.mode = 'music';
                    save();
                    if (!isAudio()) link.format = 'mp3';
                } else {
                    link.height = (r.heights || [])[0] || 0;
                }
                fillMeta();
            }
        } catch (err) { link.error = errText(err); }
        link.loading = false;
        renderPage();
    }

    function collectMeta() {
        const m = { write: link.write, cover: link.format === 'wav' || link.coverMode === 'none' ? 'none' : link.coverMode === 'url' ? (link.coverUrl.trim() || 'auto') : 'auto' };
        META_FIELDS.forEach(([k, , always]) => { if (isAudio() || always) m[k] = (link.meta[k] || '').trim(); });
        return m;
    }

    // Lista utworów idzie po kolei: serwer przygotowuje najwyżej dwa pliki naraz
    async function startLink() {
        const i = link.info;
        if (!i) return;
        const meta = collectMeta();
        if (!['auto', 'none'].includes(meta.cover) && !/^https:\/\//i.test(meta.cover)) return api.toast('Link do okładki musi zaczynać się od https://', 'err');
        const jobs = [];
        if (i.kind === 'spotify') {
            const list = i.tracks.length > 1;
            for (const t of i.tracks.filter((x) => link.selected.has(x.id))) {
                const m = list ? { write: meta.write, cover: meta.cover, title: t.title, artist: t.artist, album: t.album, albumArtist: t.albumArtist, trackNo: t.trackNo } : meta;
                jobs.push([{ sp: t.id, st: t.title, sa: t.artist, sd: t.duration || '', sn: t.trackNo || '', sc: t.cover || '', format: link.format, ...webMeta(m) }, `${m.artist || t.artist ? `${m.artist || t.artist} - ` : ''}${m.title || t.title}.${link.format}`]);
            }
            if (!jobs.length) return api.toast('Zaznacz przynajmniej jeden utwór', 'err');
        } else {
            jobs.push([{ url: link.url.trim(), title: i.title, format: link.format, height: isAudio() ? '' : link.height || '', ...webMeta(meta) }, `${isAudio() && meta.artist ? `${meta.artist} - ` : ''}${meta.title || i.title}.${link.format}`]);
        }
        Object.assign(link, { info: null, results: null, url: '' });
        selectTab('files');
        for (const [params, name] of jobs) {
            try { await webDownload(params, name); }
            catch (err) { api.toast(`${name}: ${errText(err)}`, 'err'); if (/zaloguj/i.test(errText(err))) break; }
        }
    }

    function directLink() {
        const url = link.url.trim();
        if (!/^https?:\/\//i.test(url)) return api.toast('Wklej link https://', 'err');
        let name = 'plik';
        try { name = decodeURIComponent(new URL(url).pathname.split('/').pop()) || name; } catch {}
        phoneDownload({ url, name, from: 'Link' });
    }

    // ───── Wygląd ─────
    function renderBar() {
        const b = q('.md-pcstate');
        if (!b) return;
        b.className = 'md-pcstate';
        b.textContent = webOnline ? '' : webNote;
        b.hidden = webOnline || !webNote;
    }

    // Kapsuła pod wybraną zakładką: przesuwa się sprężyście i na chwilę „rozciąga” jak płyn (styl iOS 26)
    function placePill(animate) {
        const bar = q('.md-tabs'), on = q('.md-tabs button.on'), pill = q('.md-pill');
        if (!bar || !on || !pill) return;
        if (!animate) pill.style.transition = 'none';
        pill.style.setProperty('--x', `${on.offsetLeft}px`);
        pill.style.setProperty('--w', `${on.offsetWidth}px`);
        if (!animate) { void pill.offsetWidth; pill.style.transition = ''; return; }
        pill.classList.remove('stretch'); void pill.offsetWidth; pill.classList.add('stretch');
    }

    function selectTab(id) {
        if (id === tab) return;
        tab = id;
        qa('.md-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
        placePill(true);
        if (navigator.vibrate) navigator.vibrate(8);
        renderPage();
    }

    function render() {
        if (!el) return;
        // „Filmy i seriale” (Pitaya Streams): na końcu i tylko po zalogowaniu, gdy w panelu kont masz dostęp do aplikacji „stremio”
        const acc = api.account && api.account();
        const st = api.access ? api.access('stremio') : null;
        const streamsOk = Boolean(acc && st && st.access);
        const tabs = [['link', 'Link'], ['files', 'Pobrane'], ...(streamsOk ? [['search', 'Filmy i seriale']] : [])];
        if (!tabs.some(([id]) => id === tab)) tab = 'link';
        el.innerHTML = `
            <div class="md-tabs" id="mdTabs" data-glass-seg style="--n:${tabs.length}">
              <i class="md-pill"></i>
              ${tabs.map(([id, label]) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}">${label}</button>`).join('')}
            </div>
            <div class="md-pcstate"></div>
            <div class="md-page"></div>`;
        qa('[data-tab]').forEach((b) => (b.onclick = () => selectTab(b.dataset.tab)));
        placePill(false);
        renderBar();
        renderPage();
    }

    // Konto Pitayas z Ustawień działa też w Pitaya Streams — bez osobnego logowania
    function syncAccount() {
        const acc = api.account ? api.account() : null;
        const st = store.streams;
        if (acc && (!st.logged || (st.viaAccount && st.token !== acc.token))) {
            Object.assign(st, { server: '', token: acc.token, login: acc.user.name || acc.user.login, logged: true, viaAccount: true });
            save();
        } else if (!acc && st.viaAccount) {
            Object.assign(st, { token: '', logged: false, viaAccount: false });
            save();
        }
    }

    function renderPage() {
        const page = q('.md-page');
        if (!page) return;
        syncAccount();
        if (tab === 'search') page.innerHTML = store.streams.logged ? searchHtml() : loginHtml();
        else if (tab === 'link') page.innerHTML = linkHtml();
        else page.innerHTML = filesHtml();
        bindPage();
        if (tab === 'files') { qa('[data-dl]').forEach((row) => paintRow(row, store.phone.find((d) => d.id === row.dataset.dl))); }
    }

    // Pitaya Streams działa tylko z kontem Pitayas (logowanie na Moim koncie, w Ustawieniach aplikacji)
    function loginHtml() {
        return `
            <div class="md-panel">
              <b class="md-h">Zaloguj się kontem Pitayas</b>
              <p class="hint">Filmy i seriale (Pitaya Streams) działają z kontem Pitayas — tym samym co w Ustawieniach aplikacji. Logujesz się raz, na Moim koncie (account.pitayas.eu).</p>
              <button class="btn" type="button" data-acclogin>Zaloguj kontem Pitayas</button>
            </div>`;
    }

    function searchHtml() {
        const s = search;
        let body = '';
        if (s.target && (s.streams || s.loading)) {
            body = `
              <button class="md-back" data-back="title">‹ ${esc(s.meta ? s.meta.name : '')}</button>
              <b class="md-h">${esc(s.target.label)}</b>
              ${s.loading ? '<div class="spinner"></div><p class="hint md-c">Pitaya Streams zbiera linki ze wszystkich źródeł…</p>' : ''}
              ${s.error ? `<p class="hint warn">${esc(s.error)}</p>` : ''}
              ${s.streams && !s.streams.length && !s.loading ? `<p class="hint">Brak linków. Spróbuj innego tytułu.</p>` : ''}
              <div class="md-streams">${(s.streams || []).map((st, i) => `
                <div class="md-stream ${st.url ? 'fast' : ''}">
                  <div class="md-sname">${esc((st.name || '').replace(/\n/g, ' '))}</div>
                  <div class="md-stitle">${esc(st.title || st.description || '')}</div>
                  <div class="md-sbtns">
                    <button class="chip" data-st="${i}">Pobierz</button>
                  </div>
                </div>`).join('')}</div>`;
        } else if (s.meta) {
            const m = s.meta;
            const seasons = m.videos ? [...new Set(m.videos.map((v) => v.season))] : [];
            body = `
              <button class="md-back" data-back="results">‹ Wyniki</button>
              <div class="md-title">
                ${m.poster ? `<img src="${esc(m.poster)}" alt="">` : ''}
                <div><b>${esc(m.name)}</b><small>${esc(m.releaseInfo || '')} · ${m.type === 'series' ? 'Serial' : 'Film'}</small></div>
              </div>
              ${s.error ? `<p class="hint warn">${esc(s.error)}</p>` : ''}
              ${m.type === 'series' && !m.videos && !s.error ? '<div class="spinner"></div>' : ''}
              ${seasons.length ? `<div class="md-chips">${seasons.map((n) => `<button class="md-chip ${n === s.season ? 'on' : ''}" data-season="${n}">Sezon ${n}</button>`).join('')}</div>
                <div class="md-eps">${m.videos.filter((v) => v.season === s.season).map((v) => `
                  <button class="md-ep" data-ep="${esc(v.id || `${m.id}:${v.season}:${v.episode}`)}" data-eplabel="${esc(`${m.name} S${String(v.season).padStart(2, '0')}E${String(v.episode).padStart(2, '0')}`)}">
                    <span>${v.episode}</span><div><b>${esc(v.name || v.title || `Odcinek ${v.episode}`)}</b><small>${v.released ? esc(new Date(v.released).toLocaleDateString('pl-PL')) : ''}</small></div>
                  </button>`).join('')}</div>` : ''}`;
        } else {
            body = `
              ${s.loading ? '<div class="spinner"></div>' : ''}
              ${s.error ? `<p class="hint warn">${esc(s.error)}</p>` : ''}
              ${s.results && !s.results.length ? '<p class="hint">Nic nie znaleziono.</p>' : ''}
              ${s.results ? `<div class="md-grid">${s.results.map((m, i) => `
                <button class="md-card" data-title="${i}">
                  <div class="md-poster">${m.poster ? `<img src="${esc(m.poster)}" alt="" loading="lazy">` : ''}<i>${m.type === 'series' ? 'Serial' : 'Film'}</i></div>
                  <b>${esc(m.name)}</b><small>${esc(m.releaseInfo || '')}</small>
                </button>`).join('')}</div>` : '<p class="hint md-c">Wpisz tytuł filmu albo serialu.</p>'}`;
        }
        return `
            <form class="md-search" data-search>
              <input name="q" type="search" placeholder="Szukaj filmu lub serialu" autocomplete="off" value="${esc(s.q)}">
              <button class="chip" type="submit">Szukaj</button>
            </form>
            ${body}
            <p class="hint md-c md-acc">Pitaya Streams: ${esc(store.streams.login || 'bez logowania')} · <a href="#" data-logout>Wyloguj</a></p>`;
    }

    function linkHtml() {
        const l = link, i = l.info;
        const audio = isAudio();
        const placeholder = l.mode === 'music' ? 'Link ze Spotify lub YouTube albo tytuł / wykonawca' : 'Link z YouTube, Instagrama, TikToka… albo wpisz, czego szukasz';
        const chips = (items, cur, attr) => `<div class="md-chips">${items.map(([id, label]) => `<button class="md-chip ${cur === id ? 'on' : ''}" ${attr}="${id}">${label}</button>`).join('')}</div>`;
        const list = isList();
        const wav = l.format === 'wav';
        return `
            <div class="md-panel">
              <div><label>Link lub fraza</label><input name="url" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(l.url)}"></div>
              <label>Co pobierać</label>
              ${chips([['video', 'Filmy'], ['music', 'Muzyka']], l.mode, 'data-lmode')}
              <div class="row">
                <button class="btn" data-analyze ${webOnline ? '' : 'disabled'}>${l.loading ? 'Szukam…' : 'Szukaj'}</button>
                <button class="btn ghost" data-direct>Plik prosto na telefon</button>
              </div>
              <p class="hint">${webOnline ? 'Wklej link (YouTube, Instagram, TikTok, Spotify…) albo wpisz, czego szukasz. Plik trafi prosto na telefon. „Plik prosto na telefon” jest dla zwykłych linków do pliku.'
                : `${esc(webNote || 'Łączę z serwerem Media…')}. Zwykłe linki do pliku pobierzesz bez tego.`}</p>
              ${!webOnline && api.account && !api.account() ? '<button class="btn ghost" data-acclogin>Zaloguj kontem Pitayas</button>' : ''}
              ${l.error ? `<p class="hint warn">${esc(l.error)}</p>` : ''}
            </div>
            ${l.results && l.results.length ? `
            <div class="md-panel">
              <b class="md-h">Wyniki z YouTube</b>
              <div class="md-streams">${l.results.map((x, n) => `
                <button class="md-res" data-res="${n}">
                  <img src="${esc(x.thumbnail)}" alt="" loading="lazy">
                  <div><b>${esc(x.title)}</b><small>${esc([x.uploader, x.duration ? fmtTime(x.duration) : ''].filter(Boolean).join(' · '))}</small></div>
                </button>`).join('')}</div>
            </div>` : ''}
            ${i ? `
            <div class="md-panel">
              <div class="md-title">
                ${i.thumbnail ? `<img class="wide" src="${esc(i.thumbnail)}" alt="">` : ''}
                <div><b>${esc(i.title)}</b><small>${esc((i.kind === 'spotify'
                    ? [SP_KIND[i.type] || 'Spotify', i.uploader, i.tracks.length > 1 ? `${i.tracks.length} utworów` : fmtTime(i.tracks[0].duration || 0)]
                    : [i.uploader, i.duration ? fmtTime(i.duration) : '']).filter(Boolean).join(' · '))}</small></div>
              </div>
              ${i.kind === 'spotify' && i.note ? `<p class="hint">${esc(i.note)}</p>` : ''}
              ${list ? `
                <div class="md-trkhead"><small data-trkcount></small><a href="#" data-selall></a></div>
                <div class="md-trks">${i.tracks.map((t, n) => `
                  <label class="md-trk"><input type="checkbox" data-trk="${esc(t.id)}" ${l.selected.has(t.id) ? 'checked' : ''}>
                    <span>${n + 1}. ${esc(t.artist ? `${t.artist} — ` : '')}${esc(t.title)}</span><small>${t.duration ? fmtTime(t.duration) : ''}</small></label>`).join('')}</div>` : ''}
              <label>Format</label>
              ${chips(FORMATS[l.mode], l.format, 'data-fmt')}
              ${!audio && (i.heights || []).length ? `<label>Rozdzielczość</label>
                <div class="md-chips">${i.heights.map((h) => `<button class="md-chip ${l.height === h ? 'on' : ''}" data-h="${h}">${h}p</button>`).join('')}</div>` : ''}
              <details class="md-meta" ${audio ? 'open' : ''}>
                <summary>Metadane i okładka</summary>
                <div class="md-metabody">
                  <label class="md-check"><input type="checkbox" data-write ${l.write ? 'checked' : ''}>Zapisz metadane i okładkę w pliku</label>
                  ${l.write ? `
                    ${list ? '<p class="hint">Tytuły, wykonawcy, albumy i numery utworów zostaną takie jak w Spotify.</p>'
                      : `<div class="md-fields">${META_FIELDS.filter(([, , always]) => audio || always).map(([k, label, , cls]) =>
                          `<div class="${cls || ''}"><label>${label}</label><input data-mk="${k}" autocomplete="off" value="${esc(l.meta[k] || '')}"></div>`).join('')}</div>`}
                    <label>Okładka</label>
                    <div class="md-chips">${[['auto', 'Automatyczna'], ['none', 'Brak'], ['url', 'Link do obrazu']].map(([id, label]) =>
                      `<button class="md-chip ${(wav ? 'none' : l.coverMode) === id ? 'on' : ''}" data-cover="${id}" ${wav ? 'disabled' : ''}>${label}</button>`).join('')}</div>
                    ${!wav && l.coverMode === 'url' ? `<input name="coverurl" inputmode="url" autocapitalize="off" placeholder="https://… (link do obrazu)" value="${esc(l.coverUrl)}">` : ''}
                    <p class="hint">${wav ? 'WAV nie obsługuje okładek (znaczniki tekstowe zostaną zapisane).'
                      : l.coverMode === 'auto' ? (i.kind === 'spotify' ? 'Okładka albumu ze Spotify.' : 'Miniatura filmu (przy muzyce przycięta do kwadratu).')
                      : l.coverMode === 'none' ? 'Plik zostanie bez okładki.' : ''}</p>` : ''}
                </div>
              </details>
              <button class="btn" data-start>Pobierz</button>
            </div>` : ''}`;
    }

    // Zaznaczone utwory ze Spotify: liczniki i przycisk bez przerysowania całej listy (nie gubi przewinięcia)
    function updateSel() {
        const n = link.selected.size, total = link.info && link.info.tracks ? link.info.tracks.length : 0;
        const c = q('[data-trkcount]'), all = q('[data-selall]'), st = q('[data-start]');
        if (c) c.textContent = `Zaznaczono ${n} z ${total}`;
        if (all) all.textContent = n === total ? 'Odznacz wszystkie' : 'Zaznacz wszystkie';
        if (st) { st.textContent = isList() ? `Pobierz (${n})` : 'Pobierz'; st.disabled = isList() && !n; }
    }

    function filesHtml() {
        return `
            <b class="md-h">Na telefonie</b>
            ${store.phone.length ? `<div class="md-files">${store.phone.map((d) => `
              <div class="md-file" data-dl="${d.id}">
                <div class="md-fname"><b>${esc(d.name)}</b><small class="md-fstat"></small></div>
                <div class="md-bar"><i></i></div>
                <div class="md-sbtns">
                  ${d.state === 'done' ? `<button class="chip" data-play="${d.id}">▶ Odtwórz</button>${filesPlugin() ? `<button class="chip" data-savefile="${d.id}">Zapisz</button>` : ''}<button class="chip ghost" data-share="${d.id}">${filesPlugin() ? 'Udostępnij' : 'Udostępnij / zapisz'}</button>` : ''}
                  ${d.state === 'err' && d.url ? `<button class="chip ghost" data-retry="${d.id}">Ponów</button>` : ''}
                  ${d.state !== 'run' ? `<button class="chip ghost danger" data-del="${d.id}">Usuń</button>` : ''}
                </div>
              </div>`).join('')}</div>` : '<p class="hint">Jeszcze nic nie pobrano.</p>'}
            ${PLATFORM === 'android' && !TAURI ? '<p class="hint">Pliki leżą w Dokumenty/Pitayas/Media.</p>' : PLATFORM === 'ios' ? '<p class="hint">Do Plików albo Zdjęć zapiszesz przez „Udostępnij / zapisz”.</p>' : ''}`;
    }

    function paintRow(row, d) {
        if (!row || !d) return;
        const pct = d.total ? Math.min(100, Math.round(d.bytes * 100 / d.total)) : 0;
        row.querySelector('.md-bar i').style.width = `${d.state === 'done' ? 100 : pct}%`;
        row.querySelector('.md-bar').hidden = d.state !== 'run';
        row.querySelector('.md-fstat').textContent = d.state === 'run'
            ? `${d.total ? `${pct}% · ${size(d.bytes)} z ${size(d.total)}` : size(d.bytes) || 'Łączenie…'} — nie zamykaj aplikacji`
            : d.state === 'done' ? [size(d.total), d.from].filter(Boolean).join(' · ') : `Błąd: ${d.error || ''}`;
        row.classList.toggle('err', d.state === 'err');
    }

    function bindPage() {
        const on = (sel, fn) => qa(sel).forEach((b) => (b.onclick = (e) => { e.preventDefault(); fn(b); }));
        on('[data-acclogin]', () => (api.openLogin ? api.openLogin() : api.openSettings()));
        const sf = q('[data-search]');
        if (sf) sf.onsubmit = (e) => { e.preventDefault(); search.q = sf.elements.q.value; sf.elements.q.blur(); doSearch(); };
        on('[data-logout]', () => {
            if (store.streams.viaAccount) return api.toast('Używasz konta Pitayas — wyloguj się w Ustawieniach aplikacji');
            Object.assign(store.streams, { token: '', logged: false }); save(); renderPage();
        });
        on('[data-title]', (b) => openTitle(search.results[Number(b.dataset.title)]));
        on('[data-back]', (b) => {
            if (b.dataset.back === 'title' && search.meta && search.meta.type === 'series') Object.assign(search, { target: null, streams: null, error: '' });
            else Object.assign(search, { meta: null, target: null, streams: null, error: '' });
            renderPage();
        });
        on('[data-season]', (b) => { search.season = Number(b.dataset.season); renderPage(); });
        on('[data-ep]', (b) => loadStreams({ type: 'series', id: b.dataset.ep, label: b.dataset.eplabel }));
        on('[data-st]', (b) => streamAction(search.streams[Number(b.dataset.st)]));

        const url = q('[name=url]');
        if (url) {
            url.oninput = () => { link.url = url.value; };
            url.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); url.blur(); analyzeLink(); } };
        }
        on('[data-lmode]', (b) => setLinkMode(b.dataset.lmode));
        on('[data-analyze]', analyzeLink);
        on('[data-direct]', directLink);
        on('[data-res]', (b) => { link.url = link.results[Number(b.dataset.res)].url; analyzeLink(); });
        on('[data-fmt]', (b) => { link.format = b.dataset.fmt; if (link.info && link.info.kind === 'video' && !link.dirty) fillMeta(); renderPage(); });
        on('[data-h]', (b) => { link.height = Number(b.dataset.h); renderPage(); });
        on('[data-cover]', (b) => { link.coverMode = b.dataset.cover; renderPage(); });
        on('[data-start]', startLink);
        on('[data-selall]', () => {
            if (!link.info || !link.info.tracks) return;
            if (link.selected.size === link.info.tracks.length) link.selected.clear(); else link.info.tracks.forEach((t) => link.selected.add(t.id));
            qa('[data-trk]').forEach((c) => { c.checked = link.selected.has(c.dataset.trk); });
            updateSel();
        });
        qa('[data-trk]').forEach((c) => (c.onchange = () => { if (c.checked) link.selected.add(c.dataset.trk); else link.selected.delete(c.dataset.trk); updateSel(); }));
        qa('[data-mk]').forEach((i) => (i.oninput = () => { link.meta[i.dataset.mk] = i.value; link.dirty = true; }));
        const wr = q('[data-write]');
        if (wr) wr.onchange = () => { link.write = wr.checked; renderPage(); };
        const cu = q('[name=coverurl]');
        if (cu) cu.oninput = () => { link.coverUrl = cu.value; };
        if (link.info && link.info.tracks) updateSel();

        const find = (id) => store.phone.find((d) => d.id === id);
        on('[data-play]', (b) => playFile(find(b.dataset.play)));
        on('[data-savefile]', (b) => saveFile(find(b.dataset.savefile)));
        on('[data-share]', (b) => shareFile(find(b.dataset.share)));
        on('[data-del]', (b) => removeFile(find(b.dataset.del)));
        on('[data-retry]', (b) => {
            const d = find(b.dataset.retry);
            store.phone = store.phone.filter((x) => x !== d);
            if (d.again) webDownload(d.again.params, d.again.name).catch((err) => { api.toast(errText(err), 'err'); renderPage(); });   // bilet jest jednorazowy
            else phoneDownload({ url: d.url, name: d.name, from: d.from });
        });
    }

    Pitayas.register({
        id: 'media',

        mount(body, moduleApi, barSlot) {
            api = moduleApi;
            el = body;
            el.classList.add('md-mod');
            barSlot.innerHTML = '<button class="bar-btn" id="mdRefresh" data-glass="arrow.clockwise" title="Odśwież"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></button>';
            barSlot.firstElementChild.onclick = () => { probeWeb(true); if (tab === 'search' && search.target) loadStreams(search.target); else renderPage(); };
            render();
            probeWeb(true);
            webTimer = setInterval(probeWeb, 15000);
        },

        resume() { if (el) probeWeb(true); },

        unmount() {
            clearInterval(webTimer);
            el = null;
            // Pobieranie na telefon trwa dalej (natywnie) — po powrocie widać postęp w „Pobrane”
        },
    });
})();
