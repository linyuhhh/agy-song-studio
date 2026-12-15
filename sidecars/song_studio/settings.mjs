import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VALID_SONG_THEMES,
  VALID_SONG_FONTS,
  VALID_SURFACE_STYLES,
  BUILTIN_SONG_SCROLLS,
  BUILTIN_SONG_SCROLL_MAP,
  LEGACY_SCROLL_ALIASES,
  LEGACY_THEME_ALIASES,
} from './themes.mjs';
import { VALID_SONG_BLOOM_SCENES, VALID_SONG_BLOOM_TONES } from './song_bloom.mjs';

const SONG_BLOOM_SCENE_SET = VALID_SONG_BLOOM_SCENES instanceof Set ? VALID_SONG_BLOOM_SCENES : new Set(VALID_SONG_BLOOM_SCENES);
const SONG_BLOOM_TONE_SET = VALID_SONG_BLOOM_TONES instanceof Set ? VALID_SONG_BLOOM_TONES : new Set(VALID_SONG_BLOOM_TONES);

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  themeId: 'ruyao',              // 60 themes across 10 dynasties (十朝每朝满配 6 套跨题材精品)
  surfaceStyle: 'silk',          // 'silk' (0 backdrop-filter, max FPS) | 'ricepaper' (extra-airy translucent chrome)
  scrollId: 'jiangshan',         // 'none' | 60 exclusive HD dynasty scrolls | custom:<file>
  scrollOpacity: 0.62,           // 0.08 .. 0.88
  sidebarOpacity: 0.48,          // 0.12 .. 0.90 (lower = clearer painting through left sidebar)
  fontPreset: 'native',          // 'native' | 'songti' | 'kaiti' | 'mono'
  bookCraft: true,               // Dynasty scroll details: letter bubbles, stele code blocks, seal accents
  showColophon: true,            // Subtle vertical poetic colophon + traditional Shichen clock in quiet margin
  showSealButton: true,          // Compact vermilion dynasty seal button in composer footer
  introAnimationEnabled: true,   // Near-to-far Jiangshan scroll startup reveal animation
  // Composer 10-scene dynasty bloom animation
  songBloomEnabled: true,
  songBloomScene: 'classic',
  songBloomTone: 'auto',         // 'auto' | 'ink' | 'paper'
  songBloomDensity: 0.95,        // 0.5 .. 1.6
  songBloomShowDecorations: true,
  songBloomTypingFx: true,
  songBloomCursorFx: true,
  songBloomAutoCycle: false,
});

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

export function getConfigDir() {
  return join(homedir(), '.gemini', 'config', 'agy-song-studio');
}

export function getWallpapersDir() {
  return join(getConfigDir(), 'wallpapers');
}

export function getBuiltinScrollsDir() {
  return join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'scrolls');
}

export function normalizeScrollId(rawId) {
  const s = String(rawId || '').trim();
  if (!s || s === 'none') return 'none';
  if (s.startsWith('custom:')) return s;
  const mapped = LEGACY_SCROLL_ALIASES[s] || s;
  return BUILTIN_SONG_SCROLL_MAP[mapped] ? mapped : 'jiangshan';
}

