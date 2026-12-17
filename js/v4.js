/* ============================================
   EvZero v4
   Loader, moonlight background, the menu,
   the "what's new" deck and the player.
   No dependencies.
   ============================================ */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --------------------------------------------
  // Stickers (the same die-cut marks as the rest
  // of the site): `cut` is the white silhouette,
  // `art` sits on top
  // --------------------------------------------
  const INK = '#0d0b14', P1 = '#8a78f0', P2 = '#b4a5ff', LAV = '#dcd6ff', DEEP = '#4c3aa8', WHITE = '#f6f3ee';
  const STICKERS = {
    almond: {
      cut: '<path d="M100 22C130 52 152 92 147 129C143 162 123 180 100 180C77 180 57 162 53 129C48 92 70 52 100 22Z" transform="rotate(34 100 101)"/>',
      art: `<g transform="rotate(34 100 101)">
              <path d="M100 22C130 52 152 92 147 129C143 162 123 180 100 180C77 180 57 162 53 129C48 92 70 52 100 22Z" fill="${P1}"/>
              <path d="M100 40C112 78 115 130 101 166" fill="none" stroke="${DEEP}" stroke-width="6"/>
              <path d="M77 82C69 104 68 132 78 153" fill="none" stroke="${LAV}" stroke-width="9"/>
              <circle cx="124" cy="104" r="5" fill="${DEEP}" stroke="none"/>
              <circle cx="127" cy="132" r="5" fill="${DEEP}" stroke="none"/>
              <circle cx="118" cy="78" r="4" fill="${DEEP}" stroke="none"/>
            </g>`,
    },
    clipped: {
      cut: '<rect x="50" y="18" width="100" height="164" rx="24" transform="rotate(-8 100 100)"/>',
      art: `<g transform="rotate(-8 100 100)">
              <rect x="50" y="18" width="100" height="164" rx="24" fill="${P1}"/>
              <rect x="64" y="36" width="72" height="96" rx="12" fill="${INK}" stroke="${LAV}" stroke-width="5"/>
              <path d="M90 66L114 84L90 102Z" fill="${WHITE}" stroke="none"/>
              <rect x="62" y="144" width="76" height="20" rx="10" fill="${LAV}"/>
              <rect x="70" y="150" width="22" height="8" rx="4" fill="${DEEP}" stroke="none"/>
              <rect x="98" y="150" width="32" height="8" rx="4" fill="${P2}" stroke="none"/>
            </g>`,
    },
    ais: {
      cut: '<path d="M100 18L168 43V98C168 141 139 167 100 182C61 167 32 141 32 98V43Z"/>',
      art: `<path d="M100 18L168 43V98C168 141 139 167 100 182C61 167 32 141 32 98V43Z" fill="${P1}"/>
            <rect x="64" y="60" width="72" height="72" rx="16" fill="${INK}" stroke="${LAV}" stroke-width="5"/>
            <circle cx="100" cy="96" r="14" fill="${WHITE}" stroke="none"/>`,
    },
    spice: {
      cut: '<rect x="28" y="28" width="144" height="144" rx="36"/>',
      art: `<rect x="28" y="28" width="144" height="144" rx="36" fill="${LAV}"/>
            <path d="M60 84V60H84M116 60H140V84M60 116V140H84M116 140H140V116" fill="none" stroke-width="9"/>
            <path d="M100 78V91M100 109V122M78 100H91M109 100H122" fill="none" stroke="${DEEP}" stroke-width="8"/>`,
    },
    qres: {
      cut: '<rect x="22" y="38" width="156" height="108" rx="18"/><path d="M76 166H124L118 140H82Z"/>',
      art: `<path d="M76 166H124L118 140H82Z" fill="${DEEP}"/>
            <rect x="22" y="38" width="156" height="108" rx="18" fill="${P2}"/>
            <rect x="40" y="55" width="120" height="74" rx="9" fill="${INK}" stroke="none"/>
            <path d="M70 92H130M83 79L70 92L83 105M117 79L130 92L117 105" fill="none" stroke="${WHITE}"/>`,
    },
  };
  function sticker(name) {
    const s = STICKERS[name];
    return '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">' +
      '<g fill="' + WHITE + '" stroke="' + WHITE + '" stroke-width="22" stroke-linejoin="round" stroke-linecap="round">' + s.cut + '</g>' +
      '<g stroke="' + INK + '" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">' + s.art + '</g></svg>';
  }

  // --------------------------------------------
  // Loader: the sticker draws itself in the
  // middle of a blank screen. The zero pops in,
  // the EV settles on top of it empty, and its
  // lavender rises from the bottom as the page
  // loads. Full, it shines, then glides up into
  // place as the page fades in around it
  // --------------------------------------------
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  function shine() {
    const mark = $('[data-mark]');
    if (!mark || reduceMotion) return;
    mark.classList.remove('is-shining');
    void mark.offsetWidth;   // restart the animation
    mark.classList.add('is-shining');
  }

  async function inlineLogo(art) {
    const img = $('img', art);
    if (!img) return null;
    try {
      const res = await fetch(img.getAttribute('src'));
      if (!res.ok) return null;
      const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
      const root = doc.documentElement;
      if (!root || root.nodeName.toLowerCase() !== 'svg') return null;
      const svg = document.importNode(root, true);
      const paths = $$('path', svg);
      if (paths.length < 6) return null;
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'evzero');
      // the logo's layers: white edge, black body, the white zero, then the
      // EV on top (its black outline and its lavender)
      const NS = 'http://www.w3.org/2000/svg';
      paths[0].classList.add('p-edge');
      paths[1].classList.add('p-body');
      paths[2].classList.add('p-letters');
      const tag = document.createElementNS(NS, 'g');
      tag.setAttribute('class', 'p-tag');
      paths.slice(3).forEach((el) => tag.appendChild(el));
      svg.appendChild(tag);

      // the lavender becomes a loading bar: a faint ghost of it, and the real
      // colour clipped to a rect that rises from the bottom
      const lav = paths[paths.length - 1];
      const ghost = lav.cloneNode(true);
      ghost.classList.add('p-ghost');
      tag.insertBefore(ghost, lav);
      const defs = document.createElementNS(NS, 'defs');
      const clip = document.createElementNS(NS, 'clipPath');
      clip.setAttribute('id', 'evz-fill');
      clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
      const bar = document.createElementNS(NS, 'rect');
      clip.appendChild(bar);
      defs.appendChild(clip);
      svg.insertBefore(defs, svg.firstChild);
      lav.setAttribute('clip-path', 'url(#evz-fill)');

      art.replaceChild(svg, img);   // the plain image only stays if this fails
      paths[0].style.setProperty('--len', Math.ceil(paths[0].getTotalLength()));
      const bb = lav.getBBox();
      const box = { x: bb.x - 2, y: bb.y - 2, w: bb.width + 4, h: bb.height + 4 };
      svg.evzFill = (v) => {
        const h = box.h * v;
        bar.setAttribute('x', box.x);
        bar.setAttribute('width', box.w);
        bar.setAttribute('y', box.y + box.h - h);
        bar.setAttribute('height', h);
      };
      svg.evzFill(0);
      return svg;
    } catch (e) {
      return null;
    }
  }

  // Fills the EV from the bottom. It follows what has really loaded, but
  // never faster than one smooth ease (so a fast load still reads as a
  // fill) and never stalls the page for long.
  function fillUp(svg, loaded) {
    return new Promise((done) => {
      const MIN = 1150, GIVE_UP = 4200;
      const start = performance.now();
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      let smooth = 0, last = start;
      function frame(now) {
        const t = now - start;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const ready = loaded() >= 1 || t > GIVE_UP;
        // while waiting it creeps toward 90%; once ready it eases to the top
        const goal = ready ? 1.02 : Math.min(0.9, 0.3 + 0.5 * loaded() + t / 12000);
        smooth += (goal - smooth) * (1 - Math.exp(-dt * (ready ? 6 : 3)));
        const shown = Math.min(1, smooth, ease(Math.min(1, t / MIN)));
        svg.evzFill(shown);
        if (shown >= 1) done();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  async function boot() {
    const art = $('[data-mark] .mark-art');
    const finish = () => {
      clearTimeout(window.evzFailsafe);
      html.classList.remove('is-booting');
      setTimeout(() => html.classList.add('is-ready'), 1500);
    };
    if (reduceMotion) { finish(); return; }
    if (!art || html.classList.contains('is-return')) {
      // no logo to draw (or you have seen it already): wait briefly for the
      // fonts so nothing jumps, then let the page in
      await Promise.race([document.fonts ? document.fonts.ready : null, wait(900)]);
      requestAnimationFrame(finish);
      return;
    }

    // what "loaded" means: the fonts and everything else on the page
    let fontsDone = !document.fonts, pageDone = document.readyState === 'complete';
    if (document.fonts) document.fonts.ready.then(() => { fontsDone = true; });
    if (!pageDone) window.addEventListener('load', () => { pageDone = true; }, { once: true });

    const svg = await inlineLogo(art);
    if (!svg) {
      await Promise.all([document.fonts ? document.fonts.ready : null, wait(900)]);
      requestAnimationFrame(finish);
      return;
    }
    svg.classList.add('draw');
    await wait(1850);   // edge, body, zero, then the empty EV
    await fillUp(svg, () => ((fontsDone ? 1 : 0) + (pageDone ? 1 : 0)) / 2);
    shine();
    await wait(420);
    requestAnimationFrame(finish);
  }

  // --------------------------------------------
  // The background: "Silk", made with the 21st.dev
  // Shader Builder (the black and white theme
  // shaders by Arpit Kanani). Unused builder
  // options (cursor, warp, blur, vignette, hue)
  // are trimmed out; the look is unchanged.
  // --------------------------------------------
  const SILK_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 u_colors[8];
uniform vec4 u_scene;      // resolution.xy, time, colour count
uniform vec4 u_shape;      // scale, intensity, paramA, warp
uniform vec4 u_surface;    // detail, contrast, brightness, saturation
uniform vec4 u_finish;     // hue, vignette, blur, grain
uniform vec4 u_transform;  // seed, rotation, drift, OKLab toggle
uniform vec4 u_space;      // offset.xy, pointer.xy

#define u_resolution u_scene.xy
#define u_time u_scene.z
#define u_colorCount u_scene.w
#define u_scale u_shape.x
#define u_intensity u_shape.y
#define u_contrast u_surface.y
#define u_brightness u_surface.z
#define u_saturation u_surface.w
#define u_grain u_finish.w
#ifdef GL_FRAGMENT_PRECISION_HIGH
#define u_seed u_transform.x
#else
#define u_seed mod(u_transform.x, 31.0)
#endif
#define u_oklab u_transform.w
#define u_offset u_space.xy

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}
vec3 linearToSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 linToOklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  l = pow(max(l, 0.0), 1.0 / 3.0);
  m = pow(max(m, 0.0), 1.0 / 3.0);
  s = pow(max(s, 0.0), 1.0 / 3.0);
  return vec3(
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s);
}
vec3 oklabToLin(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}
vec3 mixColour(vec3 a, vec3 b, float t) {
  if (u_oklab > 0.5) {
    vec3 la = linToOklab(srgbToLinear(a));
    vec3 lb = linToOklab(srgbToLinear(b));
    return clamp(linearToSrgb(oklabToLin(mix(la, lb, t))), 0.0, 1.0);
  }
  return mix(a, b, t);
}
vec3 palette(float x) {
  float n = max(u_colorCount - 1.0, 1.0);
  float f = clamp(x, 0.0, 1.0) * n;
  vec3 col = u_colors[0];
  for (int i = 0; i < 7; i++) {
    if (float(i) < n)
      col = mixColour(col, u_colors[i + 1], smoothstep(0.0, 1.0, clamp(f - float(i), 0.0, 1.0)));
  }
  return col;
}
vec3 shade(vec2 p, float t) {
  vec2 q = p * 1.6;
  float amp = 0.25 + u_intensity * 0.85;
  for (float i = 1.0; i < 5.0; i += 1.0) {
    q.x += amp / i * cos(i * 2.4 * q.y + t * 0.8 + u_seed);
    q.y += amp / i * cos(i * 1.7 * q.x + t * 0.6);
  }
  return palette(0.5 + 0.5 * sin(q.x + q.y));
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  p *= u_scale;
  p += u_offset;
  vec3 col = shade(p, u_time);
  col = (col - 0.5) * u_contrast + 0.5;
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, u_saturation);
  col += u_brightness;
  col += (grainHash(gl_FragCoord.xy + vec2(u_seed * 17.0, u_seed * 31.0)) - 0.5) * u_grain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
  const SILK = {
    dark: [0, 0, 0, 0.549, 0.549, 0.549, 0, 0, 0, 0.549, 0.549, 0.549],
    light: [1, 1, 1, 0.42, 0.42, 0.42, 1, 1, 1, 0.42, 0.42, 0.42],
    scale: 1.26, intensity: 0.09, contrast: 1.113, brightness: -0.07, saturation: 0,
    grain: 0.175, seed: 1581, oklab: 1, offsetX: -0.23, offsetY: 0, timeScale: 0.309,
  };

  function initSilk() {
    const canvas = $('.bg-silk');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) { canvas.remove(); return; }

    const shader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }');
    const fs = shader(gl.FRAGMENT_SHADER, SILK_FS);
    if (!vs || !fs) { canvas.remove(); return; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(prog, n);
    const uni = { colors: u('u_colors'), scene: u('u_scene') };
    gl.uniform4f(u('u_shape'), SILK.scale, SILK.intensity, 0.5, 0);
    gl.uniform4f(u('u_surface'), 2.4, SILK.contrast, SILK.brightness, SILK.saturation);
    gl.uniform4f(u('u_finish'), 0, 0, 0, SILK.grain);
    gl.uniform4f(u('u_transform'), SILK.seed, 0, 0, SILK.oklab);
    gl.uniform4f(u('u_space'), SILK.offsetX, SILK.offsetY, 0, 0);

    const colours = () => {
      const set = html.getAttribute('data-theme') === 'light' ? SILK.light : SILK.dark;
      const c = new Float32Array(24);
      c.set(set);
      for (let i = 12; i < 24; i += 3) c.set(set.slice(3, 6), i);
      gl.uniform3fv(uni.colors, c);
    };
    colours();

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      let h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      const k = Math.min(1, Math.sqrt(2000000 / (w * h)));   // keep it under two million pixels
      w = Math.max(1, Math.round(w * k));
      h = Math.max(1, Math.round(h * k));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    let last = 0, raf = 0;
    const t0 = performance.now();
    function draw(now) {
      const secs = reduceMotion ? 6 : (now - t0) / 1000;
      gl.uniform4f(uni.scene, canvas.width, canvas.height, secs * SILK.timeScale, 4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    size();
    draw(performance.now());
    document.addEventListener('evz:theme', () => { colours(); draw(performance.now()); });
    let rs;
    window.addEventListener('resize', () => {
      clearTimeout(rs);
      rs = setTimeout(() => { size(); draw(performance.now()); }, 120);
    });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); canvas.remove(); });
    if (reduceMotion) return;

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 33) return;   // 30fps is plenty for silk this slow
      last = t;
      draw(t);
    };
    raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(loop);
    });
  }

  // --------------------------------------------
  // The sticker leans toward the cursor and
  // catches the light when you point at it
  // --------------------------------------------
  function initMark() {
    const mark = $('[data-mark]');
    const img = $('[data-mark] .mark-art');
    if (!img || !fine || reduceMotion) return;
    mark.addEventListener('pointerenter', () => { if (!html.classList.contains('is-booting')) shine(); });
    window.addEventListener('pointermove', (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      img.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      img.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      img.style.setProperty('--ry', '0deg');
      img.style.setProperty('--rx', '0deg');
    });
  }

  // --------------------------------------------
  // Light / dark. Follows the device until you
  // pick one, then remembers it. The new theme
  // wipes in as a circle from the toggle.
  // --------------------------------------------
  function initTheme() {
    const btn = $('[data-mode]');
    const meta = $('meta[name="theme-color"]');
    const sys = window.matchMedia('(prefers-color-scheme: light)');
    const label = () => {
      const light = html.getAttribute('data-theme') === 'light';
      if (btn) btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
      if (meta) meta.setAttribute('content', light ? '#f6f5f2' : '#0a0a0b');
    };
    const apply = (theme) => {
      html.setAttribute('data-theme', theme);
      label();
      document.dispatchEvent(new CustomEvent('evz:theme', { detail: theme }));
    };
    label();
    if (btn) {
      btn.addEventListener('click', () => {
        const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        try { localStorage.setItem('evz-theme', next); } catch (e) { /* private mode */ }
        const r = btn.getBoundingClientRect();
        html.style.setProperty('--vx', (r.left + r.width / 2) + 'px');
        html.style.setProperty('--vy', (r.top + r.height / 2) + 'px');
        if (document.startViewTransition && !reduceMotion) {
          html.classList.add('is-theming');
          const vt = document.startViewTransition(() => apply(next));
          vt.ready.catch(() => {});   // a skipped transition is fine: the theme still changes
          vt.finished.finally(() => html.classList.remove('is-theming')).catch(() => {});
        } else apply(next);
      });
    }
    sys.addEventListener('change', (e) => {
      let saved = null;
      try { saved = localStorage.getItem('evz-theme'); } catch (err) { /* ignore */ }
      if (!saved) apply(e.matches ? 'light' : 'dark');
    });
  }

  // --------------------------------------------
  // Menu (Berry): the pill opens sideways (and
  // drops down on phones)
  // --------------------------------------------
  // --------------------------------------------
  // Liquid metal: flowing chrome bands, after the
  // Liquid Metal Button by johuniq (jolyui, MIT).
  // The shader is our own small WebGL, not their
  // library. It draws the thin rim of the glass
  // menu and fills the little bottom left words.
  // --------------------------------------------
  const METAL_FS = `precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_px;
uniform float u_ring;   // css px of rim around a pill; 0 fills the canvas
uniform vec2 u_tone;    // lift, gain
uniform float u_split;  // how much the colours part at the edges of a band

// one period of polished metal: a hard bright line, a dark gap,
// a thinner glint, then a long ramp back up to the next line
float metal(float x) {
  x = fract(x);
  float v = 0.62;
  v = mix(v, 0.98, smoothstep(0.00, 0.025, x));
  v = mix(v, 0.10, smoothstep(0.09, 0.13, x));
  v = mix(v, 0.88, smoothstep(0.21, 0.235, x));
  v = mix(v, 0.08, smoothstep(0.28, 0.32, x));
  v = mix(v, 0.62, smoothstep(0.42, 1.0, x));
  return v;
}

void main() {
  vec2 sz = u_res / u_px;                                    // css px
  vec2 c = gl_FragCoord.xy / u_px - 0.5 * sz;
  vec2 q = c / sz.y;
  float t = u_time;
  float d = q.x * 0.55 + q.y * 1.25;                         // diagonal bands
  d += 0.20 * sin(q.x * 2.2 + t * 0.9) + 0.10 * sin(q.y * 6.0 - t * 1.4 + q.x * 1.3);
  d = d * 1.5 - t * 0.32;
  float k = (0.03 + 0.025 * sin(q.x * 1.6 + t * 0.6)) * u_split;   // a little colour split
  vec3 col = vec3(metal(d + k), metal(d), metal(d - k * 1.4));
  col.b += 0.05 * (0.5 - q.y);
  col = clamp(u_tone.x + u_tone.y * col, 0.0, 1.0);
  float a = 1.0;
  if (u_ring > 0.0) {
    float r = 0.5 * min(sz.x, sz.y);
    float sd = length(max(abs(c) - (0.5 * sz - r), 0.0)) - r;
    float aa = 1.0 / u_px;
    a = (1.0 - smoothstep(-aa, 0.0, sd)) * smoothstep(-u_ring - aa, -u_ring, sd);
  }
  gl_FragColor = vec4(col * a, a);
}`;

  // every piece of metal on the page shares one clock
  const metals = [];
  let metalRaf = 0, metalLast = 0;
  function metalTick(now) {
    metalRaf = requestAnimationFrame(metalTick);
    const dt = metalLast ? Math.min((now - metalLast) / 1000, 0.1) : 0;
    metalLast = now;
    metals.forEach((m) => {
      m.speed += (m.target - m.speed) * (1 - Math.exp(-8 * dt));
      m.time += dt * m.speed;
      m.draw();
    });
  }
  let metalBound = false;
  function metalStart() {
    if (reduceMotion || metalRaf) return;
    metalRaf = requestAnimationFrame(metalTick);
    if (metalBound) return;
    metalBound = true;
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(metalRaf);
      metalLast = 0;
      metalRaf = document.hidden ? 0 : requestAnimationFrame(metalTick);
    });
  }

  function makeMetal(canvas, ring, tone, split) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const shader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }');
    const fs = shader(gl.FRAGMENT_SHADER, METAL_FS);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(prog, n);
    const uRes = u('u_res'), uTime = u('u_time'), uPx = u('u_px'), uTone = u('u_tone');
    gl.uniform1f(u('u_ring'), ring);
    gl.uniform1f(u('u_split'), split == null ? 1 : split);

    const m = {
      time: 2.8, speed: 0.6, target: 0.6, rest: 0.6, tone,
      draw() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        const tn = m.tone();
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uTime, m.time);
        gl.uniform1f(uPx, dpr);
        gl.uniform2f(uTone, tn[0], tn[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      metals.splice(metals.indexOf(m), 1);
      canvas.dispatchEvent(new Event('metal:lost'));
    });
    // a size change (the menu widening, the theme) redraws at once, even when still
    new ResizeObserver(() => m.draw()).observe(canvas);
    document.addEventListener('evz:theme', () => m.draw());
    metals.push(m);
    m.draw();
    metalStart();
    return m;
  }
  const isLight = () => html.getAttribute('data-theme') === 'light';

  // the menu: liquid glass with a thin rim of moving chrome
  function initMetal(menu) {
    const canvas = document.createElement('canvas');
    canvas.className = 'lm';
    canvas.setAttribute('aria-hidden', 'true');
    menu.prepend(canvas);
    const m = makeMetal(canvas, 1.5, () => (isLight() ? [0.0, 0.86] : [0.0, 1.0]));
    if (!m) { canvas.remove(); return null; }
    menu.classList.add('has-metal');
    canvas.addEventListener('metal:lost', () => { canvas.remove(); menu.classList.remove('has-metal'); });
    let hover = false, burst = 0;
    const rest = () => { m.target = hover ? 1 : m.rest; };
    menu.addEventListener('pointerenter', () => { hover = true; rest(); });
    menu.addEventListener('pointerleave', () => { hover = false; rest(); menu.style.removeProperty('--mx'); });
    // the glass catches the light where the pointer is
    menu.addEventListener('pointermove', (e) => {
      const r = menu.getBoundingClientRect();
      menu.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
    });
    return {
      kick() {   // a click: the chrome rushes for a moment, then settles
        m.target = 2.4;
        m.speed = Math.max(m.speed, 1.6);
        clearTimeout(burst);
        burst = setTimeout(rest, 300);
      },
    };
  }

  // little words in liquid metal: the real text stays (for reading,
  // selecting and screen readers) and goes clear; a canvas of chrome
  // sits exactly on it, cut to the letters by a mask drawn from the
  // same font
  function initMetalText() {
    $$('[data-metal]').forEach((el) => {
      const node = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
      if (!node) return;
      const canvas = document.createElement('canvas');
      canvas.className = 'lm-text';
      canvas.setAttribute('aria-hidden', 'true');
      el.appendChild(canvas);
      const m = makeMetal(canvas, 0, () => (isLight() ? [0.0, 0.58] : [0.4, 0.6]), 0.3);
      if (!m) { canvas.remove(); return; }
      canvas.addEventListener('metal:lost', () => { canvas.remove(); el.classList.remove('is-metal'); });
      const PAD = 6;
      function layout() {
        const range = document.createRange();
        range.selectNodeContents(node);
        const rr = range.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        if (!rr.width) return;
        const cs = getComputedStyle(el);
        const w = rr.width + PAD * 2, h = rr.height + PAD * 2;
        canvas.style.left = (rr.left - er.left - PAD).toFixed(2) + 'px';
        canvas.style.top = (rr.top - er.top - PAD).toFixed(2) + 'px';
        canvas.style.width = w.toFixed(2) + 'px';
        canvas.style.height = h.toFixed(2) + 'px';
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const mc = document.createElement('canvas');
        mc.width = Math.ceil(w * dpr);
        mc.height = Math.ceil(h * dpr);
        const g = mc.getContext('2d');
        g.scale(dpr, dpr);
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const text = node.textContent;
        const ls = parseFloat(cs.letterSpacing) || 0;
        const asc = g.measureText(text).fontBoundingBoxAscent;
        const y = PAD + (asc != null ? asc : rr.height * 0.8);
        g.fillStyle = '#000';
        if (!ls) g.fillText(text, PAD, y);
        else {
          let x = PAD;
          for (const ch of text) { g.fillText(ch, x, y); x += g.measureText(ch).width + ls; }
        }
        const url = `url(${mc.toDataURL()})`;
        canvas.style.webkitMaskImage = url;
        canvas.style.maskImage = url;
        el.classList.add('is-metal');
        m.draw();
      }
      layout();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
      let rs;
      window.addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(layout, 150); });
      el.addEventListener('pointerenter', () => { m.target = 1.2; });
      el.addEventListener('pointerleave', () => { m.target = m.rest; });
    });
  }

  function initMenu() {
    const menu = $('[data-menu]');
    if (!menu) return;
    const btn = $('.menu-btn', menu);
    const sr = $('[data-menu-sr]', menu);
    const metal = initMetal(menu);
    const set = (open) => {
      menu.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      sr.textContent = open ? 'Close menu' : 'Open menu';
    };
    btn.addEventListener('click', (e) => {
      set(!menu.classList.contains('is-open'));
      if (metal) metal.kick();
      if (reduceMotion) return;
      // a soft splash of light from where it was pressed
      const r = btn.getBoundingClientRect();
      const dot = document.createElement('span');
      dot.className = 'lm-ripple';
      dot.style.left = (e.detail ? e.clientX - r.left : r.width / 2) + 'px';
      dot.style.top = (e.detail ? e.clientY - r.top : r.height / 2) + 'px';
      btn.appendChild(dot);
      setTimeout(() => dot.remove(), 650);
    });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); btn.focus(); }
    });
  }

  // --------------------------------------------
  // Socials (Primal's "Legals")
  // --------------------------------------------
  function initElse() {
    const box = $('[data-else]');
    if (!box) return;
    const btn = $('.else-btn', box);
    const set = (open) => { box.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); set(!box.classList.contains('is-open')); });
    document.addEventListener('click', (e) => { if (!box.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  // --------------------------------------------
  // What's new (Primal): one card, four stories,
  // turning on its own
  // --------------------------------------------
  const FEED = [
    { tag: 'new release', title: 'almond v1.0.0', blurb: 'Keeps ads out of your AI’s memory', href: 'almond/', sticker: 'almond' },
    { tag: 'in alpha', title: 'clipped v0.1.0', blurb: 'Twitch clips in, Shorts out', href: 'clipped/', sticker: 'clipped' },
    { tag: 'research', title: 'AiS v0.1.6', blurb: 'Anti-cheat for AI agents', href: 'ais/', sticker: 'ais' },
    { tag: 'free download', title: 'Spice v0.1.3', blurb: 'An overlay for gamers', href: 'spice/', sticker: 'spice' },
  ];
  function initFeed() {
    const feed = $('[data-feed]');
    if (!feed) return;
    const card = $('.feed-card', feed);
    const thumb = $('[data-thumb]', feed);
    const tag = $('[data-tag]', feed);
    const title = $('[data-title]', feed);
    const blurb = $('[data-blurb]', feed);
    const more = $('[data-more]');
    const dots = $('.feed-dots', feed);
    let cur = -1, timer = 0, paused = false;

    dots.innerHTML = FEED.map((f, i) =>
      `<button type="button" role="tab" aria-label="${f.title}" aria-selected="false" data-i="${i}"></button>`).join('');
    const dotEls = $$('button', dots);

    function show(i, instant) {
      i = (i + FEED.length) % FEED.length;
      if (i === cur) return;
      const f = FEED[i];
      dotEls.forEach((d, k) => d.setAttribute('aria-selected', String(k === i)));

      // the sticker on the tile drops out, the next one rises in
      const old = $('svg:not(.out)', thumb);
      if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 700); }
      thumb.insertAdjacentHTML('beforeend', sticker(f.sticker));
      const fresh = thumb.lastElementChild;
      fresh.classList.add('out');
      fresh.style.translate = '0 -18%';
      requestAnimationFrame(() => requestAnimationFrame(() => { fresh.classList.remove('out'); fresh.style.translate = ''; }));

      const swap = () => {
        tag.textContent = f.tag;
        title.textContent = f.title;
        blurb.textContent = f.blurb;
        card.href = f.href;
        if (more) more.href = f.href;
        feed.classList.remove('is-swapping');
      };
      if (instant || cur < 0) swap();
      else { feed.classList.add('is-swapping'); setTimeout(swap, 280); }
      cur = i;
    }
    function schedule() {
      clearTimeout(timer);
      if (reduceMotion) return;
      timer = setTimeout(() => { if (!paused && !document.hidden) show(cur + 1); schedule(); }, 6500);
    }
    dots.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      show(+b.dataset.i);
      schedule();
    });
    feed.addEventListener('pointerenter', () => { paused = true; });
    feed.addEventListener('pointerleave', () => { paused = false; });
    feed.addEventListener('focusin', () => { paused = true; });
    feed.addEventListener('focusout', () => { paused = false; });
    show(0, true);
    schedule();
  }

  // --------------------------------------------
  // Player (Primal). Three tracks, made live in
  // the browser with Web Audio: soft pads, an
  // electric piano, a gentle beat and some vinyl
  // dust. To play a real song instead, give a
  // track a `src` (an mp3 in /assets/audio/) and
  // it uses that file.
  // --------------------------------------------
  const TRACKS = [
    { code: 'A1', title: 'built from zero', artist: 'evzero', len: 204, song: 'zero' },
    { code: 'A2', title: 'sandbox hours', artist: 'evzero', len: 242, song: 'sandbox' },
    { code: 'A3', title: '3am commit', artist: 'evzero', len: 178, song: 'commit' },
  ];

  function initPlayer() {
    const box = $('[data-player]');
    if (!box) return;
    const playBtn = $('[data-play]', box);
    const marquee = $('[data-marquee]', box);
    const nowEl = $('[data-now]', box);
    const totalEl = $('[data-total]', box);
    const srEl = $('[data-sr]', box);

    let index = 0, playing = false;
    let ac = null, master, verbIn, delayIn, noise;
    let cur = null;      // the generated track that is sounding
    let file = null;     // or an <audio> element for a real song
    const fmt = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

    function label() {
      const t = TRACKS[index];
      const one = `<span>${t.code}. <b>${t.title}</b> &middot; ${t.artist} &middot;</span>`;
      const half = one + one + one;
      marquee.innerHTML = half + half;
      if (srEl) srEl.textContent = `Track ${t.code}: ${t.title} by ${t.artist}`;
      totalEl.textContent = fmt(t.len);
      nowEl.textContent = '0:00';
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: 'evzero.org' });
        } catch (e) { /* older browsers */ }
      }
    }

    // ---- the synth ----
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function audio() {
      if (ac) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0;
      const tone = ac.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 5200;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 3;
      master.connect(tone);
      tone.connect(comp);
      comp.connect(ac.destination);

      // a room
      const verb = ac.createConvolver();
      const len = ac.sampleRate * 3;
      const ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      verb.buffer = ir;
      verbIn = ac.createGain();
      verbIn.gain.value = 0.34;
      verbIn.connect(verb);
      verb.connect(master);

      // a tape echo
      const dly = ac.createDelay(2);
      const fb = ac.createGain();
      const dlp = ac.createBiquadFilter();
      dlp.type = 'lowpass';
      dlp.frequency.value = 2200;
      fb.gain.value = 0.34;
      dly.connect(dlp);
      dlp.connect(fb);
      fb.connect(dly);
      dlp.connect(master);
      delayIn = ac.createGain();
      delayIn.gain.value = 0.2;
      delayIn.connect(dly);
      delayIn.dly = dly;

      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const nd = noise.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      return true;
    }

    function bus() {
      const dry = ac.createGain(), wet = ac.createGain(), echo = ac.createGain();
      dry.connect(master);
      wet.connect(verbIn);
      echo.connect(delayIn);
      return { dry, wet, echo, all: [dry, wet, echo] };
    }
    function hold(g, t, a, level, end, rel) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + a);
      g.gain.setValueAtTime(level, Math.max(t + a, end));
      g.gain.linearRampToValueAtTime(0, end + rel);
    }

    function pad(o, notes, t, dur) {
      notes.forEach((m) => {
        [-7, 7].forEach((det) => {
          const osc = ac.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.value = mtof(m);
          osc.detune.value = det;
          const f = ac.createBiquadFilter();
          f.type = 'lowpass';
          f.Q.value = 0.6;
          f.frequency.setValueAtTime(420, t);
          f.frequency.linearRampToValueAtTime(1050, t + dur * 0.55);
          f.frequency.linearRampToValueAtTime(520, t + dur + 1);
          const g = ac.createGain();
          hold(g, t, 1.1, 0.016, t + dur, 1.6);
          osc.connect(f); f.connect(g); g.connect(o.dry); g.connect(o.wet);
          osc.start(t); osc.stop(t + dur + 1.7);
        });
      });
    }
    function keys(o, m, t, vel, short) {
      const f0 = mtof(m);
      const osc = ac.createOscillator();
      osc.frequency.value = f0;
      const mod = ac.createOscillator();
      mod.frequency.value = f0 * 2;
      const mg = ac.createGain();
      mg.gain.setValueAtTime(f0 * 0.8, t);
      mg.gain.exponentialRampToValueAtTime(1, t + 0.5);
      mod.connect(mg); mg.connect(osc.frequency);
      const g = ac.createGain();
      const tail = short ? 0.45 : 1.8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06 * vel, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + tail);
      osc.connect(g); g.connect(o.dry); g.connect(o.wet); g.connect(o.echo);
      osc.start(t); mod.start(t); osc.stop(t + tail + 0.05); mod.stop(t + tail + 0.05);
    }
    function bass(o, m, t, dur) {
      const osc = ac.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = mtof(m);
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 360;
      const g = ac.createGain();
      hold(g, t, 0.03, 0.14, t + dur, 0.25);
      osc.connect(f); f.connect(g); g.connect(o.dry);
      osc.start(t); osc.stop(t + dur + 0.3);
    }
    function kick(o, t, vel) {
      const osc = ac.createOscillator();
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.32 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(g); g.connect(o.dry);
      osc.start(t); osc.stop(t + 0.4);
    }
    function hiss(o, t, freq, q, level, decay, wet) {
      const src = ac.createBufferSource();
      src.buffer = noise;
      const f = ac.createBiquadFilter();
      f.type = q ? 'bandpass' : 'highpass';
      f.frequency.value = freq;
      if (q) f.Q.value = q;
      const g = ac.createGain();
      g.gain.setValueAtTime(level, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      src.connect(f); f.connect(g); g.connect(o.dry);
      if (wet) g.connect(o.wet);
      src.start(t, Math.random() * 0.5); src.stop(t + decay + 0.02);
    }
    const snare = (o, t, vel) => hiss(o, t, 1700, 0.7, 0.11 * vel, 0.2, true);
    const hat = (o, t, vel) => hiss(o, t, 7200, 0, 0.03 * vel, 0.05, false);
    const dust = (o, t) => hiss(o, t, 2600, 0, 0.012 + Math.random() * 0.03, 0.006, false);

    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const SONGS = {
      // A1: warm, slow, a little swing
      zero: {
        bpm: 76, swing: 0.12, bars: 1,
        chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]],
        play(o, step, t, spb) {
          const bar = Math.floor(step / 16), s = step % 16;
          const ch = this.chords[bar % this.chords.length];
          if (s === 0) { pad(o, ch, t, spb * 16); bass(o, ch[0] - 12, t, spb * 6); }
          if (s === 10) bass(o, ch[0] - 12 + (bar % 2 ? 7 : 0), t, spb * 5);
          if (bar >= 2) {
            if (s === 0 || s === 10) kick(o, t, 1);
            if (s === 4 || s === 12) snare(o, t, 1);
            if (s % 2 === 0) hat(o, t, s % 4 ? 0.6 : 1);
          }
          if (s % 2 === 0 && Math.random() < (s === 0 ? 0.6 : 0.2)) keys(o, pick(ch) + 12, t, 0.7 + Math.random() * 0.3);
          if (Math.random() < 0.08) dust(o, t + Math.random() * spb);
        },
      },
      // A2: no drums, just air and a slow arpeggio
      sandbox: {
        bpm: 64, swing: 0, bars: 2,
        chords: [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 52, 55, 59, 62], [55, 59, 62, 64]],
        play(o, step, t, spb) {
          const bar = Math.floor(step / 16), s = step % 16;
          const ch = this.chords[Math.floor(bar / 2) % this.chords.length];
          if (s === 0 && bar % 2 === 0) { pad(o, ch, t, spb * 32); bass(o, ch[0] - 24, t, spb * 28); }
          if (s % 3 === 0 && Math.random() < 0.7) keys(o, ch[(step / 3) % ch.length | 0] + 12, t, 0.5 + Math.random() * 0.3);
          if (Math.random() < 0.06) dust(o, t + Math.random() * spb);
        },
      },
      // A3: a bit quicker, offbeat chords
      commit: {
        bpm: 84, swing: 0.16, bars: 1,
        chords: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]],
        play(o, step, t, spb) {
          const bar = Math.floor(step / 16), s = step % 16;
          const ch = this.chords[bar % this.chords.length];
          if (s === 0) { pad(o, ch.map((m) => m - 12), t, spb * 16); bass(o, ch[0] - 12, t, spb * 3); }
          if (s === 7) bass(o, ch[0] - 12, t, spb * 2);
          if (s === 3 || s === 11) ch.forEach((m) => keys(o, m + 12, t, 0.45, true));
          if (bar >= 1) {
            if (s === 0 || s === 7 || s === 10) kick(o, t, s ? 0.8 : 1);
            if (s === 4 || s === 12) snare(o, t, 1);
            hat(o, t, s % 2 ? 0.4 : 0.9);
          }
          if (s === 14 && Math.random() < 0.5) keys(o, pick(ch) + 24, t, 0.4);
          if (Math.random() < 0.08) dust(o, t + Math.random() * spb);
        },
      },
    };

    function stopCurrent() {
      if (cur) {
        const old = cur;
        old.out.all.forEach((g) => { g.gain.setTargetAtTime(0, ac.currentTime, 0.15); });
        setTimeout(() => old.out.all.forEach((g) => g.disconnect()), 1500);
        cur = null;
      }
      if (file) { file.pause(); file = null; }
    }
    function startCurrent() {
      const t = TRACKS[index];
      if (t.src) {
        file = new Audio(t.src);
        file.addEventListener('loadedmetadata', () => { totalEl.textContent = fmt(file.duration); });
        file.addEventListener('ended', () => go(1));
        file.play().catch(() => {});
        return;
      }
      const song = SONGS[t.song];
      delayIn.dly.delayTime.value = (60 / song.bpm) * 0.75;   // dotted eighth
      cur = { t, song, out: bus(), step: 0, next: ac.currentTime + 0.06, start: ac.currentTime + 0.06 };
    }

    // look ahead and schedule the next few sixteenths
    setInterval(() => {
      if (!playing) return;
      if (cur) {
        const spb = 60 / cur.song.bpm / 4;
        while (cur.next < ac.currentTime + 0.14) {
          cur.song.play(cur.out, cur.step, cur.next, spb);
          const sw = cur.song.swing;
          cur.next += spb * (cur.step % 2 ? 1 - sw : 1 + sw);
          cur.step++;
        }
        const el = ac.currentTime - cur.start;
        nowEl.textContent = fmt(el);
        if (el >= cur.t.len) go(1);
      } else if (file) {
        nowEl.textContent = fmt(file.currentTime);
      }
    }, 25);

    function play() {
      if (!TRACKS[index].src && !audio()) return;
      playing = true;
      box.classList.add('is-playing');
      playBtn.setAttribute('aria-label', 'Pause');
      if (ac) {
        ac.resume();
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setTargetAtTime(0.75, ac.currentTime, 0.25);
      }
      if (!cur && !file) startCurrent();
      else if (file) file.play().catch(() => {});
    }
    function pause() {
      playing = false;
      box.classList.remove('is-playing');
      playBtn.setAttribute('aria-label', 'Play');
      if (file) file.pause();
      if (ac) {
        master.gain.setTargetAtTime(0, ac.currentTime, 0.08);
        setTimeout(() => { if (!playing) ac.suspend(); }, 400);
      }
    }
    function go(dir) {
      const wasPlaying = playing;
      // the back button restarts a track that's been going a while
      const elapsed = cur ? ac.currentTime - cur.start : file ? file.currentTime : 0;
      if (!(dir < 0 && elapsed > 3)) index = (index + dir + TRACKS.length) % TRACKS.length;
      stopCurrent();
      label();
      if (wasPlaying) startCurrent();
    }

    playBtn.addEventListener('click', () => (playing ? pause() : play()));
    $('[data-next]', box).addEventListener('click', () => go(1));
    $('[data-prev]', box).addEventListener('click', () => go(-1));
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', play);
        navigator.mediaSession.setActionHandler('pause', pause);
        navigator.mediaSession.setActionHandler('nexttrack', () => go(1));
        navigator.mediaSession.setActionHandler('previoustrack', () => go(-1));
      } catch (e) { /* not supported */ }
    }
    label();
  }

  // --------------------------------------------
  // --------------------------------------------
  // About. The name sits under a strip of tape:
  // click it, or grab it and pull, and it rips
  // along a jagged seam; both halves fall away
  // and take the sticker with them. Discord has
  // no profile link, so its row copies the name.
  // The résumé opens as a pop up (and straight
  // from /about/#resume).
  // --------------------------------------------
  // the name sits under frosted glass; a tap drops a stone in it and the glass clears outward in rings
  function initGlass() {
    const cz = $('[data-cz]');
    const wrap = $('[data-cz-wrap]');
    if (!cz || !wrap) return;
    const glass = $('.cz-glass', cz);
    const rings = $('[data-cz-rings]', cz);
    const stk = $('[data-ab-sticker]', cz);
    const name = $('.ab-name', wrap);
    const who = $('[data-ab-who]', wrap) || name;   // the face and the name, cleared together
    const water = document.getElementById('ab-water');
    const feImg = water && water.querySelector('feImage');
    const feDisp = water && water.querySelector('feDisplacementMap');
    const SVGNS = 'http://www.w3.org/2000/svg';
    let done = false;

    // the glass blurs away the silk's film grain, which would leave a smooth
    // patch; lay the same grain back over it so it melts into the page
    function grain() {
      const silk = $('.bg-silk');
      const cell = silk && silk.width ? silk.clientWidth / silk.width : 1;
      const dark = html.getAttribute('data-theme') !== 'light';
      const base = dark ? 0.34 : 0.7, amp = 0.0875;   // the silk's grain is +-0.0875
      const N = 128;
      const c = document.createElement('canvas');
      c.width = c.height = N;
      const g = c.getContext('2d');
      const img = g.createImageData(N, N);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const k = (Math.random() - 0.5) * 2 * amp;
        const v = k > 0 ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = Math.min(255, Math.round((255 * Math.abs(k)) / (k > 0 ? 1 - base : base)));
      }
      g.putImageData(img, 0, 0);
      cz.style.setProperty('--grain', `url(${c.toDataURL()})`);
      cz.style.setProperty('--grain-size', `${(N * cell).toFixed(3)}px`);
    }
    grain();
    document.addEventListener('evz:theme', grain);

    // a ring shaped displacement map around the splash, drawn once per tap
    function waterMap(cx, cy, w, h, wave) {
      const fx = -0.1 * w, fy = -0.25 * h, fw = 1.2 * w, fh = 1.5 * h;   // the filter region
      const cw = Math.max(2, Math.min(480, Math.round(fw)));
      const ch = Math.max(2, Math.round((cw * fh) / fw));
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d');
      const img = g.createImageData(cw, ch);
      const d = img.data;
      const reach = Math.hypot(fw, fh);
      for (let j = 0; j < ch; j++) {
        for (let i = 0; i < cw; i++) {
          const x = fx + ((i + 0.5) * fw) / cw - cx;
          const y = fy + ((j + 0.5) * fh) / ch - cy;
          const r = Math.hypot(x, y) || 1;
          const k = Math.sin((r / wave) * Math.PI * 2) * Math.max(0, 1 - r / reach);
          const o = (j * cw + i) * 4;
          d[o] = 128 + 127 * (x / r) * k;
          d[o + 1] = 128 + 127 * (y / r) * k;
          d[o + 2] = 128;
          d[o + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      const url = c.toDataURL();
      feImg.setAttribute('x', fx);
      feImg.setAttribute('y', fy);
      feImg.setAttribute('width', fw);
      feImg.setAttribute('height', fh);
      feImg.setAttribute('href', url);
      feImg.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', url);
    }

    function reveal() {
      name.classList.add('is-revealed', 'is-clear');
      who.classList.add('is-revealed', 'is-clear');
      if (document.activeElement === cz) name.focus({ preventScroll: true });
      cz.classList.add('is-gone');
    }

    function splash(x, y) {
      if (done) return;
      done = true;
      cz.classList.add('is-rippling');
      cz.setAttribute('aria-hidden', 'true');
      cz.tabIndex = -1;
      const W = cz.offsetWidth;
      const H = cz.offsetHeight;
      const fs = parseFloat(getComputedStyle(cz).fontSize) || 160;

      if (stk) stk.animate(
        [{ opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0px)' },
          { opacity: 0, transform: `translateY(${fs * 0.07}px) scale(0.8)`, filter: `blur(${fs * 0.03}px)` }],
        { duration: reduceMotion ? 1 : 750, easing: 'cubic-bezier(0.45, 0, 0.7, 0.2)', fill: 'forwards' }
      );

      if (reduceMotion) {
        glass.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, fill: 'forwards' });
        name.classList.add('is-revealed');
        who.classList.add('is-revealed');
        setTimeout(reveal, 20);
        return;
      }

      // the face and name wobble in rings around the splash, then settle
      const nr = who.getBoundingClientRect();
      const cr = cz.getBoundingClientRect();
      const useWater = feImg && feDisp;
      if (useWater) {
        waterMap(cr.left + x - nr.left, cr.top + y - nr.top, nr.width, nr.height, fs * 0.22);
        who.style.filter = 'url(#ab-water)';
      }
      const far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));
      const T = 2800;
      const out = (t) => 1 - Math.pow(1 - t, 2.2);
      // each letter (and the face) sharpens as the clear water reaches it, not before
      const letters = $$('span', name).concat(who === name ? [] : $$('.ab-pfp', who));
      letters.forEach((l) => {
        const lr = l.getBoundingClientRect();
        const d = Math.hypot(lr.left + lr.width / 2 - cr.left - x, lr.top + lr.height / 2 - cr.top - y);
        let k = 0;   // when does the clearing reach this letter
        while (k < 1 && out(k) * far < d - fs * 0.12) k += 0.01;
        l.style.transitionDelay = ((k * T) / 1000).toFixed(2) + 's';
      });
      name.classList.add('is-revealed');
      who.classList.add('is-revealed');

      // fine rings on the surface of the glass
      const ringEls = [0, 1, 2].map(() => {
        const c = document.createElementNS(SVGNS, 'circle');
        c.setAttribute('cx', x);
        c.setAttribute('cy', y);
        c.setAttribute('r', 0);
        rings.appendChild(c);
        return c;
      });

      const soft = fs * 0.5;
      glass.style.setProperty('--hx', x + 'px');
      glass.style.setProperty('--hy', y + 'px');
      const t0 = performance.now();

      function frame(now) {
        const t = Math.min(1, (now - t0) / T);
        const e = out(t);
        // the clear patch spreads a little behind the first ring
        glass.style.setProperty('--hr', (e * (far + soft * 0.2)).toFixed(1) + 'px');
        glass.style.setProperty('--hs', (soft * (0.35 + 0.65 * e)).toFixed(1) + 'px');
        ringEls.forEach((c, i) => {
          const ti = Math.max(0, Math.min(1, (t - i * 0.07) / 0.6));
          c.setAttribute('r', (out(ti) * far).toFixed(1));
          c.setAttribute('stroke-width', (1.3 - ti * 0.8).toFixed(2));
          c.style.opacity = ti <= 0 ? 0 : (Math.pow(1 - ti, 1.2) * (1 - i * 0.28)).toFixed(3);
        });
        if (useWater) {
          const amp = fs * 0.07 * Math.sin(t * Math.PI * 6) * Math.pow(1 - t, 1.6);
          feDisp.setAttribute('scale', amp.toFixed(2));
        }
        if (t < 1) { requestAnimationFrame(frame); return; }
        ringEls.forEach((c) => c.remove());
        letters.forEach((l) => { l.style.transitionDelay = ''; });
        if (useWater) { feDisp.setAttribute('scale', 0); who.style.filter = ''; }
        reveal();
      }
      requestAnimationFrame(frame);
    }

    cz.addEventListener('click', (e) => {
      if (e.detail === 0) { splash(cz.offsetWidth / 2, cz.offsetHeight / 2); return; }   // keyboard
      const r = cz.getBoundingClientRect();
      splash(e.clientX - r.left, e.clientY - r.top);
    });
  }

  // the socials banner folds open into the list
  function initSocial() {
    const box = $('[data-social]');
    if (!box) return;
    const btn = $('[data-social-toggle]', box);
    const drawer = $('[data-social-drawer]', box);
    const stack = $('[data-social-stack]', box);
    $$('.ab-badge', drawer).forEach((b) => stack.appendChild(b.cloneNode(true)));
    const set = (open) => {
      box.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      drawer.inert = !open;
    };
    set(false);
    btn.addEventListener('click', () => set(!box.classList.contains('is-open')));
  }

  function initAbout() {
    $$('[data-copy]').forEach((row) => {
      const label = $('[data-copy-label]', row);
      const base = label ? label.textContent : '';   // what it says when nothing has been copied
      let timer = 0;
      row.addEventListener('click', async () => {
        const text = row.getAttribute('data-copy');
        let ok = false;
        try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
          const t = document.createElement('textarea');
          t.value = text;
          t.setAttribute('readonly', '');
          t.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(t);
          t.select();
          try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
          t.remove();
        }
        if (!label) return;
        label.textContent = ok ? 'copied' : text;
        row.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(() => { label.textContent = base; row.classList.remove('is-copied'); }, 1800);
      });
    });

    initGlass();
    initSocial();
    initResume();

    const stk = $('[data-ab-sticker] img');
    if (!stk || !fine || reduceMotion) return;
    window.addEventListener('pointermove', (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      stk.style.setProperty('--ry', (x * 18).toFixed(2) + 'deg');
      stk.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
    }, { passive: true });
  }

  function initResume() {
    const dlg = $('[data-cv]');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    const panel = $('.cv-panel', dlg);
    let opener = null;

    function open(from) {
      if (dlg.open) return;
      opener = from || null;
      dlg.classList.remove('is-closing');
      dlg.showModal();
      html.classList.add('cv-open');
      panel.scrollTop = 0;
      if (location.hash !== '#resume') history.replaceState(null, '', '#resume');
    }
    function close() {
      if (!dlg.open || dlg.classList.contains('is-closing')) return;
      dlg.classList.add('is-closing');
      setTimeout(() => {
        dlg.close();
        dlg.classList.remove('is-closing');
        html.classList.remove('cv-open');
        if (location.hash === '#resume') history.replaceState(null, '', location.pathname + location.search);
        if (opener) opener.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 280);
    }

    $$('[data-cv-open]').forEach((b) => b.addEventListener('click', () => open(b)));
    $$('[data-cv-close]', dlg).forEach((b) => b.addEventListener('click', close));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });   // Esc
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });  // outside the panel

    const fromHash = () => { if (location.hash === '#resume') open($('[data-cv-open]')); };
    window.addEventListener('hashchange', fromHash);
    if (location.hash === '#resume') {
      // let the page arrive first
      const go = () => setTimeout(fromHash, 350);
      if (html.classList.contains('is-booting')) {
        const mo = new MutationObserver(() => {
          if (!html.classList.contains('is-booting')) { mo.disconnect(); go(); }
        });
        mo.observe(html, { attributes: true, attributeFilter: ['class'] });
      } else go();
    }
  }

  // page to page transitions: one that gets skipped (say, on the way to a
  // page that does not use them) is not an error
  ['pageswap', 'pagereveal'].forEach((type) => window.addEventListener(type, (e) => {
    const vt = e.viewTransition;
    if (!vt) return;
    [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p && p.catch(() => {}));
  }));

  boot();
  initTheme();
  initSilk();
  initMark();
  initMenu();
  initMetalText();
  initElse();
  initFeed();
  initPlayer();
  initAbout();
})();
