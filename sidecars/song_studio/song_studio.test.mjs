import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DYNASTIES, SONG_THEMES, SONG_FONT_PRESETS, BUILTIN_SONG_SCROLLS } from './themes.mjs';
import {
  DEFAULT_SETTINGS,
  createSettingsStore,
  sanitizeSettings,
  saveCustomWallpaper,
  resolveCustomWallpaperDataUri,
  resolveScrollDataUri,
  getBuiltinScrollThumbnails,
  deleteCustomWallpaper,
  listAllScrolls,
} from './settings.mjs';
import { SONG_BLOOM_SCENES } from './song_bloom.mjs';
import { SONG_BLOOM_ASSETS } from './song_bloom_assets.mjs';
import { buildRuntimeBundle, normalizeEntryPath } from './server.mjs';

test('Ten dynasties, 60 themes (all 10 dynasties full 6/6 suites), 60 EXCLUSIVE HD scrolls + thumbnails have ZERO reuse', () => {
  assert.equal(DYNASTIES.length, 10);
  assert.deepEqual(DYNASTIES.map(d => d.id), ['shangzhou', 'zhanguo', 'qin', 'han', 'weijin', 'tang', 'song', 'yuan', 'ming', 'qing']);
  assert.equal(SONG_THEMES.length, 60);
  for (const dyn of DYNASTIES) {
    const list = SONG_THEMES.filter(t => t.dynasty === dyn.id);
    assert.equal(list.length, 6, `${dyn.id} must have 6 themes`);
    if (dyn.id !== 'song') {
      assert.equal(list.filter(t => !t.dark).length, 3, `${dyn.id} must have 3 light themes`);
      assert.equal(list.filter(t => t.dark).length, 3, `${dyn.id} must have 3 dark themes`);
    }
  }
  const validScrollIds = new Set(BUILTIN_SONG_SCROLLS.map(s => s.id));
  const validSceneIds = new Set(SONG_BLOOM_SCENES.map(s => s.id));
  const uniqueDefaultScrolls = new Set();
  for (const t of SONG_THEMES) {
    assert.ok(t.dynasty && t.seal, `theme ${t.id} needs dynasty & seal`);
    assert.ok(t.vars.bg && t.vars.fg && t.vars.primary && t.vars.seal);
    assert.ok(t.vars.syntax?.kw && t.vars.syntax?.str);
    assert.ok(validScrollIds.has(t.defaultScroll), `theme ${t.id} invalid defaultScroll ${t.defaultScroll}`);
    assert.ok(validSceneIds.has(t.defaultScene), `theme ${t.id} invalid defaultScene ${t.defaultScene}`);
    uniqueDefaultScrolls.add(t.defaultScroll);
  }
  assert.equal(uniqueDefaultScrolls.size, SONG_THEMES.length, 'Every single one of the 60 themes must have its own unique scroll painting!');
  assert.equal(SONG_FONT_PRESETS.length, 4);
  assert.equal(BUILTIN_SONG_SCROLLS.length, 61);
  const thumbs = getBuiltinScrollThumbnails();
  assert.equal(Object.keys(thumbs).length, 60);
  for (const sc of BUILTIN_SONG_SCROLLS) {
    if (sc.kind === 'image') {
      const uri = resolveScrollDataUri(sc.id);
      assert.ok(uri.startsWith('data:image/jpeg;base64,'), `HD scroll ${sc.id} must resolve from assets/scrolls/${sc.file}`);
      assert.ok(uri.length > 50_000 && uri.length < 650_000, `HD scroll ${sc.id} size reasonable (got ${uri.length})`);
      assert.ok(thumbs[sc.id]?.startsWith('data:image/jpeg;base64,'), `thumb ${sc.id} missing`);
      assert.ok(thumbs[sc.id].length < 12_000, `thumb ${sc.id} should be lightweight`);
    }
  }
});

