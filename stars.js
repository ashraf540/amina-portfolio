/* =========================================================
   Starfield — calm space background in the site colors.
   Scrolling down flies the "ship" forward: stars come toward you
   and stretch into short streaks; scrolling up flies backwards.
   ========================================================= */
(() => {
  const canvas = document.getElementById("stars");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // site palette: mostly white, some light-blue and brand-blue stars
  const COLORS = [
    [255, 255, 255], [255, 255, 255], [255, 255, 255], [255, 255, 255],
    [214, 224, 255], [214, 224, 255],
    [91, 140, 255], [91, 140, 255],
    [22, 86, 255]
  ];

  const FOV = 0.55;            // field of view (smaller = more depth)
  const IDLE_SPEED = 0.018;    // gentle forward drift when not scrolling (depth units / s)
  const SCROLL_GAIN = 0.0016;  // how strongly scrolling pushes the ship
  const MAX_SPEED = 2.2;

  /* ---------- shooting stars (meteors) ---------- */
  const METEOR_MIN_GAP = 2.5, METEOR_MAX_GAP = 6.5;   // seconds between meteors
  let meteors = [], nextMeteor = 1.5;
  function spawnMeteor() {
    const fromLeft = Math.random() < 0.5;
    const angle = (fromLeft ? 1 : -1) * (Math.PI / 5 + Math.random() * Math.PI / 9); // ~25–55° downward
    const sp = 900 + Math.random() * 700;                                            // px / s
    meteors.push({
      x: fromLeft ? Math.random() * W * 0.6 : W * 0.4 + Math.random() * W * 0.6,
      y: Math.random() * H * 0.45 - 40,
      vx: Math.cos(Math.abs(angle)) * sp * (fromLeft ? 1 : -1),
      vy: Math.sin(Math.abs(angle)) * sp,
      len: 140 + Math.random() * 160,
      life: 0, maxLife: 0.7 + Math.random() * 0.6,
      w: 1.2 + Math.random() * 1.1,
      blue: Math.random() < 0.45
    });
  }
  function drawMeteors(dt) {
    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      spawnMeteor();
      if (Math.random() < 0.15) setTimeout(spawnMeteor, 180 + Math.random() * 250);   // rare pair
      nextMeteor = METEOR_MIN_GAP + Math.random() * (METEOR_MAX_GAP - METEOR_MIN_GAP);
    }
    meteors = meteors.filter(m => m.life < m.maxLife);
    for (const m of meteors) {
      m.life += dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
      const t = m.life / m.maxLife;
      const fade = t < 0.15 ? t / 0.15 : 1 - Math.pow((t - 0.15) / 0.85, 2);   // quick fade-in, smooth fade-out
      const sp = Math.hypot(m.vx, m.vy), ux = m.vx / sp, uy = m.vy / sp;
      const tx = m.x - ux * m.len, ty = m.y - uy * m.len;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      const tail = m.blue ? "91,140,255" : "214,224,255";
      g.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
      g.addColorStop(0.25, `rgba(${tail},${0.55 * fade})`);
      g.addColorStop(1, `rgba(22,86,255,0)`);
      ctx.strokeStyle = g; ctx.lineWidth = m.w; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      // glowing head
      const hg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.w * 5);
      hg.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
      hg.addColorStop(1, "rgba(91,140,255,0)");
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(m.x, m.y, m.w * 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  let W = 0, H = 0, DPR = 1, stars = [], speed = IDLE_SPEED, lastY = scrollY, last = performance.now(), running = true;

  function makeStar(z) {
    return {
      x: (Math.random() * 2 - 1),
      y: (Math.random() * 2 - 1),
      z: z ?? Math.random() * 0.95 + 0.05,
      c: COLORS[(Math.random() * COLORS.length) | 0],
      s: Math.random() * 0.9 + 0.5,           // base size
      tw: Math.random() * Math.PI * 2,         // twinkle phase
      px: null, py: null
    };
  }

  // spread stars so they keep comfortable gaps between them
  function spawnSpaced(n) {
    const out = [];
    const minGap = 0.11;                       // in normalized space
    let tries = 0;
    while (out.length < n && tries < n * 40) {
      tries++;
      const s = makeStar();
      const ok = out.every(o => Math.hypot(o.x - s.x, o.y - s.y) > minGap || Math.abs(o.z - s.z) > 0.25);
      if (ok) out.push(s);
    }
    return out;
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // natural, not crowded: roughly 1 star per 11k px², 55–150 stars
    const count = Math.round(Math.min(150, Math.max(55, (W * H) / 11000)));
    stars = spawnSpaced(count);
  }

  function project(s) {
    const scale = Math.max(W, H) * FOV / s.z;
    return [W / 2 + s.x * scale, H / 2 + s.y * scale];
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;

    // ship speed follows scroll velocity (positive = forward)
    const dy = scrollY - lastY; lastY = scrollY;
    const target = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, IDLE_SPEED + dy * SCROLL_GAIN * 60));
    speed += (target - speed) * (Math.abs(target) > Math.abs(speed) ? 0.18 : 0.05);

    ctx.clearRect(0, 0, W, H);
    const streak = Math.min(Math.abs(speed) / MAX_SPEED, 1);

    for (const s of stars) {
      s.z -= speed * dt;
      // recycle stars that pass the camera or drift too far
      if (s.z <= 0.04) { Object.assign(s, makeStar(1)); }
      else if (s.z > 1) { Object.assign(s, makeStar(0.06)); }

      const [x, y] = project(s);
      if (x < -50 || x > W + 50 || y < -50 || y > H + 50) { Object.assign(s, makeStar(speed >= 0 ? 1 : 0.06)); s.px = null; continue; }

      const near = 1 - s.z;                                   // 0 far → 1 near
      const r = s.s * (0.55 + near * near * 2.1);
      s.tw += dt * 1.6;
      const twinkle = 0.75 + Math.sin(s.tw) * 0.25;
      const alpha = Math.min(1, (0.4 + near * 0.8)) * twinkle;
      const [cr, cg, cb] = s.c;

      if (streak > 0.05) {
        // motion streak pointing back toward the vanishing point (forward) or away from it (backward)
        const dx = x - W / 2, dy2 = y - H / 2, d = Math.hypot(dx, dy2) || 1;
        const len = Math.min(140, streak * (6 + near * near * 70)) * Math.sign(speed);
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${alpha * 0.75})`;
        ctx.lineWidth = Math.max(r * 0.9, 0.6);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x - (dx / d) * len, y - (dy2 / d) * len);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      // soft glow on the closest, brightest stars
      if (near > 0.7) {
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha * 0.12})`;
        ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill();
      }
      s.px = x; s.py = y;
    }
    drawMeteors(dt);
    requestAnimationFrame(frame);
  }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const [x, y] = project(s), near = 1 - s.z, [cr, cg, cb] = s.c;
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${0.4 + near * 0.6})`;
      ctx.beginPath(); ctx.arc(x, y, s.s * (0.55 + near * near * 2.1), 0, Math.PI * 2); ctx.fill();
    }
  }

  let rt = 0;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (reduce) drawStatic(); }, 150); });
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden && !reduce;
    if (running) { last = performance.now(); lastY = scrollY; requestAnimationFrame(frame); }
  });

  resize();
  if (reduce) drawStatic(); else requestAnimationFrame(frame);
})();
