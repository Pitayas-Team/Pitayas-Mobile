// ═══════ MANGO STREAMER ═══════
// Wspólny kod nadawania obrazu z aparatu do Mango Cam — używa go strona w przeglądarce i aplikacja Mango Cam.
//  • H.264 kodowany sprzętowo w telefonie (WebCodecs) — kilka Mb/s, Wi‑Fi nie „tnie”,
//  • JPEG jako zapas dla przeglądarek bez WebCodecs,
//  • gdy sieć nie nadąża: pomijanie klatek i obniżanie bitrate'u zamiast rosnącego opóźnienia,
//  • samo wznawia połączenie i aparat (zerwane Wi‑Fi, karta w tle, odświeżenie).
// Protokół (WebSocket /ws): tekst {type:'hello'|'stats'} od telefonu, {type:'settings'|'view'|'screen'|'key'|'bye'} od komputera; binarnie [rodzaj][dane]: 1 = H.264 kluczowa, 2 = H.264, 3 = JPEG.
(function () {
  'use strict';
  const QUALITY = { '1080': [1920, 1080, 6_000_000], '720': [1280, 720, 3_500_000], '480': [854, 480, 1_500_000] };
  const MIN_BITRATE = 600_000;
  const CANDIDATES = ['avc1.42E033', 'avc1.42E02A', 'avc1.42E028', 'avc1.4D4033', 'avc1.4D4028', 'avc1.640033', 'avc1.640028', 'avc1.42E01F'];
  const SC = new Uint8Array([0, 0, 0, 1]);

  function concat(parts) {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
  function isAnnexB(b) { return b.length > 4 && b[0] === 0 && b[1] === 0 && (b[2] === 1 || (b[2] === 0 && b[3] === 1)); }
  function nalTypes(b) {
    const t = [];
    for (let i = 0; i + 3 < b.length; i++) if (b[i] === 0 && b[i + 1] === 0 && b[i + 2] === 1) { t.push(b[i + 3] & 31); i += 3; }
    return t;
  }

  class MangoStreamer {
    /**
     * opts: { video, settings, onStatus(text, tone), onState(state), onStats(text, data), onCodec(label),
     *         onSettings(settings), onView(view), keepAwake(on), device }
     * state: idle | starting | connecting | live | reconnecting
     */
    constructor(opts) {
      this.o = opts || {};
      this.video = this.o.video;
      this.S = Object.assign({ facing: 'environment', quality: '1080', fps: 30, mode: 'auto', hw: {} }, this.o.settings || {});
      this.S.fps = +this.S.fps;
      if (!this.S.hw || typeof this.S.hw !== 'object') this.S.hw = {};
      this.caps = {};
      this.view = { rotate: 0, fit: 'contain', width: 1920, height: 1080 };   // obrót i kadr ustawione na komputerze
      this.want = false;
      this.url = null;
      this.stream = this.track = this.ws = null;
      this.reconnectTimer = null;
      this.mode = 'h264';
      this.encoder = null; this.codec = null; this.annexb = true;
      this.encW = 0; this.encH = 0; this.bitrate = 0; this.target = 0;
      this.sps = null; this.pps = null; this.lenSize = 4;
      this.keyReq = true; this.frameNo = 0; this.lastTs = 0; this.pumpGen = 0; this.jpegTimer = null;
      this.sentBytes = 0; this.sentFrames = 0; this.dropped = 0; this.calm = 0;
      this.restarting = false; this.wakeLock = null;
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
      setInterval(() => this._tick(), 1000);
      document.addEventListener('visibilitychange', () => this._onVisible());
    }

    get running() { return this.want; }
    /** Wiadomość do Mango Cam na komputerze (np. { type: 'view', turn: true } — obróć obraz o 90°) */
    send(obj) { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(obj)); return true; } return false; }
    /** Podmiana elementu podglądu (np. moduł wrócił na ekran, a nadawanie trwało w tle) */
    attachVideo(video) {
      if (!video || video === this.video) return;
      if (this.video && this.video !== video) this.video.srcObject = null;
      this.video = video;
      video.muted = true; video.playsInline = true;
      if (this.stream) { video.srcObject = this.stream; video.play().catch(() => {}); }
      video.classList.toggle('mirror', this.S.facing === 'user');
      // JPEG i zapas bez MediaStreamTrackProcessor (iPhone) czytają klatki z elementu wideo — przełączamy je na nowy
      if (this.want && this.track && (this.mode === 'jpeg' || !('MediaStreamTrackProcessor' in window))) this._startPump();
    }
    _status(t, tone) { this.o.onStatus && this.o.onStatus(t, tone); }
    _state(s) { this.o.onState && this.o.onState(s); }

    // ───── Publiczne ─────
    async start(url, handshake) {
      this.url = url;
      this.handshake = handshake || null;   // np. {"role":"app"} dla przekaźnika USB w iPhonie
      this.want = true;
      this._state('starting');
      this._status('Uruchamianie kamery…', 'warn');
      try {
        await this._openCamera();
        await this._prepareEncoding();
      } catch (err) {
        const msg = err.name === 'NotAllowedError'
          ? 'Brak zgody na kamerę — zezwól w ustawieniach dla tej aplikacji/strony.'
          : `Nie można uruchomić kamery: ${err.message}`;
        this.stop(msg, 'err');
        return false;
      }
      this._awake(true);
      this._startPump();
      this._connect();
      return true;
    }

    stop(message, tone) {
      this.want = false;
      clearTimeout(this.reconnectTimer);
      if (this.ws) { this.ws.onclose = null; this.ws.close(); this.ws = null; }
      this._closeCamera();
      if (this.encoder && this.encoder.state !== 'closed') try { this.encoder.close(); } catch {}
      this.encoder = null; this.encW = this.encH = 0;
      this._awake(false);
      this.o.onCodec && this.o.onCodec('—');
      this.o.onStats && this.o.onStats('', null);
      this._state('idle');
      this._status(message || 'Zatrzymano', tone);
    }

    /** Zmiana ustawień (np. z interfejsu albo z komputera); w trakcie nadawania restartuje aparat */
    async update(partial) {
      let changed = false;
      for (const k of ['facing', 'quality', 'fps', 'mode']) {
        if (partial[k] === undefined) continue;
        const val = k === 'fps' ? +partial[k] : String(partial[k]);
        if (val !== this.S[k]) { this.S[k] = val; changed = true; if (k === 'facing') this.S.hw = {}; }
      }
      if (changed) {
        this.o.onSettings && this.o.onSettings({ ...this.S });
        if (this.want) await this._restartCamera('Zmieniam ustawienia…');
      }
      if (partial.hw && typeof partial.hw === 'object') await this.setHw(partial.hw);
    }

    /** Ręczne ustawienia aparatu (ekspozycja, zoom, latarka, balans bieli) — tylko to, co aparat udostępnia */
    async setHw(partial) {
      this.S.hw = { ...this.S.hw, ...partial };
      for (const k of Object.keys(this.S.hw)) if (this.S.hw[k] === null) delete this.S.hw[k];
      this.o.onSettings && this.o.onSettings({ ...this.S });
      await this._applyHw();
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type: 'hw', hw: this._hwNow() }));
    }
    _hwNow() {
      const s = this.trackSettings(), h = this.S.hw || {}, out = {};
      if (this.caps.exposure) out.exposure = s.exposureCompensation !== undefined ? s.exposureCompensation : h.exposure;
      if (this.caps.zoom) out.zoom = s.zoom !== undefined ? s.zoom : h.zoom;
      if (this.caps.torch) out.torch = s.torch !== undefined ? !!s.torch : !!h.torch;
      if (this.caps.wb) out.wb = h.wb;
      for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
      return out;
    }
    _readCaps() {
      let c = {};
      try { c = (this.track && this.track.getCapabilities && this.track.getCapabilities()) || {}; } catch {}
      const range = (r) => (r && typeof r.min === 'number' && typeof r.max === 'number' && r.max > r.min ? { min: r.min, max: r.max, step: r.step || (r.max - r.min) / 100 } : null);
      const out = {};
      const e = range(c.exposureCompensation); if (e) out.exposure = e;
      const z = range(c.zoom); if (z) out.zoom = z;
      if (c.torch) out.torch = true;
      const t = range(c.colorTemperature);
      if (t && (!Array.isArray(c.whiteBalanceMode) || c.whiteBalanceMode.includes('manual'))) out.wb = t;
      return out;
    }
    async _applyHw() {
      if (!this.track) return;
      const h = this.S.hw || {}, caps = this.caps || {}, adv = {};
      if (caps.exposure && h.exposure !== undefined) adv.exposureCompensation = +h.exposure;
      if (caps.zoom && h.zoom !== undefined) adv.zoom = +h.zoom;
      if (caps.torch && h.torch !== undefined) adv.torch = !!h.torch;
      if (caps.wb) {
        if (h.wb) { adv.whiteBalanceMode = 'manual'; adv.colorTemperature = +h.wb; }
        else if (h.wb === 0) adv.whiteBalanceMode = 'continuous';
      }
      if (!Object.keys(adv).length) return;
      try { await this.track.applyConstraints({ advanced: [adv] }); }
      catch (e) {
        // Niektóre aparaty (np. iPhone) przyjmują tylko część ustawień — próbujemy po jednym
        for (const [k, v] of Object.entries(adv)) { try { await this.track.applyConstraints({ advanced: [{ [k]: v }] }); } catch {} }
      }
    }

    // ───── Aparat ─────
    async _openCamera() {
      const [w, h] = QUALITY[this.S.quality] || QUALITY['1080'];
      this._closeCamera();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('to urządzenie nie udostępnia aparatu');
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: this.S.facing }, width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: this.S.fps, max: this.S.fps } },
      });
      this.track = this.stream.getVideoTracks()[0];
      try { this.track.contentHint = 'motion'; } catch {}
      this.track.onended = () => { if (this.want) this._restartCamera('Kamera została przerwana — uruchamiam ponownie…'); };
      this.caps = this._readCaps();
      delete this.S.hw.torch;   // latarka nie zostaje włączona na następny start
      await this._applyHw();
      this.o.onCaps && this.o.onCaps(this.caps, this._hwNow());
      if (this.video) {
        this.video.srcObject = this.stream;
        this.video.classList.toggle('mirror', this.S.facing === 'user');
        await this.video.play().catch(() => {});
      } else {
        this.video = document.createElement('video');
        this.video.muted = true; this.video.playsInline = true;
        this.video.srcObject = this.stream; await this.video.play().catch(() => {});
      }
    }
    _closeCamera() {
      this.pumpGen++;
      clearInterval(this.jpegTimer); this.jpegTimer = null;
      if (this.stream) this.stream.getTracks().forEach((t) => { t.onended = null; t.stop(); });
      this.stream = this.track = null;
      if (this.video) this.video.srcObject = null;
    }
    trackSettings() { return this.track ? this.track.getSettings() : {}; }

    async _restartCamera(msg) {
      if (this.restarting || !this.want) return;
      this.restarting = true;
      if (msg) this._status(msg, 'warn');
      try {
        await this._openCamera();
        await this._prepareEncoding();
        this._startPump();
        this._sendHello();
        if (this.ws && this.ws.readyState === 1) this._status('Nadaję do Mango Cam', 'ok');
      } catch (e) {
        this._status('Nie można uruchomić kamery: ' + e.message, 'err');
      }
      this.restarting = false;
    }

    // ───── H.264 ─────
    _encConfig(c, w, h, br, withAnnexB, hw) {
      const cfg = { codec: c, width: w, height: h, bitrate: br, framerate: this.S.fps, latencyMode: 'realtime', bitrateMode: 'variable' };
      if (withAnnexB) cfg.avc = { format: 'annexb' };
      // Koder sprzętowy telefonu: programowy na Androidzie potrafi dawać kilka kl/s i rosnące opóźnienie
      const accel = hw === undefined ? this.hwAccel : hw;
      if (accel) cfg.hardwareAcceleration = accel;
      return cfg;
    }
    async _pickCodec(w, h) {
      if (!('VideoEncoder' in window)) return null;
      const big = Math.max(w, h), small = Math.min(w, h);
      for (const hw of ['prefer-hardware', '']) for (const ab of [true, false]) for (const c of CANDIDATES) {
        try {
          const r = await VideoEncoder.isConfigSupported(this._encConfig(c, big, small, this.target, ab, hw));
          if (r.supported) { this.hwAccel = hw; return { codec: c, annexb: ab }; }
        } catch {}
      }
      return null;
    }
    _makeEncoder() {
      if (this.encoder && this.encoder.state !== 'closed') try { this.encoder.close(); } catch {}
      this.encoder = new VideoEncoder({
        output: (c, m) => this._onChunk(c, m),
        error: (e) => {
          console.warn('enkoder', e);
          this.encoder = null; this.encW = this.encH = 0;
          if (this.want && this.S.mode !== 'h264') {
            this.mode = 'jpeg'; this._startJpeg(); this._sendHello();
            this._status('Kodowanie H.264 nie działa — przełączono na JPEG.', 'warn');
          } else if (this.want) this._status('Błąd kodowania: ' + e.message, 'err');
        },
      });
    }
    _configure(w, h) {
      if (!this.encoder || this.encoder.state === 'closed') this._makeEncoder();
      this.encoder.configure(this._encConfig(this.codec, w, h, this.bitrate, this.annexb));
      const dims = w !== this.encW || h !== this.encH;
      this.encW = w; this.encH = h;
      // Zmiana samego bitrate'u nie wymusza klatki kluczowej — duża klatka przy zatkanej sieci tylko pogarsza sprawę
      if (dims) { this.keyReq = true; this._sendHello(); }
    }
    _parseAvcC(desc) {
      const b = desc instanceof ArrayBuffer ? new Uint8Array(desc) : new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength);
      this.lenSize = (b[4] & 3) + 1;
      let o = 6; const nS = b[5] & 31;
      for (let i = 0; i < nS; i++) { const l = (b[o] << 8) | b[o + 1]; this.sps = b.slice(o + 2, o + 2 + l); o += 2 + l; }
      const nP = b[o++];
      for (let i = 0; i < nP; i++) { const l = (b[o] << 8) | b[o + 1]; this.pps = b.slice(o + 2, o + 2 + l); o += 2 + l; }
    }
    _toAnnexB(b) {
      const parts = [];
      for (let o = 0; o + this.lenSize <= b.length;) {
        let l = 0; for (let i = 0; i < this.lenSize; i++) l = (l << 8) | b[o + i];
        o += this.lenSize; parts.push(SC, b.subarray(o, o + l)); o += l;
      }
      return concat(parts);
    }
    _onChunk(chunk, meta) {
      if (meta && meta.decoderConfig && meta.decoderConfig.description) this._parseAvcC(meta.decoderConfig.description);
      let data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      if (!isAnnexB(data)) data = this._toAnnexB(data);
      const key = chunk.type === 'key';
      // Każda klatka kluczowa niesie SPS/PPS — komputer może zacząć dekodować w dowolnej chwili
      if (key) {
        const t = nalTypes(data);
        if (!(t.includes(7) && t.includes(8)) && this.sps && this.pps) data = concat([SC, this.sps, SC, this.pps, data]);
      }
      this._send(key ? 1 : 2, data);
    }
    _send(kind, data) {
      if (!this.ws || this.ws.readyState !== 1) return;
      const out = new Uint8Array(data.length + 1);
      out[0] = kind; out.set(data, 1);
      this.ws.send(out);
      this.sentBytes += out.length; this.sentFrames++;
    }
    _congested() {
      // ok. 150 ms danych w kolejce = sieć nie nadąża; pomijamy klatki zamiast budować opóźnienie
      return this.ws.bufferedAmount > Math.max(64 * 1024, this.bitrate / 8 / 7);
    }
    _onFrame(frame) {
      try {
        if (!this.want || this.mode !== 'h264' || !this.ws || this.ws.readyState !== 1 || !this.codec) return;
        const ts = frame.timestamp;
        if (this.lastTs && ts - this.lastTs < (1e6 / this.S.fps) * 0.8) return;
        const w = frame.displayWidth & ~1, h = frame.displayHeight & ~1;
        if (w !== this.encW || h !== this.encH || !this.encoder || this.encoder.state !== 'configured') this._configure(w, h);
        if (this.encoder.encodeQueueSize > 1 || this._congested()) { this.dropped++; return; }
        this.lastTs = ts;
        // Klatka kluczowa co 4 s (i na żądanie komputera) — rzadsze duże klatki = równiejszy przesył po Wi‑Fi
        const gop = this.frameNo % (this.S.fps * 4) === 0;
        this.encoder.encode(frame, { keyFrame: this.keyReq || gop });
        this.keyReq = false; this.frameNo++;
      } catch (e) {
        console.warn(e);
      } finally {
        frame.close();
      }
    }
    _startPump() {
      const gen = ++this.pumpGen;
      this.lastTs = 0;
      if (this.mode === 'jpeg') return this._startJpeg();
      const v = this.video;
      if ('MediaStreamTrackProcessor' in window) {
        const reader = new MediaStreamTrackProcessor({ track: this.track }).readable.getReader();
        (async () => {
          while (gen === this.pumpGen) {
            const { value, done } = await reader.read().catch(() => ({ done: true }));
            if (done) break;
            if (gen !== this.pumpGen) { value.close(); break; }
            this._onFrame(value);
          }
          reader.cancel().catch(() => {});
        })();
      } else if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
        const cb = () => {
          if (gen !== this.pumpGen) return;
          try { this._onFrame(new VideoFrame(v, { timestamp: Math.round(performance.now() * 1000) })); } catch {}
          v.requestVideoFrameCallback(cb);
        };
        v.requestVideoFrameCallback(cb);
      } else {
        const t = setInterval(() => {
          if (gen !== this.pumpGen) return clearInterval(t);
          if (v.readyState >= 2) try { this._onFrame(new VideoFrame(v, { timestamp: Math.round(performance.now() * 1000) })); } catch {}
        }, 1000 / this.S.fps);
      }
    }

    // ───── JPEG (zapas) ─────
    _startJpeg() {
      clearInterval(this.jpegTimer);
      let busy = false;
      const v = this.video, c = this.canvas;
      this.jpegTimer = setInterval(() => {
        if (busy || !this.ws || this.ws.readyState !== 1 || v.readyState < 2) return;
        if (this.ws.bufferedAmount > 128 * 1024) { this.dropped++; return; }
        const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
        const w = Math.round(v.videoWidth * scale) & ~1, h = Math.round(v.videoHeight * scale) & ~1;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.encW = w; this.encH = h; this._sendHello(); }
        this.ctx.drawImage(v, 0, 0, w, h);
        busy = true;
        c.toBlob((b) => {
          busy = false;
          if (b) b.arrayBuffer().then((buf) => this._send(3, new Uint8Array(buf)));
        }, 'image/jpeg', 0.72);
      }, 1000 / Math.min(this.S.fps, 30));
    }

    async _prepareEncoding() {
      this.target = (QUALITY[this.S.quality] || QUALITY['1080'])[2] * (this.S.fps > 30 ? 1.5 : 1);
      // Start niżej i szybkie dojście do celu, gdy sieć nadąża — bez zatoru na pierwszych sekundach
      this.bitrate = Math.round(this.target * 0.6);
      this.encW = this.encH = 0; this.frameNo = 0; this.keyReq = true; this.sps = this.pps = null;
      this.mode = this.S.mode === 'jpeg' ? 'jpeg' : 'h264';
      if (this.mode === 'h264') {
        const st = this.trackSettings();
        const q = QUALITY[this.S.quality] || QUALITY['1080'];
        const pick = await this._pickCodec(st.width || q[0], st.height || q[1]);
        if (pick) { this.codec = pick.codec; this.annexb = pick.annexb; this._makeEncoder(); }
        else if (this.S.mode === 'h264') throw new Error('brak sprzętowego kodera H.264 (WebCodecs) — wybierz JPEG albo zaktualizuj system/przeglądarkę');
        else { this.mode = 'jpeg'; this.codec = null; }
      }
      this.o.onCodec && this.o.onCodec(this.mode === 'h264' ? 'H.264' : 'JPEG');
    }

    // ───── Połączenie ─────
    _device() {
      if (this.o.device) return this.o.device;
      const ua = navigator.userAgent;
      if (/iPhone/.test(ua)) return 'iPhone';
      if (/iPad/.test(ua)) return 'iPad';
      const m = ua.match(/Android [\d.]+; ([^;)]+)/);
      return m && m[1] !== 'K' ? m[1] : 'Android';
    }
    _sendHello() {
      if (!this.ws || this.ws.readyState !== 1) return;
      this.ws.send(JSON.stringify({
        type: 'hello', mode: this.mode, pref: this.S.mode, screen: !!this.o.onScreen, codec: this.mode === 'h264' ? this.codec : 'jpeg', width: this.encW, height: this.encH,
        fps: this.S.fps, facing: this.S.facing, quality: this.S.quality, bitrate: this.bitrate, device: this._device(),
        caps: this.caps, hw: this._hwNow(),
      }));
    }
    _connect() {
      clearTimeout(this.reconnectTimer);
      if (!this.want) return;
      this._state('connecting');
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => {
        if (this.handshake) ws.send(this.handshake);
        this._status('Nadaję do Mango Cam', 'ok');
        this._state('live');
        this.keyReq = true;
        this._sendHello();
      };
      ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        // Przekaźnik USB w iPhonie: komputer podłączył się do kabla — zaczynamy od nowa (hello + klatka kluczowa)
        if (m.t === 'peer') { if (m.state === 'up') { this.keyReq = true; this._sendHello(); } return; }
        if (m.type === 'key') this.keyReq = true;
        else if (m.type === 'settings') this.update(m);
        else if (m.type === 'view') { this.view = { ...this.view, ...m }; delete this.view.type; this.o.onView && this.o.onView({ ...this.view }); }
        else if (m.type === 'bye') this.stop(m.reason || 'Rozłączono', 'warn');
        else if (m.type === 'screen') this.o.onScreen && this.o.onScreen(m);
      };
      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null;
        if (!this.want) return;
        this._state('reconnecting');
        this._status('Brak połączenia z komputerem — próbuję ponownie…', 'warn');
        this.reconnectTimer = setTimeout(() => this._connect(), 1500);
      };
    }

    // ───── Adaptacja do sieci ─────
    _tick() {
      if (!this.want) return;
      const kbps = Math.round(this.sentBytes * 8 / 1000);
      const text = this.encW ? `${this.encW}×${this.encH} · ${this.sentFrames} kl/s · ${kbps >= 1000 ? (kbps / 1000).toFixed(1) + ' Mb/s' : kbps + ' kb/s'}${this.dropped ? ` · pominięte ${this.dropped}` : ''}` : '';
      this.o.onStats && this.o.onStats(text, { fps: this.sentFrames, kbps, dropped: this.dropped, bitrate: this.bitrate });
      const ws = this.ws;
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'stats', fps: this.sentFrames, kbps, bitrate: this.bitrate, dropped: this.dropped, buffered: ws.bufferedAmount }));
      if (this.mode === 'h264' && this.encoder && this.encoder.state === 'configured' && ws) {
        if (this.dropped > this.S.fps * 0.15 || ws.bufferedAmount > this.bitrate / 8 / 2) {
          const nb = Math.max(MIN_BITRATE, Math.round(this.bitrate * 0.7));
          if (nb !== this.bitrate) { this.bitrate = nb; this._configure(this.encW, this.encH); }
          this.calm = 0;
        } else if (ws.bufferedAmount < 32 * 1024 && this.dropped === 0 && this.bitrate < this.target && ++this.calm >= 2) {
          this.bitrate = Math.min(this.target, Math.round(this.bitrate * 1.25)); this._configure(this.encW, this.encH); this.calm = 0;
        }
      }
      this.sentBytes = 0; this.sentFrames = 0; this.dropped = 0;
    }

    _onVisible() {
      if (document.visibilityState !== 'visible' || !this.want) return;
      this._awake(true);
      // iOS/Android usypiają aparat w tle — po powrocie uruchamiamy go ponownie
      if (!this.track || this.track.readyState === 'ended' || this.track.muted) this._restartCamera('Wznawianie kamery…');
      if (!this.ws) this._connect();
    }

    async _awake(on) {
      if (this.o.keepAwake) return this.o.keepAwake(on);
      try {
        if (on && 'wakeLock' in navigator && document.visibilityState === 'visible') this.wakeLock = await navigator.wakeLock.request('screen');
        else if (!on && this.wakeLock) { this.wakeLock.release().catch(() => {}); this.wakeLock = null; }
      } catch {}
    }
  }

  /** Suwaki ręcznych ustawień aparatu — wypełniają `box` tym, co aparat telefonu udostępnia (iPhone zwykle mniej niż Android) */
  MangoStreamer.mountControls = function (cam, box) {
    if (!box) return;
    const caps = cam.caps || {};
    const has = Object.keys(caps).length > 0;
    const row = (k, label, c, val, fmt) => `<div class="mc-row"><label>${label} <b data-v="${k}">${fmt(val)}</b></label><input type="range" data-k="${k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${val}"></div>`;
    const hw = cam._hwNow(), f1 = (v) => (+v).toFixed(1), fz = (v) => (+v).toFixed(1) + '×';
    box.innerHTML = has ? `
      <style>.mc-row{display:flex;flex-direction:column;gap:5px;margin-top:10px}.mc-row label{font-size:12px;font-weight:600;color:#a39d92;display:flex;justify-content:space-between}.mc-row b{color:#f4efe6;font-family:monospace}.mc-row input{width:100%;accent-color:#ff9a1a}.mc-tor{margin-top:10px;display:flex;gap:8px;align-items:center;font-size:13px;color:#d9d3c8}</style>
      ${caps.exposure ? row('exposure', 'Ekspozycja', caps.exposure, hw.exposure ?? 0, f1) : ''}
      ${caps.zoom ? row('zoom', 'Zoom', caps.zoom, hw.zoom ?? caps.zoom.min, fz) : ''}
      ${caps.wb ? row('wb', 'Balans bieli (K)', caps.wb, hw.wb || Math.round((caps.wb.min + caps.wb.max) / 2), (v) => Math.round(v)) : ''}
      ${caps.torch ? `<label class="mc-tor"><input type="checkbox" data-k="torch" ${hw.torch ? 'checked' : ''}> Latarka</label>` : ''}` : '';
    box.querySelectorAll('input').forEach((el) => {
      el.oninput = () => {
        const k = el.dataset.k, v = el.type === 'checkbox' ? el.checked : +el.value;
        const lab = box.querySelector(`[data-v="${k}"]`);
        if (lab) lab.textContent = k === 'zoom' ? fz(v) : k === 'wb' ? Math.round(v) : f1(v);
        cam.setHw({ [k]: v });
      };
    });
  };

  /**
   * Podgląd w telefonie pokazuje to, co dostaje kamera na komputerze: kadr w proporcjach kamery (zwykle 16:9),
   * obraz obrócony i dopasowany („cały obraz” albo „wypełnij kadr”). `box` — ramka podglądu, `video` — element w niej.
   */
  MangoStreamer.applyView = function (box, video, view, mirror) {
    if (!box || !video) return;
    const v = view || {}, r = ((+v.rotate || 0) % 360 + 360) % 360, side = r % 180 !== 0;
    const ar = (+v.width || 16) / (+v.height || 9);
    box.style.aspectRatio = `${+v.width || 16} / ${+v.height || 9}`;
    const st = video.style;
    st.objectFit = v.fit === 'cover' ? 'cover' : 'contain';
    st.position = 'absolute'; st.left = '50%'; st.top = '50%';
    // Przy 90°/270° element wideo ma zamienione boki ramki, a po obrocie wypełnia ją dokładnie
    st.width = side ? `${100 / ar}%` : '100%';
    st.height = side ? `${100 * ar}%` : '100%';
    st.transform = `translate(-50%, -50%) rotate(${r}deg)${mirror ? ' scaleX(-1)' : ''}`;
  };

  window.MangoStreamer = MangoStreamer;
})();