export function sanitizeSettings(raw = {}, base = DEFAULT_SETTINGS) {
  const s = { ...DEFAULT_SETTINGS, ...base };
  s.scrollId = normalizeScrollId(s.scrollId);
  if (!raw || typeof raw !== 'object') return s;

  if (typeof raw.enabled === 'boolean') s.enabled = raw.enabled;
  if (typeof raw.themeId === 'string') {
    const mappedTheme = LEGACY_THEME_ALIASES[raw.themeId] || raw.themeId;
    if (VALID_SONG_THEMES.has(mappedTheme)) s.themeId = mappedTheme;
  }
  if (typeof raw.surfaceStyle === 'string' && VALID_SURFACE_STYLES.has(raw.surfaceStyle)) s.surfaceStyle = raw.surfaceStyle;
  if (typeof raw.scrollId === 'string' && raw.scrollId.length <= 160) s.scrollId = normalizeScrollId(raw.scrollId);
  if (raw.scrollOpacity !== undefined) {
    const v = Number(raw.scrollOpacity);
    if (Number.isFinite(v)) s.scrollOpacity = Math.max(0.08, Math.min(0.88, Math.round(v * 100) / 100));
  }
  if (raw.sidebarOpacity !== undefined) {
    const sv = Number(raw.sidebarOpacity);
    if (Number.isFinite(sv)) s.sidebarOpacity = Math.max(0.12, Math.min(0.90, Math.round(sv * 100) / 100));
  }
  if (typeof raw.fontPreset === 'string' && VALID_SONG_FONTS.has(raw.fontPreset)) s.fontPreset = raw.fontPreset;
  if (typeof raw.bookCraft === 'boolean') s.bookCraft = raw.bookCraft;
  if (typeof raw.showColophon === 'boolean') s.showColophon = raw.showColophon;
  if (typeof raw.showSealButton === 'boolean') s.showSealButton = raw.showSealButton;
  if (typeof raw.introAnimationEnabled === 'boolean') s.introAnimationEnabled = raw.introAnimationEnabled;

  if (typeof raw.songBloomEnabled === 'boolean') s.songBloomEnabled = raw.songBloomEnabled;
  if (typeof raw.songBloomScene === 'string' && SONG_BLOOM_SCENE_SET.has(raw.songBloomScene)) s.songBloomScene = raw.songBloomScene;
  if (typeof raw.songBloomTone === 'string' && SONG_BLOOM_TONE_SET.has(raw.songBloomTone)) s.songBloomTone = raw.songBloomTone;
  if (raw.songBloomDensity !== undefined) {
    const d = Number(raw.songBloomDensity);
    if (Number.isFinite(d)) s.songBloomDensity = Math.max(0.5, Math.min(1.6, Math.round(d * 100) / 100));
  }
  if (typeof raw.songBloomShowDecorations === 'boolean') s.songBloomShowDecorations = raw.songBloomShowDecorations;
  if (typeof raw.songBloomTypingFx === 'boolean') s.songBloomTypingFx = raw.songBloomTypingFx;
  if (typeof raw.songBloomCursorFx === 'boolean') s.songBloomCursorFx = raw.songBloomCursorFx;
  if (typeof raw.songBloomAutoCycle === 'boolean') s.songBloomAutoCycle = raw.songBloomAutoCycle;

  return s;
}

export function createSettingsStore(filePath = join(getConfigDir(), 'settings.json')) {
  const dir = join(filePath, '..');
  let cached = null;

  const load = () => {
    if (cached) return cached;
    try {
      if (existsSync(filePath)) {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
        cached = sanitizeSettings(parsed);
        return cached;
      }
    } catch {}
    cached = { ...DEFAULT_SETTINGS };
    return cached;
  };

  const persist = next => {
    try {
      mkdirSync(dir, { recursive: true });
      const tmp = `${filePath}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
      renameSync(tmp, filePath);
    } catch {}
  };

  return {
    read: () => ({ ...load() }),
    update(patch = {}) {
      const next = sanitizeSettings(patch, load());
      cached = next;
      persist(next);
      return { ...next };
    },
    reset() {
      cached = { ...DEFAULT_SETTINGS };
      persist(cached);
      return { ...cached };
    },
  };
}

export function listCustomWallpapers(dir = getWallpapersDir()) {
  if (!existsSync(dir)) return [];
  try {
    return readdirSync(dir)
      .filter(n => MIME_BY_EXT[extname(n).toLowerCase()])
      .sort()
      .map(name => ({
        id: `custom:${name}`,
        name: name.replace(/\.[^.]+$/, '').slice(0, 18),
        kind: 'custom',
        tone: 'both',
        filePath: join(dir, name),
        mime: MIME_BY_EXT[extname(name).toLowerCase()],
      }));
  } catch {
    return [];
  }
}

export function listAllScrolls(dir = getWallpapersDir()) {
  return [
    ...BUILTIN_SONG_SCROLLS.map(s => ({
      id: s.id,
      name: s.name,
      desc: s.desc,
      dynasty: s.dynasty,
      seal: s.seal || '',
      tone: s.tone,
      kind: s.kind,
      builtin: true,
    })),
    ...listCustomWallpapers(dir).map(c => ({
      id: c.id,
      name: c.name,
      desc: '本地画卷',
      dynasty: 'custom',
      seal: '藏',
      tone: 'both',
      kind: 'custom',
      builtin: false,
    })),
  ];
}

export function saveCustomWallpaper(filename, dataUri, dir = getWallpapersDir()) {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUri || '').trim());
  if (!m) throw new Error('仅支持 PNG / JPG / WebP 图片');
  const buf = Buffer.from(m[2], 'base64');
  if (!buf.length || buf.length > 8 * 1024 * 1024) throw new Error('图片需小于 8 MB');
  const ext = m[1] === 'image/png' ? '.png' : m[1] === 'image/webp' ? '.webp' : '.jpg';
  const cleanBase = String(filename || 'scroll').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9\u4e00-\u9fff_-]+/g, '_').slice(0, 28) || 'scroll';
  const file = `${cleanBase}_${Date.now().toString(36)}${ext}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, file), buf);
  return `custom:${file}`;
}

