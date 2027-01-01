// Фон приложения: глубокий чёрный, спокойная фиолетовая точечная сетка.
// Кромка каждой стеклянной карточки (.glass) работает как линза: фон, проходящий под
// краем, искривляется (шейдер WebGL), без размытия фона.
(() => {
  const cv = document.getElementById('bg');
  const scene = document.createElement('canvas');
  const sctx = scene.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);

  let W = 0, H = 0;
  const BG_VARIANT = (() => {
    try { const p = new URLSearchParams(location.search).get('bg'); if (p !== null) return parseInt(p) || 1; } catch (e) {}
    try { const v = localStorage.getItem('teleoff-bg'); if (v !== null) return parseInt(v) || 1; } catch (e) {}
    return 1;
  })();

  const waves = [];
  const ribbons = [];
  const motes = [];
  const MOTES = 22;
  const rain = [];
  const RAIN_COUNT = 120;

  // ───── WebGL: линза ─────
  let gl = null;
  let g2d = null;
  let prog = null, buf = null, tex = null;
  let uClip, uTex, uSize, uMode, uRect, uLens, aUv;
  // верхний слой-линза: тот же шейдер, но холст поверх интерфейса и только полосы у кромок
  let lensCv = null, lensGl = null, lensPipe = null;

  const VS = `
    attribute vec2 aUv;
    uniform vec4 uClip;   // левый верхний угол в clip-space и размеры (x0, yTop, w, h)
    void main() {
      float cx = uClip.x + aUv.x * uClip.z;
      float cy = uClip.y - aUv.y * uClip.w;
      gl_Position = vec4(cx, cy, 0.0, 1.0);
    }`;

  // mode 0 — просто сцена на весь экран; mode 1 — полоса-линза внутри скруглённой карточки
  const FS = `
    precision highp float;
    uniform sampler2D uTex;
    uniform vec2 uSize;    // размер холста в пикселях устройства
    uniform int uMode;
    uniform vec4 uRect;    // карточка: x, y, w, h (пиксели устройства, начало сверху)
    uniform vec3 uLens;    // радиус скругления, ширина кромки, сила преломления

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    void main() {
      if (uMode == 0) {
        // текстура сцены: v = 0 — верхняя строка, поэтому переворачиваем координату
        vec2 uv0 = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize;
        gl_FragColor = vec4(texture2D(uTex, uv0).rgb, 1.0);
        return;
      }

      // координаты пикселя внутри карточки (начало — левый верхний угол карточки)
      vec2 p = vec2(gl_FragCoord.x - uRect.x, (uSize.y - gl_FragCoord.y) - uRect.y);
      vec2 halfS = uRect.zw * 0.5;
      vec2 q = p - halfS;                         // от центра карточки
      float r = min(uLens.x, min(halfS.x, halfS.y));
      vec2 qq = abs(q) - (halfS - r);             // SDF скруглённого прямоугольника
      float sd;
      vec2 g;
      if (qq.x > 0.0 && qq.y > 0.0) {
        g = normalize(qq) * sign(q);
        sd = length(qq) - r;
      } else if (qq.x > qq.y) {
        g = vec2(sign(q.x), 0.0);
        sd = qq.x - r;
      } else {
        g = vec2(0.0, sign(q.y));
        sd = qq.y - r;
      }
      if (sd > 0.0) discard;                      // за пределами карточки
      float d = -sd;                              // расстояние внутрь от кромки
      float B = uLens.y;
      if (d >= B) discard;                        // внутренность рисует CSS-тонировка
      if (dot(g, g) < 0.5) discard;

      float t = 1.0 - d / B;                      // 1 у самой кромки, 0 у внутреннего края полосы
      // реалистичное преломление: картинка снаружи затягивается на кромку с нелинейной силой
      float k = B * uLens.z * pow(t, 1.8);
      vec2 tang = vec2(-g.y, g.x);                // касательная, повёрнутая на 90°
      float side = dot(q, tang);                  // расстояние вдоль кромки от центра карточки
      float halfLen = (abs(g.x) > 0.5) ? (uRect.w * 0.5) : (uRect.z * 0.5);
      float sn = clamp(side / max(1.0, halfLen), -1.0, 1.0);
      // радиальное увеличение: содержимое у кромки растягивается к углам
      float mag = side * (0.32 * pow(t, 1.5));
      // призматический сдвиг: линии уходят под углом даже в середине грани (завихрение вокруг карточки)
      float swirl = B * 0.75 * pow(t, 1.5);
      // итоговый сдвиг выборки вдоль касательной
      float kt = mag + swirl;
      vec2 src = p + g * k - tang * kt;

      // перевод в пиксели холста (начало сверху) и в координаты текстуры сцены
      vec2 lo = vec2(0.5) / uSize;
      vec2 uv = clamp((uRect.xy + src) / uSize, lo, 1.0 - lo);
      // хроматическая абберация: красный и синий расходятся вдоль кромки
      float ca = (2.0 + 4.0 * t) * t;
      vec2 uvR = clamp((uRect.xy + src + tang * ca) / uSize, lo, 1.0 - lo);
      vec2 uvB = clamp((uRect.xy + src - tang * ca) / uSize, lo, 1.0 - lo);
      vec3 col = vec3(texture2D(uTex, uvR).r, texture2D(uTex, uv).g, texture2D(uTex, uvB).b);

      // фиолетово-голубой ореол у самой кромки
      vec3 tint = mix(vec3(0.42, 0.62, 1.0), vec3(0.62, 0.40, 1.0), 0.5 + 0.5 * clamp(side / max(1.0, halfS.x), -1.0, 1.0));
      col += tint * pow(t, 2.2) * 0.17;

      // тонкий блик по кромке: сверху и слева светлее
      float lit = 0.5 + 0.5 * (-g.y * 0.7 - g.x * 0.3);
      col += vec3(0.50, 0.42, 0.94) * pow(t, 2.4) * (0.05 + 0.10 * lit);
      gl_FragColor = vec4(col, 1.0);
    }`;

  function compile(ctx, type, src) {
    const sh = ctx.createShader(type);
    ctx.shaderSource(sh, src);
    ctx.compileShader(sh);
    if (!ctx.getShaderParameter(sh, ctx.COMPILE_STATUS)) {
      console.error('TeleOff shader:', ctx.getShaderInfoLog(sh));
      ctx.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initGL() {
    try {
      const vs = compile(gl, gl.VERTEX_SHADER, VS);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
      if (!vs || !fs) return false;
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('TeleOff program:', gl.getProgramInfoLog(prog));
        return false;
      }
      aUv = gl.getAttribLocation(prog, 'aUv');
      uClip = gl.getUniformLocation(prog, 'uClip');
      uTex = gl.getUniformLocation(prog, 'uTex');
      uSize = gl.getUniformLocation(prog, 'uSize');
      uMode = gl.getUniformLocation(prog, 'uMode');
      uRect = gl.getUniformLocation(prog, 'uRect');
      uLens = gl.getUniformLocation(prog, 'uLens');

      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      // полоса из двух треугольников: (u,v) = (0,0) — левый верхний угол
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.disable(gl.DEPTH_TEST);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      return true;
    } catch (e) {
      console.error('TeleOff WebGL:', e);
      return false;
    }
  }

  try {
    gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false });
    if (gl && !initGL()) gl = null;
  } catch (e) { gl = null; }
  if (!gl) g2d = cv.getContext('2d');

  // Верхний слой-линза (WebGL-холст поверх интерфейса). Если WebGL доступен,
  // полосы у кромок рисуются поверх стекла — преломление видно в полную силу.
  function initLensLayer() {
    try {
      lensCv = document.createElement('canvas');
      lensCv.id = 'lens';
      lensCv.setAttribute('aria-hidden', 'true');
      lensCv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:7;pointer-events:none;display:block;';
      document.body.appendChild(lensCv);
      const L = lensCv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
      if (!L) { lensCv.remove(); lensCv = null; return; }
      const vs = compile(L, L.VERTEX_SHADER, VS);
      const fs = compile(L, L.FRAGMENT_SHADER, FS);
      if (!vs || !fs) { lensCv.remove(); lensCv = null; return; }
      const p = { prog: L.createProgram(), aUv: 0, buf: null, tex: null };
      L.attachShader(p.prog, vs);
      L.attachShader(p.prog, fs);
      L.linkProgram(p.prog);
      if (!L.getProgramParameter(p.prog, L.LINK_STATUS)) { lensCv.remove(); lensCv = null; return; }
      p.aUv = L.getAttribLocation(p.prog, 'aUv');
      p.uClip = L.getUniformLocation(p.prog, 'uClip');
      p.uTex = L.getUniformLocation(p.prog, 'uTex');
      p.uSize = L.getUniformLocation(p.prog, 'uSize');
      p.uMode = L.getUniformLocation(p.prog, 'uMode');
      p.uRect = L.getUniformLocation(p.prog, 'uRect');
      p.uLens = L.getUniformLocation(p.prog, 'uLens');
      p.buf = L.createBuffer();
      L.bindBuffer(L.ARRAY_BUFFER, p.buf);
      L.bufferData(L.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), L.STATIC_DRAW);
      p.tex = L.createTexture();
      L.bindTexture(L.TEXTURE_2D, p.tex);
      L.texParameteri(L.TEXTURE_2D, L.TEXTURE_MIN_FILTER, L.LINEAR);
      L.texParameteri(L.TEXTURE_2D, L.TEXTURE_MAG_FILTER, L.LINEAR);
      L.texParameteri(L.TEXTURE_2D, L.TEXTURE_WRAP_S, L.CLAMP_TO_EDGE);
      L.texParameteri(L.TEXTURE_2D, L.TEXTURE_WRAP_T, L.CLAMP_TO_EDGE);
      L.disable(L.DEPTH_TEST);
      L.pixelStorei(L.UNPACK_FLIP_Y_WEBGL, false);
      L.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      lensGl = L;
      lensPipe = p;
    } catch (e) { lensGl = null; if (lensCv) { try { lensCv.remove(); } catch (err) { } lensCv = null; } }
  }
  initLensLayer();

  // ───── линза: список карточек ─────
  const radiusCache = new WeakMap();
  let lensRects = [];
  let lensDirty = true;

  function updateLens() {
    const out = [];
    const els = document.querySelectorAll('.glass');
    for (const el of els) {
      const rc = el.getBoundingClientRect();
      if (rc.width < 40 || rc.height < 24) continue;
      if (rc.bottom < -60 || rc.top > H + 60 || rc.right < -60 || rc.left > W + 60) continue;
      let r = radiusCache.get(el);
      if (r === undefined) {
        r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20;
        radiusCache.set(el, r);
      }
      out.push({ x: rc.left, y: rc.top, w: rc.width, h: rc.height, r: Math.min(r, rc.height / 2, rc.width / 2) });
    }
    lensRects = out;
    lensDirty = false;
  }

  // ───── сцена ─────
  // фон почти чёрный: только два неярких фиолетовых пятна в углах
  const orbs = [
    { x: 0.16, y: 0.14, r: 0.34, c: [96, 66, 236], a: 0.28, sx: 0.00010, sy: 0.00016, px: 0.0, py: 1.3 },
    { x: 0.88, y: 0.84, r: 0.36, c: [108, 74, 248], a: 0.23, sx: 0.00008, sy: 0.00012, px: 2.1, py: 0.4 },
    { x: 0.60, y: -0.06, r: 0.28, c: [78, 52, 200], a: 0.20, sx: 0.00014, sy: 0.00009, px: 4.2, py: 2.6 },
    { x: 0.03, y: 0.80, r: 0.26, c: [70, 46, 190], a: 0.18, sx: 0.00009, sy: 0.00013, px: 5.2, py: 1.9 },
  ];

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    for (const c of [cv, scene, lensCv]) { if (!c) continue; c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (gl) gl.viewport(0, 0, cv.width, cv.height);
    if (lensGl) lensGl.viewport(0, 0, lensCv.width, lensCv.height);
    lensDirty = true;
  }

  // два слоя: дальние — короче, тоньше и медленнее, ближние — длиннее и быстрее
  function seedRain() {
    rain.length = 0;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const near = i % 3 === 0;
      rain.push({
        x: Math.random() * (W + 180),
        y: Math.random() * H,
        len: near ? 26 + Math.random() * 30 : 12 + Math.random() * 16,
        sp: near ? 840 + Math.random() * 520 : 460 + Math.random() * 360,
        a: near ? 0.09 + Math.random() * 0.08 : 0.045 + Math.random() * 0.06,
        w: near ? 1.3 : 0.9,
      });
    }
  }

  // Спокойные волны: несколько тонких линий медленно плывут поперёк экрана.
  // Под стеклом они изгибаются в линзе — так видно преломление.
  function seedWaves() {
    waves.length = 0;
    const N = 7;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      waves.push({
        y: H * (0.14 + f * 0.72),
        amp: 24 + Math.random() * 36,
        amp2: 9 + Math.random() * 15,
        len: 420 + Math.random() * 360,
        len2: 150 + Math.random() * 150,
        speed: 0.000018 + Math.random() * 0.00002,
        ph: Math.random() * Math.PI * 2,
        a: 0.05 + Math.random() * 0.05,
        w: 0.9 + Math.random() * 0.7,
      });
    }
  }

  // Живые ленты света: широкие мягкие полосы с яркой сердцевиной. Медленно плывут
  // по экрану и пересекают карточки — в линзе их линии заметно изгибаются.
  function seedRibbons() {
    ribbons.length = 0;
    const N = 4;
    const cols = [[124, 92, 255], [146, 110, 255], [98, 68, 232], [136, 100, 255]];
    for (let i = 0; i < N; i++) {
      ribbons.push({
        y: H * (0.2 + (i / (N - 1)) * 0.62),
        amp: 46 + Math.random() * 44,
        amp2: 18 + Math.random() * 22,
        len: 360 + Math.random() * 300,
        len2: 140 + Math.random() * 120,
        speed: 0.00003 + Math.random() * 0.00003,
        ph: Math.random() * Math.PI * 2,
        c: cols[i],
        a: 0.55 + Math.random() * 0.35,
        w: 70 + Math.random() * 60,
      });
    }
  }

  // Мягкие «светлячки»: медленно поднимаются вверх и тихо мерцают, курсор не трогают.
  function seedMotes() {
    motes.length = 0;
    for (let i = 0; i < MOTES; i++) {
      motes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 2.4 + Math.pow(Math.random(), 2) * 6.5,
        vx: (Math.random() - 0.5) * 5,
        vy: -(3 + Math.random() * 6),
        ph: Math.random() * Math.PI * 2,
        sp: 0.25 + Math.random() * 0.5,
        a: 0.09 + Math.random() * 0.10,
      });
    }
  }

  window.addEventListener('resize', () => { resize(); seedWaves(); seedRibbons(); seedMotes(); seedRain(); });
  document.addEventListener('scroll', () => { lensDirty = true; }, true);

  function drawScene(t) {
    sctx.globalCompositeOperation = 'source-over';
    sctx.fillStyle = '#040308';
    sctx.fillRect(0, 0, W, H);

    // базовый почти чёрный фон
    sctx.fillStyle = '#05040a';
    sctx.fillRect(0, 0, W, H);

    // вариант фона (выбирается через ?bg=N или localStorage 'teleoff-bg')
    if (BG_VARIANT === 2) {
      // вариант 2: одно мягкое свечение в углу + очень лёгкий шум
      sctx.globalCompositeOperation = 'lighter';
      const gx = W * 0.85, gy = H * 0.15;
      const gg = sctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(W, H) * 0.55);
      gg.addColorStop(0, 'rgba(120, 90, 240, 0.16)');
      gg.addColorStop(0.5, 'rgba(90, 60, 200, 0.06)');
      gg.addColorStop(1, 'rgba(90, 60, 200, 0)');
      sctx.fillStyle = gg;
      sctx.fillRect(0, 0, W, H);
      sctx.globalCompositeOperation = 'source-over';
      // лёгкий шум
      sctx.fillStyle = 'rgba(255, 255, 255, 0.012)';
      for (let i = 0; i < 1800; i++) {
        sctx.fillRect(Math.random() * W, Math.random() * H, 1, 1);
      }
    } else if (BG_VARIANT === 3) {
      // вариант 3: едва заметные горизонтальные волоски
      sctx.strokeStyle = 'rgba(150, 120, 255, 0.05)';
      sctx.lineWidth = 1;
      sctx.beginPath();
      for (let y = 0; y <= H; y += 3) { sctx.moveTo(0, y); sctx.lineTo(W, y); }
      sctx.stroke();
      // очень слабое свечение по центру
      sctx.globalCompositeOperation = 'lighter';
      const cg = sctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.6);
      cg.addColorStop(0, 'rgba(110, 80, 230, 0.08)');
      cg.addColorStop(1, 'rgba(110, 80, 230, 0)');
      sctx.fillStyle = cg;
      sctx.fillRect(0, 0, W, H);
      sctx.globalCompositeOperation = 'source-over';
    } else {
      // вариант 1 (по умолчанию): мягкие дышащие узлы без сетки
      sctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const nx = (i * 137.5) % W;
        const ny = (i * 97.3 + t * 0.006 * (i % 2 ? 1 : -1)) % H;
        const br = 0.5 + 0.5 * Math.sin(t * 0.00045 * (0.5 + i * 0.08) + i * 1.9);
        const R = 46 + (i % 4) * 14;
        const g = sctx.createRadialGradient(nx, ny, 0, nx, ny, R);
        g.addColorStop(0, `rgba(132, 100, 255, ${(0.10 * br).toFixed(3)})`);
        g.addColorStop(1, 'rgba(132, 100, 255, 0)');
        sctx.fillStyle = g;
        sctx.fillRect(nx - R, ny - R, R * 2, R * 2);
      }
      sctx.globalCompositeOperation = 'source-over';
    }

  }

  function renderGL() {
    const cw = cv.width, ch = cv.height;
    gl.viewport(0, 0, cw, ch);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(uTex, 0);
    gl.uniform2f(uSize, cw, ch);

    // сцена целиком
    gl.disable(gl.BLEND);
    gl.uniform1i(uMode, 0);
    gl.uniform4f(uClip, -1, 1, 2, 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  }

  // Верхний слой-линза: сцена заново загружается в текстуру, рисуются только полосы у кромок.
  function renderLens() {
    if (!lensGl || !lensPipe) return;
    const L = lensGl, p = lensPipe;
    const lw = lensCv.width, lh = lensCv.height;
    L.viewport(0, 0, lw, lh);
    L.disable(L.BLEND);
    L.clearColor(0, 0, 0, 0);
    L.clear(L.COLOR_BUFFER_BIT);
    if (!lensRects.length) return;
    L.activeTexture(L.TEXTURE0);
    L.bindTexture(L.TEXTURE_2D, p.tex);
    L.texImage2D(L.TEXTURE_2D, 0, L.RGBA, L.RGBA, L.UNSIGNED_BYTE, scene);
    L.useProgram(p.prog);
    L.bindBuffer(L.ARRAY_BUFFER, p.buf);
    L.enableVertexAttribArray(p.aUv);
    L.vertexAttribPointer(p.aUv, 2, L.FLOAT, false, 0, 0);
    L.uniform1i(p.uTex, 0);
    L.uniform2f(p.uSize, lw, lh);
    L.uniform1i(p.uMode, 1);
    for (const R of lensRects) {
      const X = R.x * DPR, Y = R.y * DPR, Wd = R.w * DPR, Hd = R.h * DPR;
      if (Wd < 6 || Hd < 6) continue;
      const x0 = (X / lw) * 2 - 1;
      const yTop = 1 - (Y / lh) * 2;
      L.uniform4f(p.uClip, x0, yTop, (Wd / lw) * 2, (Hd / lh) * 2);
      L.uniform4f(p.uRect, X, Y, Wd, Hd);
      const B = Math.max(6, Math.min(10, R.r * 0.4, R.h * 0.06, R.w * 0.04)) * DPR;
      L.uniform3f(p.uLens, R.r * DPR, B, 3.6);
      L.drawArrays(L.TRIANGLE_STRIP, 0, 4);
    }
  }

  function band2d(sx, sy, sw, sh, dx, dy, dw, dh) {
    let t0 = 0, t1 = 1, u0 = 0, u1 = 1;
    if (sw > 0) { if (sx < 0) t0 = Math.max(t0, -sx / sw); if (sx + sw > W) t1 = Math.min(t1, (W - sx) / sw); }
    if (sh > 0) { if (sy < 0) u0 = Math.max(u0, -sy / sh); if (sy + sh > H) u1 = Math.min(u1, (H - sy) / sh); }
    if (t1 <= t0 || u1 <= u0) return;
    const sX = sx + sw * t0, sW = sw * (t1 - t0);
    const sY = sy + sh * u0, sH = sh * (u1 - u0);
    const dX = dx + dw * t0, dW = dw * (t1 - t0);
    const dY = dy + dh * u0, dH = dh * (u1 - u0);
    g2d.drawImage(scene, sX * DPR, sY * DPR, sW * DPR, sH * DPR, dX, dY, dW, dH);
  }

  function render2D() {
    g2d.setTransform(1, 0, 0, 1, 0, 0);
    g2d.globalAlpha = 1;
    g2d.globalCompositeOperation = 'source-over';
    g2d.drawImage(scene, 0, 0);
    g2d.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  let lastLens = -1000;
  let lastT = 0;
  let bgRunning = true;
  function frame(ts) {
    if (document.hidden || window.__teleoffPaused) { setTimeout(function(){ if(!(document.hidden||window.__teleoffPaused)){ lastT=0; requestAnimationFrame(frame); } }, 500); return; }
    bgRunning = true;
    const t = ts || 0;
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    // пока окно тащат, фон не перерисовываем — движение окна остаётся плавным
    if (document.documentElement.classList.contains('dragging')) { requestAnimationFrame(frame); return; }

    if (lensDirty || t - lastLens > 250) { updateLens(); lastLens = t; }
    drawScene(t);
    if (gl) renderGL(); else render2D();
    renderLens();
    requestAnimationFrame(frame);
  }

  resize();
  seedWaves();
  seedRibbons();
  seedMotes();
  seedRain();
  requestAnimationFrame(frame);
})();
