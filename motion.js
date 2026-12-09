/* =========================================================
   Motion — vanilla JS animations (no libraries)
   ========================================================= */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, n) => a + (b - a) * n;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 4);

  /* ---------- 1. Preloader ---------- */
  document.body.classList.add("loading");
  const pre = $("#preloader"), bar = $("#preloaderBar"), count = $("#preloaderCount");
  function runPreloader(done) {
    let seen = false;
    try { seen = sessionStorage.getItem("amina-seen") === "1"; sessionStorage.setItem("amina-seen", "1"); } catch (e) {}
    if (reduce || seen) { pre.remove(); done(); return; }
    const dur = 1100, t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / dur, 0, 1), e = easeOut(p);
      bar.style.width = e * 100 + "%";
      count.textContent = Math.round(e * 100);
      if (p < 1) requestAnimationFrame(tick);
      else { pre.classList.add("done"); setTimeout(() => pre.remove(), 1000); done(); }
    })(t0);
  }

  /* ---------- 2. Hero title split + intro ---------- */
  function splitTitle() {
    const h = $("#heroTitle");
    const txt = h.textContent.trim();
    // Arabic letters must stay joined → animate as one word
    const isAr = document.documentElement.dir === "rtl";
    const parts = isAr ? [txt] : [...txt];
    h.innerHTML = parts.map(c => `<span class="ch">${c}</span>`).join("");
    return [...h.querySelectorAll(".ch")];
  }
  function heroIntro() {
    const chars = splitTitle();
    chars.forEach((c, i) => c.animate(
      [{ transform: "translateY(110%) rotate(6deg)" }, { transform: "translateY(0) rotate(0)" }],
      { duration: 1100, delay: 150 + i * 55, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" }
    ));
    setTimeout(() => $("#heroName").classList.add("in"), 600 + chars.length * 40);
  }
  document.addEventListener("langchange", () => {
    if (document.body.classList.contains("loading")) return;
    const n = $("#heroName"); n.classList.remove("in"); void n.offsetWidth;
    heroIntro();
  });

  /* ---------- 3. Scroll reveal (staggered) ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      // stagger siblings that enter together
      const sibs = [...el.parentElement.children].filter(s => s.classList.contains("reveal") && !s.classList.contains("in"));
      const idx = Math.max(0, sibs.indexOf(el));
      el.style.setProperty("--d", Math.min(idx * 0.08, 0.5) + "s");
      el.classList.add("in");
      io.unobserve(el);
      const clean = ev => {
        if (ev && ev.target !== el) return;
        el.classList.remove("reveal", "in"); el.style.removeProperty("--d");
        el.removeEventListener("transitionend", clean);
      };
      el.addEventListener("transitionend", clean);
      setTimeout(clean, 1800);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
  const observeReveals = () => $$(".reveal:not(.in)").forEach(el => io.observe(el));

  // portrait zoom-out + cards pop
  const ioOnce = (sel, cb, th = 0.2) => {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { cb(e.target); o.unobserve(e.target); } }), { threshold: th });
    $$(sel).forEach(el => o.observe(el));
  };

  /* ---------- 4. Count-up stats ---------- */
  function countUp(el) {
    const to = +el.dataset.to, from = el.dataset.plain ? to - 30 : 0, dur = 1800, t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(from + (to - from) * easeOut(p));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- 5. Custom cursor ---------- */
  const cursor = $("#cursor"), dot = $("#cursorDot");
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  if (finePointer) window.addEventListener("mousemove", e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate3d(${mx - 3}px, ${my - 3}px, 0)`; }, { passive: true });
  document.addEventListener("mouseover", e => {
    const play = e.target.closest("[data-cursor='play']");
    const link = !play && e.target.closest("a, button");
    cursor.classList.toggle("is-play", !!play);
    cursor.classList.toggle("is-link", !!link);
  });

  /* ---------- 6. Magnetic buttons ---------- */
  function magnetic() {
    $$(".magnetic").forEach(b => {
      if (b._mag) return; b._mag = true;
      let r = null, raf = 0, ex = 0, ey = 0;
      b.addEventListener("mouseenter", () => { b.getAnimations().forEach(a => a.cancel()); b.style.transform = ""; r = b.getBoundingClientRect(); });
      b.addEventListener("mousemove", e => {
        ex = e.clientX; ey = e.clientY;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0; if (!r) r = b.getBoundingClientRect();
          const x = ex - r.left - r.width / 2, y = ey - r.top - r.height / 2;
          b.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
        });
      });
      b.addEventListener("mouseleave", () => {
        cancelAnimationFrame(raf); raf = 0; r = null;
        const from = b.style.transform || "translate(0,0)";
        b.style.transform = "";
        b.animate([{ transform: from }, { transform: "translate(0,0)" }], { duration: 600, easing: "cubic-bezier(.22,1.6,.36,1)" });
      });
    });
  }

  /* ---------- 7. 3D tilt on cards ---------- */
  function tilt(sel, max = 8) {
    $$(sel).forEach(el => {
      if (el._tilt) return; el._tilt = true;
      let r = null, raf = 0, ex = 0, ey = 0;
      el.addEventListener("mouseenter", () => { r = el.getBoundingClientRect(); });
      el.addEventListener("mousemove", e => {
        ex = e.clientX; ey = e.clientY;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0; if (!r) r = el.getBoundingClientRect();
          const px = (ex - r.left) / r.width - 0.5, py = (ey - r.top) / r.height - 0.5;
          el.style.transform = `perspective(900px) rotateY(${px * max}deg) rotateX(${-py * max}deg)`;
        });
      });
      el.addEventListener("mouseleave", () => {
        cancelAnimationFrame(raf); raf = 0; r = null;
        const from = el.style.transform;
        el.style.transform = "";
        if (from) el.animate([{ transform: from }, { transform: "perspective(900px) rotateX(0) rotateY(0)" }], { duration: 700, easing: "cubic-bezier(.22,1,.36,1)" });
      });
    });
  }

  /* ---------- 8. Marquee (speed reacts to scroll velocity) ---------- */
  const track = $("#marqueeTrack");
  let mqX = 0, mqSpeed = 1, lastY = scrollY, velocity = 0, mqHalf = 0;
  const measureMarquee = () => { mqHalf = track.scrollWidth / 2; };
  window.addEventListener("resize", measureMarquee);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureMarquee);
  document.addEventListener("langchange", () => requestAnimationFrame(measureMarquee));

  /* ---------- 9. Scroll-driven stuff ---------- */
  const nav = $("#nav"), progress = $("#progress"), toTop = $("#toTop");
  const showreel = $("#showreel"), timelineFill = $("#timelineFill"), timeline = $("#timeline");
  const heroGlow = $("#heroGlow"), cta = $("#cta");
  const sections = $$("main section[id]");
  const links = $$(".nav__links a");
  let navLastY = 0;

  const steps = () => (steps.c && steps.c.length ? steps.c : (steps.c = $$(".step")));
  let lastActive = "", lastStepsIn = -1;
  function onScroll() {
    // ---- reads ----
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight, vh = innerHeight;
    let current = "";
    for (const sct of sections) if (sct.getBoundingClientRect().top < vh * 0.4) current = sct.id;
    const r = reduce ? null : showreel.getBoundingClientRect();
    const tr = reduce ? null : timeline.getBoundingClientRect();
    // ---- writes ----
    progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    nav.classList.toggle("scrolled", y > 40);
    if (!nav.classList.contains("menu-open") && Math.abs(y - navLastY) > 4) { nav.classList.toggle("hidden", y > navLastY && y > 400); navLastY = y; }
    toTop.classList.toggle("show", y > 900);
    if (current !== lastActive) { lastActive = current; links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + current)); }
    if (reduce) return;
    const p = clamp(1 - (r.top - vh * 0.25) / (vh * 0.75), 0, 1);
    showreel.style.transform = `scale(${(0.88 + 0.12 * easeOut(p)).toFixed(4)})`;
    showreel.style.borderRadius = `${(48 - 20 * p).toFixed(1)}px`;
    heroGlow.style.translate = `0 ${Math.round(y * 0.35)}px`;
    const tp = clamp((vh * 0.85 - tr.top) / (tr.height + vh * 0.3), 0, 1);
    const vertical = innerWidth <= 860;
    timelineFill.style.transform = vertical ? `scaleY(${tp})` : `scaleX(${tp})`;
    const st = steps(), n = st.length;
    const inCount = st.filter((_, i) => tp >= (vertical ? i / n : i / (n - 1)) - 0.02).length;
    if (inCount !== lastStepsIn) { lastStepsIn = inCount; st.forEach((s2, i) => s2.classList.toggle("in", i < inCount)); }
  }
  let scrollDirty = true;
  window.addEventListener("scroll", () => { scrollDirty = true; if (reduce) onScroll(); }, { passive: true });
  window.addEventListener("resize", () => { scrollDirty = true; });

  /* ---------- 10. Hero glow follows mouse, CTA glow follows mouse ---------- */
  let gx = 0, gtx = 0;
  $("#hero").addEventListener("mousemove", e => { gtx = (e.clientX / innerWidth - 0.5) * 160; });
  const ctaGlow = cta.querySelector(".cta__glow");
  let ctaRaf = 0;
  cta.addEventListener("mousemove", e => {
    if (ctaRaf) return;
    const cxp = e.clientX, cyp = e.clientY;
    ctaRaf = requestAnimationFrame(() => {
      ctaRaf = 0; const r = cta.getBoundingClientRect();
      ctaGlow.style.left = cxp - r.left + "px"; ctaGlow.style.top = cyp - r.top + "px";
    });
  });
  cta.addEventListener("mouseleave", () => { ctaGlow.style.left = "50%"; ctaGlow.style.top = "50%"; });


  /* ---------- 11. Smooth (delayed) scrolling — inertia like Lenis ---------- */
  const SMOOTH = 0.085;                 // lower = longer delay (≈0.5s glide)
  const smooth = { target: scrollY, current: scrollY, active: false };
  const smoothOn = finePointer && !reduce;
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  window.smoothScrollTo = y => {
    if (!smoothOn) { window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); return; }
    smooth.target = clamp(y, 0, maxScroll()); smooth.active = true;
  };
  if (smoothOn) {
    document.documentElement.style.scrollBehavior = "auto";
    window.addEventListener("wheel", e => {
      if (e.ctrlKey || document.body.classList.contains("loading") || document.body.style.overflow === "hidden") return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;           // horizontal swipes untouched
      e.preventDefault();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 40; else if (e.deltaMode === 2) d *= innerHeight;
      if (!smooth.active) smooth.current = smooth.target = scrollY;
      smooth.target = clamp(smooth.target + d, 0, maxScroll());
      smooth.active = true;
    }, { passive: false });
    // keyboard / scrollbar drag → resync
    window.addEventListener("scroll", () => { if (!smooth.active) smooth.target = smooth.current = scrollY; }, { passive: true });
    ["keydown", "mousedown"].forEach(ev => window.addEventListener(ev, () => { smooth.active = false; }));
    // in-page links glide with the same easing
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      const el = id.length > 1 && document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      window.smoothScrollTo(id === "#hero" ? 0 : el.getBoundingClientRect().top + scrollY - 70);
    });
  }
  function smoothStep() {
    if (!smooth.active) return;
    smooth.target = clamp(smooth.target, 0, maxScroll());
    smooth.current = lerp(smooth.current, smooth.target, SMOOTH);
    if (Math.abs(smooth.target - smooth.current) < 0.5) { smooth.current = smooth.target; smooth.active = false; }
    window.scrollTo(0, smooth.current);
  }

  /* ---------- main RAF loop ---------- */
  function loop() {
    smoothStep();
    if (scrollDirty) { scrollDirty = false; onScroll(); }
    // cursor follow (desktop only)
    if (finePointer && (Math.abs(mx - cx) > 0.1 || Math.abs(my - cy) > 0.1)) {
      cx = lerp(cx, mx, 0.18); cy = lerp(cy, my, 0.18);
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%,-50%)`;
    }
    // marquee
    const dy = scrollY - lastY; lastY = scrollY;
    velocity = lerp(velocity, dy, 0.1);
    mqSpeed = 1 + Math.min(Math.abs(velocity) * 0.25, 8);
    mqX -= mqSpeed * (velocity < -0.5 ? -1 : 1);
    if (mqHalf > 0) { if (mqX <= -mqHalf) mqX += mqHalf; if (mqX > 0) mqX -= mqHalf; }
    track.style.transform = `translate3d(${mqX.toFixed(2)}px,0,0)`;
    // hero glow (only while it is moving and visible)
    if (Math.abs(gtx - gx) > 0.2 && scrollY < innerHeight * 1.5) {
      gx = lerp(gx, gtx, 0.05);
      heroGlow.style.transform = `translateX(calc(-50% + ${gx.toFixed(1)}px))`;
    }
    requestAnimationFrame(loop);
  }

  /* ---------- cards entrance (no flash, no conflict with tilt) ---------- */
  function revealCards() {
    const cards = $$(".card");
    if (reduce) return;
    cards.forEach(c => c.classList.add("card--pre"));
    const o = new IntersectionObserver(es => {
      const entering = es.filter(e => e.isIntersecting).map(e => e.target);
      entering.forEach((el, i) => {
        o.unobserve(el);
        const a = el.animate(
          [{ opacity: 0, transform: "translateY(50px) scale(.96)" }, { opacity: 1, transform: "none" }],
          { duration: 850, easing: "cubic-bezier(.22,1,.36,1)", delay: Math.min(i, 5) * 70, fill: "both" });
        a.onfinish = () => { el.classList.remove("card--pre"); a.cancel(); };
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    cards.forEach(c => o.observe(c));
  }

  /* ---------- boot ---------- */
  runPreloader(() => {
    document.body.classList.remove("loading");
    heroIntro();
    observeReveals();
    ioOnce(".count", countUp, 0.6);
    ioOnce("#portrait", el => el.classList.add("in"), 0.3);
    revealCards();
    if (finePointer && !reduce) { magnetic(); tilt(".skill-card", 8); tilt(".card", 5); }
    measureMarquee();
    onScroll();
    if (!reduce) requestAnimationFrame(loop);
  });
  document.addEventListener("langchange", () => { setTimeout(() => { observeReveals(); if (finePointer && !reduce) magnetic(); }, 50); });
})();
