/* ============================================
   EvZero v4
   Loader (and its sound question), the silk
   background, the menu, the "what's new" deck,
   the player, small sounds, About and Projects.
   No dependencies.
   ============================================ */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const SCRIPT_SRC = (document.currentScript || document.querySelector('script[src*="v4.js"]') || { src: location.href }).src;

  // --------------------------------------------
  // Project marks: flat, thick rounded lines in
  // the text colour with one touch of iris, so
  // they follow the theme like the rest of v4.
  // `i` is drawn in ink, `a` in the accent;
  // fill="currentColor" fills a shape in its colour.
  // --------------------------------------------
  const LOGOS = {
    almond: {
      i: '<path d="M100 26C132 58 150 96 146 130C142 162 122 178 100 178C78 178 58 162 54 130C50 96 68 58 100 26Z" transform="rotate(30 100 102)"/>',
      a: '<path d="M99 66C108 94 109 124 100 146" transform="rotate(30 100 102)"/>',
    },
    clipped: {
      i: '<rect x="60" y="22" width="80" height="156" rx="20"/><path d="M88 158H112"/>',
      a: '<path fill="currentColor" d="M88 76L122 98L88 120Z"/>',
    },
    securelabs: {
      i: '<path d="M100 22L158 42V94C158 134 134 162 100 178C66 162 42 134 42 94V42Z"/>',
      a: '<path d="M89 62V86L71 122C68 129 72 136 80 136H120C128 136 132 129 129 122L111 86V62M82 62H118"/>',
    },
    spice: {
      i: '<circle cx="100" cy="100" r="54"/><path d="M100 22V58M100 142V178M22 100H58M142 100H178"/>',
      a: '<circle fill="currentColor" cx="100" cy="100" r="9"/>',
    },
    qres: {
      i: '<rect x="22" y="36" width="156" height="104" rx="16"/><path d="M100 140V168M74 168H126"/>',
      a: '<path d="M62 88H138M80 70L62 88L80 106M120 70L138 88L120 106"/>',
    },
    watchparty: {
      i: '<path d="M42 120A62 62 0 0 1 152 66M152 66L154 40M152 66L126 64"/><path d="M158 80A62 62 0 0 1 48 134M48 134L46 160M48 134L74 136"/>',
      a: '<path fill="currentColor" d="M88 76L126 100L88 124Z"/>',
    },
    sketch: {
      i: '<path d="M60 146L134 72L156 94L82 168L54 174Z"/><path d="M122 84L144 106"/>',
      a: '<path d="M26 64L42 44L58 64L74 44L90 64L106 44"/>',
    },
    tracker: {
      i: '<path d="M100 22L164 96L100 178L36 96Z"/>',
      a: '<path d="M78 102L100 80L122 102M78 128L100 106L122 128"/>',
    },
  };
  // ink and acc are any CSS colours; in the page they follow the theme
  function logo(name, ink = 'currentColor', acc = 'var(--accent)') {
    const l = LOGOS[name];
    return '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" fill="none" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">' +
      '<g style="stroke:' + ink + ';color:' + ink + '">' + l.i + '</g>' +
      '<g style="stroke:' + acc + ';color:' + acc + '">' + l.a + '</g></svg>';
  }
  const STICKERS = LOGOS, sticker = (name) => logo(name);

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
    const ask = !html.classList.contains('is-return');   // a fresh visit: ask about sound
    if (reduceMotion) { if (ask) await gate(null); finish(); return; }
    if (!art || !ask) {
      // no logo to draw (or you have seen it already): wait briefly for the
      // fonts so nothing jumps, then let the page in
      await Promise.race([document.fonts ? document.fonts.ready : null, wait(900)]);
      if (ask) await gate(null);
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
      await gate(null);
      requestAnimationFrame(finish);
      return;
    }
    svg.classList.add('draw');
    await wait(1850);   // edge, body, zero, then the empty EV
    await fillUp(svg, () => ((fontsDone ? 1 : 0) + (pageDone ? 1 : 0)) / 2);
    shine();
    await wait(420);
    await gate($('[data-mark]'));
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
uniform float u_corner; // css px corner radius for a card; 0 means a pill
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
    if (u_corner > 0.0) r = min(u_corner, r);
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

  function makeMetal(canvas, ring, tone, split, corner) {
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
    gl.uniform1f(u('u_corner'), corner || 0);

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
      m.free();
      canvas.dispatchEvent(new Event('metal:lost'));
    });
    // a size change (the menu widening, the theme) redraws at once, even when still
    new ResizeObserver(() => m.draw()).observe(canvas);
    document.addEventListener('evz:theme', () => m.draw());
    m.free = () => { const i = metals.indexOf(m); if (i >= 0) metals.splice(i, 1); };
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
    const m = makeMetal(canvas, 2, () => [0.0, 1.0]);
    if (!m) { canvas.remove(); return null; }
    menu.classList.add('has-metal');
    canvas.addEventListener('metal:lost', () => { canvas.remove(); menu.classList.remove('has-metal'); });
    let hover = false, burst = 0;
    const rest = () => { m.target = hover ? 1 : m.rest; };
    menu.addEventListener('pointerenter', () => { hover = true; rest(); });
    menu.addEventListener('pointerleave', () => { hover = false; rest(); menu.style.removeProperty('--mx'); });
    // the face catches a little light where the pointer is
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
    { tag: 'in alpha', title: 'clipped v0.2', blurb: 'Twitch clips in, Shorts out', href: 'clipped/', sticker: 'clipped' },
    { tag: 'shipped', title: 'Qres v1.0.3', blurb: 'Your resolution on a hotkey', href: 'qres/', sticker: 'qres' },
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
  // Sound. A browser keeps a page silent until
  // it is touched, so a fresh visit asks on the
  // loader: "continue" (with sound) or "zzz"
  // (without). The answer holds while you move
  // around the site,
  // and the speaker in the top bar flips it any
  // time. With sound on the music plays, and the
  // site answers clicks and hovers with small
  // sounds, made live with Web Audio.
  // --------------------------------------------
  const Sound = (() => {
    let on = false, ac = null, bus = null, dust = null, lastSoft = 0;
    const hooks = [];
    try { on = sessionStorage.getItem('evz-sound') === 'on'; } catch (e) { /* private mode */ }

    function ctx() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        bus = ac.createGain();
        bus.gain.value = 0.55;
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 4;
        bus.connect(comp);
        comp.connect(ac.destination);
        dust = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = dust.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    function tone(type, f0, f1, t, dur, peak, attack) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + dur + 0.03);
    }
    function air(t, f0, f1, dur, peak, q) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = dust;
      f.type = 'bandpass';
      f.Q.value = q || 1.2;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(bus);
      s.start(t, Math.random() * 0.2);
      s.stop(t + dur + 0.03);
    }
    const note = (base, semis) => base * Math.pow(2, semis / 12);
    const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];   // a pentatonic run, one per project
    const KIT = {
      hover: (t) => tone('sine', 2000 + Math.random() * 260, 1700, t, 0.035, 0.045),
      click: (t) => { tone('sine', 820, 420, t, 0.07, 0.2); air(t, 3400, 1800, 0.025, 0.05, 0.8); },
      open: (t) => { air(t, 480, 2600, 0.22, 0.09); tone('triangle', 520, 780, t + 0.02, 0.12, 0.05); },
      close: (t) => { air(t, 2600, 480, 0.2, 0.08); tone('triangle', 780, 520, t, 0.1, 0.045); },
      toggle: (t) => { tone('triangle', 660, 660, t, 0.06, 0.09); tone('triangle', 990, 990, t + 0.06, 0.09, 0.09); },
      off: (t) => { tone('triangle', 990, 990, t, 0.06, 0.09); tone('triangle', 660, 660, t + 0.06, 0.09, 0.09); },
      tick: (t, i) => tone('sine', note(660, STEPS[(i || 0) % STEPS.length]), note(660, STEPS[(i || 0) % STEPS.length]), t, 0.09, 0.05),
      pop: (t, i) => { tone('triangle', note(520, STEPS[(i || 0) % STEPS.length]), note(700, STEPS[(i || 0) % STEPS.length]), t, 0.08, 0.05); },
      enter: (t) => [0, 4, 7, 11, 14].forEach((n, i) => tone('triangle', note(392, n), note(392, n), t + i * 0.07, 1.1, 0.05, 0.012)),
    };

    function play(name, arg) {
      if (!on || document.hidden || !KIT[name] || !ctx()) return;
      if (ac.state !== 'running') return;   // still waiting for a touch: never queue sounds up
      if (name === 'hover' || name === 'tick' || name === 'pop') {
        const now = performance.now();
        if (now - lastSoft < 45) return;
        lastSoft = now;
      }
      KIT[name](ac.currentTime + 0.005, arg);
    }
    function sync() {
      $$('[data-sound]').forEach((b) => {
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
      });
    }
    function set(next, opts) {
      on = !!next;
      try { sessionStorage.setItem('evz-sound', on ? 'on' : 'off'); } catch (e) { /* private mode */ }
      if (on) ctx();
      sync();
      hooks.forEach((fn) => fn(on, opts || {}));
    }
    return { get on() { return on; }, set, play, sync, wake: ctx, onChange: (fn) => hooks.push(fn) };
  })();

  // the loader asks about sound, once a visit
  function gate(mark) {
    // the failsafe already let the page in (a tab opened in the background): don't ask over it
    if (!html.classList.contains('is-booting')) return Promise.resolve();
    return new Promise((done) => {
      clearTimeout(window.evzFailsafe);
      const g = document.createElement('div');
      g.className = 'gate' + (mark ? '' : ' is-bare');
      g.innerHTML = (mark ? '' : '<p class="gate-hi">built from zero.</p>') +
        '<button class="gate-on pill" type="button" data-sfx="none" aria-label="Continue with sound">continue<span class="gate-eq" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
        '<button class="gate-off" type="button" data-sfx="none" aria-label="Continue without sound">zzz</button>';
      if (mark) {
        const r = mark.getBoundingClientRect();
        g.style.setProperty('--gate-y', Math.round(Math.min(r.bottom + 30, window.innerHeight - 150)) + 'px');
      }
      document.body.appendChild(g);
      const on = $('.gate-on', g), off = $('.gate-off', g);
      const metal = pill(on);
      requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('is-in')));
      setTimeout(() => on.focus({ preventScroll: true }), 80);
      let picked = false;
      const pick = (yes) => {
        if (picked) return;
        picked = true;
        Sound.set(yes, { music: yes });
        Sound.play('enter');
        g.classList.remove('is-in');
        g.classList.add('is-out');
        setTimeout(() => { if (metal) metal.free(); g.remove(); }, 800);
        done();
      };
      on.addEventListener('click', () => pick(true));
      off.addEventListener('click', () => pick(false));
    });
  }

  // a solid pill in a ring of moving chrome, like the menu: the big buttons
  // on the project pages, and the sound question
  function pill(el) {
    const c = document.createElement('canvas');
    c.className = 'lm';
    c.setAttribute('aria-hidden', 'true');
    el.prepend(c);
    // data-pill="18" makes a card with 18px corners instead of a pill
    const m = makeMetal(c, 2, () => [0.0, 1.0], null, parseFloat(el.dataset.pill) || 0);
    if (!m) { c.remove(); return null; }
    el.classList.add('has-metal');
    el.addEventListener('pointerenter', () => { m.target = 1; });
    el.addEventListener('pointerleave', () => { m.target = m.rest; });
    return m;
  }
  function initPills() {
    $$('[data-pill]').forEach(pill);
    // project pages: the sticker in the big frame
    $$('.pp [data-sticker]').forEach((el) => { if (STICKERS[el.dataset.sticker]) el.innerHTML = sticker(el.dataset.sticker); });
    // prices roll their digits into place as the page comes in
    $$('[data-roll]').forEach((el) => {
      const text = el.textContent;
      el.setAttribute('aria-label', text);
      let k = 0;
      el.innerHTML = [...text].map((ch) => {
        if (!/\d/.test(ch)) return '<span aria-hidden="true">' + ch + '</span>';
        const col = Array.from({ length: 10 }, (_, i) => '<i>' + i + '</i>').join('');
        return '<span class="roll" aria-hidden="true"><span class="roll-c" style="--n:' + ch + ';--k:' + (k++) + '">' + col + '</span></span>';
      }).join('');
    });
    // the page scrolls in its own box (so it can fade under the top bar):
    // keys like space and page down go to it when nothing else has focus
    const pp = $('[data-pp]');
    if (!pp) return;
    pp.tabIndex = -1;
    document.addEventListener('keydown', (e) => {
      const a = document.activeElement;
      if (a === document.body || a === html || a === null) pp.focus({ preventScroll: true });
    }, true);
  }

  // --------------------------------------------
  // Scrolling: our own. The wheel eases the page
  // along instead of jumping, # links glide, and
  // a thin rail with a pill replaces the browser's
  // scrollbar. Touch keeps its native momentum.
  // --------------------------------------------
  function initScroll() {
    const box = $('[data-pp]');                 // project pages scroll in their own box
    const el = box || document.scrollingElement || html;
    const win = !box;
    const viewH = () => (win ? window.innerHeight : el.clientHeight);
    const max = () => Math.max(0, el.scrollHeight - viewH());
    const setTop = (y) => { if (win) window.scrollTo(0, y); else el.scrollTop = y; };
    html.classList.add('has-sb');

    let cur = el.scrollTop, target = cur, raf = 0, last = 0;
    function step(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      cur += (target - cur) * (1 - Math.exp(-dt * 8));
      if (Math.abs(target - cur) < 0.5) cur = target;
      setTop(cur);
      raf = cur === target ? 0 : requestAnimationFrame(step);
    }
    function glide(y) {
      target = clamp(y, 0, max());
      if (reduceMotion) { cur = target; setTop(cur); return; }
      if (!raf) { cur = el.scrollTop; last = performance.now(); raf = requestAnimationFrame(step); }
    }
    // anything else that scrolls the page (keys, drags, scrollTo) wins
    (win ? window : el).addEventListener('scroll', () => { if (!raf) cur = target = el.scrollTop; paint(); }, { passive: true });

    if (fine) {
      (win ? window : el).addEventListener('wheel', (e) => {
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        // a scrollable thing inside the page keeps its own wheel
        for (let n = e.target; n && n !== el && n !== document.body; n = n.parentElement) {
          if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return;
        }
        if (max() <= 0) return;
        e.preventDefault();
        const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? viewH() : 1;
        glide((raf ? target : el.scrollTop) + e.deltaY * unit);
      }, { passive: false });
    }
    // # links on the page glide to their section
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const to = document.getElementById(a.getAttribute('href').slice(1));
      if (!to || !el.contains(to)) return;
      e.preventDefault();
      const pad = parseFloat(getComputedStyle(to).scrollMarginTop) || 0;
      glide(to.getBoundingClientRect().top - (win ? 0 : el.getBoundingClientRect().top) + el.scrollTop - pad);
      history.replaceState(null, '', a.getAttribute('href'));
    });

    // the rail and its pill
    const rail = document.createElement('div');
    rail.className = 'sb';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<i class="sb-thumb"></i>';
    document.body.appendChild(rail);
    const thumb = rail.firstChild;
    let idle = 0, th = 0, rh = 0;
    function paint() {
      const m = max();
      rail.classList.toggle('is-off', m <= 4);
      if (m <= 4) return;
      rh = rail.clientHeight;
      th = Math.max(44, rh * viewH() / (m + viewH()));
      thumb.style.height = th.toFixed(1) + 'px';
      thumb.style.transform = `translateY(${((el.scrollTop / m) * (rh - th)).toFixed(1)}px)`;
      rail.classList.add('is-busy');
      clearTimeout(idle);
      idle = setTimeout(() => rail.classList.remove('is-busy'), 900);
    }
    let grab = null;
    thumb.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      thumb.setPointerCapture(e.pointerId);
      grab = { y: e.clientY, top: el.scrollTop };
      rail.classList.add('is-drag');
    });
    thumb.addEventListener('pointermove', (e) => {
      if (!grab) return;
      const y = grab.top + (e.clientY - grab.y) * (max() / Math.max(1, rh - th));
      cancelAnimationFrame(raf); raf = 0;
      cur = target = clamp(y, 0, max());
      setTop(cur);
    });
    const drop = () => { grab = null; rail.classList.remove('is-drag'); };
    thumb.addEventListener('pointerup', drop);
    thumb.addEventListener('pointercancel', drop);
    rail.addEventListener('pointerdown', (e) => {   // a press on the rail glides there
      if (e.target !== rail) return;
      const r = rail.getBoundingClientRect();
      glide(((e.clientY - r.top - th / 2) / Math.max(1, rh - th)) * max());
    });
    // the page growing or shrinking (the spiral's track, a panel opening) redraws the pill
    const ro = new ResizeObserver(() => paint());
    (win ? [$('main') || document.body] : [...el.children]).forEach((c) => ro.observe(c));
    window.addEventListener('resize', paint);
    paint();
    rail.classList.remove('is-busy');
  }

  // small sounds for everything you can press
  function initSound() {
    const SEL = 'a[href], button, [role="button"], summary, [data-sfx]';
    let hovered = null;
    document.addEventListener('click', (e) => {
      const el = e.target.closest && e.target.closest(SEL);
      if (!el || el.closest('[data-sfx="none"]')) return;
      let kind = el.getAttribute('data-sfx') || 'click';
      if (el.matches('.menu-btn, .else-btn')) kind = el.getAttribute('aria-expanded') === 'true' ? 'close' : 'open';
      else if (el.matches('[data-mode]')) kind = 'toggle';
      Sound.play(kind);
    }, true);
    if (fine) {
      document.addEventListener('pointerover', (e) => {
        const el = e.target.closest && e.target.closest(SEL);
        if (!el || el === hovered) return;
        hovered = el;
        if (!el.closest('[data-sfx="none"], [data-sfx-hover="none"]')) Sound.play('hover');
      });
      document.addEventListener('pointerout', (e) => {
        if (hovered && !(e.relatedTarget && hovered.contains(e.relatedTarget))) hovered = null;
      });
    }
    $$('[data-sound]').forEach((b) => b.addEventListener('click', () => {
      if (Sound.on) { Sound.play('off'); Sound.set(false); }
      else { Sound.set(true); Sound.play('toggle'); }
    }));
    Sound.sync();
  }

  // --------------------------------------------
  // Player (Primal): six songs from /assets/music,
  // all at the same loudness. It keeps its place
  // (song, time, playing) from page to page.
  // --------------------------------------------
  const MUSIC = new URL('../assets/music/', SCRIPT_SRC).href;
  const TRACKS = [
    { code: 'A1', title: 'ALL THE LOVE', artist: 'Kanye West', file: 'all-the-love', len: 229 },
    { code: 'A2', title: 'Loser', artist: 'Tame Impala', file: 'loser', len: 223 },
    { code: 'A3', title: 'Love Hangover', artist: 'JENNIE', file: 'love-hangover', len: 180 },
    { code: 'B1', title: 'MORNING DEW', artist: 'Beyoncé', file: 'morning-dew', len: 244 },
    { code: 'B2', title: 'SO GOOD', artist: 'Charlie Jeer', file: 'so-good', len: 154 },
    { code: 'B3', title: 'VOGUE', artist: 'Don Toliver', file: 'vogue', len: 188 },
  ];

  function initPlayer() {
    const box = $('[data-player]');
    if (!box) return;
    const playBtn = $('[data-play]', box);
    const marquee = $('[data-marquee]', box);
    const nowEl = $('[data-now]', box);
    const totalEl = $('[data-total]', box);
    const srEl = $('[data-sr]', box);
    const el = new Audio();
    el.preload = 'none';
    let index = 0, want = false, resumeAt = 0, waiting = false;
    const fmt = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

    try {
      const saved = JSON.parse(sessionStorage.getItem('evz-player') || 'null');
      if (saved && TRACKS[saved.i]) { index = saved.i; resumeAt = saved.t || 0; want = !!saved.p; }
    } catch (e) { /* nothing saved */ }

    function load() {
      const t = TRACKS[index];
      el.src = MUSIC + t.file + '.mp3';
      const one = `<span>${t.code}. <b>${t.title}</b> &middot; ${t.artist} &middot;</span>`;
      const half = one + one + one;
      marquee.innerHTML = half + half;
      if (srEl) srEl.textContent = `Track ${t.code}: ${t.title} by ${t.artist}`;
      totalEl.textContent = fmt(t.len);
      nowEl.textContent = fmt(resumeAt);
      if ('mediaSession' in navigator) {
        try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: 'evzero.org' }); } catch (e) { /* older browsers */ }
      }
    }
    function ui() {
      const on = !el.paused;
      box.classList.toggle('is-playing', on);
      playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    }
    // a page opened without a touch may not be allowed to play yet: the first touch starts it
    function later() {
      if (waiting) return;
      waiting = true;
      const go = () => {
        waiting = false;
        ['pointerdown', 'keydown'].forEach((t) => document.removeEventListener(t, go, true));
        if (want && Sound.on && el.paused) start();
      };
      ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, go, true));
    }
    function start() {
      el.volume = 0.72;
      const p = el.play();
      if (p) p.catch(later);
    }
    function play() {
      want = true;
      if (Sound.on) start();
      else Sound.set(true);   // pressing play is a yes to sound; the hook below starts it
    }
    function pause() { want = false; el.pause(); }
    function go(dir) {
      const was = !el.paused;
      if (!(dir < 0 && el.currentTime > 3)) index = (index + dir + TRACKS.length) % TRACKS.length;
      resumeAt = 0;
      load();
      if (was || (dir > 0 && want && Sound.on)) start();
    }

    el.addEventListener('play', ui);
    el.addEventListener('pause', ui);
    el.addEventListener('timeupdate', () => { nowEl.textContent = fmt(el.currentTime); });
    el.addEventListener('loadedmetadata', () => {
      totalEl.textContent = fmt(el.duration);
      if (resumeAt) { el.currentTime = Math.min(resumeAt, Math.max(0, el.duration - 2)); resumeAt = 0; }
    });
    el.addEventListener('ended', () => go(1));
    Sound.onChange((on, opts) => {
      if (opts.music) want = true;
      if (!on) el.pause();
      else if (want && el.paused) start();
    });
    window.addEventListener('pagehide', () => {
      try { sessionStorage.setItem('evz-player', JSON.stringify({ i: index, t: el.currentTime || resumeAt, p: want })); } catch (e) { /* private mode */ }
    });

    playBtn.addEventListener('click', () => (el.paused ? play() : pause()));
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
    load();
    // moving between pages with the music on: carry on where it was
    if (want && Sound.on && html.classList.contains('is-return')) start();
    initFold(box);
  }

  // The player shows itself in full when you arrive, then folds into a small
  // tab at the edge of the screen; the tab opens it again. Whether it is open
  // is remembered for the visit, so pages after the first stay as you left it.
  function initFold(box) {
    const KEY = 'evz-pl';
    const body = document.createElement('div');
    body.className = 'pl-body';
    body.id = 'pl-body';
    body.append(...box.childNodes);
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'pl-tab';
    tab.setAttribute('aria-controls', 'pl-body');
    tab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
    box.append(tab, body);

    const remember = (v) => { try { sessionStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };
    let saved = null;
    try { saved = sessionStorage.getItem(KEY); } catch (e) { /* private mode */ }

    function fold(shut, quiet) {
      if (quiet) box.classList.add('pl-quiet');
      box.classList.toggle('is-shut', shut);
      tab.setAttribute('aria-expanded', String(!shut));
      tab.setAttribute('aria-label', shut ? 'Show the music player' : 'Tuck the music player away');
      if (quiet) { void box.offsetWidth; box.classList.remove('pl-quiet'); }
    }
    let auto = 0, over = false;
    function toggle() {
      clearTimeout(auto);
      box.classList.add('pl-live');
      const shut = !box.classList.contains('is-shut');
      fold(shut);
      remember(shut ? 'shut' : 'open');
    }
    tab.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
    // folded, the whole tab is the button
    box.addEventListener('click', () => { if (box.classList.contains('is-shut')) toggle(); });
    box.addEventListener('pointerenter', () => { over = true; });
    box.addEventListener('pointerleave', () => { over = false; });

    // the first look is over: fold away, unless someone is using it right now
    function tuck() {
      if (over || box.contains(document.activeElement)) { auto = setTimeout(tuck, 1800); return; }
      box.classList.add('pl-live');
      fold(true);
      remember('shut');
    }
    fold(saved === 'shut', true);
    const ready = () => {
      // the player's own fade in has finished by now; from here it can fold smoothly
      setTimeout(() => box.classList.add('pl-live'), 2200);
      if (!saved) auto = setTimeout(tuck, 4800);
    };
    if (!html.classList.contains('is-booting')) ready();
    else {
      const mo = new MutationObserver(() => {
        if (!html.classList.contains('is-booting')) { mo.disconnect(); ready(); }
      });
      mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    }
  }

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
  // --------------------------------------------
  // Projects. One tall track: the big word sits
  // alone (after ArtPill), then scrolling pops
  // the projects up into a spiral that turns as
  // you keep going (after Pacôme Pertant and
  // Jordi Garreta). Each card is a curved frame
  // on the spiral, built from thin strips in CSS
  // 3D. The card in front is the one you are on:
  // press it to open the project, press another
  // to turn the spiral to it. "list" lays them
  // all out flat instead.
  // --------------------------------------------
  function initProjects() {
    const root = $('[data-pj]');
    if (!root) return;
    const track = $('[data-pj-track]', root);
    const stage = $('[data-pj-stage]', root);
    const hero = $('.pj-hero', root);
    const hint = $('.pj-hint', root);
    const cards = $$('.pj-card', root);
    const views = $$('[data-view]', root);
    const N = cards.length;
    const capBox = $('[data-pj-cap]', root);
    const cap = { i: $('[data-cap-i]', root), n: $('[data-cap-n]', root), m: $('[data-cap-m]', root), b: $('[data-cap-b]', root), go: $('[data-cap-go]', root) };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const live = (i) => cards[i].classList.contains('is-live');
    const href = (i) => { const a = $('a.pj-link', cards[i]); return a ? a.getAttribute('href') : null; };

    // the list shows the stickers as they are
    $$('[data-sticker]', root).forEach((el) => { if (STICKERS[el.dataset.sticker]) el.innerHTML = sticker(el.dataset.sticker); });
    $$('.is-locked .pj-link', root).forEach((el) => el.setAttribute('data-sfx', 'off'));

    // the spiral: every card is a group of thin strips set round a cylinder,
    // so the frame bends with it
    const S = 9;
    const STEP = (56 * Math.PI) / 180;   // how far round each card sits from the last
    const helix = document.createElement('div');
    helix.className = 'pj-helix';
    helix.setAttribute('aria-hidden', 'true');
    const spin = document.createElement('div');
    spin.className = 'pj-spin';
    helix.appendChild(spin);
    const groups = cards.map((c, i) => {
      const g = document.createElement('div');
      g.className = 'pj-c' + (live(i) ? '' : ' is-locked');
      g.dataset.i = String(i);
      g.setAttribute('data-sfx', live(i) ? 'click' : 'off');
      for (let k = 0; k < S; k++) {
        ['', ' is-back'].forEach((b) => {
          const s = document.createElement('i');
          s.className = 'pj-s' + b;
          s.dataset.k = String(k);
          g.appendChild(s);
        });
      }
      spin.appendChild(g);
      return g;
    });
    stage.insertBefore(helix, capBox);

    let mode = reduceMotion ? 'list' : 'spiral';
    try { mode = sessionStorage.getItem('evz-pj-view') || mode; } catch (e) { /* private mode */ }

    let vw = 0, vh = 0, top = 0, INTRO = 1, PER = 1, W = 1, H = 1, R = 1, PITCH = 1;
    function measure() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const phone = vw < 700;
      W = Math.round(phone ? Math.min(vw * 0.74, 380) : clamp(vw * 0.34, 300, 580));
      H = Math.round(W * 0.625);
      R = W * 1.15;
      PITCH = H * 0.8;
      INTRO = vh * 0.85;
      PER = Math.max(170, vh * 0.34);
      track.style.height = mode === 'spiral' ? Math.round(vh + INTRO + PER * (N - 1)) + 'px' : '';
      top = track.getBoundingClientRect().top + window.scrollY;
      root.style.setProperty('--cw', W + 'px');
    }
    // the faces: a dashed frame like the rest of the site, with the sticker in it
    function faces() {
      const light = isLight();
      // solid fills: the strips overlap a hair, and see-through ones would show the seams
      const fill = light ? '#f2f1ed' : '#0f0f11';
      const back = 'none';   // seen from behind, a frame is just its dashed outline
      const ink = light ? '20,20,22' : '246,243,238';
      const frame = (inner, f, a) => 'url("data:image/svg+xml,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
        `<defs><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="${(H * 0.025).toFixed(1)}" stdDeviation="${(H * 0.03).toFixed(1)}" flood-opacity="${light ? 0.18 : 0.45}"/></filter></defs>` +
        `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="${f}" stroke="rgba(${ink},${a})" stroke-dasharray="3 3"/>${inner}</svg>`) + '")';
      groups.forEach((g, i) => {
        let art = '';
        const key = cards[i].dataset.key;
        if (LOGOS[key]) {
          // the project's mark, flat in the text colour with its touch of iris;
          // a discontinued one is greyed right down
          const sz = Math.round(H * 0.44);
          const gone = cards[i].classList.contains('is-gone');
          const inkC = gone ? `rgba(${ink},0.4)` : `rgb(${ink})`;
          const accC = gone ? `rgba(${ink},0.4)` : (light ? '#6450dc' : '#b4a5ff');
          art = logo(key, inkC, accC).replace('<svg ', `<svg x="${(W - sz) / 2}" y="${(H - sz) / 2}" width="${sz}" height="${sz}" `);
        }
        g.style.setProperty('--face', frame(art, fill, live(i) ? 0.42 : 0.26));
        g.style.setProperty('--back', frame('', back, 0.3));
      });
    }
    function lay() {
      const w = W / S, half = (S - 1) / 2, sw = w + 2;   // a 2px overlap, so no hairline of page shows between strips
      groups.forEach((g) => {
        $$('.pj-s', g).forEach((s) => {
          const k = +s.dataset.k;
          const flip = s.classList.contains('is-back');
          s.style.width = sw.toFixed(2) + 'px';
          s.style.height = H + 'px';
          s.style.margin = `${-H / 2}px 0 0 ${(-sw / 2).toFixed(2)}px`;
          s.style.backgroundSize = `${W}px ${H}px`;
          s.style.backgroundPosition = `${(-k * w - 0.4).toFixed(2)}px 0`;
          s.style.transform = `translateZ(${(-R).toFixed(1)}px) rotateY(${(((k - half) * w) / R).toFixed(5)}rad) translateZ(${R.toFixed(1)}px)` + (flip ? ' rotateY(180deg)' : '');
        });
      });
    }

    let phi = 0, goalPhi = 0, intro = 0, goalIntro = 0, active = -1, last = 0, raf = 0;
    const pops = cards.map(() => ({ v: 0, vel: 0, on: false }));
    const popAt = (i) => 0.16 + i * (0.62 / N);

    function read() {
      const s = window.scrollY - top;
      goalIntro = clamp(s / INTRO, 0, 1);
      goalPhi = clamp((s - INTRO) / PER, 0, N - 1);
    }
    function caption() {
      const c = cards[active];
      if (!c) return;
      groups.forEach((g, i) => g.classList.toggle('is-front', i === active));
      cap.i.textContent = String(active + 1).padStart(2, '0');
      cap.n.textContent = $('.pj-name', c).textContent;
      cap.b.textContent = $('.pj-blurb', c).textContent;
      cap.m.textContent = live(active) ? `${c.dataset.status} · ${c.dataset.ver}` : 'unarchiving soon';
      cap.go.innerHTML = live(active) ? `<a href="${href(active)}" tabindex="-1">open <span aria-hidden="true">↗</span></a>` : '';
      capBox.classList.remove('is-swap');
      void capBox.offsetWidth;
      capBox.classList.add('is-swap');
    }
    function place() {
      const t = easeOut(intro);
      hero.style.transform = `translate3d(0, ${(-t * vh * 0.05).toFixed(1)}px, 0) scale(${(1 - t * 0.3).toFixed(4)})`;
      hero.style.opacity = (1 - t * 0.88).toFixed(3);
      hint.style.opacity = String(clamp(1 - intro * 5, 0, 1));
      capBox.style.opacity = String(clamp((intro - 0.75) / 0.25, 0, 1));
      spin.style.transform = `translateZ(${(-R).toFixed(1)}px) translateY(${(-phi * PITCH).toFixed(2)}px) rotateY(${(-phi * STEP).toFixed(5)}rad)`;
      groups.forEach((g, i) => {
        const pop = pops[i].v;
        const d = i - phi;
        // a frame grows out of a point as it pops in (no see-through stage:
        // the strips stay solid so their overlaps never show)
        const sc = Math.max(0.001, pop);
        g.style.transform = `translateY(${(i * PITCH).toFixed(1)}px) rotateY(${(i * STEP).toFixed(5)}rad) translateZ(${R.toFixed(1)}px) scale(${sc.toFixed(4)})`;
        g.style.visibility = pop < 0.01 || Math.abs(d) > 3.2 ? 'hidden' : '';
        g.style.setProperty('--b', (1 - ((1 - Math.cos(d * STEP)) / 2) * (isLight() ? 0.3 : 0.6)).toFixed(3));
        g.style.pointerEvents = pop > 0.3 && Math.abs(d) < 2.2 ? '' : 'none';
      });
    }
    function frame(now) {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 5.5);   // a soft follow, so it flows
      phi += (goalPhi - phi) * k;
      intro += (goalIntro - intro) * k;
      let moving = Math.abs(goalPhi - phi) > 0.0004 || Math.abs(goalIntro - intro) > 0.0004;
      pops.forEach((p, i) => {
        const want = goalIntro > popAt(i) ? 1 : 0;
        if (want && !p.on) Sound.play('pop', i);
        p.on = !!want;
        if (reduceMotion) { p.v = want; p.vel = 0; return; }
        p.vel += ((want - p.v) * 170 - p.vel * 17) * dt;
        p.v += p.vel * dt;
        if (Math.abs(want - p.v) > 0.001 || Math.abs(p.vel) > 0.001) moving = true;
        else { p.v = want; p.vel = 0; }
      });
      place();
      const a = clamp(Math.round(phi), 0, N - 1);
      if (a !== active) {
        const first = active < 0;
        active = a;
        caption();
        if (!first && intro > 0.95) Sound.play('tick', a);
      }
      if (moving) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const goTo = (i, now) => window.scrollTo({ top: top + INTRO + i * PER, behavior: now || reduceMotion ? 'auto' : 'smooth' });

    // the list: cards pop up as they scroll in
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        Sound.play('pop', cards.indexOf(e.target));
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.15 }) : null;

    function setMode(next, keep) {
      mode = next;
      root.classList.toggle('is-spiral', mode === 'spiral');
      root.classList.toggle('is-list', mode === 'list');
      views.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
      try { sessionStorage.setItem('evz-pj-view', mode); } catch (e) { /* private mode */ }
      measure();
      if (mode === 'list') {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        [hero, hint, capBox].forEach((el) => { el.style.transform = ''; el.style.opacity = ''; });
        cards.forEach((c, i) => {
          c.classList.remove('is-in');
          c.style.setProperty('--d', String(i % 3));
          if (io) io.observe(c); else c.classList.add('is-in');
        });
        if (!keep) window.scrollTo(0, 0);
      } else {
        if (io) io.disconnect();
        faces();
        lay();
        if (!keep) window.scrollTo(0, active > 0 ? Math.round(top + INTRO + active * PER) : 0);
        read();
        // start where the page already is, without replaying every pop
        phi = goalPhi;
        intro = goalIntro;
        pops.forEach((p, i) => { p.v = goalIntro > popAt(i) ? 1 : 0; p.on = !!p.v; p.vel = 0; });
        active = -1;
        frame(performance.now());
      }
    }

    spin.addEventListener('click', (e) => {
      const g = e.target.closest('.pj-c');
      if (!g) return;
      const i = +g.dataset.i;
      if (i !== active) { goTo(i); return; }
      if (live(i)) { location.href = href(i); return; }
      g.classList.remove('is-nudge');
      void g.offsetWidth;
      g.classList.add('is-nudge');
    });
    cards.forEach((c, i) => {
      const link = $('.pj-link', c);
      // keyboard: tabbing through turns the spiral to each card
      link.addEventListener('focus', () => {
        if (mode !== 'spiral') return;
        capBox.classList.add('is-focus');
        if (i !== active) goTo(i, true);
      });
      link.addEventListener('blur', () => capBox.classList.remove('is-focus'));
      link.addEventListener('click', () => {
        if (!live(i)) { c.classList.remove('is-nudge'); void c.offsetWidth; c.classList.add('is-nudge'); }
      });
    });
    views.forEach((b) => b.addEventListener('click', () => { if (b.dataset.view !== mode) setMode(b.dataset.view); }));
    window.addEventListener('scroll', () => { if (mode === 'spiral') { read(); kick(); } }, { passive: true });
    document.addEventListener('evz:theme', () => { if (mode === 'spiral') faces(); });
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        const was = W;
        measure();
        if (mode !== 'spiral') return;
        if (W !== was) { faces(); lay(); }
        read();
        place();
        kick();
      }, 120);
    });
    setMode(mode, true);
  }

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
  initSound();
  initPills();
  initScroll();
  initAbout();
  initProjects();
})();
