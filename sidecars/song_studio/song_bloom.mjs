export const SONG_BLOOM_SCENES = Object.freeze([
  Object.freeze({
    id: 'classic',
    name: '宋韵花鸟',
    shortName: '花鸟',
    icon: '🌸',
    desc: '工笔花枝、青瓦小亭、飞鸟滑翔、白黄双蝶逐风歇枝与青瓷烟岚',
  }),
  Object.freeze({
    id: 'firefly',
    name: '夜墨流萤',
    shortName: '流萤',
    icon: '🌙',
    desc: '宋夜清月微光、青碧流萤脉动飞舞、亭灯摇曳与墨青烟波',
  }),
  Object.freeze({
    id: 'snowplum',
    name: '踏雪寻梅',
    shortName: '寻梅',
    icon: '❄️',
    desc: '寒梅红瓣随风轻舞、多景深六瓣瑞雪飘零与银蓝霜烟',
  }),
  Object.freeze({
    id: 'bamboorain',
    name: '烟雨竹韵',
    shortName: '烟雨',
    icon: '🍃',
    desc: '江南斜织细雨、输入框上沿水墨涟漪荡漾与翠竹叶轻旋',
  }),
  Object.freeze({
    id: 'lantern',
    name: '曲水流灯',
    shortName: '千灯',
    icon: '🏮',
    desc: '孔明灯袅袅升空、内焰暖光微颤、金桂丹枫与鎏金暮霭',
  }),
  Object.freeze({
    id: 'bronze',
    name: '青铜金尘',
    shortName: '金尘',
    icon: '🏺',
    desc: '商周礼乐铜绿青烟、鎏金香火星尘与云雷微光',
  }),
  Object.freeze({
    id: 'chuphoenix',
    name: '楚辞丹羽',
    shortName: '丹羽',
    icon: '🪶',
    desc: '战国楚帛丹朱凤羽轻扬、幽兰云雾与鎏金彩带',
  }),
  Object.freeze({
    id: 'dunhuang',
    name: '盛唐飞天',
    shortName: '飞天',
    icon: '🪷',
    desc: '敦煌泥金微尘、彩帛飘带轻扬、石青丹砂莲瓣随风起舞',
  }),
  Object.freeze({
    id: 'qinghua',
    name: '明瓷青花',
    shortName: '青花',
    icon: '🫖',
    desc: '宣德苏麻离青釉瓣飘落、瓷韵水波轻漾与甜白釉微光',
  }),
  Object.freeze({
    id: 'palacesnow',
    name: '紫禁瑞雪',
    shortName: '瑞雪',
    icon: '🏯',
    desc: '红墙宫灯暖晕、瑞雪轻飘与鎏金祥云流转',
  }),
]);

export const SONG_BLOOM_TONES = Object.freeze([
  Object.freeze({ id: 'auto', name: '随主题' }),
  Object.freeze({ id: 'ink', name: '夜墨' }),
  Object.freeze({ id: 'paper', name: '宣纸' }),
]);

export const VALID_SONG_BLOOM_SCENES = Object.freeze(SONG_BLOOM_SCENES.map(s => s.id));
export const VALID_SONG_BLOOM_TONES = Object.freeze(SONG_BLOOM_TONES.map(t => t.id));

