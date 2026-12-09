/* =========================================================
   Content, rendering, filters, language, modal, carousel
   ========================================================= */
(() => {
  const EMBED = id => `https://www-ccv.adobe.io/v1/player/ccv/${id}/embed?api_key=behance1&bgcolor=%23061438`;

  // Videos from Amina's Behance portfolio
  // Optional thumbnail: add  thumb: "file.jpg"  to any video and put the image in the /thumbs folder
  // (a full https:// link also works). No thumb, or the image fails to load -> the video preview shows instead.
  const THUMB_DIR = "thumbs/";
  const VIDEOS = [
    // newest reels (from "My Portfolio Video Editor" on Behance) — shown first
    { id: "4TXvg6CNh-n", f: "vert", cat: "food", dur: "0:10", en: "Sauce brand ad", ar: "إعلان صوص" },
    { id: "FrJZZkVE6eT", f: "vert", cat: "food", dur: "0:07", en: "Food truck promo", ar: "برومو فود تراك" },
    { id: "76WMB6TbZJj", f: "vert", cat: "fashion", dur: "0:31", en: "Perfume ad", ar: "إعلان عطر" },
    { id: "Ngttp4bhbyp", f: "vert", cat: "fashion", dur: "0:19", en: "Outfit styling reel", ar: "ريل تنسيق ملابس" },
    { id: "2ij44LPN_7v", f: "vert", cat: "fashion", dur: "0:29", en: "Fashion try-on", ar: "تجربة أزياء" },
    { id: "KPxU9Bie5T7", f: "vert", cat: "fashion", dur: "0:24", en: "Online fashion store reel", ar: "ريل متجر أزياء أونلاين" },
    { id: "TudMcNvy2IQ", f: "vert", cat: "fashion", dur: "0:15", en: "Beauty app ad", ar: "إعلان تطبيق تجميل" },
    { id: "QnRU2gRT_8H", f: "vert", cat: "fashion", dur: "0:09", en: "Skincare ad", ar: "إعلان عناية بالبشرة" },
    { id: "Mq7YqyMbMUq", f: "vert", cat: "entertainment", dur: "0:12", en: "Funny reel", ar: "ريل كوميدي" },
    { id: "NoEacDsZGkb", f: "vert", cat: "entertainment", dur: "0:20", en: "Comedy skit", ar: "اسكتش كوميدي" },
    { id: "5VUDjjDDDAP", f: "vert", ratio: "3/4", cat: "news", dur: "0:36", en: "News explainer", ar: "فيديو إخباري" },
    { id: "56i-SZZyJrw", f: "vert", cat: "motion", dur: "0:35", en: "Heritage motion graphic", ar: "موشن جرافيك تراثي" },
    // earlier work
    { id: "HKPRTAKoGTX", f: "vert", cat: "realestate", dur: "0:26", en: "Beach resort teaser", ar: "تيزر منتجع شاطئي" },
    { id: "R_pozJIL-pD", f: "vert", cat: "motion", dur: "0:35", en: "Location map animation", ar: "أنيميشن خريطة الموقع" },
    { id: "Rsan-hFY75K", f: "vert", cat: "motion", dur: "0:54", en: "Character animation", ar: "أنيميشن شخصية" },
    { id: "---PhiHhAnP", f: "vert", cat: "realestate", dur: "0:40", en: "Dubai project showcase", ar: "عرض مشروع في دبي" },
    { id: "It5XIUEMvys", f: "vert", cat: "food", dur: "0:24", en: "Sizzling food ad", ar: "إعلان طعام" },
    { id: "7GzijLEoqC9", f: "vert", cat: "food", dur: "0:20", en: "Burger close-ups", ar: "لقطات برجر قريبة" },
    { id: "W8y7UT9-s-F", f: "vert", cat: "realestate", dur: "1:01", en: "Resort aerial reel", ar: "ريل جوي لمنتجع" },
    { id: "BiZL_nWMPWC", f: "vert", cat: "realestate", dur: "0:46", en: "Pool-side living", ar: "حياة بجوار المسبح" },
    { id: "85GWAWrQm_W", f: "vert", cat: "realestate", dur: "0:37", en: "Animated master plan", ar: "ماستر بلان متحرك" },
    { id: "JcYqzVIkP3L", f: "vert", cat: "realestate", dur: "0:30", en: "On-site walkthrough", ar: "جولة في الموقع" }
  ];
  const FEATURED = { id: "LWhZSPPBrBi", f: "land", ratio: "16/9", cat: "all", en: "Featured edit", ar: "مونتاج مميز" };

  const TOOLS_SOFT = [["Pr", "Premiere Pro", "#9999FF"], ["Ae", "After Effects", "#9999FF"], ["Au", "Audition", "#00E4BB"], ["Ps", "Photoshop", "#31A8FF"], ["Cc", "CapCut", "#FFFFFF"], ["Dv", "DaVinci Resolve", "#FF8A3D"]];
  const TOOLS_AI = [["Hf", "Higgsfield AI", "#C8F55A"], ["Gp", "ChatGPT", "#19C37D"], ["Cl", "Claude", "#D97757"]];
  const EXP = [["2016", "Aura"], ["2018", "Cue Media"], ["2021", "Golden Town"], ["2022", "Bubblegum"], ["2025", "Artrevo"]];
  const CATS = ["all", "medical", "automotive", "realestate", "food", "fashion", "entertainment", "news", "motion"];

  const $ = s => document.querySelector(s);
  let lang = "en";
  try { lang = localStorage.getItem("amina-lang") || "en"; } catch (e) {}
  let activeCat = "all";
  const t = () => window.I18N[lang];

  /* ---------- render ---------- */
  const playSvg = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  function cardHTML(v) {
    return `<article class="card card--${v.f}"${v.ratio ? ` style="aspect-ratio:${v.ratio}"` : ""} data-id="${v.id}" data-cat="${v.cat}" data-cursor="play" tabindex="0">
      ${v.thumb
        ? `<img class="card__thumb" src="${/^https?:/.test(v.thumb) ? v.thumb : THUMB_DIR + v.thumb}" alt="" loading="lazy" decoding="async">`
        : `<iframe tabindex="-1" data-src="${EMBED(v.id)}" title="${v.en}" aria-hidden="true"></iframe>`}
      <div class="card__shade"></div>
      <span class="card__dur">${v.dur}</span>
      <span class="play-btn">${playSvg}</span>
      <div class="card__info"><div class="card__cat" data-cat-label></div><div class="card__title" data-title></div></div>
    </article>`;
  }
  $("#gridReels").innerHTML = VIDEOS.map(cardHTML).join("");

  // load each card player only when it gets close to the screen (much faster first load)
  const lazyIO = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const f = e.target.querySelector("iframe[data-src]");
    if (f) { f.src = f.dataset.src; f.removeAttribute("data-src"); }
    lazyIO.unobserve(e.target);
  }), { rootMargin: "300px 0px" }) : null;
  const watch = c => { if (!c.querySelector("iframe[data-src]")) return; lazyIO ? lazyIO.observe(c) : (c.querySelector("iframe").src = c.querySelector("iframe").dataset.src); };
  document.querySelectorAll(".card").forEach(watch);

  // thumbnail missing or broken -> fall back to the live video preview
  document.querySelectorAll(".card__thumb").forEach(img => {
    const fallback = () => {
      const c = img.closest(".card");
      img.insertAdjacentHTML("afterend", `<iframe tabindex="-1" data-src="${EMBED(c.dataset.id)}" title="" aria-hidden="true"></iframe>`);
      img.remove();
      watch(c);
    };
    if (img.complete && !img.naturalWidth) fallback(); else img.addEventListener("error", fallback, { once: true });
  });

  const toolHTML = ([ab, nm, c]) => `<div class="tool reveal" style="--c:${c}"><i>${ab}</i>${nm}</div>`;
  $("#toolsSoft").innerHTML = TOOLS_SOFT.map(toolHTML).join("");
  $("#toolsAi").innerHTML = TOOLS_AI.map(toolHTML).join("");

  const renderServices = () => ($("#services").innerHTML = t().services.map(x => `<span class="service reveal">${x}</span>`).join(""));
  $("#timelineSteps").innerHTML = EXP.map(([y, n]) => `<div class="step"><i></i><span class="yr">${y}</span><h4>${n}</h4><p data-exp></p></div>`).join("");

  /* ---------- language ---------- */
  function applyLang() {
    const d = t();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.dataset.i18n;
      if (d[k] !== undefined) el.innerHTML = d[k];
    });
    $("#langToggle").textContent = d.langBtn;
    // cards
    document.querySelectorAll(".card").forEach(c => {
      const v = VIDEOS.find(x => x.id === c.dataset.id);
      c.querySelector("[data-title]").textContent = v[lang];
      c.querySelector("[data-cat-label]").textContent = d.cats[v.cat];
    });
    // filters
    $("#filters").innerHTML = CATS.map(c => {
      const n = c === "all" ? VIDEOS.length : VIDEOS.filter(v => v.cat === c).length;
      return `<button class="filter ${c === activeCat ? "active" : ""}" data-filter="${c}">${d.cats[c]}<small>${n}</small></button>`;
    }).join("");
    // services
    renderServices();
    // experience
    document.querySelectorAll("[data-exp]").forEach((p, i) => (p.textContent = d.exp[i]));
    // marquee
    const words = d.marquee.map(w => `<span>${w}</span>`);
    const one = words.map(w => w + "<i></i>").join("");
    $("#marqueeTrack").innerHTML = one.repeat(6);
    document.title = lang === "ar" ? "أمينة عبدالعزيز — محررة فيديو أولى وموشن ديزاينر" : "Amina Abdelaziz — Sr. Video Editor & Motion Designer";
    try { localStorage.setItem("amina-lang", lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang } }));
  }
  $("#langToggle").addEventListener("click", () => {
    lang = lang === "en" ? "ar" : "en";
    document.body.classList.add("lang-switching");
    applyLang();
    setTimeout(() => document.body.classList.remove("lang-switching"), 600);
  });

  /* ---------- filters ---------- */
  $("#filters").addEventListener("click", e => {
    const b = e.target.closest("[data-filter]");
    if (!b) return;
    activeCat = b.dataset.filter;
    document.querySelectorAll(".filter").forEach(x => x.classList.toggle("active", x === b));
    const cards = [...document.querySelectorAll(".card")];
    // FLIP: record first positions
    const first = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
    cards.forEach(c => c.classList.toggle("hide", activeCat !== "all" && c.dataset.cat !== activeCat));
    const visible = cards.filter(c => !c.classList.contains("hide"));
    visible.forEach((c, i) => {
      if (c.classList.contains("card--pre")) return;      // not revealed yet → entrance animation handles it
      c.getAnimations().forEach(a => a.cancel());
      const f = first.get(c), l = c.getBoundingClientRect();
      const wasHidden = f.width === 0;
      const anim = wasHidden
        ? [{ opacity: 0, transform: "scale(.85) translateY(30px)" }, { opacity: 1, transform: "none" }]
        : [{ transform: `translate(${f.left - l.left}px, ${f.top - l.top}px)` }, { transform: "none" }];
      if (!wasHidden && Math.abs(f.left - l.left) < 1 && Math.abs(f.top - l.top) < 1) return;
      c.animate(anim, { duration: 650, delay: wasHidden ? i * 50 : 0, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    });
    $("#empty").classList.toggle("show", visible.length === 0);
  });

  /* ---------- modal ---------- */
  const modal = $("#modal"), frame = $("#modalFrame"), box = $("#modalBox");
  function openVideo(v) {
    const ratio = v.ratio || (v.f === "vert" ? "9/16" : "16/9");
    const [rw, rh] = ratio.split("/").map(Number);
    box.classList.toggle("is-vert", rw < rh);
    frame.style.aspectRatio = ratio;
    box.style.width = rw < rh ? `min(${Math.round(747 * rw / rh)}px, 88vw, calc(78vh * ${rw} / ${rh}))` : "";
    frame.innerHTML = `<iframe src="${EMBED(v.id)}&autoplay=true" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${v.en}"></iframe>`;
    $("#modalTitle").textContent = v[lang];
    $("#modalCat").textContent = v.cat === "all" ? "" : t().cats[v.cat];
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeVideo() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    setTimeout(() => (frame.innerHTML = ""), 500);
  }
  document.addEventListener("click", e => {
    const card = e.target.closest(".card");
    if (card) openVideo(VIDEOS.find(v => v.id === card.dataset.id));
    if (e.target.closest("#showreel")) openVideo(FEATURED);
    if (e.target.closest("[data-close]")) closeVideo();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeVideo();
    if (e.key === "Enter" && document.activeElement.classList.contains("card")) document.activeElement.click();
  });

  /* ---------- mobile menu ---------- */
  const nav = $("#nav");
  $("#burger").addEventListener("click", () => nav.classList.toggle("menu-open"));
  document.querySelectorAll(".nav__links a").forEach(a => a.addEventListener("click", () => nav.classList.remove("menu-open")));

  $("#toTop").addEventListener("click", () => (window.smoothScrollTo ? window.smoothScrollTo(0) : window.scrollTo({ top: 0, behavior: "smooth" })));

  applyLang();
})();
