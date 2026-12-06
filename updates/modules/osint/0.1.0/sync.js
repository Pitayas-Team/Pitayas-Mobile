// Pitayas Osint — synchronizacja katalogu osób między urządzeniami przez konto Pitayas (admin.pitayas.eu, /api/sync/*).
// Ten sam plik działa w aplikacji na komputer (Node, require) i w module telefonu (przeglądarka, window.PitayasOsintSync)
// — moduł Pitayas-Mobile/modules/osint kopiuje go przy `npm run channel` (copyFrom w module.json).
//
// W chmurze leżą dwa dokumenty konta (na serwerze zaszyfrowane AES-256-GCM):
//   „osint”     { people: [...], deleted: { id: czas usunięcia } }   — dane osób bez zdjęć
//   „osintfoto” { photos: { id: { at, data } } }                      — małe miniatury JPEG (base64), najwyżej ~900 KB
// Łączenie: każda osoba ma updatedAt — wygrywa nowsza wersja; usunięcie (deleted) wygrywa, jeśli jest nowsze od zmiany.
// Zapis z „base” (wersją, na której oparto zmiany): gdy inne urządzenie zapisało w międzyczasie, serwer odpowiada 409
// z aktualnymi danymi — łączymy jeszcze raz i zapisujemy ponownie.
(function (root, factory) {
  const m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.PitayasOsintSync = m;
})(typeof self !== 'undefined' ? self : this, function () {
  const DOC = 'osint';
  const PHOTOS = 'osintfoto';
  const PHOTO_LIMIT = 900000;                 // nginx przed serwerem kont przyjmuje do 1 MB
  const KEEP_DELETED_MS = 365 * 24 * 3600 * 1000;
  const FIELDS = ['id', 'name', 'note', 'tags', 'identifiers', 'links', 'createdAt', 'updatedAt', 'photoAt'];

  const newer = (a, b) => String(a || '') > String(b || '');

  // JSON z kluczami w stałej kolejności — do porównywania danych z różnych urządzeń
  function stable(v) {
    if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
    if (v && typeof v === 'object') return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
    return JSON.stringify(v === undefined ? null : v);
  }

  // Osoba w postaci do synchronizacji: tylko znane pola, bez zdjęcia (data:…)
  function pick(p) {
    const o = {};
    for (const k of FIELDS) if (p[k] !== undefined && p[k] !== null) o[k] = p[k];
    o.tags = o.tags || [];
    o.identifiers = o.identifiers || [];
    o.links = o.links || [];
    o.note = o.note || '';
    return o;
  }

  function normalize(doc) {
    doc = doc || {};
    const people = (doc.people || []).filter((p) => p && p.id).map(pick).sort((x, y) => (x.id < y.id ? -1 : 1));
    const deleted = {};
    for (const id of Object.keys(doc.deleted || {}).sort()) deleted[id] = String(doc.deleted[id]);
    return { people, deleted };
  }

  // Łączy dwa katalogi; wynik nie zależy od kolejności argumentów
  function mergePeople(a, b) {
    a = normalize(a);
    b = normalize(b);
    const deleted = {};
    for (const src of [a.deleted, b.deleted]) {
      for (const [id, at] of Object.entries(src)) if (!deleted[id] || newer(at, deleted[id])) deleted[id] = at;
    }
    const byId = new Map();
    for (const p of [...a.people, ...b.people]) {
      const cur = byId.get(p.id);
      if (!cur || newer(p.updatedAt, cur.updatedAt) || (p.updatedAt === cur.updatedAt && stable(p) > stable(cur))) byId.set(p.id, p);
    }
    const people = [];
    for (const p of byId.values()) {
      const d = deleted[p.id];
      if (d && !newer(p.updatedAt, d)) continue;   // usunięta po ostatniej zmianie
      if (d) delete deleted[p.id];                  // zmieniona po usunięciu na innym urządzeniu — zostaje
      people.push(p);
    }
    const cutoff = new Date(Date.now() - KEEP_DELETED_MS).toISOString();
    for (const id of Object.keys(deleted)) if (deleted[id] < cutoff) delete deleted[id];
    return normalize({ people, deleted });
  }

  const same = (a, b) => stable(normalize(a)) === stable(normalize(b));

  // local: {
  //   snapshot() → { people, deleted }          stan na tym urządzeniu
  //   apply(merged)                             zapisuje wynik (sam łączy go z bieżącym stanem — mergePeople)
  //   photos() → { id: { at, data } }           miniatury JPEG base64 (bez „data:”) osób, które mają zdjęcie
  //   setPhotos({ id: { at, data } })           zapisuje zdjęcia pobrane z chmury
  // }
  function createClient({ server, token, local, fetch: f = (...a) => fetch(...a), log = () => {} }) {
    async function call(method, name, body) {
      const base = String(typeof server === 'function' ? server() : server).replace(/\/*$/, '/');
      const headers = { Authorization: `Bearer ${typeof token === 'function' ? token() : token}` };
      if (body) headers['Content-Type'] = 'application/json';
      let r;
      try {
        r = await f(`${base}api/sync/${name}`, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
      } catch {
        throw new Error('Brak połączenia z serwerem kont');
      }
      let j = {};
      try { j = await r.json(); } catch {}
      if (r.status === 401) { const e = new Error('Zaloguj się ponownie na konto Pitayas'); e.status = 401; throw e; }
      if (r.status === 413 || /Za duże/.test(j.error || '')) throw new Error('Za dużo danych do synchronizacji');
      if (!r.ok && r.status !== 409) throw new Error(j.error || `Błąd serwera kont (${r.status})`);
      return { status: r.status, rev: j.rev || 0, data: j.data || null };
    }

    async function syncPeople() {
      let remote = await call('GET', DOC);
      for (let i = 0; i < 4; i++) {
        const mine = normalize(await local.snapshot());
        const merged = mergePeople(mine, remote.data);
        if (!same(merged, mine)) await local.apply(merged);
        if (remote.data && same(merged, remote.data)) return merged;
        const r = await call('PUT', DOC, { data: merged, base: remote.rev });
        if (r.status !== 409) return merged;
        remote = r;   // inne urządzenie zapisało w międzyczasie
      }
      throw new Error('Dane zmieniają się na innym urządzeniu — spróbuj za chwilę');
    }

    async function syncPhotos(people) {
      const order = people.filter((p) => p.photoAt).sort((x, y) => (newer(x.updatedAt, y.updatedAt) ? -1 : 1));
      let remote = await call('GET', PHOTOS);
      let skipped = 0;
      for (let i = 0; i < 4; i++) {
        const mine = (await local.photos()) || {};
        const theirs = (remote.data && remote.data.photos) || {};
        const toLocal = {};
        const doc = {};
        let size = 0;
        skipped = 0;
        for (const p of order) {
          const l = mine[p.id], r = theirs[p.id];
          const best = l && (!r || !newer(r.at, l.at)) ? l : r;
          if (!best || !best.data) continue;
          if (best === r && (!l || l.at !== r.at)) toLocal[p.id] = r;
          const len = best.data.length + 80;
          if (size + len > PHOTO_LIMIT) { skipped++; continue; }   // zostaje tylko na tym urządzeniu
          size += len;
          doc[p.id] = { at: best.at, data: best.data };
        }
        if (Object.keys(toLocal).length) await local.setPhotos(toLocal);
        if (stable(doc) === stable(theirs)) break;
        const r = await call('PUT', PHOTOS, { data: { photos: doc }, base: remote.rev });
        if (r.status !== 409) break;
        remote = r;
      }
      return { photos: order.length, skipped };
    }

    let running = null;
    let again = false;
    let timer = null;
    let last = { state: 'idle' };
    const listeners = new Set();
    const report = (s) => { last = s; listeners.forEach((cb) => { try { cb(s); } catch {} }); };

    // Jedna synchronizacja naraz; prośba w trakcie → jeszcze jedna zaraz po niej
    function run() {
      if (running) { again = true; return running; }
      running = (async () => {
        report({ ...last, state: 'syncing' });
        try {
          const people = await syncPeople();
          const ph = await syncPhotos(people.people);
          report({ state: 'ok', at: new Date().toISOString(), people: people.people.length, photos: ph.photos, skipped: ph.skipped });
        } catch (err) {
          log(`Synchronizacja osób: ${err.message}`);
          report({ state: 'error', at: new Date().toISOString(), error: err.message, status: err.status || 0 });
        } finally {
          running = null;
          if (again) { again = false; setTimeout(run, 500); }
        }
        return last;
      })();
      return running;
    }

    return {
      run,
      // Po zmianie na tym urządzeniu: synchronizacja po krótkiej chwili (kolejne zmiany ją odsuwają)
      soon(ms = 2500) { clearTimeout(timer); timer = setTimeout(run, ms); },
      stop() { clearTimeout(timer); },
      status: () => last,
      onStatus(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    };
  }

  return { DOC, PHOTOS, PHOTO_LIMIT, mergePeople, normalize, stable, same, pick, createClient };
});