test('Settings store keeps pure beautification fields, migrates legacy scrolls, and supports sidebarOpacity + custom wallpapers', () => {
  const dir = mkdtempSync(join(tmpdir(), 'song-studio-test-'));
  try {
    const store = createSettingsStore(join(dir, 'settings.json'));
    assert.equal(store.read().themeId, DEFAULT_SETTINGS.themeId);
    assert.equal('showSidebarMonitor' in store.read(), false);
    assert.equal('unifyPowertoolsSidebar' in store.read(), false);
    assert.equal(sanitizeSettings({ scrollId: 'xuanwen' }).scrollId, 'jiangshan');
    assert.equal(sanitizeSettings({ scrollId: 'xinghe' }).scrollId, 'songnight');
    assert.equal(sanitizeSettings({ themeId: 'mingzitan' }).themeId, 'mingstudy');
    const updated = store.update({
      themeId: 'zhoubronze',
      surfaceStyle: 'ricepaper',
      fontPreset: 'kaiti',
      scrollOpacity: 0.99,
      sidebarOpacity: 0.35,
      songBloomScene: 'bronze',
      songBloomDensity: 1.4,
      introAnimationEnabled: false,
    });
    assert.equal(updated.themeId, 'zhoubronze');
    assert.equal(updated.surfaceStyle, 'ricepaper');
    assert.equal(updated.fontPreset, 'kaiti');
    assert.equal(updated.scrollOpacity, 0.88);
    assert.equal(updated.sidebarOpacity, 0.35);
    assert.equal(updated.songBloomScene, 'bronze');
    assert.equal(updated.songBloomDensity, 1.4);
    assert.equal(updated.introAnimationEnabled, false);
    assert.equal(DEFAULT_SETTINGS.introAnimationEnabled, true);

    assert.equal(sanitizeSettings({ themeId: 'nonexistent' }).themeId, 'ruyao');

    const wpDir = join(dir, 'wallpapers');
    const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const wpId = saveCustomWallpaper('my_scroll.png', tinyPng, wpDir);
    assert.ok(wpId.startsWith('custom:'));
    assert.equal(resolveCustomWallpaperDataUri(wpId, wpDir), tinyPng);
    assert.equal(resolveScrollDataUri(wpId, { customDir: wpDir }), tinyPng);
    assert.ok(listAllScrolls(wpDir).some(s => s.id === wpId));
    assert.equal(deleteCustomWallpaper(wpId, wpDir), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Pure Ten-Dynasties runtime bundle is ultra-lightweight with zero inlined images and zero PowerTools leakage', () => {
  assert.equal(SONG_BLOOM_SCENES.length, 10);
  assert.equal(Object.keys(SONG_BLOOM_ASSETS).length, 11);
  const b1 = buildRuntimeBundle(12345, DEFAULT_SETTINGS);
  const b2 = buildRuntimeBundle(67890, DEFAULT_SETTINGS);
  assert.equal(b1.hash, b2.hash);
  const code = b1.getCode();
  assert.ok(code.length < 275_000, `pure bundle should stay under 275KB (got ${code.length})`);
  assert.ok(code.includes('setIntroScroll') && code.includes('playIntro'), 'bundle should expose near-to-far intro animation hooks');
  assert.ok(!code.includes('data:image/webp;base64,'), 'WebP sprites must stay lazy-loaded');
  assert.ok(!code.includes('data:image/jpeg;base64,'), 'HD JPEG scrolls and thumbs must stay lazy-loaded');
  assert.ok(!code.includes('agy-management-trigger'), 'must never hide or touch PowerTools sidebar trigger');
  assert.ok(!code.includes('getFullDashboard'), 'must not include usage dashboard code');
});

test('Windows Junction entry path normalizer works cleanly', () => {
  assert.equal(normalizeEntryPath('./server.mjs'), normalizeEntryPath('server.mjs'));
});

test('Sidebar CSS scopes .bg-sidebar rules to outer sidebar shell without overriding inner virtualized headers', () => {
  const code = buildRuntimeBundle(12345, DEFAULT_SETTINGS).getCode();
  assert.ok(
    !/\[data-testid="sidebar-split"\]\s*>\s*div:first-child\s+\.bg-sidebar(?:\s*\{|\s*::after)/.test(code),
    'must not apply broad descendant .bg-sidebar rules that force position:relative on virtualized section headers',
  );
  assert.ok(
    !/\.shrink-0\.flex\.bg-sidebar\s*\{/.test(code),
    'must scope top titlebar .shrink-0.flex.bg-sidebar outside sidebar-split',
  );
  assert.ok(
    code.includes('[data-testid="sidebar-split"] > div:first-child > .bg-sidebar'),
    'must still style the outer sidebar container',
  );
});
