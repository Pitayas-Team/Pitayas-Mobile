// ═══════ MANGO CAM — MODUŁ DLA PITAYAS MOBILE ═══════
// Aparat telefonu → H.264 (sprzętowo, WebCodecs) → WebSocket do Mango Cam na komputerze (port 2138, albo kabel przez adb).
// Kod nadawania jest wspólny ze stroną w przeglądarce: streamer.js (MangoStreamer).
(() => {
    let el = null, api = null, cam = null;
    const q = (sel) => el.querySelector(sel);
    const KEYS = ['facing', 'quality', 'fps', 'mode'];
    const load = () => { try { return JSON.parse(localStorage.getItem('mango-cam-settings')) || {}; } catch { return {}; } };
    const save = (s) => { try { localStorage.setItem('mango-cam-settings', JSON.stringify(s)); } catch {} };

    function status(text, tone) { const s = q('.status'); s.textContent = text; s.className = `status ${tone || ''}`; }

    const PLATFORM = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web';
    const IOS_PORT = 8196, LOOP = 'http://127.0.0.1:2138';
    let cable = false;   // Android: komputer przekierował port kablem (adb reverse) — Mango Cam odpowiada na 127.0.0.1
    const getLink = () => { try { return localStorage.getItem('mango-cam-link') || 'auto'; } catch { return 'auto'; } };
    const isMango = (i) => Boolean(i && i.app === 'mango-cam');
    async function detectCable() {
        cable = PLATFORM !== 'ios' && isMango(await api.probe(`${LOOP}/info`, true));
        return cable;
    }
    function useUsb() { const l = q('[name=link]').value; return l === 'usb' || (l === 'auto' && (cable || (PLATFORM === 'ios' && !api.pc()))); }   // iPhone bez dodanego komputera: kabel
    function where() {
        if (useUsb()) return PLATFORM === 'ios' ? 'Kabel USB (iPhone) · komputer łączy się sam' : 'Kabel USB (Android)';
        const pc = api.pc();
        return pc ? `${pc.name || pc.host} · port ${api.port()}` : 'Wybierz komputer albo włącz kabel';
    }

    async function start() {
        // Android: kabel mógł zostać podłączony po otwarciu modułu — sprawdzamy jeszcze raz
        if (PLATFORM !== 'ios' && getLink() !== 'wifi') await detectCable();
        if (!useUsb() && !api.pc()) {
            q('.where').textContent = where();
            return status(PLATFORM === 'ios'
                ? 'Wybierz „Kabel USB” w polu Połączenie albo dodaj komputer (Wi‑Fi).'
                : 'Nie wykryto kabla — w Mango Cam na komputerze kliknij „Połącz kablem” (debugowanie USB musi być włączone) albo dodaj komputer przez Wi‑Fi.', 'err');
        }
        if (useUsb()) {
            if (PLATFORM === 'ios') {
                // iPhone nie ma „adb reverse” — to komputer łączy się z telefonem; wtyczka PitayasUsb przekazuje dane na 127.0.0.1
                const usb = api.Plugins.PitayasUsb;
                if (!usb) return status('Kabel na iPhonie wymaga nowszej aplikacji Pitayas (0.2.5+).', 'err');
                try { await usb.start({ port: IOS_PORT }); } catch (e) { return status(`Nie mogę nasłuchiwać: ${e.message || e}`, 'err'); }
                q('.where').textContent = where();
                return cam.start(`ws://127.0.0.1:${IOS_PORT}/`, JSON.stringify({ role: 'app' }));
            }
            q('.where').textContent = where();
            return cam.start('ws://127.0.0.1:2138/ws');
        }
        if (!api.pc()) return api.switcher();
        q('.where').textContent = where();
        cam.start(api.url('/ws', 'ws'));
    }

    // Kolory Mango (pomarańcz) tylko na ekranie tego modułu — po wyjściu wracają barwy Pitayas
    const MANGO = { '--m-accent': '#ff9a1a', '--m-accent-ink': '#1a1206', '--m-accent-soft': 'rgba(255,154,26,.14)', '--m-bg': '#121110', '--m-panel': '#1b1a18', '--m-item': '#242220', '--m-field': '#171614', '--m-line': '#2a2723', '--m-line-strong': '#37332d' };
    const tint = (on) => { const r = document.documentElement.style; for (const [k, v] of Object.entries(MANGO)) on ? r.setProperty(k, v) : r.removeProperty(k); };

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
                <div><label>Połączenie</label><select name="link"><option value="auto">Automatycznie</option><option value="usb">Kabel USB</option><option value="wifi">Wi‑Fi</option></select></div>
                <div class="row3">
                  <div><label>Aparat</label><select name="facing"><option value="environment">Tylny</option><option value="user">Przedni</option></select></div>
                  <div><label>Jakość</label><select name="quality"><option value="1080">1080p</option><option value="720">720p</option><option value="480">480p</option></select></div>
                  <div><label>Kl/s</label><select name="fps"><option value="30">30</option><option value="60">60</option><option value="24">24</option><option value="15">15</option></select></div>
                </div>
                <details><summary>Zaawansowane ▾</summary>
                  <div><label>Kodowanie</label><select name="mode"><option value="auto">Automatycznie (H.264, gdy się da)</option><option value="h264">H.264 — sprzętowe, mało danych</option><option value="jpeg">JPEG — zgodność</option></select></div>
                </details>
                <div class="hw"></div>
                <button class="go">Uruchom kamerę</button>
                <div class="status">Gotowy do połączenia</div>
                <div class="stats"></div>
                <div class="where"></div>
              </div>`;
            for (const k of KEYS) q(`[name=${k}]`).value = String(s[k]);
            barSlot.innerHTML = '<button class="bar-btn" title="Zmień aparat"><svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/></svg></button>';
            barSlot.firstElementChild.onclick = () => cam.update({ facing: q('[name=facing]').value === 'user' ? 'environment' : 'user' });

            cam = new MangoStreamer({
                video: q('video'),
                settings: s,
                onStatus: status,
                onStats: (t) => { q('.stats').textContent = t; },
                onCaps: () => MangoStreamer.mountControls(cam, q('.hw')),
                onSettings: (S) => { for (const k of KEYS) q(`[name=${k}]`).value = String(S[k]); save(S); },
                keepAwake: (on) => { const k = api.Plugins.KeepAwake; if (k) (on ? k.keepAwake() : k.allowSleep()).catch(() => {}); },
                onState: (st) => {
                    const on = st !== 'idle';
                    q('.preview').classList.toggle('on', on);
                    q('.live').classList.toggle('sending', st === 'live');
                    q('.live span').textContent = st === 'live' ? 'NA ŻYWO' : 'ŁĄCZENIE';
                    const b = q('.go'); b.textContent = on ? 'Zatrzymaj' : 'Uruchom kamerę'; b.classList.toggle('stop', on);
                    if (st === 'starting') { const t = cam.trackSettings(); q('.preview').classList.toggle('portrait', (t.height || 0) > (t.width || 1)); }
                    if (st === 'live') { const pc = api.pc(); status(`Nadaję do ${useUsb() ? 'komputera (kabel)' : (pc && (pc.name || pc.host)) || 'komputera'}`, 'ok'); }
                },
            });
            q('.go').onclick = () => (cam.running ? cam.stop() : start());
            for (const k of KEYS) q(`[name=${k}]`).onchange = () => cam.update({ [k]: q(`[name=${k}]`).value });
            q('[name=link]').value = getLink();
            q('[name=link]').onchange = () => { try { localStorage.setItem('mango-cam-link', q('[name=link]').value); } catch {} if (!cam.running) q('.where').textContent = where(); };
            q('.where').textContent = where();
            detectCable().then(() => { if (el && !cam.running) q('.where').textContent = where(); });
        },

        // Aplikacja wróciła z tła — streamer sam wznawia aparat i połączenie (visibilitychange)
        resume() {},
        unmount() { tint(false); if (cam) cam.stop(); cam = null; el = null; try { api.Plugins.PitayasUsb && api.Plugins.PitayasUsb.stop(); } catch {} },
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
