// Капли на стекле: живут на поверхности стеклянных карточек (.glass).
// Мелкие капли сидят на месте и мерцают бликом, крупные прилипают, срываются и
// ползут извилистым путём. Голова капли круглая и едет вперёд, а хвост тянется
// по настоящему пути, поэтому на поворотах капля изгибается, а не вертится.
// Слой лежит поверх интерфейса, клики не перехватывает.
(() => {
  const cv = document.getElementById('fx');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  const bgCv = document.getElementById('bg');

  let W = 0, H = 0;
  let cards = [];
  let cardMap = new Map();
  let dirty = true;
  let lastCards = 0;
  let last = 0;
  let spawnAcc = 0;

  const beads = [];    // мелкие капли на месте
  const slides = [];   // скатывающиеся капли
  const streaks = [];  // мокрые следы
  const bgDrops = [];  // капли на фоне, между карточками
  const MAX_BEADS = 34;
  const MAX_SLIDES = 11;
  const MAX_STREAKS = 46;
  const MAX_BGDROPS = 18;

  const radiusCache = new WeakMap();

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    dirty = true;
  }

  // Список карточек. Капля помнит свою карточку (элемент .glass), поэтому при смене
  // раздела капли на оставшихся карточках (сайдбар) живут, а новые карточки сразу
  // получают свои капли. При сдвиге карточки капли едут вместе с ней.
  function updateCards() {
    const out = [];
    for (const el of document.querySelectorAll('.glass')) {
      const rc = el.getBoundingClientRect();
      if (rc.width < 70 || rc.height < 50) continue;
      if (rc.bottom < 0 || rc.top > H || rc.right < 0 || rc.left > W) continue;
      let r = radiusCache.get(el);
      if (r === undefined) { r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20; radiusCache.set(el, r); }
      out.push({ el, x: rc.left, y: rc.top, w: rc.width, h: rc.height, r: Math.min(r, rc.height / 2, rc.width / 2) });
    }

    const old = cardMap;
    const next = new Map();
    for (const c of out) next.set(c.el, c);

    // карточки, которые остались на месте, могли сдвинуться (наклон, скролл) — двигаем их капли
    for (const c of out) {
      const prev = old.get(c.el);
      if (!prev) continue;
      const dx = c.x - prev.x, dy = c.y - prev.y;
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) continue;
      for (const b of beads) if (b.el === c.el) { b.x += dx; b.y += dy; }
      for (const s of slides) if (s.el === c.el) {
        s.x += dx; s.y += dy;
        for (const h of s.hist) { h.x += dx; h.y += dy; }
      }
      for (const st of streaks) if (st.el === c.el) for (const p of st.pts) { p.x += dx; p.y += dy; }
    }

    // капли с исчезнувших карточек убираем
    for (let i = beads.length - 1; i >= 0; i--) if (!next.has(beads[i].el)) beads.splice(i, 1);
    for (let i = slides.length - 1; i >= 0; i--) if (!next.has(slides[i].el)) slides.splice(i, 1);
    for (let i = streaks.length - 1; i >= 0; i--) if (!next.has(streaks[i].el)) streaks.splice(i, 1);

    cards = out;
    cardMap = next;

    // новые карточки сразу получают капли — стекло не остаётся «сухим» после перехода
    const fresh = out.filter((c) => !old.has(c.el));
    if (fresh.length) {
      for (const c of fresh) {
        const n = Math.min(3, Math.max(1, Math.round((c.w * c.h) / 90000)));
        for (let k = 0; k < n && beads.length < MAX_BEADS; k++) spawnBeadOn(c);
      }
      if (slides.length < MAX_SLIDES) {
        const c = pickCard(120);
        if (c) spawnSlideOn(c);
      }
    }
    dirty = false;
  }

  function cardOf(el) { return cardMap.get(el) || null; }

  window.addEventListener('resize', resize);
  document.addEventListener('scroll', () => { dirty = true; }, true);

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function pickCard(minH) {
    let total = 0;
    for (const c of cards) if (c.h >= minH) total += c.w * c.h;
    if (total <= 0) return null;
    let p = Math.random() * total;
    for (const c of cards) {
      if (c.h < minH) continue;
      p -= c.w * c.h;
      if (p <= 0) return c;
    }
    return null;
  }

  // Капля-линза: внутри капли рисуется перевёрнутый кусок фона (#bg), как в настоящей капле.
  function refract(x, y, rx, ry, a) {
    if (!bgCv || !bgCv.width) return;
    const sw = rx * 2 * DPR, sh = ry * 2 * DPR;
    const sx = x * DPR - rx * DPR, sy = y * DPR - ry * DPR;
    if (sx < 0 || sy < 0 || sx + sw > bgCv.width || sy + sh > bgCv.height) return;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.scale(-1.04, -1.04);
    ctx.drawImage(bgCv, sx, sy, sw, sh, -rx, -ry, rx * 2, ry * 2);
    ctx.restore();
  }

  function inCard(x, y) {
    for (const c of cards) {
      if (x > c.x - 8 && x < c.x + c.w + 8 && y > c.y - 8 && y < c.y + c.h + 8) return true;
    }
    return false;
  }

  function spawnBgDrop() {
    for (let k = 0; k < 7; k++) {
      const x = 14 + Math.random() * Math.max(1, W - 28);
      const y = 14 + Math.random() * Math.max(1, H - 28);
      if (inCard(x, y)) continue;
      const r = 1.2 + Math.pow(Math.random(), 1.8) * 4.0;
      bgDrops.push({ x, y, r, age: 0, life: 10 + Math.random() * 10, seed: Math.random() * Math.PI * 2 });
      return;
    }
  }

  function spawnBeadOn(c) {
    if (!c) return;
    const r = 0.7 + Math.pow(Math.random(), 2.4) * 3.8;
    const m = 9 + r;
    if (c.w < m * 2 + 6 || c.h < m * 2 + 6) return;
    beads.push({
      el: c.el,
      x: c.x + m + Math.random() * (c.w - m * 2),
      y: c.y + m + Math.random() * (c.h - m * 2),
      r,
      age: 0,
      life: 7 + Math.random() * 9,
      seed: Math.random() * Math.PI * 2,
    });
  }

  function spawnBead() { spawnBeadOn(pickCard(0)); }

  function spawnSlideOn(c) {
    if (!c) return;
    // размеры разные: мелкие капельки, обычные и редкие крупные
    const kind = Math.random();
    const r = kind < 0.22 ? 1.3 + Math.random() * 1.1
      : (kind > 0.86 ? 4.8 + Math.random() * 2.2 : 2.2 + Math.pow(Math.random(), 1.3) * 2.6);
    const m = 14 + r;
    if (c.w < m * 2 + 8) return;
    slides.push({
      el: c.el,
      x: c.x + m + Math.random() * (c.w - m * 2),
      y: c.y + 10 + r + Math.random() * (c.h * 0.6),
      r,
      vx: 0,
      vy: 0,
      vmax: (13 + Math.random() * 25) * (0.78 + r * 0.1),
      age: 0,
      ph: Math.random() * Math.PI * 2,
      dir: Math.random() < 0.5 ? -1 : 1,
      wobA: 10 + Math.random() * 20,
      freq: 0.028 + Math.random() * 0.03,
      pauseT: 0,
      shedCd: 0,
      streak: null,
      hist: [],
    });
  }

  function spawnSlide() { spawnSlideOn(pickCard(120)); }

  // На повороте капля не поворачивается целиком: от неё отрываются мелкие капли
  // и остаются на мокром следе, а сама капля чуть уменьшается.
  function shedParts(s, n, spread) {
    if (!s || !s.hist) return;
    for (let k = 0; k < n; k++) {
      if (beads.length >= MAX_BEADS + 18) break;
      const back = Math.floor(Math.random() * Math.min(s.hist.length, 10));
      const h = s.hist[Math.max(0, s.hist.length - 1 - back)] || s;
      const side = (Math.random() - 0.5) * s.r * spread;
      const pr = 0.55 + Math.pow(Math.random(), 1.7) * (0.85 + s.r * 0.22);
      beads.push({
        el: s.el,
        x: h.x + side,
        y: h.y - s.r * (0.12 + Math.random() * 0.55),
        r: pr,
        age: 0,
        life: 4 + Math.random() * 7,
        seed: Math.random() * Math.PI * 2,
      });
    }
    s.r = Math.max(1.3, s.r * (0.92 - Math.random() * 0.05));
  }

  function update(dt) {
    spawnAcc += dt;
    while (spawnAcc > 0.1) {
      spawnAcc -= 0.1;
      if (beads.length < MAX_BEADS && Math.random() < 0.42) spawnBead();
      if (slides.length < MAX_SLIDES && Math.random() < 0.3) spawnSlide();
      if (bgDrops.length < MAX_BGDROPS && Math.random() < 0.15) spawnBgDrop();
    }

    for (let i = beads.length - 1; i >= 0; i--) {
      const b = beads[i];
      b.age += dt;
      if (b.age > b.life || !cardMap.has(b.el)) beads.splice(i, 1);
    }
    for (let i = bgDrops.length - 1; i >= 0; i--) {
      const b = bgDrops[i];
      b.age += dt;
      if (b.age > b.life || inCard(b.x, b.y)) bgDrops.splice(i, 1);
    }
    for (let i = streaks.length - 1; i >= 0; i--) {
      const st = streaks[i];
      st.age += dt;
      if (st.age > st.life || !cardMap.has(st.el)) streaks.splice(i, 1);
    }

    for (let i = slides.length - 1; i >= 0; i--) {
      const s = slides[i];
      const c = cardOf(s.el);
      if (!c) { slides.splice(i, 1); continue; }
      s.age += dt;
      s.shedCd = Math.max(0, (s.shedCd || 0) - dt);

      if (s.pauseT > 0) {
        // прилипла: скорость гаснет
        s.pauseT -= dt;
        s.vy += (0 - s.vy) * Math.min(1, dt * 9);
        s.vx += (0 - s.vx) * Math.min(1, dt * 9);
      } else {
        // прилипает — срывается: скорость то маленькая, то рывок
        const slip = 0.5 + 0.5 * Math.sin(s.age * 2.2 + s.ph);
        const target = s.vmax * (0.1 + 0.9 * slip * slip);
        s.vy += (target - s.vy) * Math.min(1, dt * 6);
        // извилины: боковая скорость плавно гуляет по двум волнам
        const wantVx = (Math.cos(s.y * s.freq + s.ph) * s.wobA + Math.cos(s.y * s.freq * 2.4 + s.ph * 1.7) * s.wobA * 0.45) * s.freq * 2.3 * s.dir;
        s.vx += (wantVx - s.vx) * Math.min(1, dt * 4.5);
        if (Math.random() < dt * 0.1) {
          s.pauseT = 0.25 + Math.random() * 0.9;
          if (s.shedCd <= 0) { shedParts(s, 1 + (Math.random() < 0.35 ? 1 : 0), 0.8); s.shedCd = 0.7 + Math.random() * 0.7; }
        }
      }
      s.y += s.vy * dt;
      s.x += s.vx * dt;

      // не выходит за края карточки; на резком повороте часть капли остаётся позади
      const minX = c.x + 10 + s.r, maxX = c.x + c.w - 10 - s.r;
      const prevDir = s.dir;
      let bounced = false;
      if (s.x < minX) { s.x = minX; s.vx = Math.abs(s.vx); s.dir = 1; bounced = true; }
      if (s.x > maxX) { s.x = maxX; s.vx = -Math.abs(s.vx); s.dir = -1; bounced = true; }
      if (s.x > minX && s.x < maxX && Math.random() < dt * 0.06) s.dir = -s.dir;
      if ((bounced || s.dir !== prevDir) && s.shedCd <= 0) {
        const fast = Math.min(1, Math.hypot(s.vx, s.vy) / (s.vmax + 8));
        shedParts(s, 2 + Math.floor(Math.random() * 3), 1.0 + fast * 0.9);
        s.shedCd = 0.55 + Math.random() * 0.8;
      }

      // история пути: по ней строится хвост капли
      const hl = s.hist[s.hist.length - 1];
      if (!hl || Math.hypot(s.x - hl.x, s.y - hl.y) > 1.4) {
        s.hist.push({ x: s.x, y: s.y });
        if (s.hist.length > 70) s.hist.shift();
      }

      // на пути впитывает мелкие капли и растёт
      for (let j = beads.length - 1; j >= 0; j--) {
        const b = beads[j];
        if (b.el !== s.el) continue;
        const dx = b.x - s.x, dy = b.y - s.y;
        const rr = s.r * 0.95 + b.r * 0.6;
        if (dx * dx + dy * dy < rr * rr) {
          s.r = Math.min(7.6, Math.hypot(s.r, b.r * 1.15));
          s.vy += 8;
          beads.splice(j, 1);
        }
      }

      // мокрый след, пока капля ползёт
      if (s.streak && !streaks.includes(s.streak)) s.streak = null;
      if (s.pauseT <= 0.02 || s.vy > 2) {
        if (!s.streak) {
          if (streaks.length >= MAX_STREAKS) streaks.shift();
          s.streak = { el: s.el, pts: [{ x: s.x, y: s.y }], age: 0, life: 9 + Math.random() * 7, w: Math.max(1.0, s.r * (0.40 + Math.random() * 0.18)) };
          streaks.push(s.streak);
        }
        const pts = s.streak.pts;
        const lp = pts[pts.length - 1];
        if (!lp || Math.hypot(s.x - lp.x, s.y - lp.y) > 2.2) {
          pts.push({ x: s.x, y: s.y });
          if (pts.length > 90) pts.shift();
          // позади остаются мелкие капли разного размера — как частички сорвавшейся жидкости
          if (Math.random() < 0.24 && beads.length < MAX_BEADS + 12) {
            beads.push({
              el: s.el,
              x: s.x + (Math.random() - 0.5) * s.r * 1.8,
              y: s.y - s.r * (0.6 + Math.random() * 0.9),
              r: 0.45 + Math.pow(Math.random(), 1.7) * (0.8 + s.r * 0.22),
              age: 0,
              life: 5 + Math.random() * 7,
              seed: Math.random() * Math.PI * 2,
            });
          }
        }
      }

      // докатилась до нижнего края карточки — стекает и исчезает
      if (s.y >= c.y + c.h - s.r - 3 || s.age > 22) slides.splice(i, 1);
    }
  }

  // Мелкая капля: полупрозрачная, с маленьким живым бликом.
  function drawBead(x, y, r, a, tw) {
    ctx.globalAlpha = a;
    // тень
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
          ctx.ellipse(x + r * 0.24, y + r * 0.34, r * 0.95, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    // линза: внутри капли — перевёрнутый кусок фона
    if (r >= 1.5) refract(x, y, r * 0.88, r * 0.94, a * 0.9);
    // тело: почти прозрачное, светлое сверху-слева, тёмная кромка
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.08);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
    g.addColorStop(0.32, 'rgba(204, 200, 244, 0.12)');
    g.addColorStop(0.72, 'rgba(92, 86, 136, 0.12)');
    g.addColorStop(1, 'rgba(8, 7, 18, 0.46)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.94, r, 0, 0, Math.PI * 2);
    ctx.fill();
    // светлая дуга по нижнему краю
    ctx.strokeStyle = `rgba(212, 206, 250, ${(0.16 + 0.12 * tw).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.6, r * 0.13);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.76, r * 0.82, 0, Math.PI * 0.14, Math.PI * 0.8);
    ctx.stroke();
    // отражённый фиолетовый свет снизу
    ctx.fillStyle = `rgba(128, 100, 255, ${(0.10 + 0.08 * tw).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.12, y + r * 0.34, r * 0.42, r * 0.26, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // живой блик: чуть смещается и мерцает
    const gx = x - r * 0.34 + (tw - 0.5) * r * 0.14;
    const gy = y - r * 0.4 + Math.sin(tw * 6.28) * r * 0.06;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + 0.35 * tw).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(gx, gy, Math.max(0.45, r * 0.2), Math.max(0.35, r * 0.14), -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.25 + 0.3 * tw).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(gx + r * 0.3, gy + r * 0.24, Math.max(0.3, r * 0.07), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Ползущая капля: круглая голова впереди, хвост повторяет изгибы пути.
  // Капля не вращается вокруг себя — поворот получается сам из формы хвоста.
  function drawSlide(s) {
    const R = s.r;
    const sp = Math.hypot(s.vx, s.vy);
    const ratio = Math.min(1, sp / (s.vmax + 10));
    const tailLen = R * (0.3 + 2.2 * ratio);

    // осевая линия от головы назад по истории пути
    const center = [{ x: s.x, y: s.y }];
    let acc = 0;
    let prev = center[0];
    for (let i = s.hist.length - 1; i >= 0 && acc < tailLen; i--) {
      const h = s.hist[i];
      const d = Math.hypot(prev.x - h.x, prev.y - h.y);
      if (d < 0.01) continue;
      if (acc + d >= tailLen) {
        const k = (tailLen - acc) / d;
        center.push({ x: prev.x + (h.x - prev.x) * k, y: prev.y + (h.y - prev.y) * k });
        acc = tailLen;
        break;
      }
      center.push(h);
      acc += d;
      prev = h;
    }

    // прореживаем линию до шага ~1.2 px
    const q = [];
    let dHead = 0;
    let nextAt = 0;
    for (let i = 0; i < center.length - 1; i++) {
      const a = center[i], b = center[i + 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (seg < 0.001) continue;
      while (nextAt <= dHead + seg) {
        const t = (nextAt - dHead) / seg;
        q.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, d: nextAt });
        nextAt += 1.2;
      }
      dHead += seg;
    }
    q.push({ x: center[center.length - 1].x, y: center[center.length - 1].y, d: dHead });

    // контур: слева от хвоста к голове, дуга головы, справа обратно к хвосту
    const n = q.length;
    const left = new Array(n), right = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y;
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const f = dHead > 0.001 ? Math.min(1, q[i].d / dHead) : 0;      // 0 у головы, 1 у кончика
      const w = R * (1 - 0.86 * Math.pow(f, 0.85));
      left[i] = { x: q[i].x - ty * w, y: q[i].y + tx * w };
      right[i] = { x: q[i].x + ty * w, y: q[i].y - tx * w };
    }
    // направление в голове (для дуги)
    const h = q[0];
    const a2 = q[Math.min(1, n - 1)];
    let hx = h.x - a2.x, hy = h.y - a2.y;
    const hl = Math.hypot(hx, hy) || 1;
    hx /= hl; hy /= hl;
    const ang = Math.atan2(hy, hx);

    // тень под головой и хвостом
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(s.x + R * 0.26, s.y + R * 0.34, R * 0.96, R * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // тело одним контуром (без наложений — полупрозрачность ровная)
    const tip = q[n - 1];
    const g = ctx.createLinearGradient(tip.x, tip.y, s.x, s.y);
    g.addColorStop(0, 'rgba(206, 200, 240, 0.08)');
    g.addColorStop(0.45, 'rgba(176, 168, 220, 0.12)');
    g.addColorStop(0.82, 'rgba(120, 110, 170, 0.15)');
    g.addColorStop(1, 'rgba(14, 12, 28, 0.36)');

    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < n; i++) ctx.lineTo(left[i].x, left[i].y);
    // голова вытянута по ходу движения и сжимается с боков — форма зависит от скорости
    ctx.ellipse(s.x, s.y, R * (1 + 0.22 * ratio), R * (0.97 - 0.04 * ratio), ang, -Math.PI / 2, Math.PI / 2, false);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();

    // внутренний свет, кромка, отражение — всё внутри контура
    ctx.save();
    ctx.clip();

    // линза в голове капли: перевёрнутый кусок фона
    refract(s.x, s.y, R * 0.86, R * 0.9, 0.5 + 0.28 * ratio);

    // мягкий свет у головы
    const bx = s.x - R * 0.34, by = s.y - R * 0.4;
    const hg = ctx.createRadialGradient(bx, by, R * 0.05, bx, by, R * 1.5 + tailLen * 0.5);
    hg.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    hg.addColorStop(0.3, 'rgba(226, 220, 255, 0.12)');
    hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(s.x - R * 1.6, s.y - R * 1.6 - tailLen, R * 3.2, R * 3.2 + tailLen * 2.4);

    // светлая дуга по переднему краю головы
    ctx.strokeStyle = `rgba(224, 216, 255, ${(0.22 + 0.14 * ratio).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.7, R * 0.15);
    ctx.beginPath();
    ctx.arc(s.x, s.y, R * 0.74, ang - 0.95, ang + 0.95, false);
    ctx.stroke();

    // отражённый фиолетовый свет внизу головы — «отзеркаливает» фон
    const cx = s.x - hx * R * 0.4, cy = s.y - hy * R * 0.4;
    const ca = 0.18 + 0.12 * Math.sin(s.age * 3.1 + s.ph * 2);
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.95);
    cg.addColorStop(0, `rgba(140, 112, 255, ${ca.toFixed(3)})`);
    cg.addColorStop(0.6, `rgba(110, 84, 230, ${(ca * 0.4).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(110, 84, 230, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(s.x - R * 1.4, s.y - R * 1.4, R * 2.8, R * 2.8);
    ctx.restore();

    // живой блик: покачивается и мерцает, пока капля движется
    const tw = 0.7 + 0.3 * Math.sin(s.age * 3.4 + s.ph);
    const gx = s.x - R * 0.32 + Math.cos(s.age * 2.6 + s.ph) * R * 0.1;
    const gy = s.y - R * 0.36 + Math.sin(s.age * 2.2 + s.ph * 1.4) * R * 0.09;
    ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(gx, gy, Math.max(0.5, R * 0.21), Math.max(0.38, R * 0.14), -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${(tw * 0.5).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(gx + R * 0.28, gy + R * 0.22, Math.max(0.35, R * 0.075), 0, Math.PI * 2);
    ctx.fill();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    // капли на фоне (между карточками)
    for (const b of bgDrops) {
      const a = Math.min(1, b.age * 3) * Math.min(1, Math.max(0, (b.life - b.age) / 2.5));
      if (a <= 0.01) continue;
      const tw = 0.5 + 0.5 * Math.sin(b.age * 1.4 + b.seed);
      drawBead(b.x, b.y, b.r, a, tw);
    }

    // мокрые следы (нижний слой)
    for (const st of streaks) {
      const c = cardOf(st.el);
      if (!c || st.pts.length < 2) continue;
      const fadeIn = Math.min(1, st.age * 5);
      const fadeOut = Math.pow(Math.max(0, 1 - st.age / st.life), 1.4);
      const base = 0.105 * fadeIn * fadeOut;
      if (base <= 0.002) continue;
      ctx.save();
      roundRect(ctx, c.x, c.y, c.w, c.h, c.r);
      ctx.clip();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // мокрый след сужается и бледнеет к хвосту, у головы он шире и ярче
      const n = st.pts.length;
      for (let i = 1; i < n; i++) {
        const f = i / (n - 1);
        const a = st.pts[i - 1], b2 = st.pts[i];
        const w = st.w * (0.20 + 0.80 * Math.pow(f, 0.75));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b2.x, b2.y);
        ctx.strokeStyle = `rgba(196, 190, 232, ${(base * (0.30 + 0.70 * f)).toFixed(4)})`;
        ctx.lineWidth = w;
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(base * 0.42 * f).toFixed(4)})`;
        ctx.lineWidth = Math.max(0.45, w * 0.28);
        ctx.stroke();
      }
      ctx.restore();
    }

    // мелкие капли
    for (const b of beads) {
      const c = cardOf(b.el);
      if (!c) continue;
      const a = Math.min(1, b.age * 4) * Math.min(1, Math.max(0, (b.life - b.age) / 2.2));
      if (a <= 0.01) continue;
      const tw = 0.5 + 0.5 * Math.sin(b.age * 1.6 + b.seed);
      ctx.save();
      roundRect(ctx, c.x, c.y, c.w, c.h, c.r);
      ctx.clip();
      drawBead(b.x, b.y, b.r, a, tw);
      ctx.restore();
    }

    // ползущие капли
    for (const s of slides) {
      const c = cardOf(s.el);
      if (!c) continue;
      ctx.save();
      roundRect(ctx, c.x, c.y, c.w, c.h, c.r);
      ctx.clip();
      drawSlide(s);
      ctx.restore();
    }
  }

  function frame(ts) {
    if (document.hidden || window.__teleoffPaused) { setTimeout(function(){ requestAnimationFrame(frame); }, 500); return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    // пока тащат окно, капли не считаем и не рисуем — окно движется плавно
    if (document.documentElement.classList.contains('dragging')) { requestAnimationFrame(frame); return; }
    if (dirty || ts - lastCards > 300) { updateCards(); lastCards = ts; }
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  resize();
  requestAnimationFrame(frame);
})();