export function deleteCustomWallpaper(id, dir = getWallpapersDir()) {
  const s = String(id || '');
  if (!s.startsWith('custom:')) return false;
  const name = s.slice('custom:'.length);
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) return false;
  const fp = join(dir, name);
  if (!existsSync(fp)) return false;
  try { unlinkSync(fp); return true; } catch { return false; }
}

const builtinUriCache = new Map();
export function resolveBuiltinScrollDataUri(id, scrollsDir = getBuiltinScrollsDir()) {
  const sid = normalizeScrollId(id);
  const meta = BUILTIN_SONG_SCROLL_MAP[sid];
  if (!meta || meta.kind !== 'image' || !meta.file) return '';
  const cacheKey = `${scrollsDir}:${sid}`;
  if (builtinUriCache.has(cacheKey)) return builtinUriCache.get(cacheKey);
  const mime = MIME_BY_EXT[extname(meta.file).toLowerCase()];
  if (!mime) return '';
  const fp = join(scrollsDir, meta.file);
  if (!existsSync(fp)) return '';
  try {
    const uri = `data:${mime};base64,${readFileSync(fp).toString('base64')}`;
    if (builtinUriCache.size > 12) builtinUriCache.clear();
    builtinUriCache.set(cacheKey, uri);
    return uri;
  } catch {
    return '';
  }
}

export function resolveScrollDataUri(id, { customDir = getWallpapersDir(), scrollsDir = getBuiltinScrollsDir() } = {}) {
  const sid = normalizeScrollId(id);
  if (sid === 'none') return '';
  if (sid.startsWith('custom:')) return resolveCustomWallpaperDataUri(sid, customDir);
  return resolveBuiltinScrollDataUri(sid, scrollsDir);
}

let cachedThumbsMap = null;
let cachedThumbsDir = '';
export function getBuiltinScrollThumbnails(scrollsDir = getBuiltinScrollsDir()) {
  if (cachedThumbsMap && cachedThumbsDir === scrollsDir) return cachedThumbsMap;
  const thumbDir = join(scrollsDir, 'thumbs');
  const map = {};
  for (const sc of BUILTIN_SONG_SCROLLS) {
    if (sc.kind !== 'image' || !sc.file) continue;
    const fp = join(thumbDir, sc.file);
    if (!existsSync(fp)) continue;
    try {
      map[sc.id] = `data:image/jpeg;base64,${readFileSync(fp).toString('base64')}`;
    } catch {}
  }
  cachedThumbsMap = map;
  cachedThumbsDir = scrollsDir;
  return map;
}
const customUriCache = new Map();
export function resolveCustomWallpaperDataUri(id, dir = getWallpapersDir()) {
  const s = String(id || '');
  if (!s.startsWith('custom:')) return '';
  if (customUriCache.has(s)) return customUriCache.get(s);
  const name = s.slice('custom:'.length);
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) return '';
  const mime = MIME_BY_EXT[extname(name).toLowerCase()];
  if (!mime) return '';
  const fp = join(dir, name);
  if (!existsSync(fp)) return '';
  try {
    const uri = `data:${mime};base64,${readFileSync(fp).toString('base64')}`;
    if (customUriCache.size > 6) customUriCache.clear();
    customUriCache.set(s, uri);
    return uri;
  } catch {
    return '';
  }
}
