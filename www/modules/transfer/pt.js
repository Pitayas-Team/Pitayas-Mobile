'use strict';
// Pitayas Transfer – rdzeń: szyfrowanie, sygnalizacja, WebRTC i protokół plików. Czysty JS, bez bibliotek.
//
// Jak to jest zabezpieczone (od końca do końca):
//  1. Nadawca losuje 128-bitowy klucz K. Trafia on wyłącznie do fragmentu linku (#…), który przeglądarka nigdy nie wysyła serwerowi.
//  2. Z K (HKDF) powstają dwa klucze: do szyfrowania kopertek sygnalizacyjnych (SDP/ICE, AES-GCM) i do podpisywania (HMAC).
//     Serwer widzi tylko zaszyfrowane kopertki, więc nie może podstawić własnego połączenia (odciski DTLS są w zaszyfrowanym SDP).
//  3. Po otwarciu kanału WebRTC obie strony wymieniają efemeryczne klucze ECDH (P-256) podpisane HMAC-iem z K
//     i wyprowadzają klucze sesji (osobny na każdy kierunek) – zapewnia to poufność wsteczną nawet po wycieku linku.
//  4. Każda wiadomość (lista plików, kawałki plików, potwierdzenia) to rekord AES-256-GCM z rosnącym licznikiem jako IV i nagłówkiem
//     jako danymi uwierzytelnianymi; odbiorca wymaga kolejnych numerów (wykrywa podmianę, pominięcie i powtórkę).
//     Zaszyfrowane jest więc dwukrotnie: warstwą DTLS WebRTC oraz tą aplikacyjną.
(() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const subtle = crypto.subtle;
  const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32

  // ───── kodowanie ─────
  const b64 = {
    enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec(str) { const s = atob(String(str).replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  };
  function b32enc(u8) {
    let bits = 0, val = 0, out = '';
    for (const b of u8) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += ALPHA[(val >>> (bits - 5)) & 31]; bits -= 5; } }
    if (bits) out += ALPHA[(val << (5 - bits)) & 31];
    return out;
  }
  function b32dec(s) {
    let bits = 0, val = 0; const out = [];
    for (const c of s) { val = (val << 5) | ALPHA.indexOf(c); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
    return new Uint8Array(out);
  }
  const concat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');

  // Kod = 8 znaków pokoju + 26 znaków klucza (128 bitów). Pokazywany grupami po 4, w linku bez kresek.
  const newKey = () => rand(16);
  const keyToCode = (key) => b32enc(key).slice(0, 26);
  function fmtCode(room, key) { const s = room + keyToCode(key); return s.match(/.{1,4}/g).join('-'); }
  function parseCode(input) {
    let s = String(input || '');
    const h = s.indexOf('#'); if (h >= 0) s = s.slice(h + 1);
    s = s.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    if (s.length !== 34 || [...s].some((c) => !ALPHA.includes(c))) return null;
    return { room: s.slice(0, 8), key: b32dec(s.slice(8)).slice(0, 16) };
  }
  // Moduł w aplikacji Pitayas nie działa pod adresem strony, więc podaje go sam: PT.setBase('https://pitayas.eu/transfer/')
  let base = '';
  const pageUrl = () => base || `${location.origin}${location.pathname}`;
  const linkFor = (room, key) => `${pageUrl()}#${room}${keyToCode(key)}`;

  // ───── klucze i kopertki sygnalizacyjne ─────
  async function deriveKeys(room, key) {
    const base = await subtle.importKey('raw', key, 'HKDF', false, ['deriveKey']);
    const salt = enc.encode('pitayas-transfer/v1/' + room);
    const hk = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) });
    return {
      sig: await subtle.deriveKey(hk('signal'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
      mac: await subtle.deriveKey(hk('auth'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']),
    };
  }
  async function seal(keys, aad, obj) {
    const iv = rand(12);
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, keys.sig, enc.encode(JSON.stringify(obj))));
    return b64.enc(concat(iv, ct));
  }
  async function open(keys, aad, str) {
    try {
      const u = b64.dec(str);
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc.encode(aad) }, keys.sig, u.subarray(12));
      return JSON.parse(dec.decode(pt));
    } catch { return null; }
  }

  // ───── klient API i pętla pytań ─────
  const apiBase = () => new URL('api/', base || location.href.split('#')[0]).href;
  async function api(name, body, signal) {
    let r;
    try {
      r = await fetch(apiBase() + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), signal, cache: 'no-store' });
    } catch (e) { if (e.name === 'AbortError') throw e; const err = new Error('Brak połączenia z serwerem Pitayas Transfer.'); err.status = 0; throw err; }
    let j = {}; try { j = await r.json(); } catch {}
    if (!r.ok) { const err = new Error(j.error || `Błąd serwera (${r.status})`); err.status = r.status; throw err; }
    return j;
  }
  async function getConfig() { const r = await fetch(apiBase() + 'config', { cache: 'no-store' }); if (!r.ok) throw new Error('Serwer nie odpowiada.'); return r.json(); }

  // Pytamy serwer o kopertki, dopóki nie zawołamy stop().
  function startPolling(ctx, onMsg, onError) {
    const ac = new AbortController(); let stopped = false, after = 0;
    (async () => {
      while (!stopped) {
        try {
          const r = await api('poll', { ...ctx, after }, ac.signal);
          for (const m of r.msgs) { after = Math.max(after, m.n); try { await onMsg(m); } catch {} }
          if (r.closed && !stopped) { stopped = true; onError && onError(Object.assign(new Error('Transfer został zamknięty.'), { status: 410 })); }
        } catch (e) {
          if (stopped || e.name === 'AbortError') return;
          if (e.status && e.status !== 429 && e.status < 500) { stopped = true; onError && onError(e); return; }
          await sleep(1500);
        }
      }
    })();
    return { stop() { stopped = true; ac.abort(); } };
  }

  // ───── szybki kod (6 cyfr, 2 minuty) ─────
  // Kod zna serwer, więc NIE jest kluczem – tylko łączy oba urządzenia. Klucz transferu K nadawca przekazuje odbiorcy tak:
  //  1. odbiorca → zobowiązanie: SHA-256(jego klucz ECDH + losowa liczba),   2. nadawca → swój klucz ECDH + losowa liczba,
  //  3. odbiorca → odsłania to, do czego się zobowiązał (nadawca sprawdza skrót),
  //  4. obie strony liczą z całości 6-cyfrowy kod kontrolny; nadawca potwierdza, że na drugim urządzeniu jest taki sam,
  //     i dopiero wtedy wysyła K zaszyfrowane wspólnym kluczem.
  // Kto wpiąłby się pośrodku (także serwer), musiałby trafić w kod kontrolny za pierwszym razem: szansa 1 do miliona.
  const sha256 = async (...a) => new Uint8Array(await subtle.digest('SHA-256', concat(...a)));
  const parseQuick = (input) => { const s = String(input || '').trim(); return /^[\d\s-]+$/.test(s) && s.replace(/\D/g, '').length === 6 ? s.replace(/\D/g, '') : null; };
  const fmtQuick = (c) => `${c.slice(0, 3)} ${c.slice(3)}`;
  const qMsg = (o) => 'q:' + JSON.stringify(o);
  const isQuick = (d) => typeof d === 'string' && d.startsWith('q:');
  const qParse = (d) => { try { return JSON.parse(d.slice(2)); } catch { return {}; } };
  async function quickPair() {
    const pair = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
    return { priv: pair.privateKey, pub: new Uint8Array(await subtle.exportKey('raw', pair.publicKey)), nonce: rand(16) };
  }
  const commitOf = (pub, nonce) => sha256(enc.encode('pitayas-transfer/quick/commit'), pub, nonce);
  async function quickShared(room, mine, peerPub, sPub, sNonce, rPub, rNonce) {
    const pk = await subtle.importKey('raw', peerPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const bits = await subtle.deriveBits({ name: 'ECDH', public: pk }, mine.priv, 256);
    const all = await sha256(enc.encode('pitayas-transfer/quick/' + room), sPub, sNonce, rPub, rNonce);
    const base = await subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits', 'deriveKey']);
    const hk = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: all, info: enc.encode(info) });
    const wrap = await subtle.deriveKey(hk('wrap'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const n = new DataView((await sha256(enc.encode('sas'), all)).buffer).getUint32(0) % 1e6;
    return { wrap, sas: fmtQuick(String(n).padStart(6, '0')) };
  }
  // Nadawca. o: { room, key, signal(cid, data), onsas(sas) }; confirm() po zgodzie człowieka, reject() gdy kody się różnią
  class QuickSender {
    constructor(o) { this.o = o; this.cid = null; }
    async handle(cid, data) {
      const m = qParse(data);
      if (m.q === 1 && !this.cid) {
        this.cid = cid; this.commit = b64.dec(m.c); this.me = await quickPair();
        await this.o.signal(cid, qMsg({ q: 2, pk: b64.enc(this.me.pub), n: b64.enc(this.me.nonce) }));
      } else if (m.q === 3 && cid === this.cid && this.me && !this.shared) {
        const pub = b64.dec(m.pk), nonce = b64.dec(m.n), c = await commitOf(pub, nonce);
        if (nonce.length !== 16 || c.length !== this.commit.length || c.some((x, i) => x !== this.commit[i])) return this.reject();
        this.shared = await quickShared(this.o.room, this.me, pub, this.me.pub, this.me.nonce, pub, nonce);
        this.o.onsas(this.shared.sas);
      }
    }
    async confirm() {
      if (!this.shared || this.sent) return;
      this.sent = true;
      const iv = rand(12), ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, this.shared.wrap, this.o.key));
      await this.o.signal(this.cid, qMsg({ q: 4, k: b64.enc(concat(iv, ct)) }));
    }
    async reject() { const c = this.cid; this.cid = this.me = this.shared = null; if (c) await this.o.signal(c, qMsg({ q: 0 })).catch(() => {}); }
  }
  // Odbiorca. o: { room, signal(data), onsas(sas), onkey(K), onreject() }
  class QuickReceiver {
    constructor(o) { this.o = o; }
    async start() { this.me = await quickPair(); await this.o.signal(qMsg({ q: 1, c: b64.enc(await commitOf(this.me.pub, this.me.nonce)) })); }
    async handle(data) {
      const m = qParse(data);
      if (m.q === 0) return this.o.onreject();
      if (m.q === 2 && this.me && !this.shared) {
        const pub = b64.dec(m.pk), nonce = b64.dec(m.n);
        this.shared = await quickShared(this.o.room, this.me, pub, pub, nonce, this.me.pub, this.me.nonce);
        await this.o.signal(qMsg({ q: 3, pk: b64.enc(this.me.pub), n: b64.enc(this.me.nonce) }));
        this.o.onsas(this.shared.sas);
      } else if (m.q === 4 && this.shared && !this.done) {
        const u = b64.dec(m.k);
        const key = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, this.shared.wrap, u.subarray(12)));
        this.done = true;
        await this.o.onkey(key);
      }
    }
  }

  // ───── zaszyfrowany kanał (nad RTCDataChannel) ─────
  const F = { HELLO: 1, REC: 2 };
  const R = { MANIFEST: 0x10, ACCEPT: 0x11, BEGIN: 0x20, CHUNK: 0x21, END: 0x22, ALL: 0x23, ACK: 0x30, DONE: 0x31, CANCEL: 0x40 };
  const ROLE = { sender: 1, receiver: 2 };
  const u64 = (n) => { const b = new Uint8Array(8), v = new DataView(b.buffer); v.setUint32(0, Math.floor(n / 2 ** 32)); v.setUint32(4, n >>> 0); return b; };
  const readU64 = (b) => { const v = new DataView(b.buffer, b.byteOffset, 8); return v.getUint32(0) * 2 ** 32 + v.getUint32(4); };
  const jbytes = (o) => enc.encode(JSON.stringify(o));

  class Secure {
    constructor(dc, role, keys) {
      this.dc = dc; this.role = role; this.keys = keys;
      this.sendCtr = 0; this.recvCtr = 0; this.sq = Promise.resolve(); this.rq = Promise.resolve();
      this.onrecord = null; this.onclose = null; this.closed = false;
      this.ready = new Promise((res, rej) => { this._ok = res; this._no = rej; });
      this.ready.catch(() => {});
      dc.binaryType = 'arraybuffer';
      dc.bufferedAmountLowThreshold = 256 * 1024;
      this.me = (async () => {
        this.pair = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
        this.pub = new Uint8Array(await subtle.exportKey('raw', this.pair.publicKey));
        this.nonce = rand(16);
      })();
      dc.onmessage = (e) => { this.rq = this.rq.then(() => this._frame(new Uint8Array(e.data))).catch((err) => this.fail(err)); };
      dc.onclose = () => { this._closed(); };
      dc.onerror = () => {};
      if (dc.readyState === 'open') this._hello(); else dc.onopen = () => this._hello();
    }
    _closed() { if (this.closed) return; this.closed = true; this._no(new Error('Druga strona rozłączyła się – transfer przerwany.')); this.onclose && this.onclose(); }
    fail(err) { this.error = err; this._no(err); try { this.dc.close(); } catch {} this._closed(); }
    close() { try { this.dc.close(); } catch {} this._closed(); }
    async _hello() {
      try {
        await this.me;
        const head = concat(Uint8Array.of(ROLE[this.role]), this.pub, this.nonce);
        const mac = new Uint8Array(await subtle.sign('HMAC', this.keys.mac, concat(enc.encode('hello'), head)));
        this.dc.send(concat(Uint8Array.of(F.HELLO), head, mac));
      } catch (e) { this.fail(e); }
    }
    async _onHello(u) {
      if (this.sendKey) throw new Error('Nieoczekiwane powitanie.');
      if (u.length !== 1 + 1 + 65 + 16 + 32) throw new Error('Złe powitanie.');
      const head = u.subarray(1, 83), mac = u.subarray(83);
      const peerRole = head[0];
      if (peerRole === ROLE[this.role] || (peerRole !== 1 && peerRole !== 2)) throw new Error('Zła rola drugiej strony.');
      const okMac = await subtle.verify('HMAC', this.keys.mac, mac, concat(enc.encode('hello'), head));
      if (!okMac) throw new Error('Klucz drugiej strony nie pasuje – to nie jest ten sam link.');
      await this.me;
      const peerPub = head.subarray(1, 66), peerNonce = head.subarray(66, 82);
      const pk = await subtle.importKey('raw', peerPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const shared = await subtle.deriveBits({ name: 'ECDH', public: pk }, this.pair.privateKey, 256);
      const base = await subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
      const s = this.role === 'sender';
      const salt = concat(s ? this.nonce : peerNonce, s ? peerNonce : this.nonce);
      const info = concat(enc.encode('pitayas-transfer/v1/session'), s ? this.pub : peerPub, s ? peerPub : this.pub);
      const bits = new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, base, 8 * 68));
      const aes = (b) => subtle.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt']);
      const k1 = await aes(bits.slice(0, 32)), k2 = await aes(bits.slice(32, 64));
      this.sendKey = s ? k1 : k2; this.recvKey = s ? k2 : k1;
      const n = new DataView(bits.buffer).getUint32(64) % 1e6;
      this.sas = String(n).padStart(6, '0').replace(/(\d{3})(\d{3})/, '$1 $2');
      this._ok(this.sas);
    }
    async _frame(u) {
      if (!u.length) throw new Error('Pusta ramka.');
      if (u[0] === F.HELLO) return this._onHello(u);
      if (u[0] !== F.REC || !this.recvKey || u.length < 9 + 17) throw new Error('Zła ramka.');
      const head = u.subarray(0, 9);
      if (readU64(head.subarray(1)) !== this.recvCtr) throw new Error('Zaburzona kolejność danych – transfer przerwany.');
      this.recvCtr++;
      const iv = new Uint8Array(12); iv.set(head.subarray(1), 4);
      let pt;
      try { pt = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv, additionalData: head }, this.recvKey, u.subarray(9))); }
      catch { throw new Error('Nie udało się odszyfrować danych – transfer przerwany.'); }
      if (this.onrecord) await this.onrecord(pt[0], pt.subarray(1));
    }
    // Rekordy wysyłamy ściśle po kolei (licznik = IV); szyfrowanie następnego może ruszyć, zanim poprzedni zejdzie z bufora.
    sendRec(kind, body = new Uint8Array(0)) {
      if (!this.sendKey) return Promise.reject(new Error('Kanał nie jest jeszcze zabezpieczony.'));
      const ctr = this.sendCtr++;
      const head = new Uint8Array(9); head[0] = F.REC; head.set(u64(ctr), 1);
      const iv = new Uint8Array(12); iv.set(head.subarray(1), 4);
      const plain = new Uint8Array(1 + body.length); plain[0] = kind; plain.set(body, 1);
      const p = subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, this.sendKey, plain);
      const out = this.sq.then(async () => {
        const ct = new Uint8Array(await p);
        while (this.dc.bufferedAmount > 1 << 20) {
          if (this.dc.readyState !== 'open') throw new Error('Druga strona rozłączyła się – transfer przerwany.');
          await new Promise((r) => { this.dc.onbufferedamountlow = () => { this.dc.onbufferedamountlow = null; r(); }; setTimeout(r, 1000); });
        }
        if (this.dc.readyState !== 'open') throw new Error('Druga strona rozłączyła się – transfer przerwany.');
        this.dc.send(concat(head, ct));
      });
      this.sq = out.catch(() => {});
      return out;
    }
  }

  // ───── połączenie WebRTC (jedna próba z jednym odbiorcą) ─────
  class Peer {
    // o: { role, ice, keys, signal(obj), onsecure(secure, sas), onfail(msg) }
    constructor(o) {
      this.o = o; this.pending = []; this.remote = false; this.done = false;
      this.timer = setTimeout(() => this.fail('Nie udało się nawiązać bezpośredniego połączenia. Któraś z sieci blokuje połączenia między urządzeniami (zapora, sieć firmowa, część sieci komórkowych).'), 45000);
    }
    _pc() {
      const pc = this.pc = new RTCPeerConnection({ iceServers: this.o.ice || [] });
      pc.onicecandidate = (e) => { if (e.candidate) this.o.signal({ t: 'ice', c: e.candidate.toJSON() }).catch(() => {}); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') this.fail('Połączenie nie powiodło się (sieć blokuje połączenia między urządzeniami).'); };
      return pc;
    }
    _channel(dc) {
      const sec = this.sec = new Secure(dc, this.o.role, this.o.keys);
      sec.ready.then((sas) => { if (this.done) return; clearTimeout(this.timer); this.o.onsecure(sec, sas); }, (e) => this.fail(e.message));
    }
    async offer() {
      const pc = this._pc();
      this._channel(pc.createDataChannel('pt', { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      await this.o.signal({ t: 'offer', sdp: pc.localDescription.sdp });
    }
    async handle(m) {
      if (this.done) return;
      if (m.t === 'offer' && this.o.role === 'receiver' && !this.pc) {
        const pc = this._pc();
        pc.ondatachannel = (e) => this._channel(e.channel);
        await pc.setRemoteDescription({ type: 'offer', sdp: String(m.sdp) });
        this.remote = true; for (const c of this.pending.splice(0)) await pc.addIceCandidate(c).catch(() => {});
        await pc.setLocalDescription(await pc.createAnswer());
        await this.o.signal({ t: 'answer', sdp: pc.localDescription.sdp });
      } else if (m.t === 'answer' && this.o.role === 'sender' && this.pc && !this.remote) {
        await this.pc.setRemoteDescription({ type: 'answer', sdp: String(m.sdp) });
        this.remote = true; for (const c of this.pending.splice(0)) await this.pc.addIceCandidate(c).catch(() => {});
      } else if (m.t === 'ice' && m.c) {
        if (this.remote) await this.pc.addIceCandidate(m.c).catch(() => {}); else this.pending.push(m.c);
      }
    }
    fail(msg) { if (this.done) return; this.close(); this.o.onfail && this.o.onfail(msg); }
    close() { this.done = true; clearTimeout(this.timer); try { this.sec && this.sec.close(); } catch {} try { this.pc && this.pc.close(); } catch {} }
    // Czy ruch idzie bezpośrednio, czy przez przekaźnik TURN (nadal zaszyfrowany end-to-end)?
    async route() {
      try {
        const st = await this.pc.getStats(); let pair = null; const c = {};
        st.forEach((r) => { if (r.type === 'candidate-pair' && (r.nominated || r.selected) && r.state === 'succeeded') pair = r; if (r.type === 'local-candidate' || r.type === 'remote-candidate') c[r.id] = r; });
        if (!pair) return null;
        const a = c[pair.localCandidateId], b = c[pair.remoteCandidateId];
        return (a && a.candidateType === 'relay') || (b && b.candidateType === 'relay') ? 'relay' : 'direct';
      } catch { return null; }
    }
  }

  // ───── wysyłanie plików ─────
  const WINDOW = 8 << 20;
  class FileSender {
    // hooks: onprogress(bytesDelivered), onstate(text)
    constructor(sec, files, hooks = {}) {
      this.sec = sec; this.files = files; this.hooks = hooks; this.sent = 0; this.acked = 0; this.queued = 0; this.cancelled = false;
      this.total = files.reduce((a, f) => a + f.size, 0);
      this.chunk = 64 * 1024;
      this.done = new Promise((res, rej) => { this._res = res; this._rej = rej; });
      this.done.catch(() => {});
      sec.onrecord = (k, b) => this._rec(k, b);
    }
    async offer() {
      await this.sec.sendRec(R.MANIFEST, jbytes({ files: this.files.map((f) => ({ name: f.name, size: f.size, type: f.type || '' })), total: this.total }));
    }
    _rec(kind, body) {
      if (kind === R.ACCEPT) { this.started = true; this.hooks.onstart && this.hooks.onstart(); this._run().catch((e) => this._rej(e)); }
      else if (kind === R.ACK) { this.acked = readU64(body); this.hooks.onprogress && this.hooks.onprogress(this.acked); this.wake && this.wake(); }
      else if (kind === R.DONE) { this.hooks.onprogress && this.hooks.onprogress(this.total); this._res(); }
      else if (kind === R.CANCEL) { this._rej(Object.assign(new Error('Odbiorca przerwał transfer.'), { cancelled: true })); this.wake && this.wake(); }
    }
    cancel() { this.cancelled = true; this.sec.sendRec(R.CANCEL).catch(() => {}); this._rej(Object.assign(new Error('Transfer przerwany.'), { cancelled: true })); this.wake && this.wake(); }
    async _run() {
      for (let i = 0; i < this.files.length; i++) {
        const f = this.files[i];
        await this.sec.sendRec(R.BEGIN, jbytes({ i }));
        let next = f.size ? f.slice(0, this.chunk).arrayBuffer() : null;
        for (let off = 0; off < f.size; off += this.chunk) {
          const buf = await next;
          next = off + this.chunk < f.size ? f.slice(off + this.chunk, off + 2 * this.chunk).arrayBuffer() : null;
          while (this.sent - this.acked >= WINDOW) {
            if (this.cancelled || this.sec.closed) throw new Error('Transfer przerwany.');
            await new Promise((r) => { this.wake = r; setTimeout(r, 2000); });
          }
          if (this.cancelled) throw new Error('Transfer przerwany.');
          // Szyfrowanie kolejnych kawałków nakłada się na wysyłanie poprzednich; pamięć ogranicza okno potwierdzeń (WINDOW).
          const p = this.sec.sendRec(R.CHUNK, new Uint8Array(buf));
          p.catch((e) => this._rej(e));
          if (++this.queued % 16 === 0) await p;
          this.sent += buf.byteLength;
        }
        await this.sec.sendRec(R.END, jbytes({ i, size: f.size }));
      }
      await this.sec.sendRec(R.ALL, jbytes({ files: this.files.length, total: this.total }));
    }
  }

  // ───── odbieranie plików ─────
  const safeName = (name) => {
    let n = String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_').replace(/^[\s.]+/, '').replace(/[\s.]+$/, '');
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(n)) n = '_' + n;
    if (n.length > 180) { const m = /\.[A-Za-z0-9]{1,10}$/.exec(n); const ext = m ? m[0] : ''; n = n.slice(0, 180 - ext.length) + ext; }
    return n || 'plik';
  };

  // Ujścia danych: zapis na dysk (File System Access API), strumień przez Service Worker (telefony, Firefox, Safari) albo w pamięci.
  const hasFs = () => typeof window.showSaveFilePicker === 'function';
  const hasDir = () => typeof window.showDirectoryPicker === 'function';
  let swReg = null;
  async function initSw() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return null;
    if (swReg) return swReg;
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
      swReg = await Promise.race([navigator.serviceWorker.ready, sleep(4000).then(() => null)]);
      return swReg && swReg.active ? swReg : null;
    } catch { return null; }
  }
  const swSupported = () => !!(swReg && swReg.active);

  // Wywołaj w obsłudze kliknięcia (okno wyboru miejsca wymaga gestu użytkownika). Zwraca { mode, open(i, name, size, type) } albo null (anulowano).
  async function prepareSinks(files) {
    if (files.length === 1 && hasFs()) {
      let h;
      try { h = await window.showSaveFilePicker({ suggestedName: safeName(files[0].name) }); } catch (e) { if (e.name === 'AbortError') return null; throw e; }
      return { mode: 'disk', async open() { const w = await h.createWritable(); return { async write(u) { await w.write(u); }, async close() { await w.close(); }, async abort() { try { await w.abort(); } catch {} } }; } };
    }
    if (files.length > 1 && hasDir()) {
      let dir;
      try { dir = await window.showDirectoryPicker({ mode: 'readwrite' }); } catch (e) { if (e.name === 'AbortError') return null; throw e; }
      return {
        mode: 'disk',
        async open(i, name) {
          let n = safeName(name), tries = 0;
          const exists = async (x) => { try { await dir.getFileHandle(x); return true; } catch { return false; } };
          const m = /^(.*?)(\.[^.]*)?$/.exec(n);
          while (await exists(n) && tries < 500) { tries++; n = `${m[1]} (${tries})${m[2] || ''}`; }
          const w = await (await dir.getFileHandle(n, { create: true })).createWritable();
          return { async write(u) { await w.write(u); }, async close() { await w.close(); }, async abort() { try { await w.abort(); } catch {} } };
        },
      };
    }
    if (swSupported()) {
      const ping = setInterval(() => { try { swReg.active.postMessage({ t: 'ping' }); } catch {} }, 10000);
      return {
        mode: 'stream',
        end() { clearInterval(ping); },
        async open(i, name, size, type, hooks) {
          const id = hex(rand(16)), ch = new MessageChannel();
          let outstanding = 0, wake = null;
          ch.port1.onmessage = (e) => { if (e.data.ack) { outstanding -= e.data.ack; if (wake) { wake(); wake = null; } } else if (e.data.cancel) { hooks && hooks.oncancel && hooks.oncancel(); } };
          swReg.active.postMessage({ t: 'open', id, name: safeName(name), size, type }, [ch.port2]);
          const fr = document.createElement('iframe'); fr.hidden = true; fr.setAttribute('aria-hidden', 'true');
          fr.src = new URL(`dl/${id}/${encodeURIComponent(safeName(name))}`, location.href.split('#')[0]).href;
          document.body.appendChild(fr);
          return {
            async write(u) {
              while (outstanding >= 4 << 20) await new Promise((r) => { wake = r; setTimeout(r, 1500); });
              outstanding += u.byteLength; ch.port1.postMessage({ chunk: u }, [u.buffer]);
            },
            async close() { ch.port1.postMessage({ end: true }); setTimeout(() => fr.remove(), 60000); },
            async abort() { ch.port1.postMessage({ abort: true }); setTimeout(() => fr.remove(), 2000); },
          };
        },
      };
    }
    return {
      mode: 'memory',
      async open(i, name, size, type) {
        const parts = [];
        return {
          async write(u) { parts.push(u); },
          async close() {
            const url = URL.createObjectURL(new Blob(parts, { type: type || 'application/octet-stream' }));
            const a = document.createElement('a'); a.href = url; a.download = safeName(name); document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 120000);
          },
          async abort() { parts.length = 0; },
        };
      },
    };
  }

  class FileReceiver {
    // hooks: onmanifest(m), onprogress(bytes), onfile(i), onfinish(), onerror(err)
    constructor(sec, hooks = {}) {
      this.sec = sec; this.hooks = hooks; this.manifest = null; this.sinks = null; this.cur = null; this.curIdx = -1; this.fileLen = 0;
      this.written = 0; this.lastAck = 0; this.filesDone = 0; this.finished = false;
      sec.onrecord = (k, b) => this._rec(k, b);
    }
    async accept(sinks) {
      this.sinks = sinks;
      await this.sec.sendRec(R.ACCEPT);
    }
    cancel() { this.sec.sendRec(R.CANCEL).catch(() => {}); this._abort(); }
    async _abort() { if (this.cur) { try { await this.cur.abort(); } catch {} this.cur = null; } if (this.sinks && this.sinks.end) this.sinks.end(); }
    async _rec(kind, body) {
      if (kind === R.MANIFEST) {
        if (this.manifest) throw new Error('Drugi spis plików.');
        const m = JSON.parse(dec.decode(body));
        if (!m || !Array.isArray(m.files) || !m.files.length || m.files.length > 2000) throw new Error('Zły spis plików.');
        m.files = m.files.map((f) => ({ name: String(f.name || 'plik').slice(0, 300), size: Math.max(0, Math.floor(Number(f.size) || 0)), type: String(f.type || '').slice(0, 100) }));
        m.total = m.files.reduce((a, f) => a + f.size, 0);
        this.manifest = m; this.hooks.onmanifest && this.hooks.onmanifest(m);
      } else if (kind === R.BEGIN) {
        if (!this.sinks || !this.manifest) throw new Error('Nieoczekiwane dane.');
        const { i } = JSON.parse(dec.decode(body));
        if (i !== this.curIdx + 1 || !this.manifest.files[i]) throw new Error('Zła kolejność plików.');
        this.curIdx = i; this.fileLen = 0;
        const f = this.manifest.files[i];
        this.cur = await this.sinks.open(i, f.name, f.size, f.type, { oncancel: () => this.cancel() });
        this.hooks.onfile && this.hooks.onfile(i);
      } else if (kind === R.CHUNK) {
        if (!this.cur) throw new Error('Nieoczekiwane dane.');
        const f = this.manifest.files[this.curIdx];
        this.fileLen += body.length;
        if (this.fileLen > f.size) throw new Error('Plik jest większy, niż zapowiedziano.');
        await this.cur.write(body.slice());
        this.written += body.length;
        this.hooks.onprogress && this.hooks.onprogress(this.written);
        if (this.written - this.lastAck >= 512 * 1024) { this.lastAck = this.written; await this.sec.sendRec(R.ACK, u64(this.written)); }
      } else if (kind === R.END) {
        const { i, size } = JSON.parse(dec.decode(body));
        const f = this.manifest.files[this.curIdx];
        if (i !== this.curIdx || !this.cur || size !== f.size || this.fileLen !== f.size) throw new Error('Plik jest niekompletny.');
        await this.cur.close(); this.cur = null; this.filesDone++;
        this.lastAck = this.written; await this.sec.sendRec(R.ACK, u64(this.written));
      } else if (kind === R.ALL) {
        if (this.filesDone !== this.manifest.files.length || this.written !== this.manifest.total) throw new Error('Nie odebrano wszystkich plików.');
        this.finished = true;
        await this.sec.sendRec(R.DONE);
        if (this.sinks && this.sinks.end) this.sinks.end();
        this.hooks.onfinish && this.hooks.onfinish();
      } else if (kind === R.CANCEL) {
        await this._abort();
        this.hooks.onerror && this.hooks.onerror(Object.assign(new Error('Nadawca przerwał transfer.'), { cancelled: true }));
      }
    }
  }

  // ───── odbiór później (za zgodą nadawcy, najwyżej 24 h) ─────
  // Z klucza K (z linku) powstają: klucz AES-256-GCM do paczki i „hasło pobrania”. Serwer dostaje tylko szyfrogram i skrót hasła,
  // więc bez linku nikt (także serwer) nie odczyta plików ani ich nazw. IV = rodzaj + numer części, a dane uwierzytelniane
  // zawierają pokój, numer i znacznik „ostatnia” – podmiana, przestawienie albo ucięcie części kończy się błędem.
  async function storeKeys(room, key) {
    const k = await subtle.importKey('raw', key, 'HKDF', false, ['deriveKey', 'deriveBits']);
    const salt = enc.encode('pitayas-transfer/v1/' + room);
    const hk = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) });
    const aes = await subtle.deriveKey(hk('store'), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const auth = hex(new Uint8Array(await subtle.deriveBits(hk('store-auth'), k, 256)));
    return { aes, auth, check: hex(await sha256(enc.encode(auth))) };
  }
  const boxIv = (kind, n) => { const iv = new Uint8Array(12); iv[0] = kind; iv.set(u64(n), 4); return iv; };
  const boxAad = (room, kind, n, last) => enc.encode(`pitayas-transfer/v1/store|${room}|${kind}|${n}|${last ? 1 : 0}`);
  const boxSeal = async (aes, room, kind, n, last, pt) => new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: boxIv(kind, n), additionalData: boxAad(room, kind, n, last) }, aes, pt));
  async function boxOpen(aes, room, kind, n, last, ct) {
    try { return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: boxIv(kind, n), additionalData: boxAad(room, kind, n, last) }, aes, ct)); }
    catch { throw new Error('Nie udało się odszyfrować paczki – link jest inny albo dane zostały uszkodzone.'); }
  }
  async function raw(url, opts) {
    let r;
    try { r = await fetch(url, { cache: 'no-store', ...opts }); } catch (e) { if (e.name === 'AbortError') throw e; throw Object.assign(new Error('Brak połączenia z serwerem Pitayas Transfer.'), { status: 0 }); }
    if (!r.ok) { let j = {}; try { j = await r.json(); } catch {} throw Object.assign(new Error(j.error || `Błąd serwera (${r.status})`), { status: r.status }); }
    return r;
  }
  async function retry(fn, signal) {
    for (let i = 0; ; i++) {
      try { return await fn(); } catch (e) {
        if (e.name === 'AbortError' || (signal && signal.aborted) || i >= 4 || (e.status && e.status < 500 && e.status !== 429)) throw e;
        await sleep(1000 * (i + 1));
      }
    }
  }

  class StoreUpload {
    // o: { room, token, key, files, hours, onprogress(bytes) }
    constructor(o) { this.o = o; this.ac = new AbortController(); this.total = o.files.reduce((a, f) => a + f.size, 0); this.id = o.room; }
    async run() {
      const { room, token, files } = this.o, sig = this.ac.signal;
      const k = await storeKeys(room, this.o.key);
      const r = await api('store/new', { room, token, check: k.check, size: this.total, hours: this.o.hours }, sig);
      this.up = r.up; this.exp = r.exp;
      const PART = r.part, parts = r.parts;
      const man = jbytes({ v: 1, files: files.map((f) => ({ name: f.name, size: f.size, type: f.type || '' })), total: this.total, parts, part: PART });
      await this._put('m', await boxSeal(k.aes, room, 1, 0, true, man));
      let n = 0, sent = 0, buf = new Uint8Array(Math.min(PART, this.total)), fill = 0;
      const flush = async () => {
        const ct = await boxSeal(k.aes, room, 2, n, n === parts - 1, buf.subarray(0, fill));
        await this._put(n, ct);
        sent += fill; n++; fill = 0;
        this.o.onprogress && this.o.onprogress(sent);
      };
      for (const f of files) {
        for (let off = 0; off < f.size;) {
          if (sig.aborted) throw new DOMException('Przerwano', 'AbortError');
          const take = Math.min(PART - fill, f.size - off);
          buf.set(new Uint8Array(await f.slice(off, off + take).arrayBuffer()), fill);
          fill += take; off += take;
          if (fill === PART) await flush();
        }
      }
      if (fill > 0 || n === 0) await flush();
      if (n !== parts) throw new Error('Pliki zmieniły się w trakcie wgrywania. Spróbuj jeszcze raz.');
      const fin = await api('store/finish', { id: room, up: this.up }, sig);
      this.exp = fin.exp; this.ready = true;
      return fin;
    }
    _put(n, body) {
      const url = `${apiBase()}store/part?id=${encodeURIComponent(this.id)}&n=${n}`;
      return retry(() => raw(url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Up': this.up }, body, signal: this.ac.signal }), this.ac.signal);
    }
    // Przerywa wgrywanie i usuwa paczkę z serwera
    remove() { this.ac.abort(); if (this.up) return api('store/delete', { id: this.id, up: this.up }).catch(() => {}); return Promise.resolve(); }
  }

  // Odbiorca: czy pod tym linkiem czeka paczka? Zwraca null, gdy nie ma (wtedy łączymy się na żywo).
  async function storeFind(room, key) {
    const k = await storeKeys(room, key);
    let info;
    try { info = await api('store/info', { id: room, auth: k.auth }); } catch (e) { if (e.status === 404) return null; throw e; }
    if (!info.done) return { k, info, room };
    const ct = new Uint8Array(await (await storeGet(room, k, 'm')).arrayBuffer());
    const m = JSON.parse(dec.decode(await boxOpen(k.aes, room, 1, 0, true, ct)));
    if (!m || !Array.isArray(m.files) || !m.files.length || m.files.length > 2000 || m.parts !== info.parts) throw new Error('Zły spis plików w paczce.');
    m.files = m.files.map((f) => ({ name: String(f.name || 'plik').slice(0, 300), size: Math.max(0, Math.floor(Number(f.size) || 0)), type: String(f.type || '').slice(0, 100) }));
    m.total = m.files.reduce((a, f) => a + f.size, 0);
    return { k, info, room, manifest: m };
  }
  const storeGet = (room, k, n, signal) => retry(() => raw(`${apiBase()}store/get?id=${encodeURIComponent(room)}&n=${n}`, { headers: { 'X-Auth': k.auth }, signal }), signal);

  class StoreDownload {
    // found = wynik storeFind; hooks: onprogress(bytes)
    constructor(found, sinks, hooks = {}) { this.f = found; this.sinks = sinks; this.hooks = hooks; this.ac = new AbortController(); this.cur = null; }
    async run() {
      const { room, k, manifest: m } = this.f, files = m.files, sig = this.ac.signal;
      let fi = 0, left = 0, done = 0;
      const next = async () => {
        while (fi < files.length) {
          const f = files[fi];
          this.cur = await this.sinks.open(fi, f.name, f.size, f.type, { oncancel: () => this.cancel() });
          left = f.size; if (left > 0) return;
          await this.cur.close(); this.cur = null; fi++;
        }
      };
      try {
        await next();
        for (let n = 0; n < m.parts; n++) {
          const ct = new Uint8Array(await (await storeGet(room, k, n, sig)).arrayBuffer());
          const pt = await boxOpen(k.aes, room, 2, n, n === m.parts - 1, ct);
          for (let off = 0; off < pt.length;) {
            if (!this.cur) throw new Error('Paczka jest większa, niż zapowiedziano.');
            const take = Math.min(left, pt.length - off);
            await this.cur.write(pt.slice(off, off + take));
            off += take; left -= take; done += take;
            if (!left) { await this.cur.close(); this.cur = null; fi++; await next(); }
          }
          this.hooks.onprogress && this.hooks.onprogress(done);
        }
        if (fi !== files.length || done !== m.total) throw new Error('Paczka jest niekompletna.');
      } catch (e) { await this._abort(); throw e; }
      if (this.sinks.end) this.sinks.end();
      // Paczka jest jednorazowa: po pobraniu znika z serwera
      await api('store/delete', { id: room, auth: k.auth, received: true, files: files.length }).catch(() => {});
    }
    cancel() { this.ac.abort(); this._abort(); }
    async _abort() { if (this.cur) { try { await this.cur.abort(); } catch {} this.cur = null; } if (this.sinks && this.sinks.end) this.sinks.end(); }
  }

  // ───── drobiazgi do interfejsu ─────
  function fmtSize(n) {
    if (n < 1024) return `${n} B`;
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return `${n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)} ${u[i]}`.replace('.', ',');
  }
  function fmtTime(s) {
    s = Math.max(0, Math.round(s));
    if (s < 60) return `${s} s`;
    if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`;
    return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
  }

  window.PT = {
    setBase(url) { base = url; },
    QuickSender, QuickReceiver, parseQuick, fmtQuick, isQuick,
    api, getConfig, startPolling, newKey, fmtCode, parseCode, linkFor, deriveKeys, seal, open, Peer, FileSender, FileReceiver,
    StoreUpload, StoreDownload, storeFind,
    prepareSinks, initSw, swSupported, hasFs, hasDir, safeName, fmtSize, fmtTime, b64, sleep, R,
  };
})();
