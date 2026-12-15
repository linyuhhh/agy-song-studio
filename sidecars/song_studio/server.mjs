import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureLoopbackNoProxy, loopbackFetch } from './loopback_fetch.mjs';
import { pageInstallSongStudioRuntime } from './page_runtime.mjs';
import {
  createSettingsStore,
  deleteCustomWallpaper,
  getBuiltinScrollThumbnails,
  getConfigDir,
  listAllScrolls,
  resolveScrollDataUri,
  saveCustomWallpaper,
} from './settings.mjs';
import { createSongBloomEngine, SONG_BLOOM_SCENES } from './song_bloom.mjs';
import { SONG_BLOOM_ASSETS } from './song_bloom_assets.mjs';
import { BUILTIN_SONG_SCROLLS, DYNASTIES, SONG_FONT_PRESETS, SONG_THEMES } from './themes.mjs';

const INTERVAL_MS = 2500;
const BINDING_NAME = '__agySongStudioInvoke';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function normalizeEntryPath(value) {
  const resolved = resolve(String(value || ''));
  try {
    const real = realpathSync(resolved);
    return process.platform === 'win32' ? real.toLowerCase() : real;
  } catch {
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  }
}

function getProductRoots(dataDir) {
  const roots = [];
  const push = d => { if (d && !roots.includes(d)) roots.push(d); };
  if (dataDir) {
    const root = resolve(dataDir);
    for (let dir = root; dir !== dirname(dir); dir = dirname(dir)) {
      if (basename(dir) === 'sidecar_data') { push(dirname(dir)); break; }
    }
    push(root);
  }
  for (const name of ['antigravity', 'antigravity-ide', 'antigravity-cli']) {
    push(join(homedir(), '.gemini', name));
  }
  return roots;
}