// Self-contained browser runtime factory (no outer module closure references so .toString() can be injected via CDP).
export function createSongBloomEngine(options = {}) {
  const ASSETS = options.assets && typeof options.assets === 'object' ? options.assets : {};
  const SCENES = Array.isArray(options.scenes) && options.scenes.length
    ? options.scenes
    : [
      { id: 'classic', name: '宋韵花鸟', shortName: '花鸟', icon: '🌸' },
      { id: 'firefly', name: '夜墨流萤', shortName: '流萤', icon: '🌙' },
      { id: 'snowplum', name: '踏雪寻梅', shortName: '寻梅', icon: '❄️' },
      { id: 'bamboorain', name: '烟雨竹韵', shortName: '烟雨', icon: '🍃' },
      { id: 'lantern', name: '曲水流灯', shortName: '千灯', icon: '🏮' },
      { id: 'bronze', name: '青铜金尘', shortName: '金尘', icon: '🏺' },
      { id: 'chuphoenix', name: '楚辞丹羽', shortName: '丹羽', icon: '🪶' },
      { id: 'dunhuang', name: '盛唐飞天', shortName: '飞天', icon: '🪷' },
      { id: 'qinghua', name: '明瓷青花', shortName: '青花', icon: '🫖' },
      { id: 'palacesnow', name: '紫禁瑞雪', shortName: '瑞雪', icon: '🏯' },
    ];
  const SCENE_IDS = SCENES.map(s => s.id);
  const hostId = options.hostId || 'agy-beautify-song-bloom';
  const targetSelector = options.targetSelector || '[data-testid="agent-input-box"]';
  const onChange = typeof options.onChange === 'function' ? options.onChange : null;

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const motionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  let config = {
    enabled: options.config?.enabled !== false,
    scene: SCENE_IDS.includes(options.config?.scene) ? options.config.scene : 'classic',
    tone: ['auto', 'ink', 'paper'].includes(options.config?.tone) ? options.config.tone : 'auto',
    density: clamp(Number(options.config?.density ?? 1.0) || 1.0, 0.5, 1.6),
    showDecorations: options.config?.showDecorations !== false,
    typingFx: options.config?.typingFx !== false,
    cursorFx: options.config?.cursorFx !== false,
    autoCycle: Boolean(options.config?.autoCycle),
  };
  let hostDark = options.isDark !== false;

  const sprites = {};
  let spritesReady = false;
  let disposed = false;

  let host = null;
  let shadow = null;
  let target = null;
  let canvas = null;
  let ctx = null;
  let decoration = null;
  let menu = null;
  let resizeObserver = null;
  let rafId = 0;
  let fadeRaf = 0;
  let prevTime = 0;
  let lastDrawAt = 0;
  let elapsed = 0;
  let viewW = 0;
  let viewH = 0;
  let canvasLeft = 0;
  let canvasTop = 0;
  let canvasW = 0;
  let canvasH = 0;
  let boxRect = null;
  let fallStart = 0;
  let fallEnd = 0;
  let fallLeft = 0;
  let fallRight = 0;
  let lastSig = '';
  let lastTypingAt = 0;
  let typingBurstCount = 0;
  let cycleAcc = 0;

  let pointerX = -9999;
  let pointerY = -9999;
  let pointerVx = 0;
  let pointerVy = 0;
  let pointerActiveAt = 0;

  const petals = [];
  const birds = [];
  const butterflies = [];
  const fireflies = [];
  const stars = [];
  const snowflakes = [];
  const plumPetals = [];
  const raindrops = [];
  const ripples = [];
  const bambooLeaves = [];
  const lanterns = [];
  const embers = [];
  const burstItems = [];

  function isInkTone() {
    if (config.tone === 'ink') return true;
    if (config.tone === 'paper') return false;
    return hostDark;
  }

  function retireStandaloneBloom() {
    try {
      if (window.__agyBloomRuntime && window.__agyBloomRuntime.hash !== 'superseded-by-agy-beautify') {
        if (typeof window.__agyBloomRuntime.dispose === 'function') window.__agyBloomRuntime.dispose();
      }
      const legacy = document.getElementById('agy-bloom');
      if (legacy && legacy !== host) legacy.remove();
      // Occupy __agyBloomRuntime with MAX_SAFE_INTEGER owner so standalone agy-bloom's 1.5s poller returns 'superseded'
      if (window.__agyBloomRuntime?.hash !== 'superseded-by-agy-beautify') {
        window.__agyBloomRuntime = {
          owner: Number.MAX_SAFE_INTEGER,
          hash: 'superseded-by-agy-beautify',
          sync() {},
          dispose() {},
        };
      }
    } catch {}
  }

  function loadSprites() {
    if (spritesReady) return Promise.resolve();
    const entries = Object.entries(ASSETS);
    if (!entries.length) {
      spritesReady = true;
      return Promise.resolve();
    }
    return Promise.all(
      entries.map(([key, src]) => new Promise(resolve => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { sprites[key] = img; resolve(); };
        img.onerror = () => resolve();
        img.src = src;
      })),
    ).then(() => { spritesReady = true; });
  }

  function getZone() {
    if (!boxRect) return { left: 0, right: viewW || 800, top: 0, bottom: (viewH || 600) * 0.7 };
    return { left: fallLeft, right: fallRight, top: fallStart, bottom: fallEnd };
  }

  function getFlightYBounds(size) {
    const z = getZone();
    const margin = size * 0.6;
    const top = z.top + 4 + margin;
    const bottom = Math.max(top, z.bottom - 14 - margin);
    return { top, bottom };
  }

  function getBranchPerchPoint() {
    const branchEl = shadow?.querySelector('.song-branch');
    if (branchEl && config.showDecorations) {
      const r = branchEl.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        const spots = [
          { x: r.left + r.width * 0.90, y: r.top + r.height * 0.08 },
          { x: r.left + r.width * 0.915, y: r.top + r.height * 0.095 },
        ];
        return spots[Math.floor(Math.random() * spots.length)];
      }
    }
    const z = getZone();
    return { x: z.left + 72, y: z.bottom - 36 };
  }

  function scaledCount(base, min = 1, max = 32) {
    return clamp(Math.round(base * config.density), min, max);
  }

  function createPetal(initial = false, forcedX = null, forcedY = null) {
    const z = getZone();
    const keys = ['petal1', 'petal2', 'petal3'];
    const size = rand(12, 18);
    const minY = z.top + size * 0.5;
    const maxY = Math.max(minY, z.bottom - 12);
    return {
      spriteKey: keys[Math.floor(Math.random() * keys.length)],
      x: forcedX !== null ? forcedX : rand(z.left + 16, z.right - 16),
      y: forcedY !== null ? forcedY : (initial ? rand(minY, maxY) : rand(minY, Math.min(maxY, minY + 10))),
      size,
      vy: rand(13, 24),
      vx: rand(-9, 6),
      swayAmp: rand(10, 24),
      swayFreq: rand(0.7, 1.3),
      phase: rand(0, Math.PI * 2),
      rot: rand(-Math.PI, Math.PI),
      rotSpeed: rand(-0.65, 0.65),
      opacity: rand(0.68, 0.92),
    };
  }

  function createBird(initial = false) {
    const z = getZone();
    const dir = Math.random() < 0.5 ? 1 : -1;
    const size = rand(29, 36);
    const flightY = getFlightYBounds(size);
    const startX = initial
      ? rand(z.left + 40, z.right - 40)
      : (dir === 1 ? z.left - 64 : z.right + 64);
    const baseY = rand(flightY.top, flightY.bottom);
    return {
      dir,
      x: startX,
      y: baseY,
      baseY,
      vx: dir * rand(54, 76),
      vy: rand(-8, 8),
      cruiseSpeed: rand(56, 78),
      size,
      mode: Math.random() < 0.5 ? 'flap' : 'glide',
      modeTimer: rand(0.55, 1.15),
      wingPhase: rand(0, Math.PI * 2),
      wingBlend: 0.5,
      pitch: 0,
      opacity: 0,
    };
  }

  function createButterfly(initial = false, variant = 'white') {
    const z = getZone();
    const dir = Math.random() < 0.5 ? 1 : -1;
    const size = rand(24, 30);
    const flightY = getFlightYBounds(size);
    const x = initial ? rand(z.left + 50, z.right - 50) : (dir === 1 ? z.left - 24 : z.right + 24);
    const y = rand(flightY.top, flightY.bottom);
    const heading = dir === 1 ? rand(-0.45, 0.45) : Math.PI + rand(-0.45, 0.45);
    return {
      variant,
      x,
      y,
      heading,
      turnVel: 0,
      speed: rand(22, 34),
      targetSpeed: rand(22, 34),
      size,
      flapPhase: rand(0, Math.PI * 2),
      flapSpeed: rand(7.5, 10.2),
      wanderPhase: rand(0, Math.PI * 2),
      state: 'fly',
      stateTimer: rand(4.0, 8.5),
      perchTarget: null,
      perchBlend: 0,
      opacity: initial ? 0.94 : 0,
    };
  }

  function createFirefly(initial = false, fx = null, fy = null) {
    const z = getZone();
    const warm = Math.random() < 0.35;
    return {
      x: fx !== null ? fx : rand(z.left + 20, z.right - 20),
      y: fy !== null ? fy : (initial ? rand(z.top + 12, z.bottom - 10) : rand(z.bottom - 24, z.bottom - 4)),
      vx: rand(-14, 14),
      vy: rand(-12, -3),
      phase: rand(0, Math.PI * 2),
      pulseFreq: rand(1.4, 2.9),
      driftFreq: rand(0.6, 1.4),
      radius: rand(2.1, 3.8),
      glow: rand(11, 20),
      hue: warm ? '255, 224, 138' : '158, 245, 198',
      trail: [],
      life: initial ? rand(6, 14) : rand(7, 13),
      age: initial ? rand(0, 4) : 0,
    };
  }

  function createStar(initial = false) {
    const z = getZone();
    return {
      x: rand(z.left + 14, z.right - 14),
      y: rand(z.top + 6, Math.max(z.top + 14, z.bottom - 24)),
      r: rand(0.9, 2.0),
      phase: rand(0, Math.PI * 2),
      freq: rand(1.2, 2.8),
      alpha: initial ? rand(0.25, 0.72) : rand(0.3, 0.75),
    };
  }

  function createSnowflake(initial = false) {
    const z = getZone();
    const depth = Math.random(); // 0=far bokeh, 1=near crystal
    const minY = z.top - 4;
    const maxY = Math.max(minY + 10, z.bottom - 6);
    return {
      x: rand(z.left + 8, z.right - 8),
      y: initial ? rand(minY, maxY) : rand(minY, minY + 12),
      depth,
      size: 2.2 + depth * 5.2,
      vy: 12 + depth * 20,
      vx: rand(-12, -3),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(8, 22),
      swayFreq: rand(0.7, 1.5),
      rot: rand(0, Math.PI * 2),
      rotSpeed: rand(-0.9, 0.9),
      alpha: 0.35 + depth * 0.55,
    };
  }

  function createPlumPetal(initial = false, fx = null, fy = null) {
    const z = getZone();
    const minY = z.top + 4;
    const maxY = Math.max(minY + 10, z.bottom - 10);
    const shades = ['#d94a5b', '#e66e7e', '#bf3345', '#f08b98'];
    return {
      x: fx !== null ? fx : rand(z.left + 16, z.right - 16),
      y: fy !== null ? fy : (initial ? rand(minY, maxY) : rand(minY, minY + 12)),
      size: rand(5.2, 8.8),
      vy: rand(15, 26),
      vx: rand(-14, 5),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(12, 26),
      swayFreq: rand(0.9, 1.6),
      rot: rand(0, Math.PI * 2),
      rotSpeed: rand(-1.2, 1.2),
      color: shades[Math.floor(Math.random() * shades.length)],
      alpha: rand(0.72, 0.94),
    };
  }

  function createRaindrop(initial = false) {
    const z = getZone();
    const minY = z.top - 10;
    const maxY = Math.max(minY + 12, z.bottom);
    return {
      x: rand(z.left + 10, z.right + 28),
      y: initial ? rand(minY, maxY) : rand(minY - 12, minY + 8),
      len: rand(14, 26),
      speed: rand(145, 225),
      slant: -0.22,
      alpha: rand(0.22, 0.52),
    };
  }

  function createRipple(x, y, maxR = rand(14, 28), alpha = 0.62) {
    if (ripples.length >= 22) ripples.shift();
    ripples.push({ x, y, r: 2, maxR, speed: rand(22, 34), alpha });
  }

  function createBambooLeaf(initial = false, fx = null, fy = null) {
    const z = getZone();
    const minY = z.top + 2;
    const maxY = Math.max(minY + 10, z.bottom - 10);
    const shades = ['#4fa67c', '#6cc296', '#3d8764', '#86d1a8'];
    return {
      x: fx !== null ? fx : rand(z.left + 14, z.right - 14),
      y: fy !== null ? fy : (initial ? rand(minY, maxY) : rand(minY, minY + 10)),
      len: rand(14, 22),
      wid: rand(3.6, 5.4),
      vy: rand(14, 24),
      vx: rand(-16, -4),
      phase: rand(0, Math.PI * 2),
      swayFreq: rand(1.1, 1.9),
      rot: rand(-0.9, 0.9),
      rotSpeed: rand(-0.95, 0.95),
      color: shades[Math.floor(Math.random() * shades.length)],
      alpha: rand(0.68, 0.92),
    };
  }

  function createLantern(initial = false, fx = null, fy = null, mini = false) {
    const z = getZone();
    const minY = z.top + 12;
    const maxY = Math.max(minY + 16, z.bottom - 8);
    const scale = mini ? rand(0.55, 0.72) : rand(0.76, 1.15);
    return {
      x: fx !== null ? fx : rand(z.left + 28, z.right - 28),
      y: fy !== null ? fy : (initial ? rand(minY, maxY) : z.bottom + rand(4, 18)),
      scale,
      vy: -(mini ? rand(18, 28) : rand(10, 17)),
      vx: rand(-4.5, 4.5),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(5, 13),
      swayFreq: rand(0.45, 0.9),
      flickerPhase: rand(0, Math.PI * 2),
      opacity: initial ? rand(0.75, 0.95) : 0,
      mini,
    };
  }

  function createEmber(initial = false, fx = null, fy = null) {
    const z = getZone();
    return {
      x: fx !== null ? fx : rand(z.left + 16, z.right - 16),
      y: fy !== null ? fy : (initial ? rand(z.top + 8, z.bottom - 4) : z.bottom - rand(2, 10)),
      vx: rand(-8, 8),
      vy: -rand(12, 26),
      r: rand(1.1, 2.3),
      phase: rand(0, Math.PI * 2),
      life: rand(2.4, 5.2),
      age: initial ? rand(0, 2) : 0,
      color: Math.random() < 0.45 ? '255, 224, 148' : '248, 166, 92',
    };
  }

  function populate() {
    petals.length = 0;
    birds.length = 0;
    butterflies.length = 0;
    fireflies.length = 0;
    stars.length = 0;
    snowflakes.length = 0;
    plumPetals.length = 0;
    raindrops.length = 0;
    ripples.length = 0;
    bambooLeaves.length = 0;
    lanterns.length = 0;
    embers.length = 0;

    const scene = config.scene;
    if (scene === 'classic') {
      const pCount = scaledCount(7, 3, 14);
      for (let i = 0; i < pCount; i++) petals.push(createPetal(true));
      birds.push(createBird(true));
      if (config.density >= 0.75) {
        const secondBird = createBird(false);
        secondBird.dir = -birds[0].dir;
        secondBird.x = secondBird.dir === 1 ? getZone().left - 180 : getZone().right + 180;
        birds.push(secondBird);
      }
      butterflies.push(createButterfly(true, 'white'));
      const yellowBf = createButterfly(true, 'yellow');
      yellowBf.stateTimer = rand(6, 11);
      butterflies.push(yellowBf);
      const sCount = scaledCount(6, 3, 12);
      for (let i = 0; i < sCount; i++) stars.push(createStar(true));
    } else if (scene === 'firefly') {
      const fCount = scaledCount(12, 5, 22);
      for (let i = 0; i < fCount; i++) fireflies.push(createFirefly(true));
      const sCount = scaledCount(10, 4, 18);
      for (let i = 0; i < sCount; i++) stars.push(createStar(true));
      birds.push(createBird(true));
    } else if (scene === 'snowplum') {
      const snCount = scaledCount(18, 8, 30);
      for (let i = 0; i < snCount; i++) snowflakes.push(createSnowflake(true));
      const plCount = scaledCount(7, 3, 14);
      for (let i = 0; i < plCount; i++) plumPetals.push(createPlumPetal(true));
      const pCount = scaledCount(3, 1, 6);
      for (let i = 0; i < pCount; i++) petals.push(createPetal(true));
    } else if (scene === 'bamboorain') {
      const rCount = scaledCount(16, 7, 28);
      for (let i = 0; i < rCount; i++) raindrops.push(createRaindrop(true));
      const bCount = scaledCount(8, 3, 15);
      for (let i = 0; i < bCount; i++) bambooLeaves.push(createBambooLeaf(true));
    } else if (scene === 'lantern') {
      const lCount = scaledCount(5, 2, 9);
      for (let i = 0; i < lCount; i++) lanterns.push(createLantern(true));
      const eCount = scaledCount(10, 4, 18);
      for (let i = 0; i < eCount; i++) embers.push(createEmber(true));
      const pCount = scaledCount(6, 2, 11);
      for (let i = 0; i < pCount; i++) plumPetals.push(createPlumPetal(true));
    } else if (scene === 'bronze') {
      const eCount = scaledCount(15, 6, 24);
      for (let i = 0; i < eCount; i++) embers.push(createEmber(true));
      const fCount = scaledCount(6, 3, 10);
      for (let i = 0; i < fCount; i++) fireflies.push(createFirefly(true));
      const sCount = scaledCount(8, 4, 14);
      for (let i = 0; i < sCount; i++) stars.push(createStar(true));
    } else if (scene === 'chuphoenix') {
      const pCount = scaledCount(10, 4, 18);
      for (let i = 0; i < pCount; i++) plumPetals.push(createPlumPetal(true));
      const eCount = scaledCount(12, 5, 20);
      for (let i = 0; i < eCount; i++) embers.push(createEmber(true));
      const sCount = scaledCount(8, 4, 14);
      for (let i = 0; i < sCount; i++) stars.push(createStar(true));
    } else if (scene === 'dunhuang') {
      const eCount = scaledCount(16, 7, 26);
      for (let i = 0; i < eCount; i++) embers.push(createEmber(true));
      const pCount = scaledCount(7, 3, 13);
      for (let i = 0; i < pCount; i++) plumPetals.push(createPlumPetal(true));
      const sCount = scaledCount(8, 4, 14);
      for (let i = 0; i < sCount; i++) stars.push(createStar(true));
    } else if (scene === 'qinghua') {
      const pCount = scaledCount(10, 4, 18);
      for (let i = 0; i < pCount; i++) plumPetals.push(createPlumPetal(true));
      const rCount = scaledCount(7, 3, 12);
      for (let i = 0; i < rCount; i++) raindrops.push(createRaindrop(true));
      const sCount = scaledCount(6, 3, 10);
      for (let i = 0; i < sCount; i++) stars.push(createStar(true));
    } else if (scene === 'palacesnow') {
      const snCount = scaledCount(20, 9, 32);
      for (let i = 0; i < snCount; i++) snowflakes.push(createSnowflake(true));
      const eCount = scaledCount(8, 3, 14);
      for (let i = 0; i < eCount; i++) embers.push(createEmber(true));
      const lCount = scaledCount(3, 1, 5);
      for (let i = 0; i < lCount; i++) lanterns.push(createLantern(true));
    }
  }

  function applyCursorWind(p, strength = 1.0) {
    if (!config.cursorFx) return;
    if (performance.now() - pointerActiveAt > 350) return;
    const dx = p.x - pointerX;
    const dy = p.y - pointerY;
    const distSq = dx * dx + dy * dy;
    const radius = 88;
    if (distSq > radius * radius || distSq < 1) return;
    const dist = Math.sqrt(distSq);
    const falloff = (1 - dist / radius) * strength;
    p.x += clamp(pointerVx * 0.014, -2.6, 2.6) * falloff + (dx / dist) * 0.65 * falloff;
    p.y += clamp(pointerVy * 0.012, -2.0, 2.0) * falloff + (dy / dist) * 0.35 * falloff;
  }

  function spawnTypingBurst(explicitX = null) {
    if (!config.enabled || !boxRect) return;
    const z = getZone();
    const x = explicitX !== null
      ? clamp(explicitX, z.left + 24, z.right - 24)
      : rand(z.left + 44, Math.max(z.left + 48, z.right - 44));
    const y = z.bottom - 2;
    const scene = config.scene;
    typingBurstCount++;

    const pushBurst = item => {
      if (burstItems.length >= 36) burstItems.shift();
      burstItems.push(item);
    };

    if (scene === 'classic') {
      for (let i = 0; i < 2; i++) {
        pushBurst({
          kind: 'petal',
          spriteKey: ['petal1', 'petal2', 'petal3'][Math.floor(Math.random() * 3)],
          x: x + rand(-14, 14),
          y: y - rand(2, 10),
          vx: rand(-26, 26),
          vy: -rand(26, 52),
          gravity: 22,
          size: rand(11, 15),
          rot: rand(-Math.PI, Math.PI),
          rotSpeed: rand(-2.4, 2.4),
          age: 0,
          life: rand(1.4, 2.2),
        });
      }
      for (let i = 0; i < 3; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-10, 10),
          y,
          vx: rand(-22, 22),
          vy: -rand(22, 46),
          r: rand(1.2, 2.4),
          color: isInkTone() ? '176, 232, 206' : '92, 158, 134',
          age: 0,
          life: rand(0.9, 1.5),
        });
      }
    } else if (scene === 'firefly') {
      for (let i = 0; i < 2; i++) {
        pushBurst({
          kind: 'firefly',
          x: x + rand(-12, 12),
          y: y - 4,
          vx: rand(-22, 22),
          vy: -rand(24, 48),
          r: rand(2.2, 3.6),
          glow: rand(12, 18),
          color: i === 0 ? '158, 245, 198' : '255, 224, 142',
          phase: rand(0, Math.PI * 2),
          age: 0,
          life: rand(1.6, 2.5),
        });
      }
    } else if (scene === 'snowplum') {
      pushBurst({
        kind: 'plum',
        x,
        y: y - 4,
        vx: rand(-24, 24),
        vy: -rand(30, 52),
        gravity: 24,
        size: rand(6, 8.5),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-2.6, 2.6),
        color: '#e0586a',
        age: 0,
        life: rand(1.5, 2.3),
      });
      for (let i = 0; i < 3; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-14, 14),
          y,
          vx: rand(-24, 24),
          vy: -rand(18, 42),
          r: rand(1.4, 2.6),
          color: isInkTone() ? '220, 236, 255' : '124, 152, 188',
          age: 0,
          life: rand(1.0, 1.6),
        });
      }
    } else if (scene === 'bamboorain') {
      createRipple(x, boxRect.top - 2, rand(20, 34), 0.78);
      pushBurst({
        kind: 'bamboo',
        x: x + rand(-10, 10),
        y: y - 6,
        vx: rand(-26, 18),
        vy: -rand(28, 46),
        gravity: 20,
        len: rand(13, 18),
        wid: rand(3.4, 4.6),
        rot: rand(-1, 1),
        rotSpeed: rand(-2.4, 2.4),
        color: '#5fb88a',
        age: 0,
        life: rand(1.4, 2.2),
      });
    } else if (scene === 'lantern') {
      for (let i = 0; i < 4; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-14, 14),
          y,
          vx: rand(-18, 18),
          vy: -rand(28, 56),
          r: rand(1.3, 2.6),
          color: i % 2 === 0 ? '255, 226, 146' : '250, 162, 86',
          age: 0,
          life: rand(1.1, 1.8),
        });
      }
      if (typingBurstCount % 4 === 0 && lanterns.length < 11) {
        lanterns.push(createLantern(false, x, y + 4, true));
      }
    } else if (scene === 'bronze') {
      for (let i = 0; i < 4; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-15, 15),
          y,
          vx: rand(-18, 18),
          vy: -rand(24, 52),
          r: rand(1.4, 2.6),
          color: i % 2 === 0 ? '214, 174, 96' : '94, 178, 156',
          age: 0,
          life: rand(1.2, 1.9),
        });
      }
    } else if (scene === 'chuphoenix') {
      for (let i = 0; i < 3; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-16, 16),
          y,
          vx: rand(-22, 22),
          vy: -rand(26, 54),
          r: rand(1.5, 2.7),
          color: i % 2 === 0 ? '224, 92, 76' : '236, 186, 98',
          age: 0,
          life: rand(1.2, 1.9),
        });
      }
      pushBurst({
        kind: 'plum',
        x,
        y: y - 4,
        vx: rand(-22, 22),
        vy: -rand(28, 52),
        gravity: 20,
        size: rand(5.5, 8.2),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-2.4, 2.4),
        color: isInkTone() ? '#e67262' : '#b83c34',
        age: 0,
        life: rand(1.4, 2.2),
      });
    } else if (scene === 'dunhuang') {
      for (let i = 0; i < 4; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-16, 16),
          y,
          vx: rand(-22, 22),
          vy: -rand(26, 54),
          r: rand(1.4, 2.7),
          color: i % 2 === 0 ? '242, 198, 108' : '216, 98, 72',
          age: 0,
          life: rand(1.2, 1.9),
        });
      }
    } else if (scene === 'qinghua') {
      createRipple(x, boxRect.top - 2, rand(18, 32), 0.72);
      pushBurst({
        kind: 'plum',
        x,
        y: y - 4,
        vx: rand(-20, 20),
        vy: -rand(26, 48),
        gravity: 22,
        size: rand(5.5, 8.0),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-2.2, 2.2),
        color: isInkTone() ? '#7fb4e8' : '#2a5ca0',
        age: 0,
        life: rand(1.4, 2.2),
      });
    } else if (scene === 'palacesnow') {
      for (let i = 0; i < 4; i++) {
        pushBurst({
          kind: 'spark',
          x: x + rand(-14, 14),
          y,
          vx: rand(-20, 20),
          vy: -rand(20, 46),
          r: rand(1.4, 2.5),
          color: i % 2 === 0 ? '245, 202, 118' : '226, 234, 248',
          age: 0,
          life: rand(1.1, 1.8),
        });
      }
    }
  }

  function getMistPalette() {
    const ink = isInkTone();
    const scene = config.scene;
    if (scene === 'firefly') {
      return ink
        ? [
          { amp: 6.5, freq: 2.0, speed: 0.36, phase: 0.0, width: 12, breathFreq: 0.44, breathPhase: 0.0, color: '72, 148, 162', maxAlpha: 0.32, yOff: -4 },
          { amp: 9.0, freq: 1.4, speed: -0.26, phase: 2.0, width: 16, breathFreq: 0.34, breathPhase: 1.6, color: '48, 108, 136', maxAlpha: 0.28, yOff: -9 },
          { amp: 4.5, freq: 2.9, speed: 0.48, phase: 4.1, width: 8, breathFreq: 0.56, breathPhase: 3.1, color: '132, 224, 188', maxAlpha: 0.22, yOff: -2 },
        ]
        : [
          { amp: 6.0, freq: 2.0, speed: 0.36, phase: 0.0, width: 11, breathFreq: 0.44, breathPhase: 0.0, color: '66, 122, 136', maxAlpha: 0.24, yOff: -4 },
          { amp: 8.5, freq: 1.4, speed: -0.26, phase: 2.0, width: 14, breathFreq: 0.34, breathPhase: 1.6, color: '86, 146, 138', maxAlpha: 0.20, yOff: -8 },
        ];
    }
    if (scene === 'snowplum') {
      return ink
        ? [
          { amp: 6.0, freq: 1.9, speed: 0.34, phase: 0.3, width: 12, breathFreq: 0.40, breathPhase: 0.2, color: '174, 202, 232', maxAlpha: 0.30, yOff: -4 },
          { amp: 8.5, freq: 1.3, speed: -0.28, phase: 2.3, width: 15, breathFreq: 0.32, breathPhase: 1.9, color: '132, 164, 202', maxAlpha: 0.24, yOff: -9 },
          { amp: 4.0, freq: 2.8, speed: 0.50, phase: 4.0, width: 7, breathFreq: 0.54, breathPhase: 3.3, color: '222, 152, 168', maxAlpha: 0.20, yOff: -2 },
        ]
        : [
          { amp: 5.5, freq: 1.9, speed: 0.34, phase: 0.3, width: 11, breathFreq: 0.40, breathPhase: 0.2, color: '116, 142, 174', maxAlpha: 0.22, yOff: -4 },
          { amp: 4.5, freq: 2.6, speed: -0.32, phase: 2.1, width: 8, breathFreq: 0.48, breathPhase: 2.2, color: '196, 102, 120', maxAlpha: 0.18, yOff: -7 },
        ];
    }
    if (scene === 'bamboorain') {
      return ink
        ? [
          { amp: 7.0, freq: 2.2, speed: 0.48, phase: 0.1, width: 12, breathFreq: 0.50, breathPhase: 0.0, color: '96, 168, 148', maxAlpha: 0.32, yOff: -4 },
          { amp: 9.5, freq: 1.5, speed: -0.35, phase: 1.9, width: 16, breathFreq: 0.38, breathPhase: 1.5, color: '70, 134, 124', maxAlpha: 0.26, yOff: -9 },
          { amp: 4.8, freq: 3.2, speed: 0.62, phase: 3.9, width: 7, breathFreq: 0.62, breathPhase: 3.0, color: '148, 206, 184', maxAlpha: 0.22, yOff: -2 },
        ]
        : [
          { amp: 6.5, freq: 2.2, speed: 0.48, phase: 0.1, width: 11, breathFreq: 0.50, breathPhase: 0.0, color: '64, 122, 106', maxAlpha: 0.24, yOff: -4 },
          { amp: 8.5, freq: 1.5, speed: -0.35, phase: 1.9, width: 14, breathFreq: 0.38, breathPhase: 1.5, color: '86, 142, 128', maxAlpha: 0.18, yOff: -8 },
        ];
    }
    if (scene === 'lantern') {
      return ink
        ? [
          { amp: 6.2, freq: 1.9, speed: 0.38, phase: 0.2, width: 12, breathFreq: 0.45, breathPhase: 0.0, color: '236, 174, 96', maxAlpha: 0.30, yOff: -4 },
          { amp: 8.8, freq: 1.4, speed: -0.28, phase: 2.2, width: 15, breathFreq: 0.35, breathPhase: 1.8, color: '202, 118, 72', maxAlpha: 0.24, yOff: -9 },
          { amp: 4.2, freq: 2.9, speed: 0.52, phase: 4.3, width: 7, breathFreq: 0.58, breathPhase: 3.2, color: '252, 214, 146', maxAlpha: 0.22, yOff: -2 },
        ]
        : [
          { amp: 5.8, freq: 1.9, speed: 0.38, phase: 0.2, width: 11, breathFreq: 0.45, breathPhase: 0.0, color: '198, 128, 56', maxAlpha: 0.22, yOff: -4 },
          { amp: 7.5, freq: 1.4, speed: -0.28, phase: 2.2, width: 13, breathFreq: 0.35, breathPhase: 1.8, color: '184, 94, 58', maxAlpha: 0.16, yOff: -8 },
        ];
    }
    if (scene === 'bronze') {
      return ink
        ? [
          { amp: 6.2, freq: 1.9, speed: 0.30, phase: 0.0, width: 12, breathFreq: 0.38, breathPhase: 0.0, color: '82, 158, 140', maxAlpha: 0.30, yOff: -5 },
          { amp: 8.6, freq: 1.3, speed: -0.22, phase: 2.1, width: 14, breathFreq: 0.32, breathPhase: 1.6, color: '206, 166, 92', maxAlpha: 0.26, yOff: -10 },
        ]
        : [
          { amp: 5.8, freq: 1.9, speed: 0.30, phase: 0.0, width: 10, breathFreq: 0.38, breathPhase: 0.0, color: '52, 118, 102', maxAlpha: 0.22, yOff: -5 },
          { amp: 7.8, freq: 1.3, speed: -0.22, phase: 2.1, width: 12, breathFreq: 0.32, breathPhase: 1.6, color: '164, 122, 54', maxAlpha: 0.18, yOff: -9 },
        ];
    }
    if (scene === 'chuphoenix') {
      return ink
        ? [
          { amp: 7.4, freq: 1.7, speed: 0.40, phase: 0.2, width: 11, breathFreq: 0.46, breathPhase: 0.3, color: '220, 88, 76', maxAlpha: 0.32, yOff: -6 },
          { amp: 9.2, freq: 1.3, speed: -0.30, phase: 2.0, width: 13, breathFreq: 0.34, breathPhase: 1.8, color: '226, 178, 92', maxAlpha: 0.24, yOff: -12 },
        ]
        : [
          { amp: 6.8, freq: 1.7, speed: 0.40, phase: 0.2, width: 10, breathFreq: 0.46, breathPhase: 0.3, color: '182, 62, 58', maxAlpha: 0.22, yOff: -6 },
          { amp: 8.2, freq: 1.3, speed: -0.30, phase: 2.0, width: 12, breathFreq: 0.34, breathPhase: 1.8, color: '112, 82, 148', maxAlpha: 0.18, yOff: -10 },
        ];
    }
    if (scene === 'dunhuang') {
      return ink
        ? [
          { amp: 7.5, freq: 1.7, speed: 0.42, phase: 0.0, width: 11, breathFreq: 0.46, breathPhase: 0.2, color: '234, 184, 94', maxAlpha: 0.34, yOff: -6 },
          { amp: 9.5, freq: 1.3, speed: -0.32, phase: 1.9, width: 13, breathFreq: 0.36, breathPhase: 1.6, color: '216, 94, 72', maxAlpha: 0.26, yOff: -12 },
          { amp: 5.2, freq: 2.4, speed: 0.54, phase: 3.7, width: 7, breathFreq: 0.52, breathPhase: 2.8, color: '86, 178, 170', maxAlpha: 0.24, yOff: -3 },
        ]
        : [
          { amp: 7.0, freq: 1.7, speed: 0.42, phase: 0.0, width: 10, breathFreq: 0.46, breathPhase: 0.2, color: '196, 118, 54', maxAlpha: 0.24, yOff: -6 },
          { amp: 8.5, freq: 1.3, speed: -0.32, phase: 1.9, width: 12, breathFreq: 0.36, breathPhase: 1.6, color: '52, 126, 122', maxAlpha: 0.20, yOff: -11 },
        ];
    }
    if (scene === 'qinghua') {
      return ink
        ? [
          { amp: 5.8, freq: 2.0, speed: 0.34, phase: 0.2, width: 11, breathFreq: 0.42, breathPhase: 0.0, color: '108, 166, 228', maxAlpha: 0.30, yOff: -4 },
          { amp: 8.2, freq: 1.4, speed: -0.26, phase: 2.1, width: 14, breathFreq: 0.32, breathPhase: 1.7, color: '72, 118, 188', maxAlpha: 0.24, yOff: -9 },
        ]
        : [
          { amp: 5.4, freq: 2.0, speed: 0.34, phase: 0.2, width: 10, breathFreq: 0.42, breathPhase: 0.0, color: '42, 92, 160', maxAlpha: 0.22, yOff: -4 },
          { amp: 7.6, freq: 1.4, speed: -0.26, phase: 2.1, width: 12, breathFreq: 0.32, breathPhase: 1.7, color: '84, 134, 198', maxAlpha: 0.16, yOff: -8 },
        ];
    }
    if (scene === 'palacesnow') {
      return ink
        ? [
          { amp: 6.0, freq: 1.8, speed: 0.32, phase: 0.1, width: 12, breathFreq: 0.40, breathPhase: 0.0, color: '216, 94, 82', maxAlpha: 0.28, yOff: -4 },
          { amp: 8.5, freq: 1.3, speed: -0.24, phase: 2.3, width: 15, breathFreq: 0.32, breathPhase: 1.8, color: '226, 182, 98', maxAlpha: 0.24, yOff: -9 },
        ]
        : [
          { amp: 5.5, freq: 1.8, speed: 0.32, phase: 0.1, width: 11, breathFreq: 0.40, breathPhase: 0.0, color: '176, 68, 76', maxAlpha: 0.20, yOff: -4 },
          { amp: 7.5, freq: 1.3, speed: -0.24, phase: 2.3, width: 13, breathFreq: 0.32, breathPhase: 1.8, color: '198, 148, 66', maxAlpha: 0.16, yOff: -8 },
        ];
    }
    return ink
      ? [
        { amp: 6.5, freq: 2.1, speed: 0.42, phase: 0.0, width: 11, breathFreq: 0.48, breathPhase: 0.0, color: '132, 186, 166', maxAlpha: 0.32, yOff: -4 },
        { amp: 9.0, freq: 1.5, speed: -0.31, phase: 2.1, width: 15, breathFreq: 0.36, breathPhase: 1.7, color: '110, 168, 152', maxAlpha: 0.24, yOff: -8 },
        { amp: 4.5, freq: 3.1, speed: 0.56, phase: 4.2, width: 7, breathFreq: 0.62, breathPhase: 3.4, color: '164, 210, 190', maxAlpha: 0.22, yOff: -2 },
      ]
      : [
        { amp: 6.0, freq: 2.1, speed: 0.42, phase: 0.0, width: 10, breathFreq: 0.48, breathPhase: 0.0, color: '76, 138, 118', maxAlpha: 0.24, yOff: -4 },
        { amp: 8.2, freq: 1.5, speed: -0.31, phase: 2.1, width: 13, breathFreq: 0.36, breathPhase: 1.7, color: '98, 152, 136', maxAlpha: 0.18, yOff: -8 },
      ];
  }

  function drawMist() {
    if (!boxRect) return;
    const left = boxRect.left + 14;
    const right = boxRect.right - 14;
    const span = right - left;
    if (span < 60) return;
    const baseY = boxRect.top - 1;
    const layers = getMistPalette();

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const L of layers) {
      const breath = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(elapsed * L.breathFreq + L.breathPhase));
      const alpha = L.maxAlpha * breath;
      if (alpha < 0.02) continue;

      ctx.beginPath();
      const steps = 38;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = left + u * span;
        const env = Math.sin(u * Math.PI);
        const wave =
          Math.sin(u * Math.PI * 2 * L.freq + elapsed * L.speed + L.phase) * L.amp +
          Math.cos(u * Math.PI * 2 * (L.freq * 0.55) - elapsed * L.speed * 0.7 + L.phase) * (L.amp * 0.45);
        const y = baseY + L.yOff + wave * env;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Soft 2-pass feathered stroke (zero ctx.filter blur overhead!)
      const outerGrad = ctx.createLinearGradient(left, baseY, right, baseY);
      outerGrad.addColorStop(0.0, `rgba(${L.color}, 0)`);
      outerGrad.addColorStop(0.16, `rgba(${L.color}, ${(alpha * 0.34).toFixed(3)})`);
      outerGrad.addColorStop(0.5, `rgba(${L.color}, ${(alpha * 0.42).toFixed(3)})`);
      outerGrad.addColorStop(0.84, `rgba(${L.color}, ${(alpha * 0.32).toFixed(3)})`);
      outerGrad.addColorStop(1.0, `rgba(${L.color}, 0)`);
      ctx.strokeStyle = outerGrad;
      ctx.lineWidth = L.width * 1.85;
      ctx.stroke();

      const coreGrad = ctx.createLinearGradient(left, baseY, right, baseY);
      coreGrad.addColorStop(0.0, `rgba(${L.color}, 0)`);
      coreGrad.addColorStop(0.14, `rgba(${L.color}, ${(alpha * 0.78).toFixed(3)})`);
      coreGrad.addColorStop(0.48, `rgba(${L.color}, ${(alpha * 0.92).toFixed(3)})`);
      coreGrad.addColorStop(0.84, `rgba(${L.color}, ${(alpha * 0.72).toFixed(3)})`);
      coreGrad.addColorStop(1.0, `rgba(${L.color}, 0)`);
      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = L.width * 0.85;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackdropGlow() {
    if (!boxRect) return;
    const ink = isInkTone();
    const scene = config.scene;
    const pavX = boxRect.right - 46;
    const pavY = boxRect.top - 30;

    ctx.save();
    if (scene === 'firefly') {
      // Serene Song moon behind right sky
      const moonX = boxRect.right - 92;
      const moonY = Math.max(24, boxRect.top - 78);
      const haloR = 46;
      const g = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, haloR);
      g.addColorStop(0, ink ? 'rgba(232, 245, 238, 0.34)' : 'rgba(130, 168, 178, 0.24)');
      g.addColorStop(0.38, ink ? 'rgba(154, 214, 196, 0.16)' : 'rgba(120, 160, 170, 0.10)');
      g.addColorStop(1, 'rgba(154, 214, 196, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(moonX, moonY, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ink ? 'rgba(244, 250, 244, 0.78)' : 'rgba(104, 140, 152, 0.42)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 10.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle warm lantern flicker inside pavilion eaves for dark/night or lantern scenes
    if (config.showDecorations && (scene === 'firefly' || scene === 'lantern' || scene === 'bronze' || scene === 'chuphoenix' || scene === 'dunhuang' || scene === 'palacesnow' || (scene === 'classic' && ink))) {
      const flicker = 0.78 + 0.22 * Math.sin(elapsed * 4.3) * Math.cos(elapsed * 2.1);
      const r = (scene === 'lantern' || scene === 'palacesnow') ? 30 : 24;
      const lg = ctx.createRadialGradient(pavX, pavY + 8, 1, pavX, pavY + 8, r);
      const peak = (scene === 'lantern' || scene === 'palacesnow') ? 0.42 : (scene === 'firefly' || scene === 'dunhuang' ? 0.36 : 0.22);
      lg.addColorStop(0, `rgba(255, 214, 134, ${(peak * flicker).toFixed(3)})`);
      lg.addColorStop(0.5, `rgba(245, 164, 78, ${(peak * 0.45 * flicker).toFixed(3)})`);
      lg.addColorStop(1, 'rgba(245, 164, 78, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(pavX, pavY + 8, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStars() {
    const ink = isInkTone();
    ctx.save();
    for (const s of stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * s.freq + s.phase));
      const a = s.alpha * tw * (ink ? 0.85 : 0.45);
      ctx.fillStyle = config.scene === 'firefly'
        ? `rgba(218, 248, 232, ${a.toFixed(3)})`
        : `rgba(248, 232, 188, ${(a * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPetals(dt) {
    const z = getZone();
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.phase += dt * p.swayFreq;
      p.y += p.vy * dt;
      p.x += (p.vx + Math.cos(p.phase) * p.swayAmp * 0.45) * dt;
      p.rot += p.rotSpeed * dt;
      applyCursorWind(p, 1.0);

      if (p.y > z.bottom || p.x < z.left - 36 || p.x > z.right + 36) {
        petals[i] = createPetal(false);
        continue;
      }

      const img = sprites[p.spriteKey];
      if (!img) continue;
      const fadeTop = clamp((p.y - (z.top - 20)) / 32, 0, 1);
      const fadeBot = clamp((z.bottom + 4 - p.y) / 28, 0, 1);
      const alpha = p.opacity * fadeTop * fadeBot;
      if (alpha <= 0.01) continue;

      const ratio = img.height / img.width;
      const w = p.size;
      const h = w * ratio;
      const flutter = 0.72 + 0.28 * Math.abs(Math.cos(p.phase * 1.15));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flutter);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  function drawBirds(dt, alphaScale = 0.95) {
    const z = getZone();
    const imgUp = sprites.birdUp;
    const imgDown = sprites.birdDown;
    if (!imgUp || !imgDown) return;

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      b.modeTimer -= dt;
      if (b.modeTimer <= 0) {
        if (b.mode === 'flap') {
          b.mode = 'glide';
          b.modeTimer = rand(0.85, 1.65);
        } else {
          b.mode = 'flap';
          b.modeTimer = rand(0.65, 1.15);
        }
      }

      if (b.mode === 'flap') {
        b.wingPhase += dt * 15.5;
        const beat = Math.sin(b.wingPhase);
        b.wingBlend += ((0.5 + 0.5 * beat) - b.wingBlend) * Math.min(1, dt * 18);
        const desiredVx = b.dir * b.cruiseSpeed * 1.14;
        b.vx += (desiredVx - b.vx) * Math.min(1, dt * 3.5);
        b.vy += ((b.baseY - 12 - b.y) * 1.15 - 14 + beat * -10) * dt;
      } else {
        b.wingBlend += (0.04 - b.wingBlend) * Math.min(1, dt * 7.5);
        const desiredVx = b.dir * b.cruiseSpeed * 0.92;
        b.vx += (desiredVx - b.vx) * Math.min(1, dt * 1.8);
        b.vy += 20 * dt;
        if (b.y > z.bottom - 48) {
          b.mode = 'flap';
          b.modeTimer = rand(0.75, 1.1);
        }
      }

      const flightY = getFlightYBounds(b.size);
      if (b.y < flightY.top) b.vy += 32 * dt;
      b.vy = clamp(b.vy, -46, 38) * Math.pow(0.86, dt);
      b.x += b.vx * dt;
      b.y = clamp(b.y + b.vy * dt, flightY.top, flightY.bottom);
      if ((b.y === flightY.top && b.vy < 0) || (b.y === flightY.bottom && b.vy > 0)) b.vy = 0;

      if ((b.dir === 1 && b.x > z.right + 96) || (b.dir === -1 && b.x < z.left - 96)) {
        birds[i] = createBird(false);
        continue;
      }

      const edgeFadeL = clamp((b.x - (z.left - 42)) / 64, 0, 1);
      const edgeFadeR = clamp(((z.right + 42) - b.x) / 64, 0, 1);
      b.opacity = Math.min(edgeFadeL, edgeFadeR) * alphaScale;
      if (b.opacity <= 0.01) continue;

      const targetPitch = clamp(Math.atan2(b.vy, Math.abs(b.vx)) * 0.72, -0.32, 0.28);
      b.pitch += (targetPitch - b.pitch) * Math.min(1, dt * 7);

      const w = b.size;
      const hUp = w * (imgUp.height / imgUp.width);
      const hDown = w * (imgDown.height / imgDown.width);
      const upWeight = Math.pow(clamp(b.wingBlend, 0, 1), 0.85);
      const downWeight = 1 - upWeight;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(b.dir, 1);
      ctx.rotate(b.pitch);
      if (downWeight > 0.02) {
        ctx.save();
        ctx.globalAlpha = b.opacity * downWeight;
        ctx.scale(1, 0.92 + 0.12 * downWeight);
        ctx.drawImage(imgDown, -w / 2, -hDown * 0.42, w, hDown);
        ctx.restore();
      }
      if (upWeight > 0.02) {
        ctx.save();
        ctx.globalAlpha = b.opacity * upWeight;
        ctx.scale(1, 0.86 + 0.16 * upWeight);
        ctx.drawImage(imgUp, -w / 2, -hUp * 0.62, w, hUp);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function drawFlappingButterflySprite(img, w, h, foldFactor) {
    const halfSrcW = img.width / 2;
    const halfDstW = w / 2;
    const wingScaleX = clamp(foldFactor, 0.15, 1);
    const wingLiftSkew = (1 - wingScaleX) * 0.24;

    ctx.save();
    ctx.transform(wingScaleX, -wingLiftSkew, 0, 1, 0, 0);
    ctx.drawImage(img, 0, 0, halfSrcW, img.height, -halfDstW, -h / 2, halfDstW, h);
    ctx.restore();

    ctx.save();
    ctx.transform(wingScaleX, wingLiftSkew, 0, 1, 0, 0);
    ctx.drawImage(img, halfSrcW, 0, halfSrcW, img.height, 0, -h / 2, halfDstW, h);
    ctx.restore();

    const bodyHalfSrcW = Math.max(3, Math.round(img.width * 0.04));
    const bodyDstW = w * (bodyHalfSrcW * 2 / img.width);
    ctx.drawImage(img, halfSrcW - bodyHalfSrcW, 0, bodyHalfSrcW * 2, img.height, -bodyDstW / 2, -h / 2, bodyDstW, h);
  }

  function drawButterflies(dt) {
    const z = getZone();
    const someonePerching = butterflies.some(bf => bf.state === 'approach' || bf.state === 'perch');
    const pointerFresh = config.cursorFx && (performance.now() - pointerActiveAt < 350);

    for (let i = 0; i < butterflies.length; i++) {
      const bf = butterflies[i];
      const imgOpen = bf.variant === 'yellow'
        ? (sprites.butterflyYellowOpen || sprites.butterflyOpen)
        : sprites.butterflyOpen;
      const imgFold = bf.variant === 'yellow'
        ? (sprites.butterflyYellowFold || sprites.butterflyFold)
        : sprites.butterflyFold;
      if (!imgOpen) continue;

      bf.wanderPhase += dt * 1.45;
      bf.stateTimer -= dt;
      bf.opacity = Math.min(0.95, bf.opacity + dt * 1.2);

      if (bf.state === 'fly') {
        bf.perchBlend += (0 - bf.perchBlend) * Math.min(1, dt * 6);
        const wanderTorque = Math.sin(bf.wanderPhase * 1.3) * 1.25 + Math.cos(bf.wanderPhase * 2.7) * 0.7;
        bf.turnVel += (wanderTorque - bf.turnVel) * Math.min(1, dt * 3.2);

        const cx = (z.left + z.right) * 0.5;
        const cy = (z.top + z.bottom) * 0.5;
        if (bf.x < z.left + 48 || bf.x > z.right - 48 || bf.y < z.top + 34 || bf.y > z.bottom - 34) {
          const toCenter = Math.atan2(cy - bf.y, cx - bf.x);
          let diff = toCenter - bf.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bf.turnVel += diff * 2.4 * dt;
        }
        bf.heading += bf.turnVel * dt;
        bf.flapSpeed = 8.4 + Math.sin(bf.wanderPhase * 0.85) * 1.8;
        bf.flapPhase += dt * bf.flapSpeed;
        const beat = Math.sin(bf.flapPhase);
        bf.speed += (bf.targetSpeed * (0.72 + 0.42 * Math.max(0, beat)) - bf.speed) * Math.min(1, dt * 5);
        bf.x += Math.cos(bf.heading) * bf.speed * dt;
        bf.y += (Math.sin(bf.heading) * bf.speed - beat * 11) * dt;
        applyCursorWind(bf, 0.7);

        if (bf.stateTimer <= 0 && !someonePerching && config.showDecorations) {
          bf.state = 'approach';
          bf.perchTarget = getBranchPerchPoint();
          bf.stateTimer = 4.5;
        }
      } else if (bf.state === 'approach') {
        bf.perchBlend += (0 - bf.perchBlend) * Math.min(1, dt * 6);
        const pt = bf.perchTarget || getBranchPerchPoint();
        const dx = pt.x - bf.x;
        const dy = pt.y - bf.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 5 || bf.stateTimer <= 0) {
          bf.x = pt.x;
          bf.y = pt.y;
          bf.state = 'perch';
          bf.stateTimer = rand(2.8, 4.6);
        } else {
          let diff = Math.atan2(dy, dx) - bf.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bf.heading += diff * Math.min(1, dt * 5.2);
          bf.flapPhase += dt * (dist < 32 ? 12.5 : 9.2);
          const spd = clamp(dist * 1.15, 16, 44);
          bf.x += Math.cos(bf.heading) * spd * dt;
          bf.y += Math.sin(bf.heading) * spd * dt - Math.sin(bf.flapPhase) * 3.5 * dt;
        }
      } else if (bf.state === 'perch') {
        bf.perchBlend += (1 - bf.perchBlend) * Math.min(1, dt * 5.5);
        const swayOffset = Math.sin(elapsed * 0.92) * 1.3;
        if (bf.perchTarget) {
          bf.x = bf.perchTarget.x + swayOffset;
          bf.y = bf.perchTarget.y;
        }
        const startled = pointerFresh && Math.hypot(bf.x - pointerX, bf.y - pointerY) < 42;
        if (bf.stateTimer <= 0 || startled) {
          bf.state = 'fly';
          bf.stateTimer = rand(7.0, 12.0);
          bf.heading = rand(-0.95, -0.2);
          bf.speed = startled ? 38 : 26;
        }
      }

      const flightY = getFlightYBounds(bf.size);
      bf.y = clamp(bf.y, flightY.top, flightY.bottom);

      const w = bf.size;
      const hOpen = w * (imgOpen.height / imgOpen.width);
      if (bf.perchBlend < 0.98) {
        const openness = Math.pow(0.5 + 0.5 * Math.cos(bf.flapPhase), 1.4);
        const fold = (0.15 + 0.85 * openness) * (1 - bf.perchBlend * 0.65);
        ctx.save();
        ctx.globalAlpha = bf.opacity * (1 - bf.perchBlend);
        ctx.translate(bf.x, bf.y);
        ctx.rotate(bf.heading + Math.PI / 2);
        drawFlappingButterflySprite(imgOpen, w, hOpen, fold);
        ctx.restore();
      }
      if (bf.perchBlend > 0.02 && imgFold) {
        const hFold = w * (imgFold.height / imgFold.width);
        const breath = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.6 + bf.flapPhase), 3);
        ctx.save();
        ctx.globalAlpha = bf.opacity * bf.perchBlend;
        ctx.translate(bf.x, bf.y);
        ctx.rotate(-0.18 + breath * 0.06);
        ctx.scale(1 - breath * 0.14, 1 + breath * 0.06);
        ctx.drawImage(imgFold, -w * 0.40, -hFold * 0.84, w, hFold);
        ctx.restore();
      }
    }
  }

  function drawFireflies(dt) {
    const z = getZone();
    const ink = isInkTone();
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      f.age += dt;
      f.phase += dt * f.driftFreq;
      f.vx += Math.sin(f.phase * 1.4) * 10 * dt;
      f.vy += Math.cos(f.phase * 1.1) * 9 * dt;
      f.vx = clamp(f.vx, -24, 24);
      f.vy = clamp(f.vy, -20, 14);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      applyCursorWind(f, 0.9);

      if (f.x < z.left + 14) f.vx += 24 * dt;
      if (f.x > z.right - 14) f.vx -= 24 * dt;
      if (f.y < z.top + 10) f.vy += 20 * dt;
      if (f.y > z.bottom - 8) f.vy -= 22 * dt;

      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 6) f.trail.shift();

      if (f.age >= f.life) {
        fireflies[i] = createFirefly(false);
        continue;
      }

      const lifeFade = Math.min(clamp(f.age / 1.1, 0, 1), clamp((f.life - f.age) / 1.4, 0, 1));
      const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * f.pulseFreq + f.phase), 1.6);
      const alpha = lifeFade * pulse * (ink ? 0.95 : 0.78);
      if (alpha <= 0.02) continue;

      if (f.trail.length > 1) {
        for (let t = 0; t < f.trail.length - 1; t++) {
          const frac = (t + 1) / f.trail.length;
          ctx.fillStyle = `rgba(${f.hue}, ${(alpha * frac * 0.28).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(f.trail[t].x, f.trail[t].y, f.radius * frac * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const g = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.glow);
      g.addColorStop(0, `rgba(255, 255, 240, ${alpha.toFixed(3)})`);
      g.addColorStop(0.28, `rgba(${f.hue}, ${(alpha * 0.68).toFixed(3)})`);
      g.addColorStop(1, `rgba(${f.hue}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.glow, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSnowflakes(dt) {
    const z = getZone();
    const ink = isInkTone();
    const baseRgb = ink ? '234, 244, 255' : '116, 146, 182';
    for (let i = 0; i < snowflakes.length; i++) {
      const s = snowflakes[i];
      s.phase += dt * s.swayFreq;
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(s.phase) * s.swayAmp * 0.45) * dt;
      s.rot += s.rotSpeed * dt;
      applyCursorWind(s, 1.15);

      if (s.y > z.bottom + 2 || s.x < z.left - 24 || s.x > z.right + 24) {
        snowflakes[i] = createSnowflake(false);
        continue;
      }

      const fadeTop = clamp((s.y - (z.top - 10)) / 24, 0, 1);
      const fadeBot = clamp((z.bottom + 4 - s.y) / 22, 0, 1);
      const a = s.alpha * fadeTop * fadeBot;
      if (a <= 0.02) continue;

      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.depth > 0.52) {
        ctx.rotate(s.rot);
        ctx.strokeStyle = `rgba(${baseRgb}, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.05;
        ctx.lineCap = 'round';
        const r = s.size;
        for (let k = 0; k < 3; k++) {
          const ang = (Math.PI / 3) * k;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          ctx.beginPath();
          ctx.moveTo(-ca * r, -sa * r);
          ctx.lineTo(ca * r, sa * r);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(${baseRgb}, ${(a * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(0, 0, 0.2, 0, 0, s.size);
        g.addColorStop(0, `rgba(${baseRgb}, ${a.toFixed(3)})`);
        g.addColorStop(1, `rgba(${baseRgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawPlumPetalShape(size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.7);
    ctx.bezierCurveTo(size * 0.65, -size * 0.55, size * 0.72, size * 0.35, 0, size * 0.68);
    ctx.bezierCurveTo(-size * 0.72, size * 0.35, -size * 0.65, -size * 0.55, 0, -size * 0.7);
    ctx.fill();
  }

  function drawPlumPetals(dt, golden = false) {
    const z = getZone();
    for (let i = 0; i < plumPetals.length; i++) {
      const p = plumPetals[i];
      p.phase += dt * p.swayFreq;
      p.y += p.vy * dt;
      p.x += (p.vx + Math.cos(p.phase) * p.swayAmp * 0.45) * dt;
      p.rot += p.rotSpeed * dt;
      applyCursorWind(p, 1.1);

      if (p.y > z.bottom + 2 || p.x < z.left - 30 || p.x > z.right + 30) {
        plumPetals[i] = createPlumPetal(false);
        continue;
      }

      const fadeTop = clamp((p.y - (z.top - 12)) / 26, 0, 1);
      const fadeBot = clamp((z.bottom + 4 - p.y) / 24, 0, 1);
      const a = p.alpha * fadeTop * fadeBot;
      if (a <= 0.02) continue;

      const flutter = 0.62 + 0.38 * Math.abs(Math.cos(p.phase * 1.25));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flutter);
      const fill = golden ? (i % 2 === 0 ? '#f0b857' : '#df6c4f') : p.color;
      drawPlumPetalShape(p.size, fill);
      ctx.restore();
    }
  }

  function drawRainAndRipples(dt) {
    const z = getZone();
    const ink = isInkTone();
    const rainRgb = ink ? '176, 224, 212' : '74, 124, 114';

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < raindrops.length; i++) {
      const r = raindrops[i];
      r.y += r.speed * dt;
      r.x += r.speed * r.slant * dt;
      if (r.y >= z.bottom + 4) {
        if (Math.random() < 0.48 && boxRect) {
          createRipple(clamp(r.x, z.left + 18, z.right - 18), boxRect.top - 2, rand(12, 24), 0.56);
        }
        raindrops[i] = createRaindrop(false);
        continue;
      }
      const fadeTop = clamp((r.y - (z.top - 8)) / 24, 0, 1);
      const a = r.alpha * fadeTop;
      if (a <= 0.02) continue;
      const x2 = r.x + r.len * r.slant;
      const y2 = r.y + r.len;
      const g = ctx.createLinearGradient(r.x, r.y, x2, y2);
      g.addColorStop(0, `rgba(${rainRgb}, 0)`);
      g.addColorStop(1, `rgba(${rainRgb}, ${a.toFixed(3)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Concentric ink-wash ripples resting on composer top rim
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += rp.speed * dt;
      const prog = rp.r / rp.maxR;
      if (prog >= 1) {
        ripples.splice(i, 1);
        continue;
      }
      const a = rp.alpha * (1 - prog) * (1 - prog);
      ctx.strokeStyle = `rgba(${rainRgb}, ${a.toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.r > 6) {
        ctx.strokeStyle = `rgba(${rainRgb}, ${(a * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r * 0.56, rp.r * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBambooLeafShape(len, wid, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
    ctx.quadraticCurveTo(0, wid * 0.85, -len * 0.5, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(235, 255, 244, 0.36)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, 0);
    ctx.lineTo(len * 0.42, 0);
    ctx.stroke();
  }

  function drawBambooLeaves(dt) {
    const z = getZone();
    for (let i = 0; i < bambooLeaves.length; i++) {
      const b = bambooLeaves[i];
      b.phase += dt * b.swayFreq;
      b.y += b.vy * dt;
      b.x += (b.vx + Math.sin(b.phase) * 14) * dt;
      b.rot += b.rotSpeed * dt;
      applyCursorWind(b, 1.15);

      if (b.y > z.bottom + 2 || b.x < z.left - 32 || b.x > z.right + 32) {
        bambooLeaves[i] = createBambooLeaf(false);
        continue;
      }

      const fadeTop = clamp((b.y - (z.top - 10)) / 24, 0, 1);
      const fadeBot = clamp((z.bottom + 4 - b.y) / 22, 0, 1);
      const a = b.alpha * fadeTop * fadeBot;
      if (a <= 0.02) continue;

      const tilt = 0.52 + 0.48 * Math.abs(Math.cos(b.phase * 1.3));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.scale(1, tilt);
      drawBambooLeafShape(b.len, b.wid, b.color);
      ctx.restore();
    }
  }

  function drawLanternsAndEmbers(dt) {
    const z = getZone();
    const ink = isInkTone();

    // Embers
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.age += dt;
      e.x += (e.vx + Math.sin(elapsed * 2.2 + e.phase) * 8) * dt;
      e.y += e.vy * dt;
      applyCursorWind(e, 0.9);
      if (e.age >= e.life || e.y < z.top - 10) {
        embers[i] = createEmber(false);
        continue;
      }
      const a = Math.min(clamp(e.age / 0.5, 0, 1), clamp((e.life - e.age) / 0.9, 0, 1)) * (ink ? 0.85 : 0.65);
      ctx.fillStyle = `rgba(${e.color}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kongming lanterns
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      l.phase += dt * l.swayFreq;
      l.y += l.vy * dt;
      l.x += (l.vx + Math.sin(l.phase) * l.swayAmp * 0.45) * dt;
      applyCursorWind(l, 0.5);

      if (l.y < z.top - 26) {
        if (l.mini) {
          lanterns.splice(i, 1);
        } else {
          lanterns[i] = createLantern(false);
        }
        continue;
      }

      const fadeBot = clamp((z.bottom + 14 - l.y) / 26, 0, 1);
      const fadeTop = clamp((l.y - (z.top - 12)) / 26, 0, 1);
      l.opacity = Math.min(0.95, l.opacity + dt * 1.4);
      const a = l.opacity * fadeBot * fadeTop;
      if (a <= 0.02) continue;

      const flicker = 0.86 + 0.14 * Math.sin(elapsed * 5.2 + l.flickerPhase);
      const s = l.scale;
      const w = 15 * s;
      const h = 21 * s;

      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(l.x, l.y);
      ctx.rotate(Math.sin(l.phase) * 0.08);

      // Outer warm glow
      const glow = ctx.createRadialGradient(0, h * 0.1, 1, 0, h * 0.1, 24 * s);
      glow.addColorStop(0, `rgba(255, 224, 142, ${(0.52 * flicker).toFixed(3)})`);
      glow.addColorStop(0.45, `rgba(242, 148, 68, ${(0.22 * flicker).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(242, 148, 68, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, h * 0.1, 24 * s, 0, Math.PI * 2);
      ctx.fill();

      // Paper lantern dome body
      const bodyGrad = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.45);
      bodyGrad.addColorStop(0, '#c84b31');
      bodyGrad.addColorStop(0.55, '#eb8a44');
      bodyGrad.addColorStop(1, '#ffe49e');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, h * 0.45);
      ctx.quadraticCurveTo(-w * 0.62, -h * 0.12, -w * 0.36, -h * 0.46);
      ctx.quadraticCurveTo(0, -h * 0.64, w * 0.36, -h * 0.46);
      ctx.quadraticCurveTo(w * 0.62, -h * 0.12, w * 0.34, h * 0.45);
      ctx.closePath();
      ctx.fill();

      // Subtle vertical paper ribs
      ctx.strokeStyle = 'rgba(130, 38, 22, 0.28)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.52);
      ctx.lineTo(0, h * 0.44);
      ctx.stroke();

      // Inner flame
      ctx.fillStyle = `rgba(255, 250, 220, ${(0.92 * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, h * 0.32, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawBurstItems(dt) {
    for (let i = burstItems.length - 1; i >= 0; i--) {
      const p = burstItems[i];
      p.age += dt;
      if (p.age >= p.life) {
        burstItems.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;
      const alpha = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * (1 - t);
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.55, dt);
      if (p.rotSpeed) p.rot += p.rotSpeed * dt;

      if (p.kind === 'petal') {
        const img = sprites[p.spriteKey];
        if (!img) continue;
        const h = p.size * (img.height / img.width);
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(img, -p.size / 2, -h / 2, p.size, h);
        ctx.restore();
      } else if (p.kind === 'firefly') {
        const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.glow);
        g.addColorStop(0, `rgba(255, 255, 240, ${alpha.toFixed(3)})`);
        g.addColorStop(0.35, `rgba(${p.color}, ${(alpha * 0.7).toFixed(3)})`);
        g.addColorStop(1, `rgba(${p.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.glow, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'plum') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.94;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawPlumPetalShape(p.size, p.color);
        ctx.restore();
      } else if (p.kind === 'bamboo') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawBambooLeafShape(p.len, p.wid, p.color);
        ctx.restore();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function frame(now) {
    rafId = 0;
    if (disposed || !config.enabled || document.hidden || motionQuery.matches || !target?.isConnected) return;
    // Cap at silky ~30 FPS so 120Hz/144Hz monitors do not burn 4x redundant Canvas draws
    if (lastDrawAt && (now - lastDrawAt) < 31) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    lastDrawAt = now;
    const dt = Math.min((now - prevTime) / 1000 || 0.033, 0.05);
    prevTime = now;
    elapsed += dt;

    if (config.autoCycle) {
      cycleAcc += dt;
      if (cycleAcc >= 180) {
        cycleAcc = 0;
        const idx = SCENE_IDS.indexOf(config.scene);
        const nextScene = SCENE_IDS[(idx + 1) % SCENE_IDS.length];
        config.scene = nextScene;
        syncSceneAttributes();
        populate();
        renderMenu();
        onChange?.({ songBloomScene: nextScene });
      }
    }

    ctx.clearRect(canvasLeft, canvasTop, canvasW || viewW, canvasH || viewH);
    if (boxRect && canvasW > 0 && canvasH > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(canvasLeft, canvasTop, canvasW, canvasH);
      ctx.clip();

      drawBackdropGlow();
      drawMist();

      const scene = config.scene;
      if (scene === 'classic') {
        drawStars();
        if (spritesReady) {
          drawPetals(dt);
          drawButterflies(dt);
          drawBirds(dt, 0.95);
        }
      } else if (scene === 'firefly') {
        drawStars();
        if (spritesReady) drawBirds(dt, 0.42);
        drawFireflies(dt);
      } else if (scene === 'snowplum') {
        drawSnowflakes(dt);
        drawPlumPetals(dt, false);
        if (spritesReady) drawPetals(dt);
      } else if (scene === 'bamboorain') {
        drawRainAndRipples(dt);
        drawBambooLeaves(dt);
      } else if (scene === 'lantern') {
        drawPlumPetals(dt, true);
        drawLanternsAndEmbers(dt);
      } else if (scene === 'bronze') {
        drawStars();
        const z = getZone();
        const ink = isInkTone();
        ctx.save();
        for (let wi = 0; wi < 2; wi++) {
          ctx.beginPath();
          const baseY = boxRect.top - 26 - wi * 20;
          for (let px = z.left; px <= z.right; px += 20) {
            const norm = (px - z.left) / Math.max(1, z.right - z.left);
            const py = baseY + Math.sin(norm * Math.PI * 3.0 + elapsed * (0.65 + wi * 0.22) + wi * 1.4) * (7 + wi * 3);
            if (px === z.left) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = wi === 0
            ? (ink ? 'rgba(206, 166, 92, 0.24)' : 'rgba(156, 114, 48, 0.20)')
            : (ink ? 'rgba(92, 168, 148, 0.22)' : 'rgba(46, 108, 94, 0.18)');
          ctx.lineWidth = wi === 0 ? 1.8 : 1.4;
          ctx.stroke();
        }
        ctx.restore();
        drawFireflies(dt);
        drawLanternsAndEmbers(dt);
      } else if (scene === 'chuphoenix') {
        drawStars();
        const z = getZone();
        const ink = isInkTone();
        ctx.save();
        for (let ri = 0; ri < 2; ri++) {
          ctx.beginPath();
          const baseY = boxRect.top - 32 - ri * 24;
          for (let px = z.left; px <= z.right; px += 18) {
            const norm = (px - z.left) / Math.max(1, z.right - z.left);
            const py = baseY + Math.sin(norm * Math.PI * 2.2 + elapsed * (0.95 + ri * 0.28) + ri * 1.9) * (11 + ri * 4);
            if (px === z.left) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = ri === 0
            ? (ink ? 'rgba(224, 92, 78, 0.28)' : 'rgba(182, 60, 56, 0.22)')
            : (ink ? 'rgba(232, 184, 96, 0.24)' : 'rgba(122, 86, 152, 0.20)');
          ctx.lineWidth = ri === 0 ? 2.2 : 1.6;
          ctx.stroke();
        }
        ctx.restore();
        drawPlumPetals(dt, true);
        drawLanternsAndEmbers(dt);
      } else if (scene === 'dunhuang') {
        drawStars();
        // Flowing Dunhuang silk ribbon arc
        const z = getZone();
        const ink = isInkTone();
        ctx.save();
        for (let ri = 0; ri < 2; ri++) {
          ctx.beginPath();
          const baseY = boxRect.top - 34 - ri * 22;
          for (let px = z.left; px <= z.right; px += 18) {
            const norm = (px - z.left) / Math.max(1, z.right - z.left);
            const py = baseY + Math.sin(norm * Math.PI * 2.4 + elapsed * (0.9 + ri * 0.3) + ri * 1.6) * (10 + ri * 4);
            if (px === z.left) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = ri === 0
            ? (ink ? 'rgba(234, 184, 94, 0.26)' : 'rgba(196, 118, 54, 0.22)')
            : (ink ? 'rgba(92, 184, 174, 0.22)' : 'rgba(48, 122, 118, 0.18)');
          ctx.lineWidth = ri === 0 ? 2.2 : 1.6;
          ctx.stroke();
        }
        ctx.restore();
        drawPlumPetals(dt, true);
        drawLanternsAndEmbers(dt);
      } else if (scene === 'qinghua') {
        drawStars();
        drawRainAndRipples(dt);
        // Blue-and-white cobalt porcelain petals using plumPetals array with cobalt tint
        const z = getZone();
        const ink = isInkTone();
        ctx.save();
        for (let i = 0; i < plumPetals.length; i++) {
          const p = plumPetals[i];
          p.phase += dt * p.swayFreq;
          p.y += p.vy * dt * 0.78;
          p.x += (p.vx + Math.cos(p.phase) * p.swayAmp * 0.4) * dt;
          p.rot += p.rotSpeed * dt;
          applyCursorWind(p, 0.9);
          if (p.y > z.bottom || p.x < z.left - 30 || p.x > z.right + 30) {
            plumPetals[i] = createPlumPetal(false);
            continue;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha * (ink ? 0.72 : 0.65);
          ctx.fillStyle = ink ? '#82b6eb' : '#265394';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.72, p.size * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else if (scene === 'palacesnow') {
        drawSnowflakes(dt);
        drawLanternsAndEmbers(dt);
      }

      if (burstItems.length) drawBurstItems(dt);
      ctx.restore();
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!rafId && config.enabled && !disposed && !document.hidden && !motionQuery.matches && target?.isConnected) {
      prevTime = performance.now();
      lastDrawAt = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function stop(clear = false) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (clear && ctx) ctx.clearRect(canvasLeft, canvasTop, canvasW || viewW, canvasH || viewH);
  }

  function syncSceneAttributes() {
    if (!host) return;
    host.classList.toggle('is-off', !config.enabled);
    host.classList.toggle('hide-decor', !config.showDecorations);
    host.classList.toggle('tone-paper', !isInkTone());
    if (host.getAttribute('data-scene') !== config.scene) {
      host.setAttribute('data-scene', config.scene);
    }
  }

  function renderMenu() {
    if (!menu) return;
    const items = SCENES.map(s => {
      const active = config.enabled && config.scene === s.id;
      return `<button class="opt${active ? ' active' : ''}" data-scene="${s.id}" type="button" title="${s.name}">${s.icon}<span>${s.shortName || s.name}</span></button>`;
    }).join('');
    menu.innerHTML = `${items}<span class="sep"></span><button class="opt${!config.enabled ? ' active' : ''}" data-action="off" type="button" title="关闭宋韵雅境动画">关闭</button>`;
  }

  function ensureHost() {
    if (host?.isConnected) return true;
    document.getElementById(hostId)?.remove();
    host = document.createElement('div');
    host.id = hostId;
    host.style.cssText = 'position:fixed;inset:0;z-index:28;pointer-events:none;contain:layout style;';
    shadow = host.attachShadow({ mode: 'open' });

    const branchSrc = ASSETS.branch || '';
    const pavilionSrc = ASSETS.pavilion || '';

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; }
        .canvas { position: fixed; z-index: 2; pointer-events: none; contain: strict; }
        .decoration { position: fixed; z-index: 1; pointer-events: none; transition: opacity .35s ease; }
        :host(.is-off) .branch-clip,
        :host(.is-off) .pavilion,
        :host(.hide-decor) .branch-clip,
        :host(.hide-decor) .pavilion { opacity: 0; }

        .branch-clip {
          position: absolute;
          left: 0;
          bottom: 100%;
          width: 98px;
          height: 56px;
          overflow: hidden;
          transition: opacity .35s ease;
        }
        .song-branch {
          position: absolute;
          top: 2px;
          left: 8px;
          width: 78px;
          height: auto;
          transform-origin: 12% 92%;
          filter: drop-shadow(0 2px 5px rgba(4, 10, 18, 0.42));
          animation: songBranchSway 6.8s ease-in-out infinite;
          transition: opacity .35s ease, filter .45s ease;
          user-select: none;
        }
        .pavilion {
          position: absolute;
          z-index: 2;
          top: -55px;
          right: 16px;
          width: 60px;
          height: auto;
          filter: drop-shadow(0 2px 6px rgba(4, 10, 18, 0.46));
          transition: opacity .35s ease, filter .45s ease;
          user-select: none;
        }

        /* Scene-specific atmospheric tinting on gongbi branch & pavilion */
        :host([data-scene="firefly"]) .song-branch {
          filter: brightness(0.76) hue-rotate(12deg) saturate(0.82) drop-shadow(0 2px 8px rgba(72, 168, 152, 0.35));
        }
        :host([data-scene="firefly"]) .pavilion {
          filter: brightness(0.78) contrast(1.06) drop-shadow(0 0 10px rgba(255, 206, 120, 0.45));
        }
        :host([data-scene="snowplum"]) .song-branch {
          filter: saturate(1.25) hue-rotate(-14deg) brightness(1.06) drop-shadow(0 2px 7px rgba(186, 214, 245, 0.42));
        }
        :host([data-scene="snowplum"]) .pavilion {
          filter: saturate(0.72) brightness(1.12) drop-shadow(0 2px 8px rgba(188, 218, 250, 0.44));
        }
        :host([data-scene="bamboorain"]) .song-branch {
          filter: hue-rotate(24deg) saturate(1.08) brightness(0.92) drop-shadow(0 2px 6px rgba(42, 92, 78, 0.42));
        }
        :host([data-scene="bamboorain"]) .pavilion {
          filter: hue-rotate(14deg) brightness(0.90) opacity(0.92) drop-shadow(0 2px 6px rgba(42, 92, 78, 0.40));
        }
        :host([data-scene="lantern"]) .song-branch {
          filter: sepia(0.28) saturate(1.25) brightness(0.96) drop-shadow(0 2px 8px rgba(235, 148, 72, 0.42));
        }
        :host([data-scene="lantern"]) .pavilion {
          filter: sepia(0.22) brightness(0.95) drop-shadow(0 0 11px rgba(248, 174, 86, 0.52));
        }
        :host(.tone-paper) .song-branch,
        :host(.tone-paper) .pavilion {
          filter: contrast(1.04) drop-shadow(0 2px 4px rgba(24, 34, 30, 0.22));
        }

        /* Explicit block box so hover spot remains active even when animation/decor is off */
        .anchor-proxy {
          display: block;
          position: absolute;
          top: -56px;
          right: 16px;
          width: 60px;
          height: 58px;
          opacity: 0;
        }

        .theme-menu {
          position: fixed;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 4px 5px;
          border-radius: 999px;
          border: 1px solid rgba(154, 192, 174, 0.28);
          background: rgba(15, 24, 34, 0.90);
          color: rgba(235, 243, 240, 0.92);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(16px);
          font: 11px/1.35 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          visibility: hidden;
          transform: translateY(4px) scale(0.97);
          transform-origin: 88% 100%;
          transition: opacity .18s ease, transform .18s ease, visibility .18s ease;
        }
        :host(.tone-paper) .theme-menu {
          border-color: rgba(112, 146, 132, 0.30);
          background: rgba(248, 245, 238, 0.93);
          color: rgba(34, 48, 44, 0.92);
          box-shadow: 0 8px 22px rgba(22, 34, 30, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.85);
        }
        .theme-menu.visible {
          opacity: 1;
          visibility: visible;
          transform: translateY(0) scale(1);
          pointer-events: auto;
        }
        .opt {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 8px;
          border: 0;
          border-radius: 999px;
          background: transparent;
          color: inherit;
          font: inherit;
          cursor: pointer;
          transition: background .15s ease, color .15s ease;
        }
        .opt:hover { background: rgba(154, 192, 174, 0.18); color: #fff; }
        .opt.active { background: rgba(132, 182, 162, 0.28); color: #d6f2e5; font-weight: 600; }
        :host(.tone-paper) .opt:hover { background: rgba(74, 128, 108, 0.14); color: #162822; }
        :host(.tone-paper) .opt.active { background: rgba(74, 128, 108, 0.20); color: #1d5743; font-weight: 600; }
        .sep {
          width: 1px;
          height: 13px;
          margin: 0 2px;
          background: rgba(154, 192, 174, 0.24);
        }

        @keyframes songBranchSway {
          0%, 100% { transform: rotate(-1.6deg); }
          50% { transform: rotate(2.1deg); }
        }
      </style>
      <canvas class="canvas" aria-hidden="true"></canvas>
      <div class="decoration" aria-hidden="true">
        <div class="branch-clip">
          <img class="song-branch" src="${branchSrc}" alt="" draggable="false" />
        </div>
        <img class="pavilion" src="${pavilionSrc}" alt="" draggable="false" />
        <span class="anchor-proxy"></span>
      </div>
      <div class="theme-menu" role="menu" aria-label="宋韵雅境切换"></div>
    `;

    canvas = shadow.querySelector('.canvas');
    ctx = canvas.getContext('2d');
    decoration = shadow.querySelector('.decoration');
    menu = shadow.querySelector('.theme-menu');

    menu.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.action === 'off') {
        config.enabled = false;
        syncSceneAttributes();
        renderMenu();
        stop(true);
        onChange?.({ songBloomEnabled: false });
        return;
      }
      const scene = btn.dataset.scene;
      if (scene && SCENE_IDS.includes(scene)) {
        const changed = !config.enabled || config.scene !== scene;
        config.enabled = true;
        config.scene = scene;
        cycleAcc = 0;
        syncSceneAttributes();
        renderMenu();
        if (changed) {
          populate();
          start();
        }
        onChange?.({ songBloomEnabled: true, songBloomScene: scene });
      }
    });

    syncSceneAttributes();
    renderMenu();
    document.documentElement.appendChild(host);
    return true;
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    if (boxRect && boxRect.width > 0) {
      canvasLeft = Math.max(0, Math.floor(boxRect.left));
      canvasTop = Math.max(0, Math.floor(boxRect.top - 134));
      canvasW = Math.max(1, Math.min(viewW - canvasLeft, Math.ceil(boxRect.width)));
      canvasH = Math.max(1, Math.min(viewH - canvasTop, Math.ceil(boxRect.top - canvasTop + 14)));
    } else {
      canvasLeft = 0;
      canvasTop = 0;
      canvasW = Math.max(1, viewW);
      canvasH = 140;
    }
    canvas.style.left = `${canvasLeft}px`;
    canvas.style.top = `${canvasTop}px`;
    canvas.style.width = `${canvasW}px`;
    canvas.style.height = `${canvasH}px`;
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, -canvasLeft * dpr, -canvasTop * dpr);
  }

  function findTarget() {
    const excluded = '[data-side-panel-composer], [data-testid="side-question-tab-content"], [data-testid="subagent-tab-composer"], [data-testid="voice-dock-composer"]';
    for (const input of document.querySelectorAll(targetSelector)) {
      if (input.closest(excluded)) continue;
      const inputRect = input.getBoundingClientRect();
      let box = input;
      for (let el = input; el; el = el.parentElement) {
        if (el.matches?.('.surface-composer-card')) box = el;
      }
      if (box === input) box = input.querySelector('.surface-composer-card') || input;
      let roundedContainer = null;
      for (let el = box.parentElement, depth = 1; el && depth <= 5; el = el.parentElement, depth++) {
        const rect = el.getBoundingClientRect();
        if (rect.width < inputRect.width - 2 || rect.width > inputRect.width + 120 || rect.height > inputRect.height + 140) continue;
        const style = getComputedStyle(el);
        const radius = Math.max(...[style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(v => parseFloat(v) || 0));
        const border = Math.max(...[style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].map(v => parseFloat(v) || 0));
        const visibleShadow = Boolean(style.boxShadow && style.boxShadow !== 'none');
        if (radius >= 12 && (border > 0 || visibleShadow)) roundedContainer = el;
      }
      if (roundedContainer) box = roundedContainer;
      const rect = box.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const cx = Math.min(window.innerWidth - 1, Math.max(0, rect.left + rect.width * 0.5));
        const cy = Math.min(window.innerHeight - 1, Math.max(0, rect.top + rect.height * 0.5));
        const hit = document.elementFromPoint(cx, cy);
        if (hit && !box.contains(hit) && !hit.contains(box)) continue;
        return box;
      }
    }
    return null;
  }

  function position() {
    if (!target || !decoration) return false;
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    boxRect = r;
    fallLeft = r.left;
    fallRight = r.right;
    fallEnd = r.top - 9;
    fallStart = Math.max(0, r.top - 122);
    decoration.style.left = `${r.left}px`;
    decoration.style.top = `${r.top}px`;
    decoration.style.width = `${r.width}px`;
    decoration.style.height = `${r.height}px`;
    decoration.style.borderRadius = getComputedStyle(target).borderRadius;
    if (menu) {
      menu.style.right = `${Math.max(8, window.innerWidth - r.right + 10)}px`;
      menu.style.top = `${Math.max(8, r.top - 94)}px`;
    }
    const sig = [r.left, r.top, r.width, r.height, window.innerWidth, window.innerHeight]
      .map(n => Math.round(n * 10) / 10)
      .join(':');
    if (sig !== lastSig) {
      lastSig = sig;
      resizeCanvas();
    }
    return true;
  }

  const onPointerMove = e => {
    if (disposed || !host?.isConnected || host.style.display === 'none') return;
    const now = performance.now();
    if (pointerX > -9000) {
      const dtMs = Math.max(8, now - pointerActiveAt);
      pointerVx = clamp(((e.clientX - pointerX) / dtMs) * 16, -240, 240);
      pointerVy = clamp(((e.clientY - pointerY) / dtMs) * 16, -240, 240);
    }
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerActiveAt = now;

    const anchor = shadow?.querySelector(config.enabled && config.showDecorations ? '.pavilion' : '.anchor-proxy');
    if (!anchor || !menu) return;
    const r = anchor.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const pad = 22;
    const near = e.clientX >= r.left - pad && e.clientX <= r.right + pad &&
      e.clientY >= r.top - pad && e.clientY <= r.bottom + pad;
    let onMenu = false;
    if (menu.classList.contains('visible')) {
      const mr = menu.getBoundingClientRect();
      onMenu = e.clientX >= mr.left - 10 && e.clientX <= mr.right + 10 &&
        e.clientY >= mr.top - 10 && e.clientY <= mr.bottom + 10;
    }
    menu.classList.toggle('visible', near || onMenu);
  };

  const onKeyDown = e => {
    if (disposed || !config.enabled || !config.typingFx || !target || !boxRect) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key && e.key.length > 1 && e.key !== 'Enter' && e.key !== 'Backspace' && e.key !== ' ') return;
    const active = document.activeElement;
    if (!active || (!target.contains(active) && !(e.target instanceof Node && target.contains(e.target)))) return;
    const now = performance.now();
    if (now - lastTypingAt < 160) return;
    lastTypingAt = now;
    let caretX = null;
    try {
      const sel = window.getSelection?.();
      if (sel && sel.rangeCount > 0) {
        const cr = sel.getRangeAt(0).getBoundingClientRect();
        if (cr && cr.left >= boxRect.left && cr.left <= boxRect.right) caretX = cr.left;
      }
    } catch {}
    spawnTypingBurst(caretX);
  };

  const onResize = () => { position(); };
  const onVis = () => { if (document.hidden) stop(false); else start(); };
  const onMotion = e => { if (e.matches) stop(false); else start(); };

  function sync() {
    if (disposed) return;
    if (config.enabled) retireStandaloneBloom();
    const next = findTarget();
    if (!next) {
      if (host) { host.style.opacity = '0'; host.style.display = 'none'; }
      stop(false);
      if (fadeRaf) { cancelAnimationFrame(fadeRaf); fadeRaf = 0; }
      target = null;
      resizeObserver?.disconnect();
      return;
    }
    if (!ensureHost()) return;
    const wasHidden = host.style.display === 'none' || !target;
    if (wasHidden) {
      host.style.opacity = '0';
      host.style.transition = 'opacity 0.16s ease';
    }
    host.style.display = '';
    if (target !== next) {
      target = next;
      lastSig = '';
      resizeObserver?.disconnect();
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(target);
    }
    if (!position()) return;
    if (wasHidden) {
      if (fadeRaf) cancelAnimationFrame(fadeRaf);
      fadeRaf = requestAnimationFrame(() => {
        fadeRaf = 0;
        if (disposed || !host || host.style.display === 'none') return;
        position();
        host.style.opacity = '1';
      });
    }
    const empty = !petals.length && !fireflies.length && !snowflakes.length && !raindrops.length && !lanterns.length;
    if (config.enabled && empty) populate();
    start();
  }

  function updateConfig(next = {}) {
    if (disposed || !next || typeof next !== 'object') return;
    const nextEnabled = next.songBloomEnabled !== undefined
      ? Boolean(next.songBloomEnabled)
      : (next.enabled !== undefined ? Boolean(next.enabled) : config.enabled);
    const nextScene = SCENE_IDS.includes(next.songBloomScene)
      ? next.songBloomScene
      : (SCENE_IDS.includes(next.scene) ? next.scene : config.scene);
    const nextTone = ['auto', 'ink', 'paper'].includes(next.songBloomTone)
      ? next.songBloomTone
      : (['auto', 'ink', 'paper'].includes(next.tone) ? next.tone : config.tone);
    const nextDensity = next.songBloomDensity !== undefined
      ? clamp(Number(next.songBloomDensity) || 1.0, 0.5, 1.6)
      : (next.density !== undefined ? clamp(Number(next.density) || 1.0, 0.5, 1.6) : config.density);
    const nextDecor = next.songBloomShowDecorations !== undefined
      ? Boolean(next.songBloomShowDecorations)
      : (next.showDecorations !== undefined ? Boolean(next.showDecorations) : config.showDecorations);
    const nextTyping = next.songBloomTypingFx !== undefined
      ? Boolean(next.songBloomTypingFx)
      : (next.typingFx !== undefined ? Boolean(next.typingFx) : config.typingFx);
    const nextCursor = next.songBloomCursorFx !== undefined
      ? Boolean(next.songBloomCursorFx)
      : (next.cursorFx !== undefined ? Boolean(next.cursorFx) : config.cursorFx);
    const nextCycle = next.songBloomAutoCycle !== undefined
      ? Boolean(next.songBloomAutoCycle)
      : (next.autoCycle !== undefined ? Boolean(next.autoCycle) : config.autoCycle);

    const needRepopulate = nextScene !== config.scene || Math.abs(nextDensity - config.density) > 0.04 || (nextEnabled && !config.enabled);
    config = {
      enabled: nextEnabled,
      scene: nextScene,
      tone: nextTone,
      density: nextDensity,
      showDecorations: nextDecor,
      typingFx: nextTyping,
      cursorFx: nextCursor,
      autoCycle: nextCycle,
    };
    if (needRepopulate) cycleAcc = 0;
    syncSceneAttributes();
    renderMenu();
    if (config.enabled) {
      retireStandaloneBloom();
      if (needRepopulate) populate();
      sync();
      start();
    } else {
      stop(true);
    }
  }

  function setThemeDark(isDark) {
    const nextDark = Boolean(isDark);
    if (nextDark === hostDark) return;
    hostDark = nextDark;
    syncSceneAttributes();
  }

  let mounted = false;
  return {
    async mount() {
      if (mounted || disposed) return;
      mounted = true;
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('keydown', onKeyDown, { passive: true, capture: true });
      document.addEventListener('visibilitychange', onVis);
      motionQuery.addEventListener?.('change', onMotion);
      await loadSprites();
      if (!disposed) sync();
    },
    sync,
    updateConfig,
    setThemeDark,
    triggerBurst(x = null) { spawnTypingBurst(x); },
    getState() {
      return {
        ...config,
        hostDark,
        effectiveTone: isInkTone() ? 'ink' : 'paper',
        mounted: Boolean(host?.isConnected),
        running: Boolean(rafId),
        hasTarget: Boolean(target?.isConnected),
        counts: {
          petals: petals.length,
          birds: birds.length,
          butterflies: butterflies.length,
          fireflies: fireflies.length,
          snowflakes: snowflakes.length,
          plumPetals: plumPetals.length,
          raindrops: raindrops.length,
          ripples: ripples.length,
          bambooLeaves: bambooLeaves.length,
          lanterns: lanterns.length,
          embers: embers.length,
          bursts: burstItems.length,
        },
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop(true);
      if (fadeRaf) { cancelAnimationFrame(fadeRaf); fadeRaf = 0; }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('visibilitychange', onVis);
      motionQuery.removeEventListener?.('change', onMotion);
      host?.remove();
      host = null;
      shadow = null;
    },
  };
}
