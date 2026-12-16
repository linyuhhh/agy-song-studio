// Pure Ten-Dynasties Beautification Runtime for 华夏雅境 · 十朝风华 (agy-song-studio)
// Beautification ONLY: 10 dynasties (24 themes), 11 lazy-loaded Q90 HD museum scrolls + thumbnail gallery
// + smooth crossfade + custom wallpaper, independent sidebar translucency, local Chinese fonts,
// sculpted Book Craft details, carved dynasty seals, and 10-scene 30FPS animations.
// Zero telemetry, zero backdrop-filter lag, zero PowerTools interference.

export function pageInstallSongStudioRuntime(
  owner,
  hash,
  bindingName,
  initialSettings,
  themesList,
  dynastiesList,
  fontPresets,
  builtinScrolls,
  songBloomScenes,
  createSongBloomEngineFn,
) {
  if (globalThis.__agySongStudioRuntime?.owner > owner) return 'superseded';
  if (globalThis.__agySongStudioRuntime?.owner === owner && globalThis.__agySongStudioRuntime?.hash === hash) return true;
  globalThis.__agySongStudioRuntime?.dispose?.();

  // Clean up any legacy monitor / PowerTools-fusion nodes left over from earlier v1.0.0
  for (const legacyId of ['agy-song-pt-fusion-style', 'agy-song-monitor-nav', 'agy-song-monitor-overlay', 'agy-song-capsule-host']) {
    try { document.getElementById(legacyId)?.remove(); } catch {}
  }
  document.documentElement.removeAttribute('data-agy-song-monitor-open');

  const themeMap = Object.fromEntries((themesList || []).map(t => [t.id, t]));
  const dynastyMap = Object.fromEntries((dynastiesList || []).map(d => [d.id, d]));
  const fontMap = Object.fromEntries((fontPresets || []).map(f => [f.id, f]));
  const scrollMap = Object.fromEntries((builtinScrolls || []).map(s => [s.id, s]));

  let settings = { ...(initialSettings || {}) };
  let localRev = 0;
  let lastSidecarRev = 0;
  let scrollCatalog = (builtinScrolls || []).map(s => ({
    id: s.id, name: s.name, desc: s.desc, dynasty: s.dynasty, seal: s.seal || '', tone: s.tone, kind: s.kind, builtin: true,
  }));
  let scrollThumbs = {};
  let activeScrollId = '';
  let activeScrollUri = '';
  let introScrollUri = '';
  let activeDynastyTab = '';
  let showAllScrolls = false;
  let songBloomAssets = null;
  let disposed = false;

  const nativeBodyClasses = {
    dark: document.body.classList.contains('dark'),
    darkTheme: document.body.classList.contains('dark-theme'),
    themeDark: document.body.classList.contains('theme-dark'),
    themeLight: document.body.classList.contains('theme-light'),
  };
  const nativeHtmlClasses = {
    dark: document.documentElement.classList.contains('dark'),
    darkTheme: document.documentElement.classList.contains('dark-theme'),
    themeDark: document.documentElement.classList.contains('theme-dark'),
    themeLight: document.documentElement.classList.contains('theme-light'),
  };

  const getTheme = () => themeMap[settings.themeId] || themeMap.ruyao || themesList[0];
  const getFont = () => fontMap[settings.fontPreset] || fontMap.native || fontPresets[0];
  const isDarkTheme = () => Boolean(getTheme()?.dark);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hexToRgba = (hex, alpha) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    const a = Math.max(0, Math.min(1, Number(alpha) || 0)).toFixed(3);
    if (!m) return `rgba(20, 24, 28, ${a})`;
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  };

  const invokeSidecar = payload => {
    const fn = globalThis[bindingName];
    if (typeof fn === 'function') fn(JSON.stringify(payload));
  };

  // ---------------- Toast ----------------
  let toastHost = null;
  let toastTimer = null;
  const showToast = (msg, isError = false) => {
    if (disposed || !msg) return;
    if (!toastHost || !toastHost.isConnected) {
      toastHost = document.createElement('div');
      toastHost.id = 'agy-song-toast';
      toastHost.style.cssText = 'position:fixed;bottom:22px;right:22px;z-index:2147483645;pointer-events:none;';
      toastHost.attachShadow({ mode: 'open' });
      document.body.appendChild(toastHost);
    }
    const th = getTheme();
    const v = th.vars;
    toastHost.shadowRoot.innerHTML = `
      <style>
        .t {
          display:inline-flex;align-items:center;gap:8px;max-width:340px;padding:9px 14px;border-radius:10px;
          background:${v.card};color:${v.fg};border:1px solid ${isError ? v.error : v.borderStrong};
          box-shadow:0 10px 28px rgba(0,0,0,${th.dark ? 0.44 : 0.14});
          font-family:${getFont().body};font-size:12.5px;line-height:1.45;
        }
        .seal {
          width:19px;height:19px;border-radius:4.5px;flex:none;display:inline-flex;align-items:center;justify-content:center;
          background:${isError ? v.error : v.seal};color:#fbf5ea;font-size:11px;font-weight:700;font-family:KaiTi,STKaiti,serif;
          box-shadow:inset 0 0 0 1px rgba(255,245,230,0.42);
        }
      </style>
      <div class="t"><span class="seal">${esc(th.seal || '宋')}</span><span>${esc(msg)}</span></div>
    `;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastHost?.remove(); toastHost = null; }, 2600);
  };

  // ---------------- True 3D WebGL2 Perspective Fly-Through Cinema Intro ----------------
  const INTRO_SESSION_KEY = '__agySongIntroPlayed_v6';
  let introHost = null;
  let introTimers = [];
  let introRaf = 0;
  let introKeyHandler = null;
  let introGlCleanup = null;
  let introPlaying = false;

  const disposeIntro = () => {
    if (introRaf) { cancelAnimationFrame(introRaf); introRaf = 0; }
    for (const tid of introTimers) clearTimeout(tid);
    introTimers = [];
    if (introKeyHandler) {
      window.removeEventListener('keydown', introKeyHandler, true);
      introKeyHandler = null;
    }
    if (introGlCleanup) {
      safe(introGlCleanup);
      introGlCleanup = null;
    }
    introHost?.remove();
    introHost = null;
    introPlaying = false;
  };

  const playIntroAnimation = ({ force = false } = {}) => {
    if (disposed || settings.enabled === false) return false;
    if (!force && settings.introAnimationEnabled === false) return false;
    const uri = introScrollUri || (activeScrollId === 'jiangshan' ? activeScrollUri : '');
    if (!uri) return false;
    if (!force) {
      try {
        if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return false;
        sessionStorage.setItem(INTRO_SESSION_KEY, '1');
      } catch {}
    }
    disposeIntro();
    introPlaying = true;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const host = document.createElement('div');
    host.id = 'agy-song-intro-overlay';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:auto;contain:strict;overflow:hidden;';
    const sr = host.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>.st{position:fixed;inset:0;cursor:pointer;user-select:none;opacity:1;transition:opacity 0.85s cubic-bezier(0.22,1,0.36,1);background:#efeae0;}.st.f{opacity:0;pointer-events:none;}canvas{display:block;width:100%;height:100%;}</style><div class="st" id="st"><canvas id="cv"></canvas></div>`;
    const st = sr.getElementById('st');
    const cv = sr.getElementById('cv');

    const finish = (fast = false) => {
      if (!st || st.classList.contains('f')) return;
      if (introRaf) { cancelAnimationFrame(introRaf); introRaf = 0; }
      if (fast) st.style.transitionDuration = '0.26s';
      st.classList.add('f');
      introTimers.push(setTimeout(disposeIntro, fast ? 290 : 880));
    };
    st.onclick = () => finish(true);
    introKeyHandler = ev => { if (ev.key === 'Escape' || ev.key === ' ' || ev.key === 'Enter') finish(true); };
    window.addEventListener('keydown', introKeyHandler, true);
    introHost = host;
    document.body.appendChild(host);

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const vw = Math.max(800, window.innerWidth || 1280);
    const vh = Math.max(500, window.innerHeight || 720);
    cv.width = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);

    const img = new Image();
    img.src = uri;
    const gl = !reduced ? cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }) : null;

    if (!gl) {
      const c2 = cv.getContext('2d');
      img.onload = () => {
        if (!c2 || disposed || !introPlaying) return;
        const ir = img.naturalWidth / Math.max(1, img.naturalHeight), vr = cv.width / Math.max(1, cv.height);
        const dw = ir > vr ? cv.height * ir : cv.width, dh = ir > vr ? cv.height : cv.width / ir;
        c2.drawImage(img, (cv.width - dw) * 0.5, (cv.height - dh) * 0.5, dw, dh);
      };
      introTimers.push(setTimeout(() => finish(false), 1100));
      return true;
    }

    const mkSh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'sh');
      return s;
    };
    const mkProg = (vs, fs) => {
      const p = gl.createProgram();
      const sv = mkSh(gl.VERTEX_SHADER, vs), sf = mkSh(gl.FRAGMENT_SHADER, fs);
      gl.attachShader(p, sv); gl.attachShader(p, sf); gl.linkProgram(p);
      gl.deleteShader(sv); gl.deleteShader(sf);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'lk');
      return p;
    };
    const mPersp = (fov, asp, n, f) => {
      const t = 1 / Math.tan(fov * 0.5), nf = 1 / (n - f);
      return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
    };
    const mLookAt = (e, t, up) => {
      let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = Math.hypot(zx, zy, zz) || 1;
      zx /= l; zy /= l; zz /= l;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
    };
    const mMul = (a, b) => {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    };

    const FS_NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,-.6,.6,.8);for(int i=0;i<4;i++){v+=a*vn(p);p=r*p*2.03+vec2(1.7,9.2);a*=.5;}return v;}`;
    const VS_TRI = `#version 300 es\nprecision highp float;const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));out vec2 vUv;void main(){vec2 p=P[gl_VertexID];vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

    let skyProg, waterProg, mtnProg, cloudProg, decoProg, postProg;
    try {
      skyProg = mkProg(VS_TRI, `#version 300 es\nprecision highp float;in vec2 vUv;out vec4 fragColor;uniform vec2 uRes;uniform float uTime,uPitch,uYaw;${FS_NOISE}void main(){float h=clamp(vUv.y-uPitch*.30,0.,1.);vec3 col=mix(vec3(.946,.928,.878),vec3(.892,.912,.882),smoothstep(.08,.58,h));col=mix(col,vec3(.796,.864,.862),smoothstep(.52,1.,h));vec2 sp=vec2(.58-uYaw*.42,.80-uPitch*.26);float sd=length(vec2((vUv.x-sp.x)*(uRes.x/max(1.,uRes.y)),vUv.y-sp.y));col+=vec3(1.,.945,.82)*exp(-sd*2.3)*.34;float ray=fbm(vec2(dot(vUv-sp,normalize(vec2(.78,.62)))*6.8+uTime*.035,1.4));col+=vec3(1.,.96,.85)*smoothstep(.36,.78,ray)*exp(-sd*1.65)*smoothstep(.18,.92,vUv.y)*.16;vec2 cu=vec2(vUv.x*2.2+uTime*.022+uYaw*.45,vUv.y*2.4-uPitch*.35);vec2 w=vec2(fbm(cu+vec2(1.2,3.8)),fbm(cu+vec2(4.7,2.1)));col=mix(col,vec3(.985,.974,.942),smoothstep(.45,.94,vUv.y)*smoothstep(.38,.78,fbm(cu+w*.85))*.56);fragColor=vec4(col,1.);}`);
      waterProg = mkProg(`#version 300 es\nprecision highp float;layout(location=0)in vec3 aPos;layout(location=1)in vec2 aUv;uniform mat4 uVP;out vec3 vWorld;void main(){vWorld=aPos;gl_Position=uVP*vec4(aPos,1.);}`, `#version 300 es\nprecision highp float;in vec3 vWorld;out vec4 fragColor;uniform vec3 uCamPos;uniform float uTime;${FS_NOISE}void main(){float dist=length(vWorld-uCamPos);vec2 wp=vWorld.xz*vec2(.42,.92);float rip=fbm(wp+vec2(uTime*.16,-uTime*.24)),rip2=fbm(wp*2.5-vec2(uTime*.22,uTime*.14));float cr=exp(-pow((vWorld.x-sin(vWorld.z*.14)*1.4)*.22,2.));vec3 col=mix(vec3(.755,.818,.794),vec3(.878,.888,.846),.34+.36*rip);col+=vec3(.98,.95,.86)*smoothstep(.62,.88,sin(vWorld.z*3.8+rip*5.2-uTime*.9)*.5+.5)*(.04+.08*cr)*exp(-dist*.045);col+=vec3(1.,.955,.84)*smoothstep(.50,.82,rip*.6+rip2*.4)*(.25+.75*cr)*.22;col=mix(col,vec3(.942,.925,.875),clamp(1.-exp(-dist*dist*.0014),0.,.96));fragColor=vec4(col,1.);}`);
      mtnProg = mkProg(`#version 300 es\nprecision highp float;layout(location=0)in vec3 aPos;layout(location=1)in vec2 aUv;uniform mat4 uVP;uniform vec3 uCardPos;uniform vec2 uCardSize;uniform float uCurve,uReflect;out vec2 vUv;out vec3 vWorld;void main(){float xOff=(aUv.x-.5)*uCardSize.x;vec3 wp=vec3(uCardPos.x+xOff,(uReflect>.5?.02:uCardPos.y)+(uReflect>.5?-aUv.y*uCardSize.y*.44:aUv.y*uCardSize.y),uCardPos.z+xOff*xOff*uCurve);vWorld=wp;vUv=aUv;gl_Position=uVP*vec4(wp,1.);}`, `#version 300 es\nprecision highp float;in vec2 vUv;in vec3 vWorld;out vec4 fragColor;uniform sampler2D uTex;uniform vec3 uCamPos;uniform vec4 uUvRect;uniform float uFlipX,uOpacity,uFogDensity,uTintMix,uBotFeather,uReflect,uTime;float mAlpha(vec3 c,vec2 uv){vec3 s=mix(vec3(.908,.890,.832),vec3(.840,.860,.824),smoothstep(.20,.82,uv.y));float d=length((c-s)*vec3(1.22,1.10,1.46)),lu=dot(c,vec3(.299,.587,.114)),sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));return clamp(max(smoothstep(.085,.175,d+sa*.46+max(0.,.82-lu)*.68)*(1.-smoothstep(.255,.312,uv.y)),1.-smoothstep(0.,.048,uv.y)),0.,1.);}void main(){float lx=uFlipX>.5?1.-vUv.x:vUv.x;vec2 tuv=vec2(uUvRect.x+lx*uUvRect.z,uUvRect.y+vUv.y*uUvRect.w);float dist=length(vWorld-uCamPos);if(uReflect>.5)tuv.x=clamp(tuv.x+sin(vUv.y*42.+uTime*2.2+vWorld.x*1.4)*.0028*(.3+vUv.y),uUvRect.x+.002,uUvRect.x+uUvRect.z-.002);float nc=(1.-smoothstep(.9,2.7,dist))*.0028;vec3 col;if(nc>.0005||uReflect>.5){float b=uReflect>.5?.0022:nc;col=texture(uTex,tuv).rgb*.36+texture(uTex,clamp(tuv+vec2(b,0.),.003,.997)).rgb*.22+texture(uTex,clamp(tuv+vec2(-b,0.),.003,.997)).rgb*.22+texture(uTex,clamp(tuv+vec2(0.,b*1.2),.003,.997)).rgb*.10+texture(uTex,clamp(tuv+vec2(0.,-b*1.2),.003,.997)).rgb*.10;}else col=texture(uTex,tuv).rgb;float a=mAlpha(col,tuv)*smoothstep(0.,.09,vUv.x)*(1.-smoothstep(.91,1.,vUv.x))*(uBotFeather>0.?smoothstep(0.,uBotFeather,vUv.y):1.)*smoothstep(.75,2.05,dist)*uOpacity;if(uReflect>.5){a*=(1.-smoothstep(.10,.85,vUv.y))*smoothstep(0.,.08,vUv.y)*.34;col=mix(col,vec3(.76,.83,.80),.32);}if(a<.008)discard;float lu=dot(col,vec3(.299,.587,.114));col=mix(vec3(lu),col,1.08);vec3 fc=mix(vec3(.942,.926,.878),vec3(.805,.872,.856),uTintMix);col=mix(col,fc,clamp((1.-exp(-dist*dist*uFogDensity))*.68,0.,.72));fragColor=vec4(col,a);}`);
      cloudProg = mkProg(`#version 300 es\nprecision highp float;layout(location=0)in vec3 aPos;layout(location=1)in vec2 aUv;uniform mat4 uVP;uniform vec3 uCardPos;uniform vec2 uCardSize;out vec2 vUv;out vec3 vWorld;void main(){vec3 wp=uCardPos+vec3((aUv.x-.5)*uCardSize.x,(aUv.y-.5)*uCardSize.y,0.);vWorld=wp;vUv=aUv;gl_Position=uVP*vec4(wp,1.);}`, `#version 300 es\nprecision highp float;in vec2 vUv;in vec3 vWorld;out vec4 fragColor;uniform vec3 uCamPos;uniform float uTime,uSeed,uOpacity,uPartOpen;${FS_NOISE}void main(){float zd=uCamPos.z-vWorld.z;if(zd<.25)discard;vec2 p=vUv*2.-1.;float ph=smoothstep(.18,.78,length(p*vec2(.82,1.25))),mk=1.-smoothstep(.18,.98,length(p*vec2(.92,1.18)));vec2 nu=vUv*vec2(3.4,2.)+vec2(uTime*.055+uSeed,uSeed*.7),w=vec2(fbm(nu+vec2(1.1,2.3)),fbm(nu+vec2(4.2,1.9)));float a=smoothstep(.32,.78,fbm(nu+w*.92))*mk*mix(1.,ph,uPartOpen*.82)*smoothstep(.25,2.2,zd)*(1.-smoothstep(16.,26.,zd))*uOpacity;if(a<.008)discard;fragColor=vec4(mix(vec3(.955,.952,.922),vec3(.996,.984,.952),smoothstep(.25,.85,vUv.y)),a);}`);
      decoProg = mkProg(`#version 300 es\nprecision highp float;layout(location=0)in vec2 aLocal;layout(location=1)in vec3 aCenter;layout(location=2)in vec4 aMeta;uniform mat4 uVP;uniform vec3 uCamRight,uCamUp;uniform float uTime;out vec2 vLocal;out vec4 vMeta;void main(){vec3 pos=aCenter;if(aMeta.z>.5){float t=uTime*aMeta.w;pos+=vec3(sin(t*.7+aMeta.y)*1.4-t*.55,cos(t*.9+aMeta.y)*.28+t*.14,-t*.75);}else{pos+=vec3(sin(uTime*.65+aMeta.y)*.22,cos(uTime*.5+aMeta.y*1.7)*.16+uTime*.06,0.);}vLocal=aLocal;vMeta=aMeta;gl_Position=uVP*vec4(pos+(uCamRight*aLocal.x+uCamUp*aLocal.y)*aMeta.x,1.);}`, `#version 300 es\nprecision highp float;in vec2 vLocal;in vec4 vMeta;out vec4 fragColor;uniform float uTime,uGlobalAlpha;void main(){if(vMeta.z>.5){float fl=sin(uTime*5.6+vMeta.y*3.1)*.34,ax=abs(vLocal.x),wc=fl*ax*ax+.14*sin(ax*3.14159),th=mix(.11,.025,clamp(ax,0.,1.));float a=clamp(max((1.-smoothstep(th,th+.05,abs(vLocal.y-wc)))*(1.-smoothstep(.86,.98,ax)),1.-smoothstep(.12,.22,length(vLocal*vec2(1.4,2.6)))),0.,1.)*.72*uGlobalAlpha;if(a<.02)discard;fragColor=vec4(.16,.22,.21,a);}else{float a=exp(-dot(vLocal,vLocal)*5.2)*.42*(.55+.45*sin(uTime*2.8+vMeta.y*6.))*uGlobalAlpha;if(a<.015)discard;fragColor=vec4(1.,.95,.78,a);}}`);
      postProg = mkProg(VS_TRI, `#version 300 es\nprecision highp float;in vec2 vUv;out vec4 fragColor;uniform sampler2D uTex;uniform vec2 uRes,uImgSize;uniform float uProgress;${FS_NOISE}vec2 coverUv(vec2 uv){float va=uRes.x/max(1.,uRes.y),ia=uImgSize.x/max(1.,uImgSize.y);vec2 s=va>ia?vec2(1.,ia/va):vec2(va/ia,1.);return(uv-.5)*s+.5;}void main(){float u=clamp(uProgress,0.,1.);float om=1.-smoothstep(0.,.11,u-(length(vUv-.5)*.09+fbm(vUv*3.8+vec2(1.4,2.7))*.045-.03));float fin=smoothstep(.80,.98,u);vec2 fuv=clamp((coverUv(vUv)-.5)/mix(1.06,1.,smoothstep(.80,1.,u))+.5,vec2(.002),vec2(.998));vec3 fc=texture(uTex,fuv).rgb;float vig=smoothstep(.56,1.24,length((vUv-.5)*vec2(1.16,1.)))*(1.-fin)*.14;vec3 col=vec3(.956,.944,.904);float a=0.;if(vig>.002){col=vec3(.28,.25,.20);a=vig;}if(om>.002){col=mix(col,vec3(.958,.946,.908),om/max(.001,om+a*(1.-om)));a=om+a*(1.-om);}if(fin>.002){col=mix(col,fc,fin);a=max(a,fin);}if(a<.004)discard;fragColor=vec4(col,a);}`);
    } catch {
      finish(true);
      return false;
    }

    const mkGrid = (cols, rows, ground) => {
      const verts = [], idx = [];
      for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
        const u = c / cols, v = r / rows;
        if (ground) verts.push((u - 0.5) * 68, 0, -v * 52 + 8, u, v);
        else verts.push(u - 0.5, v, 0, u, v);
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
        idx.push(a, b, d, b, e, d);
      }
      const vao = gl.createVertexArray(), vbo = gl.createBuffer(), ebo = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao, vbo, ebo, count: idx.length };
    };
    const mkDeco = () => {
      const verts = [], idx = [];
      let vb = 0;
      const push = (cx, cy, cz, sc, ph, k, sp) => {
        for (const [lx, ly] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) verts.push(lx, ly, cx, cy, cz, sc, ph, k, sp);
        idx.push(vb, vb + 1, vb + 2, vb + 1, vb + 3, vb + 2); vb += 4;
      };
      for (const [x, y, z, s, ph, sp] of [
        [2.1, 2.3, -3.6, 0.14, 0.2, 0.56], [2.6, 2.5, -4.2, 0.12, 1.1, 0.53], [1.6, 2.1, -4.6, 0.13, 2.0, 0.58],
        [-1.3, 2.9, -8.8, 0.15, 0.8, 0.50], [-0.7, 3.1, -9.4, 0.13, 1.9, 0.48], [-1.9, 2.7, -10.0, 0.12, 2.9, 0.52],
        [2.6, 3.6, -15.2, 0.16, 0.4, 0.46], [3.3, 3.8, -16.0, 0.14, 1.6, 0.44], [1.9, 3.4, -16.6, 0.14, 2.6, 0.48],
      ]) push(x, y, z, s, ph, 1.0, sp);
      for (let i = 0; i < 42; i++) {
        const f = v => v - Math.floor(v);
        const r1 = f(Math.sin(i * 12.9898) * 43758.5453), r2 = f(Math.sin(i * 78.233 + 1.7) * 43758.5453), r3 = f(Math.sin(i * 39.425 + 4.3) * 43758.5453);
        push((r1 - 0.5) * 9.5, 0.6 + r2 * 4.2, 3.2 - r3 * 22.0, 0.055 + (i % 4) * 0.018, i * 0.73, 0.0, 0.0);
      }
      const vao = gl.createVertexArray(), vbo = gl.createBuffer(), ebo = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 8);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao, vbo, ebo, count: idx.length };
    };

    const waterMesh = mkGrid(14, 14, true), cardMesh = mkGrid(20, 2, false), cloudMesh = mkGrid(2, 2, false), decoMesh = mkDeco();
    const CARDS = [
      { pos: [0.0, 0.3, -34.0], size: [46.0, 12.6], curve: 0.005, uv: [0.00, 0, 1.00, 0.31], flip: 0, fog: 0.00045, tint: 0.62, bf: 0.12, op: 0.95, ref: 0 },
      { pos: [-9.2, 0.1, -28.0], size: [30.0, 9.8], curve: 0.008, uv: [0.00, 0, 0.84, 0.31], flip: 1, fog: 0.00058, tint: 0.48, bf: 0.11, op: 0.97, ref: 1 },
      { pos: [9.5, 0.1, -25.0], size: [29.0, 9.4], curve: 0.009, uv: [0.16, 0, 0.84, 0.31], flip: 0, fog: 0.00062, tint: 0.42, bf: 0.11, op: 0.98, ref: 1 },
      { pos: [-6.8, -0.1, -20.2], size: [21.0, 7.6], curve: 0.013, uv: [0.00, 0, 0.62, 0.31], flip: 0, fog: 0.00075, tint: 0.28, bf: 0.09, op: 0.99, ref: 1 },
      { pos: [7.0, -0.1, -17.6], size: [20.0, 7.3], curve: 0.014, uv: [0.38, 0, 0.62, 0.31], flip: 0, fog: 0.00080, tint: 0.24, bf: 0.09, op: 0.99, ref: 1 },
      { pos: [-0.8, -0.1, -14.8], size: [16.5, 6.2], curve: 0.016, uv: [0.14, 0, 0.72, 0.31], flip: 1, fog: 0.00088, tint: 0.20, bf: 0.08, op: 1.00, ref: 1 },
      { pos: [-5.4, -0.15, -10.8], size: [14.5, 6.0], curve: 0.020, uv: [0.00, 0, 0.54, 0.31], flip: 0, fog: 0.00095, tint: 0.16, bf: 0.08, op: 1.00, ref: 1 },
      { pos: [5.2, -0.15, -8.4], size: [13.8, 5.8], curve: 0.022, uv: [0.46, 0, 0.54, 0.31], flip: 0, fog: 0.00100, tint: 0.14, bf: 0.08, op: 1.00, ref: 1 },
      { pos: [-4.2, -0.18, -4.6], size: [11.2, 5.2], curve: 0.026, uv: [0.00, 0, 0.44, 0.31], flip: 0, fog: 0.00105, tint: 0.10, bf: 0.07, op: 1.00, ref: 1 },
      { pos: [4.0, -0.18, -2.4], size: [10.6, 5.0], curve: 0.028, uv: [0.56, 0, 0.44, 0.31], flip: 0, fog: 0.00105, tint: 0.09, bf: 0.07, op: 1.00, ref: 1 },
      { pos: [-3.1, -0.20, 0.4], size: [8.2, 4.2], curve: 0.032, uv: [0.00, 0, 0.38, 0.30], flip: 0, fog: 0.00105, tint: 0.06, bf: 0.05, op: 1.00, ref: 1 },
      { pos: [3.0, -0.20, 1.8], size: [7.8, 4.0], curve: 0.032, uv: [0.62, 0, 0.38, 0.30], flip: 0, fog: 0.00105, tint: 0.06, bf: 0.05, op: 1.00, ref: 1 },
      { pos: [-2.4, -0.22, 3.3], size: [6.2, 3.3], curve: 0.036, uv: [0.00, 0, 0.32, 0.29], flip: 0, fog: 0.00105, tint: 0.04, bf: 0.04, op: 1.00, ref: 0 },
    ];
    const CLOUDS = [
      { pos: [0.0, 2.9, -21.8], size: [34.0, 7.6], seed: 0.9, op: 0.50 },
      { pos: [-0.6, 2.3, -12.4], size: [23.0, 6.2], seed: 3.1, op: 0.58 },
      { pos: [0.5, 1.8, -6.2], size: [16.5, 5.0], seed: 6.4, op: 0.62 },
      { pos: [-0.3, 1.4, -0.6], size: [12.5, 4.2], seed: 9.2, op: 0.65 },
    ];
    const DRAW_ITEMS = [...CARDS.map(d => ({ k: 0, z: d.pos[2], d })), ...CLOUDS.map(d => ({ k: 1, z: d.pos[2], d }))].sort((a, b) => a.z - b.z);

    const loc = (p, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));
    const skyU = loc(skyProg, ['uRes', 'uTime', 'uPitch', 'uYaw']);
    const watU = loc(waterProg, ['uVP', 'uCamPos', 'uTime']);
    const mtnU = loc(mtnProg, ['uTex', 'uVP', 'uCardPos', 'uCardSize', 'uCurve', 'uCamPos', 'uUvRect', 'uFlipX', 'uOpacity', 'uFogDensity', 'uTintMix', 'uBotFeather', 'uReflect', 'uTime']);
    const cldU = loc(cloudProg, ['uVP', 'uCardPos', 'uCardSize', 'uCamPos', 'uTime', 'uSeed', 'uOpacity', 'uPartOpen']);
    const decU = loc(decoProg, ['uVP', 'uCamRight', 'uCamUp', 'uTime', 'uGlobalAlpha']);
    const pstU = loc(postProg, ['uTex', 'uRes', 'uImgSize', 'uProgress']);

    let tex = null;
    introGlCleanup = () => {
      for (const p of [skyProg, waterProg, mtnProg, cloudProg, decoProg, postProg]) gl.deleteProgram(p);
      for (const m of [waterMesh, cardMesh, cloudMesh, decoMesh]) {
        gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo); gl.deleteBuffer(m.ebo);
      }
      if (tex) { gl.deleteTexture(tex); tex = null; }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };

    const startGlLoop = () => {
      if (disposed || !introPlaying) return;
      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.disable(gl.DEPTH_TEST);

      const DURATION = 5800; // 5.8s speed-ramped true-3D canyon fly-through + 0.85s mist settle
      const t0 = performance.now();
      const tickGl = now => {
        if (disposed || !introPlaying) return;
        const dt = (now - t0) / 1000;
        const u = Math.min(1, Math.max(0, (now - t0) / DURATION));
        const sCurve = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const rush = 0.52 * sCurve + 0.48 * (1 - Math.pow(1 - u, 3.2));
        const camZ = 5.4 - rush * 12.8;
        const camX = -0.95 * Math.cos(u * Math.PI * 1.45) * (1 - u * 0.55) + 0.85 * Math.sin(u * Math.PI * 2.1) * (1 - u * 0.62);
        const camY = 0.92 + 2.15 * Math.pow(sCurve, 1.25) - 0.22 * Math.sin(u * Math.PI * 2.2);
        const tgtZ = camZ - 12.5;
        const tgtX = 0.65 * Math.sin(u * Math.PI * 1.55) * (1 - u * 0.68);
        const tgtY = 1.40 + 0.72 * Math.sin(u * Math.PI * 0.85);
        const bank = 0.062 * Math.sin(u * Math.PI * 2.0) * (1 - Math.pow(u, 2.0));
        const V = mLookAt([camX, camY, camZ], [tgtX, tgtY, tgtZ], [Math.sin(bank), Math.cos(bank), 0]);
        const VP = mMul(mPersp((55 - 7 * sCurve) * Math.PI / 180, cv.width / Math.max(1, cv.height), 0.15, 85), V);

        gl.viewport(0, 0, cv.width, cv.height);
        gl.useProgram(skyProg);
        gl.uniform2f(skyU.uRes, cv.width, cv.height); gl.uniform1f(skyU.uTime, dt);
        gl.uniform1f(skyU.uPitch, (tgtY - camY) / 12.5); gl.uniform1f(skyU.uYaw, (tgtX - camX) / 12.5);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.useProgram(waterProg);
        gl.uniformMatrix4fv(watU.uVP, false, VP); gl.uniform3f(watU.uCamPos, camX, camY, camZ); gl.uniform1f(watU.uTime, dt);
        gl.bindVertexArray(waterMesh.vao); gl.drawElements(gl.TRIANGLES, waterMesh.count, gl.UNSIGNED_SHORT, 0);

        for (const it of DRAW_ITEMS) {
          if (it.z > camZ - 0.25) continue;
          const c = it.d;
          if (it.k === 0) {
            gl.useProgram(mtnProg);
            gl.uniform1i(mtnU.uTex, 0); gl.uniformMatrix4fv(mtnU.uVP, false, VP);
            gl.uniform3f(mtnU.uCardPos, c.pos[0], c.pos[1], c.pos[2]); gl.uniform2f(mtnU.uCardSize, c.size[0], c.size[1]);
            gl.uniform1f(mtnU.uCurve, c.curve); gl.uniform3f(mtnU.uCamPos, camX, camY, camZ);
            gl.uniform4f(mtnU.uUvRect, c.uv[0], c.uv[1], c.uv[2], c.uv[3]); gl.uniform1f(mtnU.uFlipX, c.flip);
            gl.uniform1f(mtnU.uOpacity, c.op); gl.uniform1f(mtnU.uFogDensity, c.fog);
            gl.uniform1f(mtnU.uTintMix, c.tint); gl.uniform1f(mtnU.uBotFeather, c.bf); gl.uniform1f(mtnU.uTime, dt);
            gl.bindVertexArray(cardMesh.vao);
            if (c.ref) { gl.uniform1f(mtnU.uReflect, 1.0); gl.drawElements(gl.TRIANGLES, cardMesh.count, gl.UNSIGNED_SHORT, 0); }
            gl.uniform1f(mtnU.uReflect, 0.0); gl.drawElements(gl.TRIANGLES, cardMesh.count, gl.UNSIGNED_SHORT, 0);
          } else {
            const part = Math.max(0, Math.min(1, 1 - (camZ - c.pos[2] - 1.0) / 4.8));
            gl.useProgram(cloudProg);
            gl.uniformMatrix4fv(cldU.uVP, false, VP); gl.uniform3f(cldU.uCardPos, c.pos[0], c.pos[1], c.pos[2]);
            gl.uniform2f(cldU.uCardSize, c.size[0], c.size[1]); gl.uniform3f(cldU.uCamPos, camX, camY, camZ);
            gl.uniform1f(cldU.uTime, dt); gl.uniform1f(cldU.uSeed, c.seed); gl.uniform1f(cldU.uOpacity, c.op); gl.uniform1f(cldU.uPartOpen, part);
            gl.bindVertexArray(cloudMesh.vao); gl.drawElements(gl.TRIANGLES, cloudMesh.count, gl.UNSIGNED_SHORT, 0);
          }
        }

        const decoA = Math.min(1, u * 5.0) * (1 - Math.max(0, (u - 0.78) / 0.16));
        if (decoA > 0.01) {
          gl.useProgram(decoProg);
          gl.uniformMatrix4fv(decU.uVP, false, VP);
          gl.uniform3f(decU.uCamRight, V[0], V[4], V[8]); gl.uniform3f(decU.uCamUp, V[1], V[5], V[9]);
          gl.uniform1f(decU.uTime, dt); gl.uniform1f(decU.uGlobalAlpha, decoA);
          gl.bindVertexArray(decoMesh.vao); gl.drawElements(gl.TRIANGLES, decoMesh.count, gl.UNSIGNED_SHORT, 0);
        }

        gl.bindVertexArray(null);
        gl.useProgram(postProg);
        gl.uniform1i(pstU.uTex, 0); gl.uniform2f(pstU.uRes, cv.width, cv.height);
        gl.uniform2f(pstU.uImgSize, img.naturalWidth || 1344, img.naturalHeight || 756); gl.uniform1f(pstU.uProgress, u);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (u < 1) {
          introRaf = requestAnimationFrame(tickGl);
        } else {
          introRaf = 0;
          introTimers.push(setTimeout(() => finish(false), 320));
        }
      };
      introRaf = requestAnimationFrame(tickGl);
    };

    if (img.complete && img.naturalWidth > 0) startGlLoop();
    else img.onload = startGlLoop;
    return true;
  };

  // ---------------- Dynasty Theme & Living Crossfading HD Scroll Engine ----------------
  let themeStyleEl = null;
  let scrollLayerEl = null;
  let scrollBufs = [null, null];
  let activeBufIdx = 0;
  let scrollVeilEl = null;
  let scrollVignetteEl = null;
  let scrollFrameEl = null;
  let colophonHost = null;
  let lastAppliedScrollUri = '';
  let lastThemeIdApplied = '';
  let lastCssSig = '';
  let lastLayerSig = '';
  let lastSidebarSig = '';
  let lastTboSig = '';
  let lastColophonSig = '';
  let bodyModified = false;
  let parallaxX = 0;
  let parallaxY = 0;
  let parallaxRaf = 0;
  let targetPx = 0;
  let targetPy = 0;

  const SHICHEN_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const getShichenLabel = () => {
    const h = new Date().getHours();
    return `${SHICHEN_NAMES[Math.floor(((h + 1) % 24) / 2)]}时${h % 2 === 1 ? '初' : '正'}`;
  };

  const triggerInkTransition = (th) => {
    if (disposed || introPlaying) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.getElementById('agy-song-ink-wipe')?.remove();
    const wipe = document.createElement('div');
    wipe.id = 'agy-song-ink-wipe';
    const v = th.vars;
    const tint = hexToRgba(v.bg, th.dark ? 0.52 : 0.44);
    const edge = hexToRgba(v.primary, th.dark ? 0.24 : 0.16);
    wipe.style.cssText = `position:fixed;inset:0;z-index:2147483630;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 82%, ${edge} 0%, ${tint} 48%, transparent 100%);transition:opacity 0.24s cubic-bezier(0.22,1,0.36,1), transform 0.68s cubic-bezier(0.22,1,0.36,1);transform:scale(0.94);`;
    document.body.appendChild(wipe);
    requestAnimationFrame(() => {
      wipe.style.opacity = '1';
      wipe.style.transform = 'scale(1.06)';
      setTimeout(() => {
        wipe.style.transition = 'opacity 0.46s ease-out, transform 0.56s ease-out';
        wipe.style.opacity = '0';
        wipe.style.transform = 'scale(1.14)';
        setTimeout(() => wipe.remove(), 500);
      }, 170);
    });
  };

  const spawnInkRipple = (x, y) => {
    if (disposed || introPlaying || settings.enabled === false || settings.bookCraft === false) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const th = getTheme();
    const v = th.vars;
    const ring = document.createElement('div');
    const c1 = hexToRgba(v.primary, th.dark ? 0.42 : 0.30);
    const c2 = hexToRgba(v.seal, th.dark ? 0.26 : 0.20);
    ring.style.cssText = `position:fixed;left:${Math.round(x)}px;top:${Math.round(y)}px;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;pointer-events:none;z-index:2147483625;border:1.25px solid ${c1};box-shadow:0 0 12px ${c2}, inset 0 0 8px ${c2};opacity:0.85;transform:scale(0.45);transition:transform 0.72s cubic-bezier(0.16,1,0.3,1), opacity 0.72s ease-out;`;
    document.body.appendChild(ring);
    requestAnimationFrame(() => {
      ring.style.transform = 'scale(4.4)';
      ring.style.opacity = '0';
    });
    setTimeout(() => ring.remove(), 760);
  };

  const onDocPointerMoveParallax = ev => {
    if (disposed || !scrollLayerEl || settings.enabled === false || settings.bookCraft === false) return;
    const nx = (ev.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (ev.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    targetPx = -nx * 7.5;
    targetPy = -ny * 4.5;
    if (!parallaxRaf) {
      const step = () => {
        parallaxRaf = 0;
        if (disposed || !scrollLayerEl) return;
        parallaxX += (targetPx - parallaxX) * 0.08;
        parallaxY += (targetPy - parallaxY) * 0.08;
        scrollLayerEl.style.setProperty('--song-px', `${parallaxX.toFixed(2)}px`);
        scrollLayerEl.style.setProperty('--song-py', `${parallaxY.toFixed(2)}px`);
        if (Math.abs(targetPx - parallaxX) > 0.06 || Math.abs(targetPy - parallaxY) > 0.06) {
          parallaxRaf = requestAnimationFrame(step);
        }
      };
      parallaxRaf = requestAnimationFrame(step);
    }
  };
  const onDocClickRipple = ev => {
    if (ev.button !== 0) return;
    if (studioHost && ev.composedPath?.().includes(studioHost)) return;
    spawnInkRipple(ev.clientX, ev.clientY);
  };
  window.addEventListener('pointermove', onDocPointerMoveParallax, { passive: true });
  document.addEventListener('mousedown', onDocClickRipple, true);

  const syncColophon = () => {
    if (disposed || settings.enabled === false || settings.showColophon === false || window.innerWidth < 960) {
      colophonHost?.remove();
      colophonHost = null;
      lastColophonSig = '';
      return;
    }
    const th = getTheme();
    const v = th.vars;
    const dyn = dynastyMap[th.dynasty];
    const shichen = getShichenLabel();
    const sig = `${th.id}:${shichen}:${settings.bookCraft !== false}`;
    if (colophonHost?.isConnected && sig === lastColophonSig) return;
    lastColophonSig = sig;
    if (!colophonHost || !colophonHost.isConnected) {
      document.getElementById('agy-song-colophon')?.remove();
      colophonHost = document.createElement('div');
      colophonHost.id = 'agy-song-colophon';
      colophonHost.style.cssText = 'position:fixed;top:54px;right:18px;z-index:2;pointer-events:none;user-select:none;';
      colophonHost.attachShadow({ mode: 'open' });
      document.body.appendChild(colophonHost);
    }
    const ink = hexToRgba(v.fg, th.dark ? 0.34 : 0.32);
    const subInk = hexToRgba(v.fgMuted, th.dark ? 0.44 : 0.40);
    const lineCol = hexToRgba(v.primary, th.dark ? 0.24 : 0.20);
    colophonHost.shadowRoot.innerHTML = `
      <style>
        .wrap { display:flex; flex-direction:row-reverse; align-items:flex-start; gap:7px; padding:8px 6px; opacity:0; animation:colFade 0.65s cubic-bezier(0.22,1,0.36,1) forwards; }
        @keyframes colFade { from { opacity:0; transform:translateY(-5px); } to { opacity:1; transform:none; } }
        .col-main { writing-mode:vertical-rl; text-orientation:upright; font-family:"LXGW WenKai","Kaiti SC","STKaiti","KaiTi","Noto Serif SC",serif; font-size:13.5px; letter-spacing:0.24em; color:${ink}; line-height:1.2; text-shadow:${th.dark ? '0 1px 8px rgba(0,0,0,0.55)' : '0 1px 6px rgba(255,252,245,0.75)'}; }
        .col-poem { writing-mode:vertical-rl; text-orientation:upright; font-family:"Noto Serif SC","Songti SC","STSong",serif; font-size:11px; letter-spacing:0.22em; color:${subInk}; padding-top:14px; border-right:1px solid ${lineCol}; padding-right:5px; }
        .col-meta { display:flex; flex-direction:column; align-items:center; gap:5px; padding-top:2px; }
        .mini-seal { width:16px; height:16px; border-radius:3.5px; display:inline-flex; align-items:center; justify-content:center; background:${hexToRgba(v.seal, th.dark ? 0.68 : 0.62)}; color:#fbf5ea; font-size:9.5px; font-weight:700; font-family:KaiTi,STKaiti,serif; box-shadow:inset 0 0 0 1px rgba(255,244,228,0.38); }
        .shichen { writing-mode:vertical-rl; font-size:9.5px; letter-spacing:0.16em; color:${subInk}; font-family:"Noto Serif SC","Songti SC",serif; opacity:0.86; }
      </style>
      <div class="wrap">
        <div class="col-meta"><span class="mini-seal">${esc(th.seal || '宋')}</span><span class="shichen">${esc(shichen)}</span></div>
        <div class="col-main">${esc(dyn ? dyn.name : '')}·${esc(th.name)}</div>
        <div class="col-poem">${esc(th.poem || '')}</div>
      </div>
    `;
  };

  const removeScrollLayer = () => {
    scrollLayerEl?.remove();
    scrollLayerEl = null;
    scrollBufs = [null, null];
    activeBufIdx = 0;
    scrollVeilEl = null;
    scrollVignetteEl = null;
    scrollFrameEl = null;
    lastAppliedScrollUri = '';
    lastLayerSig = '';
  };

  const clearSidebarVars = () => {
    const s = document.documentElement.style;
    s.removeProperty('--song-sidebar-bg');
    s.removeProperty('--song-sidebar-grad');
    s.removeProperty('--song-titlebar-bg');
    lastSidebarSig = '';
  };

  const isDshHost = () => document.documentElement.dataset.agySongHost === 'dsh';
  const nativeDshDarkAttr = document.body.hasAttribute('data-ds-dark-theme');
  const restoreNativeTheme = () => {
    if (!bodyModified) return;
    bodyModified = false;
    clearSidebarVars();
    document.documentElement.classList.toggle('dark', nativeHtmlClasses.dark);
    document.documentElement.classList.toggle('dark-theme', nativeHtmlClasses.darkTheme);
    document.documentElement.classList.toggle('theme-dark', nativeHtmlClasses.themeDark);
    document.documentElement.classList.toggle('theme-light', nativeHtmlClasses.themeLight);
    document.body.classList.toggle('dark', nativeBodyClasses.dark);
    document.body.classList.toggle('dark-theme', nativeBodyClasses.darkTheme);
    document.body.classList.toggle('theme-dark', nativeBodyClasses.themeDark);
    document.body.classList.toggle('theme-light', nativeBodyClasses.themeLight);
    if (isDshHost()) document.body.toggleAttribute('data-ds-dark-theme', nativeDshDarkAttr);
    document.documentElement.removeAttribute('data-agy-song-theme');
  };

  const syncTitleBarOverlay = () => {
    if (settings.enabled === false) return;
    const tbo = window.electronNative?.setTitleBarOverlay;
    if (typeof tbo !== 'function' || window.electronNative?.customWindowControls === true) return;
    const th = getTheme();
    const bar = document.querySelector('[data-testid="title-menu-bar"]');
    const barH = bar ? Math.round(bar.getBoundingClientRect().height) : 29;
    const height = Math.max(24, Math.min(48, barH || 29));
    const sig = `${th.id}:${th.vars.titlebarSymbol}:${height}`;
    if (sig === lastTboSig) return;
    lastTboSig = sig;
    try { tbo({ color: '#00000000', symbolColor: th.vars.titlebarSymbol, height }); } catch {}
  };

  const resolveActiveScroll = () => {
    const sid = settings.scrollId || 'none';
    if (sid === 'none') return { id: 'none', uri: '', tone: 'both', isCustom: false, pending: false };
    const isCustom = sid.startsWith('custom:');
    const built = !isCustom ? scrollMap[sid] : null;
    if (!isCustom && (!built || built.kind === 'none')) {
      return { id: 'none', uri: '', tone: 'both', isCustom: false, pending: false };
    }
    const tone = isCustom ? 'both' : (built?.tone || 'both');
    if (sid === activeScrollId && activeScrollUri) {
      return { id: sid, uri: activeScrollUri, tone, isCustom, pending: false };
    }
    return { id: sid, uri: activeScrollUri || '', tone, isCustom, pending: true };
  };

  const applySidebarVars = (th, hasScroll) => {
    const v = th.vars;
    const ricePaper = settings.surfaceStyle === 'ricepaper';
    const rawSideOp = Number(settings.sidebarOpacity ?? 0.48);
    const sideOp = Math.max(0.10, Math.min(0.92, Number.isFinite(rawSideOp) ? rawSideOp : 0.48));
    const sig = `${th.id}:${hasScroll}:${ricePaper}:${sideOp}`;
    if (sig === lastSidebarSig) return;
    lastSidebarSig = sig;

    const rootStyle = document.documentElement.style;
    if (!hasScroll) {
      rootStyle.setProperty('--song-sidebar-bg', v.sidebar);
      rootStyle.setProperty('--song-sidebar-grad', v.sidebar);
      rootStyle.setProperty('--song-titlebar-bg', v.sidebar);
      return;
    }
    const eff = ricePaper ? Math.max(0.06, sideOp * 0.58) : Math.max(0.10, sideOp * 0.82);
    const leftEdgeA = Math.min(0.86, eff * 0.96);
    const midA = Math.min(0.76, eff * 0.72);
    const fadeA = Math.min(0.32, eff * 0.24);
    const titleA = Math.max(0.04, eff * 0.42);
    // Use the exact same hue (v.bg) as the main canvas and feather horizontally to 0% at the right seam (x=256px)
    // so the scroll painting flows completely unbroken from left sidebar into the conversation pane.
    rootStyle.setProperty('--song-sidebar-bg', 'transparent');
    rootStyle.setProperty(
      '--song-sidebar-grad',
      `linear-gradient(90deg, ${hexToRgba(v.bg, leftEdgeA)} 0%, ${hexToRgba(v.bg, midA)} 64%, ${hexToRgba(v.bg, fadeA)} 88%, ${hexToRgba(v.bg, 0)} 100%)`,
    );
    rootStyle.setProperty('--song-titlebar-bg', hexToRgba(v.bg, titleA));
  };

  const applySongTheme = () => {
    if (disposed || settings.enabled === false) {
      lastCssSig = '';
      themeStyleEl?.remove(); themeStyleEl = null;
      removeScrollLayer();
      restoreNativeTheme();
      return;
    }
    const th = getTheme();
    const v = th.vars;
    const font = getFont();
    const scroll = resolveActiveScroll();
    const hasScroll = Boolean(scroll.uri);
    const ricePaper = settings.surfaceStyle === 'ricepaper';
    const bookCraft = settings.bookCraft !== false;
    const scrollOpacity = Number(settings.scrollOpacity ?? 0.48);

    // 1. Update live sidebar translucency CSS variables (zero stylesheet re-parse!)
    applySidebarVars(th, hasScroll);

    // 2. Update living crossfading HD scroll layer independently (breathing drift + damped pointer parallax + silk mounting frame)
    if (lastThemeIdApplied && lastThemeIdApplied !== th.id) {
      triggerInkTransition(th);
    }
    lastThemeIdApplied = th.id;

    if (hasScroll) {
      if (!scrollLayerEl || !scrollLayerEl.isConnected || !scrollBufs[0] || !scrollBufs[1] || !scrollVeilEl || !scrollVignetteEl || !scrollFrameEl) {
        const existing = document.getElementById('agy-song-scroll-layer');
        if (existing) existing.remove();
        scrollLayerEl = document.createElement('div');
        scrollLayerEl.id = 'agy-song-scroll-layer';
        scrollLayerEl.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;contain:strict;overflow:hidden;--song-px:0px;--song-py:0px;';
        const makeBuf = () => {
          const el = document.createElement('div');
          el.className = 'agy-song-scroll-buf';
          el.style.cssText = 'position:absolute;inset:-14px;background-repeat:no-repeat;background-position:center center;background-size:cover;opacity:0;will-change:transform,opacity;transition:opacity 0.56s cubic-bezier(0.22,1,0.36,1), filter 0.35s ease;transform:translate3d(var(--song-px,0px),var(--song-py,0px),0) scale(1.03);';
          return el;
        };
        scrollBufs = [makeBuf(), makeBuf()];
        activeBufIdx = 0;
        scrollVeilEl = document.createElement('div');
        scrollVeilEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;transition:background 0.36s ease;';
        scrollVignetteEl = document.createElement('div');
        scrollVignetteEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
        scrollFrameEl = document.createElement('div');
        scrollFrameEl.className = 'agy-song-mount-frame';
        scrollFrameEl.style.cssText = 'position:absolute;inset:10px;pointer-events:none;border-radius:10px;transition:border-color 0.36s ease, opacity 0.36s ease;';
        scrollLayerEl.append(scrollBufs[0], scrollBufs[1], scrollVeilEl, scrollVignetteEl, scrollFrameEl);
        document.body.prepend(scrollLayerEl);
        lastAppliedScrollUri = '';
        lastLayerSig = '';
      }

      const toneMismatch = !scroll.isCustom && ((scroll.tone === 'light' && th.dark) || (scroll.tone === 'dark' && !th.dark));
      let artOpacity;
      let artFilter = 'none';
      if (scroll.isCustom) {
        artOpacity = Math.max(0.12, Math.min(0.88, scrollOpacity));
      } else if (toneMismatch) {
        artOpacity = Math.max(0.24, Math.min(0.84, 0.16 + scrollOpacity * 0.80));
        artFilter = th.dark
          ? 'invert(0.91) hue-rotate(180deg) saturate(0.86) brightness(0.79) contrast(1.05)'
          : 'invert(0.91) hue-rotate(180deg) saturate(0.80) brightness(1.04) contrast(1.03)';
      } else {
        artOpacity = Math.max(0.34, Math.min(0.98, 0.28 + scrollOpacity * 0.82));
        artFilter = 'saturate(1.07) contrast(1.03)';
      }

      const uriChanged = scroll.uri !== lastAppliedScrollUri;
      if (uriChanged) {
        const hadPrev = Boolean(lastAppliedScrollUri);
        lastAppliedScrollUri = scroll.uri;
        if (hadPrev) activeBufIdx = 1 - activeBufIdx;
        const incoming = scrollBufs[activeBufIdx];
        const outgoing = scrollBufs[1 - activeBufIdx];
        incoming.style.backgroundImage = `url("${scroll.uri.replace(/"/g, '%22')}")`;
        incoming.style.filter = artFilter;
        incoming.style.opacity = artOpacity.toFixed(3);
        if (hadPrev) outgoing.style.opacity = '0';
      }

      const layerSig = `${th.id}:${scroll.id}:${scroll.tone}:${scroll.isCustom}:${scrollOpacity}`;
      if (layerSig !== lastLayerSig || uriChanged) {
        lastLayerSig = layerSig;
        const curBuf = scrollBufs[activeBufIdx];
        // Soft center reading column mist so full-bleed intricate artwork shines vibrantly around the screen while text stays 100% legible
        const veilCenter = Math.max(0.05, (1 - scrollOpacity) * (scroll.isCustom ? 0.44 : 0.30));
        const veilMid = veilCenter * 0.44;
        scrollLayerEl.style.backgroundColor = v.bg;
        curBuf.style.opacity = artOpacity.toFixed(3);
        curBuf.style.filter = artFilter;
        scrollVeilEl.style.background = `radial-gradient(ellipse 62% 72% at 54% 48%, ${hexToRgba(v.bg, veilCenter)} 0%, ${hexToRgba(v.bg, veilMid)} 58%, transparent 100%)`;
        scrollVignetteEl.style.boxShadow = th.dark
          ? 'inset 0 0 88px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
          : `inset 0 0 72px ${hexToRgba(v.fg, 0.065)}, inset 0 1px 0 rgba(255, 255, 255, 0.72)`;
        if (scrollFrameEl) {
          const fc = hexToRgba(v.primary, th.dark ? 0.16 : 0.14);
          const corner = hexToRgba(v.seal, th.dark ? 0.34 : 0.26);
          scrollFrameEl.style.opacity = bookCraft ? '1' : '0';
          scrollFrameEl.style.border = `1px solid ${fc}`;
          scrollFrameEl.style.boxShadow = `inset 0 0 0 3px ${hexToRgba(v.bg, th.dark ? 0.12 : 0.18)}`;
          scrollFrameEl.style.background = `
            linear-gradient(to right, ${corner} 14px, transparent 14px) 0 0 / 100% 1.5px no-repeat,
            linear-gradient(to bottom, ${corner} 14px, transparent 14px) 0 0 / 1.5px 100% no-repeat,
            linear-gradient(to left, ${corner} 14px, transparent 14px) 100% 0 / 100% 1.5px no-repeat,
            linear-gradient(to bottom, ${corner} 14px, transparent 14px) 100% 0 / 1.5px 100% no-repeat,
            linear-gradient(to right, ${corner} 14px, transparent 14px) 0 100% / 100% 1.5px no-repeat,
            linear-gradient(to top, ${corner} 14px, transparent 14px) 0 100% / 1.5px 100% no-repeat,
            linear-gradient(to left, ${corner} 14px, transparent 14px) 100% 100% / 100% 1.5px no-repeat,
            linear-gradient(to top, ${corner} 14px, transparent 14px) 100% 100% / 1.5px 100% no-repeat`;
        }
      }
    } else {
      removeScrollLayer();
    }
    syncColophon();

    // 3. Update theme CSS only when theme/font/surface/bookCraft/hasScroll changes
    const cssSig = JSON.stringify([th.id, font.id, settings.surfaceStyle, bookCraft, hasScroll]);
    if (cssSig === lastCssSig && themeStyleEl?.isConnected) {
      syncTitleBarOverlay();
      return;
    }
    lastCssSig = cssSig;

    for (const el of [document.documentElement, document.body]) {
      el.classList.toggle('dark', th.dark);
      el.classList.toggle('dark-theme', th.dark);
      el.classList.toggle('theme-dark', th.dark);
      el.classList.toggle('theme-light', !th.dark);
    }
    const dshHost = isDshHost();
    if (dshHost) document.body.toggleAttribute('data-ds-dark-theme', th.dark);
    bodyModified = true;
    document.documentElement.setAttribute('data-agy-song-theme', th.id);

    const composerBg = hasScroll
      ? hexToRgba(v.card, ricePaper ? (th.dark ? 0.68 : 0.74) : (th.dark ? 0.84 : 0.88))
      : v.card;
    const cardBg = (hasScroll && ricePaper) ? hexToRgba(v.card, th.dark ? 0.76 : 0.82) : v.card;
    const syn = v.syntax;

    const css = `
      :root, html, body {
        color-scheme: ${th.dark ? 'dark' : 'light'} !important;
        --song-seal: ${v.seal};
        --song-accent: ${v.primary};
        --background: ${v.bg} !important;
        --foreground: ${v.fg} !important;
        --primary: ${v.primary} !important;
        --primary-foreground: ${v.primaryFg} !important;
        --link: ${v.link} !important;
        --error: ${v.error} !important;
        --warning: ${v.warning} !important;
        --success: ${v.success} !important;
        --secondary: ${v.secondary} !important;
        --secondary-foreground: ${v.fgSec} !important;
        --muted: ${v.muted} !important;
        --muted-foreground: ${v.fgMuted} !important;
        --placeholder: ${v.placeholder} !important;
        --sidebar: var(--song-sidebar-bg, ${v.sidebar}) !important;
        --sidebar-secondary: ${v.secondary} !important;
        --sidebar-muted: ${v.muted} !important;
        --content: ${hasScroll ? 'transparent' : v.content} !important;
        --card: ${cardBg} !important;
        --card-border: ${v.border} !important;
        --card-edge: ${v.border} !important;
        --border: ${v.border} !important;
        --shell: ${hasScroll ? 'transparent' : v.bg} !important;
        --shell-canvas: ${hasScroll ? 'transparent' : v.bg} !important;
        --scrim: ${th.dark ? 'rgba(4,8,10,0.60)' : 'rgba(24,36,32,0.24)'} !important;
        --glass: ${cardBg} !important;
        --glass-border: ${v.border} !important;
        --glass-highlight: ${th.dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)'} !important;
        --onyx-frame: ${v.muted} !important;
        --onyx-well: ${v.secondary} !important;
        --onyx-raised: ${v.card} !important;
        --onyx-selected: ${v.selected} !important;
        --onyx-key: ${v.card} !important;
        --home-glow: ${v.accentSoft} !important;
        --code-foreground: ${syn.fg} !important;
        --syntax-comment: ${syn.comment} !important;
        --syntax-punctuation: ${syn.punct} !important;
        --syntax-property: ${syn.prop} !important;
        --syntax-string: ${syn.str} !important;
        --syntax-keyword: ${syn.kw} !important;
        --syntax-function: ${syn.fn} !important;
        --syntax-variable: ${syn.var} !important;
        --syntax-default-fg: ${syn.fg} !important;
      }

      html, body {
        background-color: ${v.bg} !important;
        color: ${v.fg} !important;
        font-family: ${font.body} !important;
      }
      code, pre, kbd, samp, .font-mono { font-family: ${font.mono} !important; }
      #root { position: relative !important; z-index: 1 !important; }

      ::selection {
        background: ${v.selected} !important;
        color: ${v.fg} !important;
      }

      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb {
        background: ${hexToRgba(v.primary, th.dark ? 0.24 : 0.20)};
        border-radius: 999px;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: ${hexToRgba(v.primary, th.dark ? 0.44 : 0.36)};
      }

      ${hasScroll ? `
      #root, .agy-shell, body[data-agy-theme] .agy-shell,
      .agy-inset-shell, body[data-agy-theme] .agy-inset-shell,
      .agy-sheet, .agy-sheet[data-sheet-inset],
      .agy-sheet[data-sheet-inset] [data-main-content-body],
      [data-main-content-body], [data-testid="conversation-view"],
      .browser-hole-opaque > .flex-1.min-h-0.flex.flex-col {
        background: transparent !important;
        background-color: transparent !important;
      }
      .agy-inset-shell [data-side-panel-body] {
        background: ${cardBg} !important;
        border-color: ${v.border} !important;
      }
      .absolute.bottom-0.z-10.pointer-events-none.left-4,
      .absolute.bottom-0.z-10.pointer-events-none {
        background: transparent !important;
        background-image: none !important;
      }
      ` : ''}

      .shrink-0.flex.bg-sidebar:not([data-testid="sidebar-split"] *) {
        position: relative !important;
        z-index: 90 !important;
        background: var(--song-titlebar-bg, ${v.sidebar}) !important;
        border-bottom: ${hasScroll ? 'none' : `1px solid ${v.border}`} !important;
      }
      [data-testid="sidebar-split"] > div:first-child > .bg-sidebar:not(.sticky):not(.absolute),
      [data-testid="sidebar-split"] > div:first-child .bg-sidebar.h-full:not(.sticky):not(.absolute):not([data-testid="conversation-list-sidebar"] *):not([data-sidebar-scroll-container="true"] *):not(.overflow-y-auto *) {
        position: relative !important;
        background-color: ${hasScroll ? 'transparent' : v.sidebar} !important;
        background-image: ${hasScroll ? 'var(--song-sidebar-grad)' : 'none'} !important;
        border-right: ${hasScroll ? 'none' : `1px solid ${v.border}`} !important;
        box-shadow: none !important;
      }
      ${hasScroll ? `
      [data-testid="sidebar-split"] > div:first-child > .bg-sidebar:not(.sticky):not(.absolute)::after,
      [data-testid="sidebar-split"] > div:first-child .bg-sidebar.h-full:not(.sticky):not(.absolute):not([data-testid="conversation-list-sidebar"] *):not([data-sidebar-scroll-container="true"] *):not(.overflow-y-auto *)::after {
        content: '' !important;
        position: absolute !important;
        top: 12% !important;
        bottom: 16% !important;
        right: 0 !important;
        width: 1px !important;
        pointer-events: none !important;
        background: linear-gradient(180deg, transparent 0%, ${hexToRgba(v.fg, th.dark ? 0.075 : 0.085)} 24%, ${hexToRgba(v.fg, th.dark ? 0.075 : 0.085)} 76%, transparent 100%) !important;
      }
      ` : ''}
      [data-testid="conversation-row-sidebar"] {
        transition: background-color 0.16s ease, box-shadow 0.16s ease !important;
      }
      [data-testid="conversation-row-sidebar"][data-selected="true"],
      [data-testid="conversation-row-sidebar"][data-active="true"],
      [data-testid="conversation-row-sidebar"][aria-current="page"],
      [data-testid="conversation-row-sidebar"].bg-sidebar-secondary {
        background: ${v.selected} !important;
        color: ${v.fg} !important;
        box-shadow: inset 2.5px 0 0 ${bookCraft ? v.seal : v.primary} !important;
      }

      @keyframes agySongScrollBreathe {
        0%, 100% { transform: translate3d(var(--song-px, 0px), var(--song-py, 0px), 0) scale(1.03); }
        50% { transform: translate3d(calc(var(--song-px, 0px) + 4px), calc(var(--song-py, 0px) - 3px), 0) scale(1.052); }
      }
      ${bookCraft ? `
      .agy-song-scroll-buf { animation: agySongScrollBreathe 28s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .agy-song-scroll-buf { animation: none !important; } }
      ` : ''}

      [data-testid="agent-input-box"] { background: transparent !important; }
      .surface-composer { background: transparent !important; }
      .surface-composer-card {
        position: relative !important;
        background: ${composerBg} !important;
        ${(hasScroll && (ricePaper || bookCraft)) ? 'backdrop-filter: blur(13px) saturate(118%) !important; -webkit-backdrop-filter: blur(13px) saturate(118%) !important;' : ''}
        border: 1px solid ${v.borderStrong} !important;
        border-radius: ${bookCraft ? '16px' : '18px'} !important;
        box-shadow: ${th.dark
          ? `0 14px 38px rgba(0,0,0,0.44), inset 0 1px 0 rgba(255,255,255,0.09), inset 0 0 0 1px ${hexToRgba(v.primary, 0.08)}`
          : `0 12px 32px rgba(24,42,36,0.10), inset 0 1px 0 rgba(255,255,255,0.88), inset 0 0 0 1px ${hexToRgba(v.primary, 0.06)}`} !important;
        transition: border-color 0.22s ease, box-shadow 0.26s ease, transform 0.22s ease !important;
      }
      .surface-composer-card::before {
        content: '' !important;
        position: absolute !important;
        left: 14%; right: 14%; top: -1px; height: 1.5px;
        pointer-events: none !important;
        background: linear-gradient(90deg, transparent, ${hexToRgba(v.primary, 0.65)}, ${hexToRgba(v.seal, 0.55)}, transparent);
        opacity: 0;
        transition: opacity 0.28s ease;
      }
      .surface-composer-card:focus-within::before { opacity: ${bookCraft ? '1' : '0'}; }
      .surface-composer-card:focus-within {
        border-color: ${v.primary} !important;
        box-shadow: 0 0 0 1px ${v.accentSoft}, ${th.dark
          ? '0 16px 42px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.11)'
          : '0 14px 36px rgba(24,42,36,0.14), inset 0 1px 0 rgba(255,255,255,0.92)'} !important;
      }

      [role="dialog"], [role="menu"], .agy-fastpick, .quick-input-widget {
        color: ${v.fg} !important;
      }
      [role="dialog"]:not(.agy-office-preview-host), [role="menu"],
      .agy-fastpick.surface-glass, .quick-input-widget.surface-glass {
        background-color: ${v.card} !important;
        border-color: ${v.borderStrong} !important;
      }

      ${bookCraft ? `
      [data-testid="user-message-bubble"], .agy-user-bubble {
        background: ${hexToRgba(v.bubbleBg, hasScroll ? (th.dark ? 0.84 : 0.88) : 1)} !important;
        ${hasScroll ? 'backdrop-filter: blur(10px) saturate(112%) !important;' : ''}
        color: ${v.fg} !important;
        border: 1px solid ${v.bubbleBorder} !important;
        box-shadow: ${th.dark
          ? 'inset 0 1px 0 rgba(255,255,255,0.07), 0 4px 14px rgba(0,0,0,0.26)'
          : 'inset 0 1px 0 rgba(255,255,255,0.78), 0 3px 12px rgba(24,40,34,0.07)'} !important;
      }
      [data-testid="planner-response-text"] pre {
        background: ${v.codeBg} !important;
        border: 1px solid ${v.codeBorder} !important;
        border-radius: 11px !important;
        box-shadow: ${th.dark ? 'inset 0 1px 0 rgba(255,255,255,0.04)' : 'inset 0 1px 0 rgba(255,255,255,0.65)'} !important;
      }
      [data-testid="planner-response-text"] :not(pre) > code {
        background: ${v.secondary} !important;
        border: 1px solid ${v.border} !important;
        border-radius: 5px !important;
        padding: 0.08em 0.35em !important;
      }
      [data-testid="planner-response-text"] blockquote {
        border-left: 2.5px solid ${v.seal} !important;
        background: ${v.muted} !important;
        border-radius: 0 8px 8px 0 !important;
        padding: 6px 12px !important;
      }
      [data-testid="planner-response-text"] hr {
        border: 0 !important;
        height: 1px !important;
        background: linear-gradient(90deg, transparent, ${v.borderStrong}, transparent) !important;
      }
      [data-testid="planner-response-text"] :is(h1, h2, h3), .home-greeting-title {
        font-family: ${font.display} !important;
        letter-spacing: 0.025em !important;
      }
      .artifact-card, [data-testid="step-plan"],
      [data-testid="changed-files-card"] > div, [data-testid="changed-files-card-header"] {
        background: ${cardBg} !important;
        border-color: ${v.border} !important;
      }
      ` : ''}

      ${dshHost ? `
      html[data-agy-song-host="dsh"] body,
      html[data-agy-song-host="dsh"] body[data-ds-dark-theme],
      html[data-agy-song-host="dsh"][data-platform='darwin'] body,
      html[data-agy-song-host="dsh"][data-platform='darwin'] body[data-ds-dark-theme] {
        --dsw-alias-bg-base: ${hasScroll ? 'transparent' : v.bg} !important;
        --dsw-specific-sidebar-fill: ${hasScroll ? 'var(--song-sidebar-grad, transparent)' : v.sidebar} !important;
        --dsw-specific-input-major: ${composerBg} !important;
        --dsw-specific-selector: ${hexToRgba(v.secondary, hasScroll ? 0.78 : 1)} !important;
        --dsw-alias-bg-layer-1: ${hexToRgba(v.card, hasScroll ? (th.dark ? 0.78 : 0.84) : 1)} !important;
        --dsw-alias-bg-layer-2: ${hexToRgba(v.secondary, hasScroll ? (th.dark ? 0.82 : 0.86) : 1)} !important;
        --dsw-alias-bg-layer-3: ${hexToRgba(v.muted, hasScroll ? (th.dark ? 0.86 : 0.90) : 1)} !important;
        --dsw-alias-bg-module-platform: ${hexToRgba(v.card, hasScroll ? (th.dark ? 0.86 : 0.92) : 1)} !important;
        --dsw-alias-bg-overlay: ${hexToRgba(v.card, th.dark ? 0.95 : 0.98)} !important;
        --dsw-menu-surface-fill: ${hexToRgba(v.card, th.dark ? 0.95 : 0.98)} !important;
        --dsw-alias-card-fill: ${cardBg} !important;
        --dsw-alias-card-fill-hover: ${v.selected} !important;
        --dsw-alias-settings-card-fill: ${cardBg} !important;
        --dsw-alias-settings-card-stroke: ${v.border} !important;
        --dsw-alias-interactive-bg-hover: ${v.accentSoft} !important;
        --dsw-alias-interactive-bg-active: ${v.selected} !important;
        --dsw-alias-border-l1: ${v.border} !important;
        --dsw-alias-border-l2: ${v.border} !important;
        --dsw-alias-border-l3: ${v.borderStrong} !important;
        --dsw-alias-border-l4: ${v.borderStrong} !important;
        --dsw-alias-border-selected: ${v.primary} !important;
        --dsw-alias-brand-primary: ${v.primary} !important;
        --dsw-alias-brand-text: ${v.primary} !important;
        --dsw-alias-button-info-fill: ${v.primary} !important;
        --dsw-alias-button-primary-fill: ${v.primary} !important;
        --dsw-alias-label-primary: ${v.fg} !important;
        --dsw-alias-label-secondary: ${v.fgSec} !important;
        --dsw-alias-label-tertiary: ${v.fgMuted} !important;
        --dsw-alias-label-dimmed: ${v.fgMuted} !important;
        --dsw-alias-link: ${v.link} !important;
        --dsw-alias-scrollbar-bg-l1: ${hexToRgba(v.primary, 0.24)} !important;
        --dsw-alias-scrollbar-bg-l2: ${hexToRgba(v.primary, 0.36)} !important;
        background-color: ${v.bg} !important;
        color: ${v.fg} !important;
      }
      html[data-agy-song-host="dsh"] #root {
        position: relative;
        z-index: 1;
        background: transparent !important;
      }
      html[data-agy-song-host="dsh"] [class*="_frame"],
      html[data-agy-song-host="dsh"] [class*="_centerCol"],
      html[data-agy-song-host="dsh"] [class*="_mainPanel"] {
        background: ${hasScroll ? 'transparent' : v.bg} !important;
      }
      html[data-agy-song-host="dsh"] [class*="_sidebarCol"] {
        background: ${hasScroll ? 'var(--song-sidebar-grad, transparent)' : v.sidebar} !important;
      }
      html[data-agy-song-host="dsh"][data-windows-titlebar] [class*="_frame"]::before {
        background: ${hasScroll ? 'var(--song-titlebar-bg, transparent)' : v.sidebar} !important;
      }
      html[data-agy-song-host="dsh"] [data-agy-song-composer="1"] {
        background: ${composerBg} !important;
        border: 1px solid ${v.borderStrong} !important;
        backdrop-filter: blur(12px) saturate(1.12) !important;
        -webkit-backdrop-filter: blur(12px) saturate(1.12) !important;
      }
      html[data-agy-song-host="dsh"] [data-agy-song-composer="1"]:focus-within {
        border-color: ${v.primary} !important;
        box-shadow: 0 0 0 1px ${v.accentSoft}, 0 8px 24px ${hexToRgba(v.primary, th.dark ? 0.22 : 0.14)} !important;
      }
      ` : ''}

      html[data-agy-song-popover-open="1"] [role="tooltip"],
      html[data-agy-song-popover-open="1"] .react-tooltip { opacity: 0 !important; pointer-events: none !important; }
    `;

    if (!themeStyleEl || !themeStyleEl.isConnected) {
      themeStyleEl = document.getElementById('agy-song-theme-style') || document.createElement('style');
      themeStyleEl.id = 'agy-song-theme-style';
      document.head.appendChild(themeStyleEl);
    }
    if (themeStyleEl.textContent !== css) themeStyleEl.textContent = css;
    syncTitleBarOverlay();
  };

  // ---------------- Legacy agy-bloom Suppression & 10-Scene Bloom Engine ----------------
  const suppressLegacyAgyBloom = () => {
    try {
      if (window.__agyBloomRuntime && window.__agyBloomRuntime.hash !== 'superseded-by-agy-song-studio') {
        if (typeof window.__agyBloomRuntime.dispose === 'function') window.__agyBloomRuntime.dispose();
      }
      const legacy = document.getElementById('agy-bloom');
      if (legacy) legacy.remove();
      if (window.__agyBloomRuntime?.hash !== 'superseded-by-agy-song-studio') {
        window.__agyBloomRuntime = {
          owner: Number.MAX_SAFE_INTEGER,
          hash: 'superseded-by-agy-song-studio',
          sync() {},
          dispose() {},
        };
      }
    } catch {}
  };

  let songBloomInstance = null;
  const disposeSongBloom = () => {
    try { songBloomInstance?.dispose?.(); } catch {}
    songBloomInstance = null;
  };
  const syncSongBloom = () => {
    if (!disposed) suppressLegacyAgyBloom();
    if (disposed || settings.enabled === false || settings.songBloomEnabled === false || typeof createSongBloomEngineFn !== 'function') {
      disposeSongBloom();
      return;
    }
    if (!songBloomAssets) return;
    const dark = isDarkTheme();
    if (!songBloomInstance) {
      songBloomInstance = createSongBloomEngineFn({
        hostId: 'agy-song-studio-bloom',
        targetSelector: isDshHost() ? '[data-agy-song-composer="1"]' : '[data-testid="agent-input-box"]',
        assets: songBloomAssets,
        scenes: songBloomScenes,
        isDark: dark,
        config: {
          enabled: true,
          scene: settings.songBloomScene || 'classic',
          tone: settings.songBloomTone || 'auto',
          density: settings.songBloomDensity ?? 0.95,
          showDecorations: settings.songBloomShowDecorations !== false,
          typingFx: settings.songBloomTypingFx !== false,
          cursorFx: settings.songBloomCursorFx !== false,
          autoCycle: Boolean(settings.songBloomAutoCycle),
        },
        onChange: patch => {
          if (!patch || typeof patch !== 'object') return;
          applyLocalPatch(patch);
        },
      });
      void songBloomInstance.mount();
      return;
    }
    songBloomInstance.setThemeDark(dark);
    songBloomInstance.updateConfig(settings);
    songBloomInstance.sync();
  };

  const applyLocalPatch = (patch, { rerenderPopover = true } = {}) => {
    if (!patch || typeof patch !== 'object') return;
    const rev = ++localRev;
    settings = { ...settings, ...patch };
    applySongTheme();
    syncSongBloom();
    syncSealButton();
    if (studioHost && rerenderPopover) renderStudioPopover();
    invokeSidecar({ action: 'updateSettings', patch, clientRev: rev });
  };

  // ---------------- Carved Square-Rounded Vermilion Dynasty Seal Pill ----------------
  let sealHost = null;
  let lastSealSig = '';

  let dshFloatDock = null;
  const ensureDshFloatDock = () => {
    if (dshFloatDock && dshFloatDock.isConnected) return dshFloatDock;
    const existing = document.getElementById('agy-song-dsh-float-dock');
    if (existing) existing.remove();
    dshFloatDock = document.createElement('div');
    dshFloatDock.id = 'agy-song-dsh-float-dock';
    dshFloatDock.style.cssText = 'position:fixed;right:20px;bottom:16px;z-index:2147483630;display:inline-flex;align-items:center;';
    document.body.appendChild(dshFloatDock);
    return dshFloatDock;
  };

  const findMainFooterLeft = () => {
    const nonMain = '[data-side-panel-composer], [data-testid="side-question-tab-content"], [data-testid="subagent-tab-composer"], [data-testid="voice-dock-composer"]';
    for (const el of document.querySelectorAll('.agy-composer-footer > div:first-child')) {
      if (el.closest(nonMain)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
    if (isDshHost()) {
      const comp = document.querySelector('[data-agy-song-composer="1"]');
      if (comp) {
        for (const sel of ['[class*="_standardControls"]', '[class*="_tools"]', '[class*="_trailing"]']) {
          const row = comp.querySelector(sel);
          if (row) {
            const r = row.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              if (dshFloatDock) { dshFloatDock.remove(); dshFloatDock = null; }
              return row;
            }
          }
        }
      }
      return ensureDshFloatDock();
    }
    return null;
  };

  const syncSealButton = () => {
    if (disposed || settings.showSealButton === false) {
      sealHost?.remove();
      sealHost = null;
      dshFloatDock?.remove();
      dshFloatDock = null;
      return;
    }
    const footer = findMainFooterLeft();
    if (!footer) return;
    if (!sealHost || !sealHost.isConnected || sealHost.parentElement !== footer) {
      sealHost?.remove();
      sealHost = document.createElement('div');
      sealHost.id = 'agy-song-seal-host';
      sealHost.style.cssText = 'display:inline-flex;align-items:center;margin-left:5px;position:relative;';
      sealHost.attachShadow({ mode: 'open' });
      footer.appendChild(sealHost);
      lastSealSig = '';
    }
    const th = getTheme();
    const v = th.vars;
    const sig = `${th.id}:${settings.fontPreset}:${settings.enabled !== false}:${settings.songBloomEnabled !== false}:${settings.songBloomScene}`;
    if (sig === lastSealSig) return;
    lastSealSig = sig;

    const sr = sealHost.shadowRoot;
    sr.innerHTML = `
      <style>
        .pill {
          display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 4px;border-radius:999px;
          background:${v.card};color:${v.fg};border:1px solid ${v.borderStrong};
          font-family:${getFont().body};font-size:11.5px;cursor:pointer;white-space:nowrap;
          box-shadow:${th.dark ? '0 2px 8px rgba(0,0,0,0.28)' : '0 1px 5px rgba(24,40,34,0.08)'};
          transition:border-color .16s ease, box-shadow .16s ease, transform .14s ease;
        }
        .pill:hover {
          border-color:${v.primary};
          box-shadow:0 0 0 1px ${v.accentSoft}, ${th.dark ? '0 4px 12px rgba(0,0,0,0.36)' : '0 2px 8px rgba(24,40,34,0.12)'};
        }
        .pill:active { transform:scale(0.97); }
        .seal {
          width:18px;height:18px;border-radius:4.5px;display:inline-flex;align-items:center;justify-content:center;
          background:${settings.enabled !== false ? v.seal : v.fgMuted};color:#fbf5ea;
          font-size:10.5px;font-weight:700;font-family:KaiTi,STKaiti,serif;flex:none;
          box-shadow:inset 0 0 0 1px rgba(255,245,230,0.46), 0 1px 2px rgba(0,0,0,0.22);
        }
      </style>
      <button type="button" class="pill" id="btn" title="点击打开「华夏雅境 · 十朝风华」美化面板">
        <span class="seal">${esc(th.seal || '宋')}</span>
        <span>${settings.enabled !== false ? esc(th.name) : '美化已停'}</span>
      </button>
    `;
    sr.getElementById('btn').onclick = ev => {
      ev.stopPropagation();
      toggleStudioPopover();
    };
  };

  // ---------------- Gallery-Grade Ten-Dynasty Floating Popover ----------------
  let studioHost = null;
  const closeStudioPopover = () => {
    studioHost?.remove();
    studioHost = null;
    document.documentElement.removeAttribute('data-agy-song-popover-open');
    document.removeEventListener('mousedown', onDocMouseDownStudio, true);
    document.removeEventListener('keydown', onKeyDownStudio, true);
  };
  const onDocMouseDownStudio = ev => {
    if (!studioHost) return;
    const path = ev.composedPath ? ev.composedPath() : [];
    if (path.includes(studioHost) || path.includes(sealHost)) return;
    closeStudioPopover();
  };
  const onKeyDownStudio = ev => {
    if (ev.key === 'Escape' && studioHost) closeStudioPopover();
  };
  const repositionStudio = () => {
    if (!studioHost || !sealHost) return;
    const r = sealHost.getBoundingClientRect();
    const pw = 424;
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left - 32));
    const bottom = Math.max(12, window.innerHeight - r.top + 10);
    studioHost.style.left = `${Math.round(left)}px`;
    studioHost.style.bottom = `${Math.round(bottom)}px`;
  };
  const toggleStudioPopover = () => {
    if (studioHost) { closeStudioPopover(); return; }
    activeDynastyTab = getTheme()?.dynasty || 'song';
    studioHost = document.createElement('div');
    studioHost.id = 'agy-song-popover';
    studioHost.style.cssText = 'position:fixed;z-index:2147483640;width:424px;';
    studioHost.attachShadow({ mode: 'open' });
    document.body.appendChild(studioHost);
    document.documentElement.setAttribute('data-agy-song-popover-open', '1');
    renderStudioPopover();
    repositionStudio();
    document.addEventListener('mousedown', onDocMouseDownStudio, true);
    document.addEventListener('keydown', onKeyDownStudio, true);
  };

  const renderStudioPopover = () => {
    if (!studioHost) return;
    const th = getTheme();
    const v = th.vars;
    const sr = studioHost.shadowRoot;
    const curDyn = activeDynastyTab || th.dynasty || 'song';
    const curDynMeta = curDyn === 'all' ? null : dynastyMap[curDyn];
    const visibleThemes = curDyn === 'all'
      ? themesList
      : themesList.filter(t => t.dynasty === curDyn);
    const showingAllGal = curDyn === 'all' || showAllScrolls;
    const visibleScrolls = showingAllGal
      ? scrollCatalog
      : scrollCatalog.filter(sc => sc.kind === 'none' || !sc.builtin || sc.dynasty === curDyn || sc.id === settings.scrollId);
    const sideTransPct = Math.round((1 - Math.max(0.10, Math.min(0.90, Number(settings.sidebarOpacity ?? 0.48)))) * 100);

    sr.innerHTML = `
      <style>
        * { box-sizing: border-box; }
        .card {
          background:${hexToRgba(v.card, th.dark ? 0.92 : 0.94)}; color:${v.fg}; border:1px solid ${v.borderStrong}; border-radius:16px;
          backdrop-filter:blur(18px) saturate(125%); -webkit-backdrop-filter:blur(18px) saturate(125%);
          box-shadow:0 22px 58px rgba(0,0,0,${th.dark ? 0.62 : 0.22}), inset 0 1px 0 ${th.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)'};
          font-family:${getFont().body}; font-size:12px; overflow:hidden;
          max-height:min(84vh, 720px); display:flex; flex-direction:column;
          animation:popIn 0.22s cubic-bezier(0.22,1,0.36,1);
        }
        @keyframes popIn { from { opacity:0; transform:translateY(6px) scale(0.985); } to { opacity:1; transform:none; } }
        .hdr { padding:12px 14px; border-bottom:1px solid ${v.border}; background:${v.sidebar}; display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .brand { display:flex; align-items:center; gap:9px; }
        .seal {
          width:28px; height:28px; border-radius:6px; display:inline-flex; align-items:center; justify-content:center;
          background:${v.seal}; color:#fbf5ea; font-size:15px; font-weight:700; font-family:KaiTi,STKaiti,serif;
          box-shadow:inset 0 0 0 1px rgba(255,245,230,0.48), 0 2px 6px rgba(0,0,0,0.22); flex:none;
        }
        .title { font-weight:700; font-size:13.5px; letter-spacing:0.04em; }
        .poem { font-size:10.5px; color:${v.fgMuted}; margin-top:1px; }
        .body { padding:12px 14px 14px; overflow-y:auto; display:flex; flex-direction:column; gap:11px; }
        .body::-webkit-scrollbar { width:5px; }
        .body::-webkit-scrollbar-thumb { background:${hexToRgba(v.primary, 0.26)}; border-radius:999px; }
        .sec-h { display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; font-size:11.5px; font-weight:600; color:${v.fgSec}; gap:6px; }
        .dyn-tabs { display:grid; grid-template-columns:repeat(6,1fr); gap:4px; margin-bottom:7px; }
        .dyn-tab {
          height:24px; padding:0 2px; border-radius:7px; border:1px solid ${v.border}; background:${v.muted};
          color:${v.fgSec}; font-size:11px; cursor:pointer; font-family:inherit; white-space:nowrap;
          display:inline-flex; align-items:center; justify-content:center;
          transition:border-color .14s ease, background .14s ease;
        }
        .dyn-tab:hover { border-color:${v.borderStrong}; }
        .dyn-tab.on { background:${v.sealSoft}; color:${v.seal}; border-color:${v.seal}; font-weight:700; }
        .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
        .grid3 { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }
        .grid4 { display:grid; grid-template-columns:repeat(4,1fr); gap:5px; }
        .grid5 { display:grid; grid-template-columns:repeat(5,1fr); gap:4px; }
        .th-btn {
          display:flex; flex-direction:column; gap:3px; padding:7px 9px; border-radius:10px;
          border:1px solid ${v.border}; background:${v.muted}; color:${v.fg}; text-align:left; cursor:pointer; font-family:inherit;
          transition:border-color .15s ease, background .15s ease;
        }
        .th-btn:hover { border-color:${v.borderStrong}; }
        .th-btn.on { border-color:${v.primary}; background:${v.accentSoft}; box-shadow:inset 2.5px 0 0 ${v.seal}; }
        .th-top { display:flex; align-items:center; justify-content:space-between; font-weight:600; font-size:12px; gap:4px; }
        .sw { display:inline-flex; gap:2px; flex:none; }
        .sw i { width:9px; height:9px; border-radius:50%; border:1px solid rgba(128,128,128,0.32); display:inline-block; }
        .th-sub { font-size:10px; color:${v.fgMuted}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .gal-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-bottom:9px; max-height:224px; overflow-y:auto; padding-right:2px; }
        .gal-grid::-webkit-scrollbar { width:4px; }
        .gal-grid::-webkit-scrollbar-thumb { background:${hexToRgba(v.primary, 0.28)}; border-radius:999px; }
        .gal-card {
          position:relative; height:54px; border-radius:9px; overflow:hidden; padding:0;
          border:1.5px solid ${v.border}; background:${v.card}; color:${v.fg}; cursor:pointer; font-family:inherit;
          text-align:left; transition:border-color .15s ease, transform .14s ease, box-shadow .15s ease;
        }
        .gal-card:hover { border-color:${v.primary}; transform:translateY(-1px); }
        .gal-card.on {
          border-color:${v.primary};
          box-shadow:0 0 0 1px ${v.primary}, 0 4px 12px rgba(0,0,0,${th.dark ? 0.42 : 0.14});
        }
        .gal-bg {
          position:absolute; inset:0; background-size:cover; background-position:center center;
        }
        .gal-scrim {
          position:absolute; inset:0;
          background:linear-gradient(180deg, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.18) 45%, rgba(0,0,0,0.72) 100%);
        }
        .gal-none {
          position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;
          background:linear-gradient(135deg, ${v.bg} 0%, ${v.sidebar} 100%); color:${v.fgSec};
        }
        .gal-seal {
          position:absolute; top:4px; left:5px; padding:0 4px; height:15px; border-radius:3.5px;
          background:rgba(168,52,42,0.88); color:#fbf5ea; font-size:9.5px; font-weight:700;
          font-family:KaiTi,STKaiti,serif; display:inline-flex; align-items:center; justify-content:center;
        }
        .gal-tone {
          position:absolute; top:4px; right:5px; padding:0 4px; height:14px; border-radius:999px;
          background:rgba(12,16,20,0.62); color:#f2ede6; font-size:9px;
          display:inline-flex; align-items:center; justify-content:center;
        }
        .gal-name {
          position:absolute; left:6px; right:6px; bottom:4px; color:#faf6ef; font-size:11px; font-weight:600;
          text-shadow:0 1px 3px rgba(0,0,0,0.72); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        }
        .chip {
          height:27px; padding:0 7px; border-radius:8px; border:1px solid ${v.border}; background:${v.muted};
          color:${v.fgSec}; font-size:11.5px; cursor:pointer; font-family:inherit; white-space:nowrap;
          display:inline-flex; align-items:center; justify-content:center; gap:3px;
          transition:border-color .14s ease, background .14s ease;
        }
        .chip:hover { border-color:${v.borderStrong}; }
        .chip.on { background:${v.accentSoft}; color:${v.primary}; border-color:${v.primary}; font-weight:600; }
        .chip.seal-on { background:${v.sealSoft}; color:${v.seal}; border-color:${v.seal}; font-weight:600; }
        .row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .sliders2 { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
        .box { padding:9px 10px; border-radius:11px; border:1px solid ${v.border}; background:${v.muted}; }
        input[type="range"] { width:100%; accent-color:${v.primary}; cursor:pointer; margin:3px 0 0; }
        .link-btn { background:none; border:0; color:${v.primary}; font-size:11px; cursor:pointer; padding:0; font-family:inherit; }
      </style>
      <div class="card">
        <div class="hdr">
          <div class="brand">
            <span class="seal">${esc(th.seal || '宋')}</span>
            <div>
              <div class="title">华夏雅境 · 十朝风华</div>
              <div class="poem">${esc(th.badge)} · ${esc(th.poem)}</div>
            </div>
          </div>
          <div style="display:inline-flex;align-items:center;gap:6px;">
            <button type="button" class="chip" id="btnWander" title="随机切换十朝 60 套专属画卷与色系">🎲 雅韵漫游</button>
            <button type="button" class="chip ${settings.enabled !== false ? 'seal-on' : ''}" id="btnMaster">
              ${settings.enabled !== false ? '美化已启' : '已暂停'}
            </button>
          </div>
        </div>

        <div class="body">
          <div>
            <div class="sec-h">
              <span>十朝风华色系（${visibleThemes.length} 套）</span>
              <span style="color:${v.fgMuted};font-weight:400;font-size:10.5px;">${esc(curDynMeta ? curDynMeta.era : `商周至大清 · ${themesList.length} 套跨题材雅韵`)}</span>
            </div>
            <div class="dyn-tabs">
              <button type="button" class="dyn-tab ${curDyn === 'all' ? 'on' : ''}" data-dyn="all">全部</button>
              ${(dynastiesList || []).map(d => `
                <button type="button" class="dyn-tab ${curDyn === d.id ? 'on' : ''}" data-dyn="${esc(d.id)}" title="${esc(d.era)}">${esc(d.name)}</button>
              `).join('')}
            </div>
            <div class="grid2">
              ${visibleThemes.map(t => `
                <button type="button" class="th-btn ${settings.themeId === t.id ? 'on' : ''}" data-theme="${esc(t.id)}">
                  <span class="th-top">
                    <span>${esc(t.name)}</span>
                    <span class="sw">${t.swatch.map(c => `<i style="background:${c}"></i>`).join('')}</span>
                  </span>
                  <span class="th-sub">${esc(t.badge)} · ${esc(t.poem)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="box">
            <div class="sec-h">
              <span>${showingAllGal ? `历代画廊 · ${scrollCatalog.filter(s => s.kind !== 'none').length} 幅专属画卷` : `${esc(curDynMeta?.name || '')}专属画卷`}</span>
              <span style="display:inline-flex;align-items:center;gap:8px;">
                ${curDyn !== 'all' ? `<button type="button" class="link-btn" id="btnToggleAllGal">${showAllScrolls ? '仅看本朝' : `展开全部 ${scrollCatalog.filter(s => s.kind !== 'none').length} 幅`}</button>` : ''}
                <button type="button" class="link-btn" id="btnImportWp">+ 导入图片</button>
                <input type="file" id="inpWpFile" accept="image/png,image/jpeg,image/webp" style="display:none;"/>
              </span>
            </div>
            <div class="gal-grid">
              ${visibleScrolls.map(sc => {
                const isOn = settings.scrollId === sc.id;
                const thumb = scrollThumbs[sc.id] || '';
                if (sc.kind === 'none') {
                  return `
                    <button type="button" class="gal-card ${isOn ? 'on' : ''}" data-scroll="none" title="${esc(sc.desc || sc.name)}">
                      <span class="gal-none">
                        <span style="font-size:11.5px;font-weight:600;">素净留白</span>
                        <span style="font-size:9.5px;opacity:0.7;">无画卷纯色</span>
                      </span>
                    </button>
                  `;
                }
                const toneLbl = sc.kind === 'image' ? (sc.tone === 'dark' ? '暗' : '浅') : '藏';
                const sealLbl = sc.seal || (sc.builtin ? '' : '藏');
                return `
                  <button type="button" class="gal-card ${isOn ? 'on' : ''}" data-scroll="${esc(sc.id)}" title="${esc(sc.desc || sc.name)}">
                    ${thumb
                      ? `<span class="gal-bg" style="background-image:url('${thumb}')"></span><span class="gal-scrim"></span>`
                      : `<span class="gal-none" style="background:linear-gradient(135deg,${sc.tone === 'dark' ? '#171b22,#252a34' : '#e6dfd2,#d6cebe'})"></span><span class="gal-scrim"></span>`
                    }
                    ${sealLbl ? `<span class="gal-seal">${esc(sealLbl)}</span>` : ''}
                    <span class="gal-tone">${toneLbl}</span>
                    <span class="gal-name">${esc(sc.name)}${!sc.builtin ? ' ×' : ''}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="sliders2">
              <div>
                <div class="row" style="font-size:11px;color:${v.fgMuted};">
                  <span>画卷明晰度</span>
                  <span id="valScrollOp">${Math.round((settings.scrollOpacity ?? 0.48) * 100)}%</span>
                </div>
                <input type="range" id="rngScrollOp" min="8" max="88" value="${Math.round((settings.scrollOpacity ?? 0.48) * 100)}"/>
              </div>
              <div>
                <div class="row" style="font-size:11px;color:${v.fgMuted};">
                  <span>侧栏通透度</span>
                  <span id="valSideTrans">${sideTransPct}%</span>
                </div>
                <input type="range" id="rngSideTrans" min="10" max="88" value="${sideTransPct}"/>
              </div>
            </div>
          </div>

          <div>
            <div class="sec-h"><span>材质与书卷字体</span><span style="color:${v.fgMuted};font-weight:400;font-size:10.5px;">零外链 · 零重度模糊</span></div>
            <div class="grid3" style="margin-bottom:6px;">
              <button type="button" class="chip ${settings.surfaceStyle === 'silk' ? 'on' : ''}" data-surf="silk">通栏画卷 · 满帧</button>
              <button type="button" class="chip ${settings.surfaceStyle === 'ricepaper' ? 'on' : ''}" data-surf="ricepaper">轻纱高透</button>
              <button type="button" class="chip ${settings.bookCraft !== false ? 'seal-on' : ''}" id="btnBookCraft">${settings.bookCraft !== false ? '✓ 书卷雕琢' : '书卷雕琢'}</button>
            </div>
            <div class="grid3" style="margin-bottom:6px;">
              <button type="button" class="chip ${settings.showColophon !== false ? 'seal-on' : ''}" id="btnColophon">${settings.showColophon !== false ? '✓ 竖排题跋' : '竖排题跋'}</button>
              <button type="button" class="chip ${settings.introAnimationEnabled !== false ? 'seal-on' : ''}" id="btnIntroToggle">${settings.introAnimationEnabled !== false ? '✓ 开机入画' : '开机入画'}</button>
              <button type="button" class="chip" id="btnReplayIntro">▶ 重播开屏</button>
            </div>
            <div class="grid4">
              ${fontPresets.map(f => `<button type="button" class="chip ${settings.fontPreset === f.id ? 'on' : ''}" data-font="${esc(f.id)}" title="${esc(f.desc)}">${esc(f.name)}</button>`).join('')}
            </div>
          </div>

          <div class="box">
            <div class="sec-h">
              <span>历代十景 · 输入框动效</span>
              <button type="button" class="chip ${settings.songBloomEnabled !== false ? 'seal-on' : ''}" id="btnBloomOn" style="height:22px;font-size:11px;">
                ${settings.songBloomEnabled !== false ? '已开启' : '已关闭'}
              </button>
            </div>
            <div class="grid5" style="margin-bottom:7px;">
              ${songBloomScenes.map(sc => `
                <button type="button" class="chip ${settings.songBloomScene === sc.id ? 'on' : ''}" data-scene="${esc(sc.id)}" title="${esc(sc.name)}：${esc(sc.desc || '')}" style="padding:0 2px;font-size:11px;">
                  ${esc(sc.icon)} ${esc(sc.shortName || sc.name.slice(0, 2))}
                </button>
              `).join('')}
            </div>
            <div class="grid4" style="margin-bottom:7px;">
              <button type="button" class="chip ${settings.songBloomTone === 'auto' ? 'on' : ''}" data-btone="auto">随主题</button>
              <button type="button" class="chip ${settings.songBloomTone === 'ink' ? 'on' : ''}" data-btone="ink">夜墨</button>
              <button type="button" class="chip ${settings.songBloomTone === 'paper' ? 'on' : ''}" data-btone="paper">宣纸</button>
              <button type="button" class="chip ${settings.songBloomTypingFx !== false ? 'on' : ''}" id="btnBloomTyping">${settings.songBloomTypingFx !== false ? '落笔生花' : '互动关'}</button>
            </div>
            <div class="grid3" style="margin-bottom:7px;">
              <button type="button" class="chip ${settings.songBloomShowDecorations !== false ? 'on' : ''}" id="btnBloomDeco">${settings.songBloomShowDecorations !== false ? '✓ 花枝亭阁' : '花枝亭阁'}</button>
              <button type="button" class="chip ${settings.songBloomCursorFx !== false ? 'on' : ''}" id="btnBloomCursor">${settings.songBloomCursorFx !== false ? '✓ 拂风惊蝶' : '拂风惊蝶'}</button>
              <button type="button" class="chip ${settings.songBloomAutoCycle ? 'on' : ''}" id="btnBloomCycle">${settings.songBloomAutoCycle ? '✓ 轮换景致' : '自动轮换'}</button>
            </div>
            <div class="row" style="font-size:11px;color:${v.fgMuted};">
              <span>动效疏密</span>
              <span id="valBloomDen">${Math.round((settings.songBloomDensity ?? 0.95) * 100)}%</span>
            </div>
            <input type="range" id="rngBloomDen" min="50" max="160" value="${Math.round((settings.songBloomDensity ?? 0.95) * 100)}"/>
          </div>
        </div>
      </div>
    `;

    sr.getElementById('btnMaster').onclick = () => applyLocalPatch({ enabled: settings.enabled === false });
    sr.getElementById('btnWander').onclick = () => {
      const pool = themesList.filter(t => t.id !== settings.themeId);
      const picked = pool[Math.floor(Math.random() * pool.length)] || themesList[0];
      if (!picked) return;
      activeDynastyTab = picked.dynasty;
      const patch = { enabled: true, themeId: picked.id, scrollId: picked.defaultScroll || settings.scrollId };
      if (settings.songBloomEnabled !== false && picked.defaultScene) patch.songBloomScene = picked.defaultScene;
      applyLocalPatch(patch);
      showToast(`漫游至「${(dynastyMap[picked.dynasty]?.name || '')} · ${picked.name}」`);
    };
    for (const b of sr.querySelectorAll('[data-dyn]')) {
      b.onclick = () => {
        activeDynastyTab = b.dataset.dyn;
        renderStudioPopover();
      };
    }
    for (const b of sr.querySelectorAll('[data-theme]')) {
      b.onclick = () => {
        const picked = themeMap[b.dataset.theme];
        const patch = { enabled: true, themeId: b.dataset.theme };
        if (picked) {
          if (!String(settings.scrollId || '').startsWith('custom:') && settings.scrollId !== 'none' && picked.defaultScroll) {
            patch.scrollId = picked.defaultScroll;
          }
          if (settings.songBloomEnabled !== false && picked.defaultScene) {
            patch.songBloomScene = picked.defaultScene;
          }
        }
        applyLocalPatch(patch);
      };
    }
    for (const b of sr.querySelectorAll('[data-surf]')) b.onclick = () => applyLocalPatch({ surfaceStyle: b.dataset.surf });
    sr.getElementById('btnBookCraft').onclick = () => applyLocalPatch({ bookCraft: settings.bookCraft === false });
    sr.getElementById('btnColophon').onclick = () => applyLocalPatch({ showColophon: settings.showColophon === false });
    sr.getElementById('btnIntroToggle').onclick = () => applyLocalPatch({ introAnimationEnabled: settings.introAnimationEnabled === false });
    sr.getElementById('btnReplayIntro').onclick = () => {
      closeStudioPopover();
      if (!playIntroAnimation({ force: true })) showToast('画卷尚未加载完成，请稍后再试', true);
    };
    for (const b of sr.querySelectorAll('[data-font]')) b.onclick = () => applyLocalPatch({ fontPreset: b.dataset.font });
    for (const b of sr.querySelectorAll('[data-scroll]')) {
      b.onclick = () => applyLocalPatch({ scrollId: b.dataset.scroll });
      if (b.dataset.scroll.startsWith('custom:')) {
        b.oncontextmenu = ev => {
          ev.preventDefault();
          invokeSidecar({ action: 'deleteWallpaper', id: b.dataset.scroll });
          showToast('已移除本地画卷');
        };
        b.title = '左键使用，右键删除';
      }
    }
    const valScrollOp = sr.getElementById('valScrollOp');
    sr.getElementById('rngScrollOp').oninput = ev => {
      const pct = Number(ev.target.value);
      if (valScrollOp) valScrollOp.textContent = `${pct}%`;
      applyLocalPatch({ scrollOpacity: pct / 100 }, { rerenderPopover: false });
    };
    const valSideTrans = sr.getElementById('valSideTrans');
    sr.getElementById('rngSideTrans').oninput = ev => {
      const pct = Number(ev.target.value);
      if (valSideTrans) valSideTrans.textContent = `${pct}%`;
      applyLocalPatch({ sidebarOpacity: Math.round((1 - pct / 100) * 100) / 100 }, { rerenderPopover: false });
    };
    const btnToggleAllGal = sr.getElementById('btnToggleAllGal');
    if (btnToggleAllGal) {
      btnToggleAllGal.onclick = () => {
        showAllScrolls = !showAllScrolls;
        renderStudioPopover();
      };
    }
    const inpFile = sr.getElementById('inpWpFile');
    sr.getElementById('btnImportWp').onclick = () => inpFile.click();
    inpFile.onchange = () => {
      const f = inpFile.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        invokeSidecar({ action: 'uploadWallpaper', filename: f.name, dataUri: String(reader.result || '') });
        showToast('正在导入本地画卷…');
      };
      reader.readAsDataURL(f);
    };

    sr.getElementById('btnBloomOn').onclick = () => applyLocalPatch({ songBloomEnabled: settings.songBloomEnabled === false });
    for (const b of sr.querySelectorAll('[data-scene]')) b.onclick = () => applyLocalPatch({ songBloomEnabled: true, songBloomScene: b.dataset.scene });
    for (const b of sr.querySelectorAll('[data-btone]')) b.onclick = () => applyLocalPatch({ songBloomTone: b.dataset.btone });
    sr.getElementById('btnBloomTyping').onclick = () => applyLocalPatch({ songBloomTypingFx: settings.songBloomTypingFx === false });
    sr.getElementById('btnBloomDeco').onclick = () => applyLocalPatch({ songBloomShowDecorations: settings.songBloomShowDecorations === false });
    sr.getElementById('btnBloomCursor').onclick = () => applyLocalPatch({ songBloomCursorFx: settings.songBloomCursorFx === false });
    sr.getElementById('btnBloomCycle').onclick = () => applyLocalPatch({ songBloomAutoCycle: !settings.songBloomAutoCycle });
    const valBloomDen = sr.getElementById('valBloomDen');
    sr.getElementById('rngBloomDen').oninput = ev => {
      const pct = Number(ev.target.value);
      if (valBloomDen) valBloomDen.textContent = `${pct}%`;
      applyLocalPatch({ songBloomDensity: pct / 100 }, { rerenderPopover: false });
    };
  };

  // ---------------- Periodic Lightweight Sync ----------------
  const safe = fn => { try { fn(); } catch {} };
  const onResize = () => {
    if (disposed) return;
    safe(syncTitleBarOverlay);
    if (studioHost) safe(repositionStudio);
  };
  window.addEventListener('resize', onResize);

  const syncTimer = setInterval(() => {
    if (disposed || document.hidden) return;
    safe(applySongTheme);
    safe(syncSealButton);
    safe(syncSongBloom);
  }, 2500);

  safe(applySongTheme);
  safe(syncSealButton);
  safe(syncSongBloom);

  const api = {
    owner,
    hash,
    getState: () => ({
      enabled: settings.enabled !== false,
      themeId: settings.themeId,
      dynasty: getTheme()?.dynasty || 'song',
      seal: getTheme()?.seal || '宋',
      scrollId: settings.scrollId,
      scrollLoaded: Boolean(resolveActiveScroll().uri),
      thumbCount: Object.keys(scrollThumbs).length,
      sidebarOpacity: Number(settings.sidebarOpacity ?? 0.48),
      surfaceStyle: settings.surfaceStyle,
      songBloom: songBloomInstance ? songBloomInstance.getState() : { enabled: false, mounted: false },
      hasSealButton: Boolean(sealHost?.isConnected),
      introAnimationEnabled: settings.introAnimationEnabled !== false,
      introPlaying,
    }),
    updateSettings(next, meta) {
      if (!next || typeof next !== 'object') return false;
      const fromSidecar = meta && typeof meta.sidecarRev === 'number' && meta.sidecarRev > lastSidecarRev;
      if (fromSidecar) lastSidecarRev = meta.sidecarRev;
      else if (meta && typeof meta.ackClientRev === 'number' && meta.ackClientRev < localRev) return false;
      settings = { ...settings, ...next };
      safe(applySongTheme);
      safe(syncSealButton);
      safe(syncSongBloom);
      if (studioHost) safe(renderStudioPopover);
      return true;
    },
    setScrollCatalog(list) {
      if (Array.isArray(list)) {
        scrollCatalog = list;
        if (studioHost) safe(renderStudioPopover);
      }
      return true;
    },
    setScrollThumbnails(map) {
      if (map && typeof map === 'object') {
        scrollThumbs = map;
        if (studioHost) safe(renderStudioPopover);
      }
      return true;
    },
    setActiveScroll(id, dataUri) {
      activeScrollId = String(id || '');
      activeScrollUri = String(dataUri || '');
      if (activeScrollId === 'jiangshan' && activeScrollUri && !introScrollUri) {
        introScrollUri = activeScrollUri;
      }
      lastLayerSig = '';
      safe(applySongTheme);
      return true;
    },
    setIntroScroll(dataUri) {
      introScrollUri = String(dataUri || '');
      if (introScrollUri) safe(() => playIntroAnimation({ force: false }));
      return true;
    },
    playIntro: () => playIntroAnimation({ force: true }),
    setCustomWallpaper(id, dataUri) {
      return api.setActiveScroll(id, dataUri);
    },
    setSongBloomAssets(assets) {
      if (assets && typeof assets === 'object') {
        songBloomAssets = assets;
        safe(syncSongBloom);
      }
      return true;
    },
    notify(msg, isError) { showToast(msg, Boolean(isError)); },
    openStudio: () => toggleStudioPopover(),
    dispose() {
      if (disposed) return;
      disposed = true;
      clearInterval(syncTimer);
      clearTimeout(toastTimer);
      if (parallaxRaf) { cancelAnimationFrame(parallaxRaf); parallaxRaf = 0; }
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onDocPointerMoveParallax);
      document.removeEventListener('mousedown', onDocClickRipple, true);
      closeStudioPopover();
      disposeIntro();
      disposeSongBloom();
      try {
        if (window.__agyBloomRuntime?.hash === 'superseded-by-agy-song-studio') {
          delete window.__agyBloomRuntime;
        }
      } catch {}
      themeStyleEl?.remove(); themeStyleEl = null;
      colophonHost?.remove(); colophonHost = null;
      document.getElementById('agy-song-ink-wipe')?.remove();
      removeScrollLayer();
      sealHost?.remove(); sealHost = null;
      toastHost?.remove(); toastHost = null;
      restoreNativeTheme();
      if (globalThis.__agySongStudioRuntime?.owner === owner) delete globalThis.__agySongStudioRuntime;
    },
  };

  globalThis.__agySongStudioRuntime = api;
  return true;
}
