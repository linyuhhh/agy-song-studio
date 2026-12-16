/**
 * DeepSeek Harness native Cordis host entry for 华夏雅境 · 十朝风华 (agy-song-studio).
 * Zero external dependencies, zero app.asar edits — serves the 60 HD scrolls, thumbnails,
 * 10-scene bloom assets, shared runtime, and settings persistence over DSH's own webServer.
 */
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pageInstallSongStudioRuntime } from '../sidecars/song_studio/page_runtime.mjs';
import {
  createSettingsStore,
  deleteCustomWallpaper,
  getBuiltinScrollThumbnails,
  listAllScrolls,
  resolveScrollDataUri,
  saveCustomWallpaper,
} from '../sidecars/song_studio/settings.mjs';
import { createSongBloomEngine, SONG_BLOOM_SCENES } from '../sidecars/song_studio/song_bloom.mjs';
import { SONG_BLOOM_ASSETS } from '../sidecars/song_studio/song_bloom_assets.mjs';
import { BUILTIN_SONG_SCROLLS, DYNASTIES, SONG_FONT_PRESETS, SONG_THEMES } from '../sidecars/song_studio/themes.mjs';

export const name = 'agy-song-studio';

const MAX_BODY_BYTES = 16 * 1024 * 1024;

function getDshConfigDir() {
  return join(homedir(), '.dsh', 'agy-song-studio');
}

function getDshWallpapersDir() {
  return join(getDshConfigDir(), 'wallpapers');
}

function sendJson(res, status, data, cacheControl = 'no-store') {
  const body = Buffer.from(JSON.stringify(data), 'utf8');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': cacheControl,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

let cachedRuntimeJs = null;
let cachedRuntimeHash = '';
let cachedThumbsBuf = null;
let cachedBloomAssetsBuf = null;

function getRuntimeBundleJs() {
  if (cachedRuntimeJs) return { code: cachedRuntimeJs, hash: cachedRuntimeHash };
  const rtSrc = pageInstallSongStudioRuntime.toString();
  const bloomSrc = createSongBloomEngine.toString();
  cachedRuntimeHash = createHash('sha256')
    .update(rtSrc + bloomSrc + ':dshNativeV1')
    .digest('hex')
    .slice(0, 16);
  cachedRuntimeJs = Buffer.from(
    `;(function(){window.__agySongStudioDshBundle={hash:${JSON.stringify(cachedRuntimeHash)},install:(${rtSrc}),createBloom:(${bloomSrc})};})();\n`,
    'utf8',
  );
  return { code: cachedRuntimeJs, hash: cachedRuntimeHash };
}

export function apply(ctx) {
  const configDir = getDshConfigDir();
  const customDir = getDshWallpapersDir();
  const settingsStore = createSettingsStore(join(configDir, 'settings.json'));
  const owner = Date.now();
  let ackClientRev = 0;
  let sidecarRev = 0;

  ctx.inject(['webServer'], (host) => {
    host.effect(() => {
      const register = (path, handler) => host.webServer.register({ kind: 'exact', path, handler });

      const disposers = [
        register('/song-studio/api/runtime.js', (req, res) => {
          if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); res.end(); return; }
          const { code } = getRuntimeBundleJs();
          res.writeHead(200, {
            'content-type': 'application/javascript; charset=utf-8',
            'content-length': String(code.length),
            'cache-control': 'no-cache',
          });
          res.end(code);
        }),

        register('/song-studio/api/bootstrap', (req, res) => {
          if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); res.end(); return; }
          const settings = settingsStore.read();
          const { hash } = getRuntimeBundleJs();
          sendJson(res, 200, {
            owner,
            hash,
            settings,
            themes: SONG_THEMES,
            dynasties: DYNASTIES,
            fonts: SONG_FONT_PRESETS,
            scrolls: BUILTIN_SONG_SCROLLS,
            scenes: SONG_BLOOM_SCENES,
            catalog: listAllScrolls(customDir),
            activeScrollId: settings.scrollId || 'jiangshan',
            activeScrollUri: resolveScrollDataUri(settings.scrollId, { customDir }),
            introScrollUri: resolveScrollDataUri('jiangshan', { customDir }),
          });
        }),

        register('/song-studio/api/thumbs', (req, res) => {
          if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); res.end(); return; }
          if (!cachedThumbsBuf) {
            cachedThumbsBuf = Buffer.from(JSON.stringify(getBuiltinScrollThumbnails()), 'utf8');
          }
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'content-length': String(cachedThumbsBuf.length),
            'cache-control': 'public, max-age=3600',
          });
          res.end(cachedThumbsBuf);
        }),

        register('/song-studio/api/bloom-assets', (req, res) => {
          if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); res.end(); return; }
          if (!cachedBloomAssetsBuf) {
            cachedBloomAssetsBuf = Buffer.from(JSON.stringify(SONG_BLOOM_ASSETS), 'utf8');
          }
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'content-length': String(cachedBloomAssetsBuf.length),
            'cache-control': 'public, max-age=3600',
          });
          res.end(cachedBloomAssetsBuf);
        }),

        register('/song-studio/api/scroll', (req, res) => {
          if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); res.end(); return; }
          const u = new URL(req.url || '/song-studio/api/scroll', 'http://127.0.0.1');
          const id = String(u.searchParams.get('id') || 'jiangshan');
          sendJson(res, 200, {
            id,
            dataUri: resolveScrollDataUri(id, { customDir }),
          }, 'public, max-age=3600');
        }),

        register('/song-studio/api/invoke', async (req, res) => {
          if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }); res.end(); return; }
          try {
            const payload = await readJsonBody(req);
            const action = payload?.action;
            let message = '';
            let isError = false;

            if (action === 'updateSettings') {
              const r = Number(payload.clientRev);
              if (Number.isInteger(r) && r > ackClientRev) ackClientRev = r;
              if (payload.patch && typeof payload.patch === 'object') {
                settingsStore.update(payload.patch);
              }
            } else if (action === 'uploadWallpaper') {
              try {
                const id = saveCustomWallpaper(payload.filename, payload.dataUri, customDir);
                settingsStore.update({ scrollId: id });
                sidecarRev++;
                message = '已导入并应用本地画卷';
              } catch (err) {
                message = `导入失败：${err.message}`;
                isError = true;
              }
            } else if (action === 'deleteWallpaper') {
              const id = String(payload.id || '');
              deleteCustomWallpaper(id, customDir);
              if (settingsStore.read().scrollId === id) {
                settingsStore.update({ scrollId: 'jiangshan' });
              }
              sidecarRev++;
            }

            const settings = settingsStore.read();
            sendJson(res, 200, {
              ok: !isError,
              message,
              isError,
              settings,
              revMeta: { ackClientRev, sidecarRev },
              catalog: listAllScrolls(customDir),
              activeScrollId: settings.scrollId || 'none',
              activeScrollUri: resolveScrollDataUri(settings.scrollId, { customDir }),
            });
          } catch (err) {
            sendJson(res, 400, { ok: false, message: String(err?.message || err), isError: true });
          }
        }),
      ];

      return () => {
        for (const dispose of disposers) {
          try { dispose(); } catch {}
        }
      };
    }, 'agy-song-studio: http routes');
  });
}