export function resolveDevToolsPortFiles({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  const raw = [];
  const push = p => { if (p && !raw.includes(p)) raw.push(p); };
  if (platform === 'win32') {
    const appData = env.APPDATA || join(home, 'AppData', 'Roaming');
    for (const p of [
      join(appData, 'Antigravity', 'DevToolsActivePort'),
      join(appData, 'Antigravity - Insiders', 'DevToolsActivePort'),
      join(appData, 'Antigravity IDE', 'DevToolsActivePort'),
    ]) push(p);
  } else if (platform === 'darwin') {
    for (const p of [
      join(home, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'),
      join(home, 'Library', 'Application Support', 'Antigravity IDE', 'DevToolsActivePort'),
    ]) push(p);
  } else {
    const xdg = env.XDG_CONFIG_HOME || join(home, '.config');
    for (const p of [
      join(xdg, 'Antigravity', 'DevToolsActivePort'),
      join(home, '.config', 'Antigravity', 'DevToolsActivePort'),
      join(home, '.gemini', 'antigravity', 'DevToolsActivePort'),
    ]) push(p);
  }
  if (env.AGY_BROWSER_ACTIVE_PORT_FILE) push(env.AGY_BROWSER_ACTIVE_PORT_FILE);
  return raw
    .filter(p => { try { return existsSync(p); } catch { return false; } })
    .map(p => ({ p, m: (() => { try { return statSync(p).mtimeMs || 0; } catch { return 0; } })() }))
    .sort((a, b) => b.m - a.m)
    .map(x => x.p);
}

function createComposerOriginResolver(productRoots = [], env = process.env) {
  let session = null;
  return async function composerOrigins() {
    const address = env.ANTIGRAVITY_LS_ADDRESS;
    const token = env.ANTIGRAVITY_CSRF_TOKEN;
    const match = /^(127\.0\.0\.1|localhost|\[::1\]):([1-9]\d{0,4})$/.exec(address || '');
    if (!match || +match[2] > 65535 || !token) return [];
    for (const root of productRoots) {
      let hub;
      try {
        hub = JSON.parse(readFileSync(join(root, 'daemon', `hub_${match[2]}.json`), 'utf8'));
      } catch {
        continue;
      }
      if (hub?.httpPort !== +match[2]) continue;
      const origins = [];
      if (Number.isInteger(hub.httpPort) && hub.httpPort >= 1 && hub.httpPort <= 65535) {
        origins.push(new URL(`http://127.0.0.1:${hub.httpPort}`).origin);
      }
      if (Number.isInteger(hub.httpsPort) && hub.httpsPort >= 1 && hub.httpsPort <= 65535) {
        origins.push(new URL(`https://127.0.0.1:${hub.httpsPort}`).origin);
      }
      if (!origins.length) continue;
      const key = origins.join(',');
      if (session?.verified && session.address === address && session.token === token && session.key === key) {
        return origins;
      }
      try {
        const res = await loopbackFetch(`http://${match[1]}:${match[2]}/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': token },
          body: '{}',
          signal: AbortSignal.timeout(3000),
        });
        await res.body?.cancel();
        if (res.ok) {
          session = { address, token, key, verified: true };
          return origins;
        }
      } catch {}
      return [];
    }
    return [];
  };
}

let cachedBundleStatic = null;
let cachedSongBloomAssetsJson = '';
let cachedScrollThumbsJson = '';

function getBundleStatic() {
  if (cachedBundleStatic) return cachedBundleStatic;
  const rtSrc = pageInstallSongStudioRuntime.toString();
  const bloomSrc = createSongBloomEngine.toString();
  const themesJson = JSON.stringify(SONG_THEMES);
  const dynastiesJson = JSON.stringify(DYNASTIES);
  const fontsJson = JSON.stringify(SONG_FONT_PRESETS);
  const scrollsJson = JSON.stringify(BUILTIN_SONG_SCROLLS);
  const scenesJson = JSON.stringify(SONG_BLOOM_SCENES);
  const hash = createHash('sha256')
    .update(rtSrc + bloomSrc + themesJson + dynastiesJson + fontsJson + scrollsJson + scenesJson + ':tenDynasties60CleanLivingV11')
    .digest('hex')
    .slice(0, 16);
  cachedBundleStatic = {
    hash,
    prefix: `(${rtSrc})(`,
    mid: `,${JSON.stringify(hash)},${JSON.stringify(BINDING_NAME)},`,
    suffix: `,${themesJson},${dynastiesJson},${fontsJson},${scrollsJson},${scenesJson},(${bloomSrc}))`,
  };
  return cachedBundleStatic;
}

export function buildRuntimeBundle(owner, initialSettings) {
  const st = getBundleStatic();
  return {
    hash: st.hash,
    getCode: () => `${st.prefix}${Number(owner)}${st.mid}${JSON.stringify(initialSettings)}${st.suffix}`,
  };
}

function getSongBloomAssetsJson() {
  if (!cachedSongBloomAssetsJson) cachedSongBloomAssetsJson = JSON.stringify(SONG_BLOOM_ASSETS);
  return cachedSongBloomAssetsJson;
}

function getScrollThumbsJson() {
  if (!cachedScrollThumbsJson) cachedScrollThumbsJson = JSON.stringify(getBuiltinScrollThumbnails());
  return cachedScrollThumbsJson;
}

function isSameLoopbackOrigin(targetUrl, expectedOrigins) {
  try {
    const tu = new URL(targetUrl);
    if (!LOOPBACK_HOSTS.has(tu.hostname.toLowerCase())) return false;
    for (const exp of expectedOrigins) {
      const eu = new URL(exp);
      if (tu.protocol === eu.protocol && tu.port === eu.port && LOOPBACK_HOSTS.has(eu.hostname.toLowerCase())) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

function startSelfReloadWatcher(directory, onChanged) {
  const snapshot = () => {
    try {
      const files = readdirSync(directory).filter(n => /\.(mjs|js|json)$/.test(n)).sort();
      return JSON.stringify(files.map(n => {
        const st = statSync(join(directory, n));
        return [n, st.mtimeMs, st.size];
      }));
    } catch { return null; }
  };
  let baseline = snapshot();
  let pending = null;
  let pendingSince = 0;
  const timer = setInterval(() => {
    const cur = snapshot();
    if (!cur) return;
    if (!baseline) { baseline = cur; return; }
    if (cur !== baseline) {
      if (cur !== pending) { pending = cur; pendingSince = Date.now(); }
      else if (Date.now() - pendingSince >= 1500) { clearInterval(timer); onChanged(); }
    } else {
      pending = null;
      pendingSince = 0;
    }
  }, 800);
  timer.unref?.();
  return () => clearInterval(timer);
}

export function startSongStudioSidecar({
  productRoots = getProductRoots(process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR),
  settingsStore = createSettingsStore(),
  portCacheFile = join(getConfigDir(), 'cdp-port-cache.json'),
  owner = Date.now(),
} = {}) {
  ensureLoopbackNoProxy();
  const sockets = new Map();
  const composerOrigin = createComposerOriginResolver(productRoots);
  let cachedPages = [];
  let lastListAt = 0;
  let lastWorkingPort = '';
  let lastWrittenPort = '';
  let lastError = '';
  let stopped = false;
  let busy = false;
  let tickQueued = false;
  let ackClientRev = 0;
  let sidecarRev = 0;

  const logOnce = msg => {
    if (msg === lastError) return;
    lastError = msg;
    if (msg) console.error(`[agy-song-studio] ${msg}`);
  };

  const handleInvoke = payload => {
    const { action } = payload || {};
    if (action === 'updateSettings') {
      const r = Number(payload.clientRev);
      if (Number.isInteger(r) && r > ackClientRev) ackClientRev = r;
      if (payload.patch && typeof payload.patch === 'object') {
        settingsStore.update(payload.patch);
      }
      void tick();
      return { silent: true };
    }
    if (action === 'uploadWallpaper') {
      try {
        const id = saveCustomWallpaper(payload.filename, payload.dataUri);
        settingsStore.update({ scrollId: id });
        sidecarRev++;
        void tick();
        return { message: '已导入并应用本地画卷', isError: false };
      } catch (err) {
        return { message: `导入失败：${err.message}`, isError: true };
      }
    }
    if (action === 'deleteWallpaper') {
      const id = String(payload.id || '');
      deleteCustomWallpaper(id);
      if (settingsStore.read().scrollId === id) {
        settingsStore.update({ scrollId: 'jiangshan' });
      }
      sidecarRev++;
      void tick();
      return { silent: true };
    }
    return { silent: true };
  };

  const retire = (entry, id) => {
    if (entry.closed) return;
    entry.closed = true;
    for (const cb of entry.pending.values()) cb(undefined);
    entry.pending.clear();
    try { entry.ws.close(); } catch {}
    if (sockets.get(id) === entry) sockets.delete(id);
  };

  const command = (entry, method, params, timeoutMs = 6000) => new Promise(res => {
    if (entry.ws.readyState !== 1) return res(undefined);
    const id = entry.nextId++;
    const timer = setTimeout(() => { entry.pending.delete(id); res(undefined); }, timeoutMs);
    entry.pending.set(id, msg => { clearTimeout(timer); res(msg?.result); });
    try { entry.ws.send(JSON.stringify({ id, method, params })); }
    catch { clearTimeout(timer); entry.pending.delete(id); res(undefined); }
  });

  const evaluate = async (entry, ctx, expression, timeoutMs = 6000) => {
    if (!ctx || ctx !== entry.context) return undefined;
    const res = await command(entry, 'Runtime.evaluate', { uniqueContextId: ctx, expression, returnByValue: true }, timeoutMs);
    return res?.result?.value;
  };

  const connect = async target => {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    const entry = {
      ws, pending: new Map(), nextId: 1, context: null, frameId: null,
      origin: new URL(target.url).origin, closed: false,
      lastSettingsKey: '', lastCatalogJson: '', lastActiveScrollKey: '',
      thumbsSent: false, songBloomAssetsSent: false, introScrollSent: false,
    };
    await new Promise((res, rej) => {
      const fail = m => { clearTimeout(t); retire(entry, target.id); rej(new Error(m)); };
      const t = setTimeout(() => fail('ws timeout'), 3000);
      ws.onopen = () => { clearTimeout(t); res(); };
      ws.onerror = () => fail('ws error');
    });
    if (stopped) { retire(entry, target.id); throw new Error('stopped'); }
    ws.onmessage = ev => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.method === 'Runtime.executionContextCreated') {
          const ctx = msg.params.context;
          if (ctx.auxData?.isDefault && ctx.auxData.frameId === entry.frameId) {
            entry.context = ctx.origin === entry.origin ? ctx.uniqueId : null;
            entry.lastSettingsKey = '';
            entry.lastCatalogJson = '';
            entry.lastActiveScrollKey = '';
            entry.thumbsSent = false;
            entry.songBloomAssetsSent = false;
            entry.introScrollSent = false;
          }
        } else if (
          msg.method === 'Runtime.executionContextsCleared'
          || (msg.method === 'Runtime.executionContextDestroyed' && msg.params.executionContextUniqueId === entry.context)
        ) {
          entry.context = null;
        } else if (msg.method === 'Runtime.bindingCalled' && msg.params?.name === BINDING_NAME) {
          Promise.resolve()
            .then(() => handleInvoke(JSON.parse(msg.params.payload)))
            .then(fb => {
              if (fb?.message && !fb?.silent && entry.context) {
                void evaluate(entry, entry.context, `globalThis.__agySongStudioRuntime?.notify(${JSON.stringify(fb.message)},${Boolean(fb.isError)})`);
              }
            })
            .catch(() => {});
        }
        const cb = entry.pending.get(msg.id);
        if (cb) { entry.pending.delete(msg.id); cb(msg); }
      } catch {}
    };
    ws.onerror = ws.onclose = () => retire(entry, target.id);
    sockets.set(target.id, entry);
    const tree = await command(entry, 'Page.getFrameTree', {});
    entry.frameId = tree?.frameTree?.frame?.id;
    if (!entry.frameId || !(await command(entry, 'Runtime.enable', {}))) {
      retire(entry, target.id);
      throw new Error('Runtime.enable failed');
    }
    await command(entry, 'Runtime.addBinding', { name: BINDING_NAME });
    return entry;
  };

  const readPersistedPort = () => {
    try {
      const p = String(JSON.parse(readFileSync(portCacheFile, 'utf8'))?.port || '').trim();
      return /^\d{1,5}$/.test(p) ? p : '';
    } catch { return ''; }
  };
  const writePersistedPort = port => {
    const p = String(port || '').trim();
    if (!p || p === lastWrittenPort) return;
    try {
      mkdirSync(dirname(portCacheFile), { recursive: true });
      writeFileSync(portCacheFile, JSON.stringify({ port: p, updatedAt: Date.now() }), 'utf8');
      lastWrittenPort = p;
    } catch {}
  };

  const listPages = async () => {
    const now = Date.now();
    if (lastListAt && now - lastListAt < 4000) return cachedPages;
    const ports = [];
    const addPort = p => {
      const s = String(p || '').trim();
      if (/^\d{1,5}$/.test(s) && Number(s) >= 1 && Number(s) <= 65535 && !ports.includes(s)) ports.push(s);
    };
    for (const f of resolveDevToolsPortFiles()) {
      try { addPort(readFileSync(f, 'utf8').split(/\r?\n/)[0]); } catch {}
    }
    for (const entry of sockets.values()) {
      try { if (!entry.closed && entry.ws?.url) addPort(new URL(entry.ws.url).port); } catch {}
    }
    if (lastWorkingPort) addPort(lastWorkingPort);
    const persisted = readPersistedPort();
    if (persisted) addPort(persisted);
    if (!ports.length) { logOnce('DevToolsActivePort not found'); return []; }

    const origins = await composerOrigin();
    if (!origins.length) return [];

    for (const port of ports) {
      try {
        const res = await loopbackFetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2500) });
        if (!res.ok) continue;
        const targets = await res.json();
        if (!Array.isArray(targets)) continue;
        const matched = targets.filter(t => {
          if (t?.type !== 'page' || !t.id || !URL.canParse(t.url) || !isSameLoopbackOrigin(t.url, origins) || !URL.canParse(t.webSocketDebuggerUrl)) return false;
          const ws = new URL(t.webSocketDebuggerUrl);
          return ws.protocol === 'ws:' && Number(ws.port) === Number(port) && LOOPBACK_HOSTS.has(ws.hostname.toLowerCase()) && ws.pathname === `/devtools/page/${t.id}`;
        });
        if (!matched.length && targets.some(t => t?.type === 'page')) continue;
        cachedPages = matched;
        lastListAt = now;
        if (matched.length) {
          lastWorkingPort = String(port);
          writePersistedPort(port);
        }
        const ids = new Set(matched.map(t => t.id));
        for (const [id, entry] of sockets) {
          if (!ids.has(id) || !isSameLoopbackOrigin(entry.origin, origins)) retire(entry, id);
        }
        logOnce('');
        return cachedPages;
      } catch {}
    }
    return [];
  };

  const readBeautifyDisabled = () => {
    try {
      const pluginDir = join(homedir(), '.gemini', 'config', 'plugins', 'agy-beautify');
      if (!existsSync(pluginDir)) return true;
      const cfgPath = join(homedir(), '.gemini', 'config', 'config.json');
      if (!existsSync(cfgPath)) return false;
      const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
      return cfg?.plugins?.['agy-beautify']?.enabled === false;
    } catch {
      return false;
    }
  };

  const tick = async () => {
    if (stopped) return;
    if (busy) { tickQueued = true; return; }
    busy = true;
    try {
      const pages = await listPages();
      if (!pages.length) return;
      const curSettings = settingsStore.read();
      const beautifyDisabled = readBeautifyDisabled();
      const settingsJson = JSON.stringify(curSettings);
      const revMeta = { ackClientRev, sidecarRev };
      const settingsKey = `${settingsJson}:${ackClientRev}:${sidecarRev}`;
      const bundle = buildRuntimeBundle(owner, curSettings);
      const scrolls = listAllScrolls();
      const catalogJson = JSON.stringify(scrolls);
      const activeScrollUri = resolveScrollDataUri(curSettings.scrollId);
      const activeScrollKey = `${curSettings.scrollId || ''}:${activeScrollUri.length}`;
      const introScrollUri = resolveScrollDataUri('jiangshan');

      for (const target of pages) {
        if (stopped) break;
        try {
          const entry = sockets.get(target.id) || (await connect(target));
          const ctx = entry.context;
          if (!ctx) continue;
          const status = await evaluate(entry, ctx,
            `globalThis.__agySongStudioRuntime ? { owner: globalThis.__agySongStudioRuntime.owner, hash: globalThis.__agySongStudioRuntime.hash } : null`);
          if (status === undefined || stopped) continue;
          if (status?.owner > owner) { await stop(); return; }

          if (!status || status.owner !== owner || status.hash !== bundle.hash) {
            const ok = await evaluate(entry, ctx, bundle.getCode());
            if (ok === 'superseded') { await stop(); return; }
            if (!ok) continue;
            entry.lastSettingsKey = settingsKey;
            entry.lastCatalogJson = '';
            entry.lastActiveScrollKey = '';
            entry.thumbsSent = false;
            entry.songBloomAssetsSent = false;
            entry.introScrollSent = false;
          } else if (entry.lastSettingsKey !== settingsKey) {
            await evaluate(entry, ctx, `globalThis.__agySongStudioRuntime?.updateSettings(${settingsJson},${JSON.stringify(revMeta)})`);
            entry.lastSettingsKey = settingsKey;
          }

          if (entry.lastCatalogJson !== catalogJson) {
            await evaluate(entry, ctx, `globalThis.__agySongStudioRuntime?.setScrollCatalog(${catalogJson})`);
            entry.lastCatalogJson = catalogJson;
          }

          if (!entry.thumbsSent) {
            const okThumbs = await evaluate(entry, ctx, `globalThis.__agySongStudioRuntime?.setScrollThumbnails(${getScrollThumbsJson()})`);
            if (okThumbs) entry.thumbsSent = true;
          }

          if (entry.lastActiveScrollKey !== activeScrollKey) {
            await evaluate(entry, ctx, `globalThis.__agySongStudioRuntime?.setActiveScroll(${JSON.stringify(curSettings.scrollId || '')},${JSON.stringify(activeScrollUri)})`);
            entry.lastActiveScrollKey = activeScrollKey;
          }

          if (!entry.introScrollSent && introScrollUri) {
            const okIntro = await evaluate(entry, ctx, `globalThis.__agySongStudioRuntime?.setIntroScroll(${JSON.stringify(introScrollUri)})`);
            if (okIntro) entry.introScrollSent = true;
          }

          if (beautifyDisabled) {
            await evaluate(entry, ctx, `(() => {
              if (!globalThis.__agyBeautifyRuntime && !document.querySelector('[id^="agy-beautify"]')) return false;
              try { globalThis.__agyBeautifyRuntime?.dispose?.(); delete globalThis.__agyBeautifyRuntime; } catch {}
              for (const el of document.querySelectorAll('[id^="agy-beautify"]')) el.remove();
              return true;
            })()`);
          }

          if (curSettings.enabled !== false && curSettings.songBloomEnabled !== false && !entry.songBloomAssetsSent) {
            const okAssets = await evaluate(entry, ctx, `globalThis.__agySongStudioRuntime?.setSongBloomAssets(${getSongBloomAssetsJson()})`);
            if (okAssets) entry.songBloomAssetsSent = true;
          }
        } catch (err) {
          const entry = sockets.get(target.id);
          if (entry) retire(entry, target.id);
          logOnce(`page ${target.id}: ${err.message}`);
        }
      }
    } finally {
      busy = false;
      if (tickQueued && !stopped) {
        tickQueued = false;
        void tick();
      }
    }
  };

  const stop = async () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    await Promise.all([...sockets].map(async ([id, entry]) => {
      try {
        await evaluate(entry, entry.context, `globalThis.__agySongStudioRuntime?.owner === ${owner} && globalThis.__agySongStudioRuntime.dispose()`);
      } finally {
        retire(entry, id);
      }
    }));
  };

  const timer = setInterval(tick, INTERVAL_MS);
  void tick();
  return { stop, tick };
}

if (process.argv[1] && normalizeEntryPath(process.argv[1]) === normalizeEntryPath(fileURLToPath(import.meta.url))) {
  const isEpipe = err => err?.code === 'EPIPE';
  for (const s of [process.stdout, process.stderr]) s?.on?.('error', err => { if (!isEpipe(err)) throw err; });
  const sidecar = startSongStudioSidecar();
  let shuttingDown = false;
  const shutdown = async reason => {
    if (shuttingDown) return;
    shuttingDown = true;
    stopWatch();
    console.log('[agy-song-studio] stopping:', reason);
    try { await sidecar.stop(); } finally { process.exit(0); }
  };
  const stopWatch = startSelfReloadWatcher(dirname(fileURLToPath(import.meta.url)), () => void shutdown('files changed'));
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => void shutdown(sig));
}
