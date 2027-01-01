// Линия прогресса с искрами для окна создания точки восстановления.
// Одна тонкая линия, светящаяся «голова» плавно ходит по ней туда-сюда,
// от головы отлетают мелкие искры и медленно гаснут. Частиц мало, всё лёгкое.
(() => {
  const states = new WeakMap();

  function fit(cv, ctx) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = cv.clientWidth || 420;
    const h = cv.clientHeight || 46;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { w, h };
  }

  function stop(cv) {
    const st = states.get(cv);
    if (!st) return;
    states.delete(cv);
    if (st.raf) cancelAnimationFrame(st.raf);
    cv.style.opacity = '';
  }

  function start(cv) {
    stop(cv);
    const ctx = cv.getContext('2d');
    const st = { cv, ctx, mode: 'run', t0: performance.now(), last: performance.now(), p: 0, dir: 1, parts: [], acc: 0, endAt: 0, pStart: 0, alpha: 1 };
    states.set(cv, st);
    cv.style.opacity = '1';

    const loop = (now) => {
      if (states.get(cv) !== st) return;
      st.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - st.last) / 1000));
      st.last = now;
      const { w, h } = fit(cv, ctx);
      const x0 = 10, x1 = w - 10, y = Math.round(h * 0.56);

      let speed = 0;
      if (st.mode === 'run') {
        // плавное движение туда-сюда (2,8 с на круг)
        const period = 2.8;
        const ph = ((now - st.t0) / 1000 % period) / period;
        const s = Math.sin(ph * Math.PI * 2);
        st.p = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
        st.dir = s >= 0 ? 1 : -1;
        speed = Math.abs(s);
      } else {
        // завершение: линия плавно добегает до конца, искры вспыхивают, холст гаснет
        const el = (now - st.endAt) / 1000;
        const k = Math.min(1, el / 0.28);
        st.p = st.pStart + (1 - st.pStart) * (1 - Math.pow(1 - k, 2));
        speed = k < 1 ? 0.4 : 0;
        if (el > 0.5) {
          st.alpha = Math.max(0, 1 - (el - 0.5) / 0.32);
          cv.style.opacity = st.alpha.toFixed(3);
          if (st.alpha <= 0) { stop(cv); ctx.clearRect(0, 0, w, h); return; }
        }
      }

      const hx = x0 + (x1 - x0) * st.p;

      // искры от головы
      const rate = st.mode === 'run' ? 5 + 26 * speed : 30;
      st.acc += rate * dt;
      while (st.acc >= 1 && st.parts.length < 46) {
        st.acc -= 1;
        st.parts.push({
          x: hx + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 2,
          vx: (Math.random() - 0.5) * 46 + st.dir * (8 + Math.random() * 22),
          vy: -(14 + Math.random() * 34),
          life: 0.45 + Math.random() * 0.55,
          max: 1,
          size: 0.7 + Math.random() * 1.3,
          d: Math.random() * 2.2,
          c: Math.random() < 0.45 ? '233,213,255' : (Math.random() < 0.5 ? '167,139,250' : '124,92,255'),
        });
      }
      if (st.acc > 1) st.acc = 1;

      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';

      // основа линии
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(167,139,250,0.14)';
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();

      // пройденная часть
      if (st.p > 0.004) {
        const gr = ctx.createLinearGradient(x0, 0, hx, 0);
        gr.addColorStop(0, 'rgba(124,92,255,0.35)');
        gr.addColorStop(0.6, 'rgba(167,139,250,0.9)');
        gr.addColorStop(1, 'rgba(233,213,255,1)');
        ctx.strokeStyle = gr;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(hx, y); ctx.stroke();
      }

      // искры
      ctx.globalCompositeOperation = 'lighter';
      for (let i = st.parts.length - 1; i >= 0; i--) {
        const q = st.parts[i];
        q.life -= dt;
        if (q.life <= 0) { st.parts.splice(i, 1); continue; }
        q.x += q.vx * dt + Math.sin((q.life + q.d) * 7) * 6 * dt;
        q.y += q.vy * dt;
        q.vy += 26 * dt;
        q.vx *= 0.985;
        const a = Math.min(1, q.life / 0.45);
        ctx.fillStyle = `rgba(${q.c},${(a * 0.9).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.6 + 0.4 * a), 0, 6.2832); ctx.fill();
      }

      // голова: мягкое свечение и яркая точка
      const rg = ctx.createRadialGradient(hx, y, 0, hx, y, 15);
      rg.addColorStop(0, 'rgba(233,213,255,0.55)');
      rg.addColorStop(0.4, 'rgba(167,139,250,0.28)');
      rg.addColorStop(1, 'rgba(124,92,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(hx, y, 15, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(245,238,255,0.98)';
      ctx.beginPath(); ctx.arc(hx, y, 2.3, 0, 6.2832); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    };
    st.raf = requestAnimationFrame(loop);
  }

  function finish(cv) {
    const st = states.get(cv);
    if (!st || st.mode !== 'run') return;
    st.mode = 'finish';
    st.endAt = performance.now();
    st.pStart = st.p;
    st.last = performance.now();
  }

  window.GateLine = { start, finish, stop };
})();
