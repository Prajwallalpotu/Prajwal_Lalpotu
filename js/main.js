/* =========================================================
   PRAJWAL LALPOTU — "The Long Run"
   Hand-written interactions. GSAP + ScrollTrigger + Lenis
   are optional enhancements: everything degrades to a
   readable static page if they fail to load.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;

  window.__booted = true;
  if (hasGSAP) { gsap.registerPlugin(ST); ST.config({ ignoreMobileResize: true }); }
  else document.body.classList.add("no-gsap");

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  /* ---------------- shared scroll state ---------------- */
  const S = { y: window.scrollY, lastY: window.scrollY, v: 0, max: 1 };
  const measureMax = () => { S.max = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
  measureMax();

  /* ---------------- Lenis smooth scroll ---------------- */
  let lenis = null;
  if (!reduced && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on("scroll", ST.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    lenis.stop();
  }

  const scrollToTarget = (target) => {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    scrollToTarget(el);
  });

  /* ---------------- toast ---------------- */
  const toastEl = $("[data-toast]");
  let toastT;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("is-on"), 2400);
  };

  /* =========================================================
     LOADER — race countdown
     ========================================================= */
  const loader = $(".loader");
  const loaderBar = $(".loader-bar i");
  const countEl = $("[data-count]");

  function runLoader() {
    return new Promise((resolve) => {
      if (reduced) { loader.remove(); resolve(); return; }
      const words = ["On your marks", "Get set", "GO!"];
      let i = 0;
      const assetsReady = Promise.race([
        Promise.all([
          document.fonts ? document.fonts.ready : Promise.resolve(),
          new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true }))),
        ]),
        new Promise((r) => setTimeout(r, 3500)),
      ]);
      const step = () => {
        countEl.textContent = words[i];
        loaderBar.style.width = ((i + 1) / words.length) * 100 + "%";
        if (hasGSAP) gsap.fromTo(countEl, { yPercent: 60, opacity: 0, scale: 0.9 }, { yPercent: 0, opacity: 1, scale: 1, duration: 0.45, ease: "expo.out" });
        i++;
      };
      step();
      const tick = setInterval(async () => {
        if (i < words.length - 1) { step(); return; }
        clearInterval(tick);
        await assetsReady;
        step();
        setTimeout(() => {
          loader.classList.add("is-done");
          if (hasGSAP) {
            gsap.to(loader, { yPercent: -100, duration: 0.9, ease: "expo.inOut", onComplete: () => loader.remove() });
          } else {
            loader.style.transition = "transform .8s cubic-bezier(.7,0,.2,1)";
            loader.style.transform = "translateY(-100%)";
            setTimeout(() => loader.remove(), 900);
          }
          setTimeout(resolve, 350);
        }, 420);
      }, 640);
    });
  }

  /* =========================================================
     CURSOR
     ========================================================= */
  const cursor = $(".cursor");
  const cDot = $(".cursor-dot");
  const cRing = $(".cursor-ring");
  const cLabel = $(".cursor-label");
  const M = { x: -100, y: -100, rx: -100, ry: -100, active: false };

  if (finePointer) {
    document.body.classList.add("has-cursor");
    const show = () => {
      if (!M.active) { M.active = true; M.rx = M.x; M.ry = M.y; }
      cursor.classList.remove("is-hidden");
    };
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      M.x = e.clientX; M.y = e.clientY;
      // the dot follows the pointer directly (not via rAF) so it never lags or vanishes
      cDot.style.transform = `translate3d(${M.x}px, ${M.y}px, 0)`;
      show();
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => cursor.classList.add("is-hidden"));
    document.documentElement.addEventListener("mouseenter", show);
    addEventListener("blur", () => cursor.classList.add("is-hidden"));
    addEventListener("pointerdown", () => cursor.classList.add("is-down"));
    addEventListener("pointerup", () => cursor.classList.remove("is-down"));
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor]");
      if (t) { cLabel.textContent = t.dataset.cursor; cursor.classList.add("is-label"); }
      else cursor.classList.remove("is-label");
      cursor.classList.toggle("on-signal", !!e.target.closest(".finish"));
    }, { passive: true });
  }
  function updateCursor() {
    if (!finePointer || !M.active) return;
    if (Math.abs(M.x - M.rx) + Math.abs(M.y - M.ry) < 0.15) return;
    M.rx = lerp(M.rx, M.x, 0.24);
    M.ry = lerp(M.ry, M.y, 0.24);
    cRing.style.transform = `translate3d(${M.rx}px, ${M.ry}px, 0)`;
  }

  /* =========================================================
     HUD + ROUTE — distance is mapped so each checkpoint
     section lands exactly on its kilometre marker.
     ========================================================= */
  const hud = $(".hud");
  const hudDist = $('[data-hud="dist"]');
  const hudPace = $('[data-hud="pace"]');
  const hudHr = $('[data-hud="hr"]');
  const hudTime = $('[data-hud="time"]');
  const heart = $(".heart");
  const routeFill = $(".route-fill");
  const routeRunner = $(".route-runner");
  const routeLinks = $$(".route a");
  const kmSections = $$("[data-km]");
  let anchors = [];
  const startTime = performance.now();
  let hr = 72;
  let finished = false;
  let lastProg = -1, lastActive = -1, routeH = 0, lastBeat = 0, lastDist = "";

  function computeAnchors() {
    measureMax();
    const line = $(".route-line");
    routeH = line ? line.offsetHeight : 0;
    lastProg = -1;
    anchors = kmSections.map((sec) => {
      // a pinned section is wrapped in a pin-spacer; measure that instead
      const box = sec.parentElement && sec.parentElement.classList.contains("pin-spacer") ? sec.parentElement : sec;
      const top = box.getBoundingClientRect().top + window.scrollY;
      return { y: Math.min(Math.max(0, top), S.max), km: +sec.dataset.km };
    });
    anchors[anchors.length - 1] = { y: S.max, km: 23 };
    anchors[0] = { y: 0, km: 0 };
  }

  function kmAt(y) {
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1];
      if (y <= b.y) {
        const t = b.y === a.y ? 1 : (y - a.y) / (b.y - a.y);
        return lerp(a.km, b.km, clamp(t, 0, 1));
      }
    }
    return 23;
  }

  function fmtTime(s) {
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  let lastHudT = 0;
  function updateHud(now) {
    if (!anchors.length) return;
    const km = kmAt(S.y);
    const progress = km / 23;
    const dTxt = km.toFixed(2).padStart(5, "0");
    if (dTxt !== lastDist) { lastDist = dTxt; hudDist.textContent = dTxt; }
    const elapsed = (now - startTime) / 1000;

    // heart rate: base + distance fatigue + scroll speed
    const target = 72 + km * 2.2 + Math.min(95, Math.abs(S.v) * 0.9);
    hr = lerp(hr, clamp(target, 60, 196), 0.04);

    if (now - lastHudT > 120) {
      lastHudT = now;
      hudTime.textContent = fmtTime(elapsed);
      if (km > 0.05) {
        const pace = Math.min(5999, elapsed / km);
        hudPace.textContent = `${Math.floor(pace / 60)}'${String(Math.floor(pace % 60)).padStart(2, "0")}"`;
      } else hudPace.textContent = `–'––"`;
      hudHr.textContent = String(Math.round(hr)).padStart(3, "0");
      if (Math.abs(hr - lastBeat) > 4) { lastBeat = hr; heart.style.setProperty("--beat", (60 / hr).toFixed(2) + "s"); }
    }

    if (Math.abs(progress - lastProg) > 0.0004) {
      lastProg = progress;
      routeFill.style.transform = `scaleY(${progress.toFixed(4)})`;
      routeRunner.style.transform = `translate3d(0, ${(progress * routeH).toFixed(1)}px, 0)`;
    }

    let active = 0;
    for (let i = 0; i < anchors.length; i++) if (S.y >= anchors[i].y - innerHeight * 0.4) active = i;
    if (S.y >= S.max - 4) active = anchors.length - 1;
    if (active !== lastActive) {
      lastActive = active;
      routeLinks.forEach((l, i) => l.classList.toggle("is-active", i === active));
    }

    if (!finished && km >= 22.98) {
      finished = true;
      hud.classList.add("is-finished");
    } else if (finished && km < 22.9 && !tapeBroken) {
      finished = false;
      hud.classList.remove("is-finished");
    }
  }

  /* =========================================================
     HERO PARTICLES — the name is built from ~thousands of
     pixels that dodge the cursor and scatter as you run off.
     ========================================================= */
  const hero = $(".hero");
  const canvas = $(".hero-canvas");
  const nameEl = $("[data-particles]");
  const P = { list: [], ctx: null, w: 0, h: 0, top: 0, dpr: 1, mx: -9999, my: -9999, introAt: 0, visible: true, size: 3, burst: null, sleep: false, poke: true, lastSy: -1 };

  function buildParticles() {
    if (!canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const hr0 = hero.getBoundingClientRect();
    const nr = nameEl.getBoundingClientRect();
    P.dpr = Math.min(1.5, devicePixelRatio || 1);
    P.top = hero.offsetTop;
    P.sleep = false; P.poke = true;
    P.w = hr0.width; P.h = hr0.height;
    canvas.width = P.w * P.dpr; canvas.height = P.h * P.dpr;
    ctx.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
    P.ctx = ctx;

    const ox = nr.left - hr0.left, oy = nr.top - hr0.top;
    const W = Math.ceil(nr.width), H = Math.ceil(nr.height);
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true });
    const text = nameEl.textContent.trim();

    o.font = `800 200px "Bricolage Grotesque", sans-serif`;
    let m = o.measureText(text);
    const capH = m.actualBoundingBoxAscent || 140;
    const fs = 200 * (H * 0.92) / capH;
    o.font = `800 ${fs}px "Bricolage Grotesque", sans-serif`;
    m = o.measureText(text);
    const tw = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width);
    const sx = W / tw;
    o.setTransform(sx, 0, 0, 1, 0, 0);
    o.fillStyle = "#fff";
    o.textBaseline = "alphabetic";
    o.fillText(text, (m.actualBoundingBoxLeft || 0), (H + m.actualBoundingBoxAscent) / 2);

    const data = o.getImageData(0, 0, W, H).data;
    const gap = Math.max(W < 500 ? 2 : 3, Math.round(W / 185));
    P.size = Math.max(1.6, gap * 0.8);
    const old = P.list;
    P.list = [];
    let k = 0;
    for (let y = 0; y < H; y += gap) {
      for (let x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 140) {
          const prev = old[k++];
          const a = Math.random() * Math.PI * 2;
          P.list.push({
            tx: ox + x, ty: oy + y,
            x: prev ? prev.x : rand(0, P.w), y: prev ? prev.y : rand(0, P.h),
            vx: 0, vy: 0,
            dx: Math.cos(a), dy: Math.sin(a) - 0.8, dd: rand(0.4, 1.6),
            delay: (x / W) * 0.7 + rand(0, 0.25),
            hot: Math.random() < 0.07,
          });
        }
      }
    }
    hero.classList.add("has-particles");
  }

  if (canvas) {
    // no getBoundingClientRect here: hero sits at the top of the document
    hero.addEventListener("pointermove", (e) => {
      P.mx = e.clientX; P.my = e.clientY + window.scrollY - P.top; P.poke = true;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { P.mx = P.my = -9999; P.poke = true; });
    hero.addEventListener("click", (e) => {
      if (e.target.closest("a,button,figure")) return;
      P.burst = { x: e.clientX, y: e.clientY + window.scrollY - P.top, t: 1 }; P.poke = true;
    });
    new IntersectionObserver(([en]) => { P.visible = en.isIntersecting; }).observe(hero);
  }

  function drawParticles(now) {
    if (!P.ctx || !P.visible) return;
    // sleep when everything has settled: no redraw cost while idle
    if (P.sleep && !P.poke && !P.burst && S.y === P.lastSy) return;
    const ctx = P.ctx;
    const started = P.introAt > 0;
    const t = started ? (now - P.introAt) / 1000 : 0;
    let energy = 0;
    const sp = clamp(S.y / (P.h * 0.9), 0, 1.2);
    const scatter = sp * sp * Math.max(P.w, 900) * 0.55;
    const R = Math.max(70, P.w * 0.07), R2 = R * R;
    const burst = P.burst;

    ctx.clearRect(0, 0, P.w, P.h);
    const s = P.size;
    const hot = [];
    ctx.fillStyle = "#f1ece3";
    for (let i = 0; i < P.list.length; i++) {
      const p = P.list[i];
      if (started && t > p.delay) {
        const tx = p.tx + p.dx * scatter * p.dd;
        const ty = p.ty + p.dy * scatter * p.dd;
        p.vx += (tx - p.x) * 0.075;
        p.vy += (ty - p.y) * 0.075;
      } else if (!started) {
        p.vx += Math.sin(now * 0.001 + i) * 0.05;
        p.vy += Math.cos(now * 0.0012 + i) * 0.05;
      }
      const ddx = p.x - P.mx, ddy = p.y - P.my;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 < R2) {
        const d = Math.sqrt(d2) || 1;
        const f = (1 - d / R) * 7;
        p.vx += (ddx / d) * f; p.vy += (ddy / d) * f;
      }
      if (burst) {
        const bx = p.x - burst.x, by = p.y - burst.y;
        const bd = Math.sqrt(bx * bx + by * by) || 1;
        const f = (burst.t * 60) / (1 + bd * 0.02);
        p.vx += (bx / bd) * f; p.vy += (by / bd) * f;
      }
      p.vx *= 0.8; p.vy *= 0.8;
      p.x += p.vx; p.y += p.vy;
      energy += Math.abs(p.vx) + Math.abs(p.vy);
      if (p.hot) hot.push(p);
      else ctx.fillRect(p.x, p.y, s, s);
    }
    ctx.fillStyle = "#ff4b1f";
    for (const p of hot) ctx.fillRect(p.x, p.y, s, s);
    if (burst) { burst.t *= 0.6; if (burst.t < 0.02) P.burst = null; }
    P.sleep = started && t > 1.6 && energy / Math.max(1, P.list.length) < 0.015;
    P.poke = false;
    P.lastSy = S.y;
  }

  /* =========================================================
     TEXT SPLITTING + SCROLL REVEALS
     ========================================================= */
  function splitWords(root, wrap) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(" "));
            else frag.appendChild(wrap(part));
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(root);
  }

  // IntersectionObserver reveals: they react to where things really are on
  // screen, so late-loading images can never leave content stuck invisible.
  const revealIO = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add("in"); revealIO.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 })
    : null;
  const reveal = (el) => (revealIO ? revealIO.observe(el) : el.classList.add("in"));

  function countUp(el) {
    const to = parseFloat(el.dataset.countTo);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const loc = el.hasAttribute("data-locale");
    const fmt = (v) => (loc ? Math.round(v).toLocaleString("en-IN") : v.toFixed(dec)).replace(".", '<i class="dec">.</i>');
    if (reduced) { el.innerHTML = fmt(to); return; }
    const dur = to > 100 ? 2000 : 1400, t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.innerHTML = fmt(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function setupReveals() {
    $$("[data-split]").forEach((el) => {
      let i = 0;
      splitWords(el, (w) => {
        const o = document.createElement("span"); o.className = "sl";
        const s = document.createElement("span"); s.textContent = w; s.style.setProperty("--i", i++);
        o.appendChild(s); return o;
      });
      reveal(el);
    });
    $$("[data-reveal]").forEach(reveal);
    $$(".pile, .cr-card").forEach(reveal);

    // scrubbed paragraph — words light up as you read
    $$("[data-scrub]").forEach((el) => {
      splitWords(el, (w) => { const s = document.createElement("span"); s.className = "w"; s.textContent = w; return s; });
      if (!hasGSAP || reduced) { $$(".w", el).forEach((w) => (w.style.opacity = 1)); return; }
      gsap.to($$(".w", el), {
        opacity: 1, ease: "none", stagger: 0.1,
        scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 55%", scrub: 0.5 },
      });
    });

    $$("[data-count-to]").forEach((el) => onceVisible(el, () => countUp(el), 0.6));
  }

  /* =========================================================
     HERO INTRO
     ========================================================= */
  function prepHeroIntro() {
    if (!hasGSAP || reduced) return;
    gsap.set([".hero-top p", ".hero-lede", ".scroll-cue"], { y: 30, opacity: 0 });
    gsap.set(".hero-sticker", { scale: 0, rotate: -90 });
    gsap.set(".hero-name-sub", { yPercent: 60, opacity: 0 });
    gsap.set(".hud", { yPercent: -120 });
    gsap.set(".route", { opacity: 0, x: 20 });
  }
  function playHeroIntro() {
    P.introAt = performance.now();
    if (!hasGSAP || reduced) return;
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.to(".hud", { yPercent: 0, duration: 1.2 }, 0.1)
      .to(".hero-top p", { y: 0, opacity: 1, duration: 1, stagger: 0.08 }, 0.3)
      .to(".hero-name-sub", { yPercent: 0, opacity: 1, duration: 1.3 }, 0.7)
      .to(".hero-lede", { y: 0, opacity: 1, duration: 1.1 }, 0.9)
      .to(".hero-sticker", { scale: 1, rotate: 0, duration: 1.4, ease: "elastic.out(1, 0.6)" }, 1.0)
      .to(".scroll-cue", { y: 0, opacity: 1, duration: 1 }, 1.2)
      .to(".route", { opacity: 1, x: 0, duration: 1 }, 1.2);
  }

  /* =========================================================
     TILT
     ========================================================= */
  function setupTilt() {
    if (!finePointer || reduced) return;
    $$("[data-tilt]").forEach((el) => {
      let raf = 0;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.style.transition = "transform .15s ease-out";
          el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) scale(1.02)`;
        });
      });
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(raf);
        el.style.transition = "transform .9s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "";
      });
    });
  }

  /* =========================================================
     POLAROIDS — drag & throw
     ========================================================= */
  function setupPile() {
    const pile = $("[data-pile]");
    if (!pile) return;
    const cards = $$(".polaroid", pile);
    let z = 10;
    const state = new Map();

    const apply = (el, s) => {
      el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.r}deg) scale(${s.sc})`;
    };

    cards.forEach((el) => {
      const r0 = parseFloat(getComputedStyle(el).getPropertyValue("--r")) || 0;
      const s = { x: 0, y: 0, r: r0, sc: 1, vx: 0, vy: 0, drag: false, px: 0, py: 0, lt: 0, raf: 0 };
      state.set(el, s);
      apply(el, s);

      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        cancelAnimationFrame(s.raf);
        s.drag = true; s.px = e.clientX; s.py = e.clientY; s.lt = performance.now();
        s.vx = s.vy = 0; s.sc = 1.06;
        el.style.zIndex = ++z;
        el.classList.add("is-drag");
        el.style.transition = "none";
        apply(el, s);
      });
      el.addEventListener("pointermove", (e) => {
        if (!s.drag) return;
        const now = performance.now();
        const dx = e.clientX - s.px, dy = e.clientY - s.py;
        const dt = Math.max(1, now - s.lt);
        s.x += dx; s.y += dy;
        s.vx = lerp(s.vx, (dx / dt) * 16, 0.5);
        s.vy = lerp(s.vy, (dy / dt) * 16, 0.5);
        s.r = clamp(s.r + dx * 0.08, -25, 25);
        s.px = e.clientX; s.py = e.clientY; s.lt = now;
        apply(el, s);
      });
      const end = () => {
        if (!s.drag) return;
        s.drag = false; s.sc = 1;
        el.classList.remove("is-drag");
        // measure once, then track the offset ourselves (no layout reads per frame)
        const pr = pile.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        const bx = s.x, by = s.y;
        const glide = () => {
          s.vx *= 0.92; s.vy *= 0.92;
          s.x += s.vx; s.y += s.vy;
          const l = er.left + (s.x - bx), tp = er.top + (s.y - by);
          if (l < pr.left - er.width * 0.3) { s.x += 4; s.vx = Math.abs(s.vx) * 0.5; }
          if (l + er.width > pr.right + er.width * 0.3) { s.x -= 4; s.vx = -Math.abs(s.vx) * 0.5; }
          if (tp < pr.top - er.height * 0.4) { s.y += 4; s.vy = Math.abs(s.vy) * 0.5; }
          if (tp + er.height > pr.bottom + er.height * 0.2) { s.y -= 4; s.vy = -Math.abs(s.vy) * 0.5; }
          apply(el, s);
          if (Math.abs(s.vx) + Math.abs(s.vy) > 0.2) s.raf = requestAnimationFrame(glide);
        };
        s.raf = requestAnimationFrame(glide);
      };
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
    });
  }

  /* =========================================================
     CHAT DEMO — enterprise assistant replay
     ========================================================= */
  function setupChat() {
    const body = $("[data-chat-body]");
    const tag = $("[data-chat-tag]");
    if (!body) return;
    const convos = [
      {
        tag: "RAG · Azure AI Search · grounded answer",
        steps: [
          { who: "user", text: "How many casual leaves do I have left this year?" },
          { who: "bot", text: "You have <b>4 casual leaves</b> left for 2026. Want me to apply one for this Friday?", cite: "Source · Leave Policy · HR knowledge base", chips: ["Apply for Friday", "Show policy"] },
          { who: "user", text: "Yes, Friday please." },
          { who: "bot", text: "Done — leave request raised and sent to your manager for approval. ✅" },
        ],
      },
      {
        tag: "Proactive nudge · Microsoft Graph · scheduled",
        steps: [
          { who: "bot", nudge: true, text: "👋 Welcome to Persistent! Your first training, <b>Information Security Basics</b>, is due Thursday.", cite: "Proactive nudge · new-joiner workflow", chips: ["Start now", "Remind me tomorrow"] },
          { who: "user", text: "Remind me tomorrow." },
          { who: "bot", text: "Sure — I'll ping you tomorrow at 10:00. 🗓️" },
        ],
      },
      {
        tag: "Function calling · Semantic Kernel · IT support",
        steps: [
          { who: "user", text: "My VPN keeps disconnecting every few minutes." },
          { who: "bot", text: "Let's fix that. Try <b>Settings → Network → Refresh connection</b>. Still dropping? I can raise an IT ticket with your device details.", chips: ["Raise IT ticket"] },
          { who: "user", text: "Raise a ticket." },
          { who: "bot", text: "Ticket <b>#IT-48213</b> created and assigned to the network team. You'll get updates right here.", cite: "Function call · create_it_ticket()" },
        ],
      },
    ];
    let visible = false, running = false;
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !running) loop();
    }, { threshold: 0.25 }).observe(body);

    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const whenVisible = async () => { while (!visible) await wait(300); };

    const add = (html, cls) => {
      const d = document.createElement("div");
      d.className = "msg " + cls;
      d.innerHTML = html;
      body.appendChild(d);
      while (body.children.length > 6) body.firstElementChild.remove();
      return d;
    };

    async function loop() {
      running = true;
      let c = 0;
      while (true) {
        const convo = convos[c % convos.length];
        tag.textContent = convo.tag;
        for (const st of convo.steps) {
          await whenVisible();
          if (st.who === "user") {
            await wait(reduced ? 200 : 900);
            add(st.text, "msg--user");
          } else {
            await wait(400);
            const t = add('<span class="typing"><i></i><i></i><i></i></span>', "msg--bot");
            t.style.padding = "0";
            await wait(reduced ? 200 : 1200);
            t.remove();
            let html = st.text;
            if (st.cite) html += `<div class="cite">↳ ${st.cite}</div>`;
            if (st.chips) html += `<div class="chips">${st.chips.map((x) => `<span>${x}</span>`).join("")}</div>`;
            add(html, "msg--bot" + (st.nudge ? " msg--nudge" : ""));
          }
        }
        await wait(2600);
        $$(".msg", body).forEach((m) => { m.style.transition = "opacity .5s, transform .5s"; m.style.opacity = 0; m.style.transform = "translateY(-12px)"; });
        await wait(550);
        body.innerHTML = "";
        c++;
      }
    }
  }

  /* =========================================================
     MARQUEE — speeds up with your scroll velocity
     ========================================================= */
  const marquees = $$("[data-marquee]").map((row) => {
    row.innerHTML += row.innerHTML; // duplicate for seamless loop
    return { row, dir: +row.dataset.marquee, x: 0, w: 0 };
  });
  const measureMarquees = () => marquees.forEach((m) => (m.w = m.row.scrollWidth / 2));
  let marqueeOn = false;
  const mqEl = $(".marquee");
  if (mqEl) new IntersectionObserver(([en]) => (marqueeOn = en.isIntersecting)).observe(mqEl);
  function updateMarquees(dt) {
    if (!marqueeOn) return;
    for (const m of marquees) {
      if (!m.w) continue;
      const boost = 1 + Math.min(8, Math.abs(S.v) * 0.12);
      m.x -= m.dir * 0.05 * dt * boost * (S.v < -0.5 ? -1 : 1);
      if (m.x <= -m.w) m.x += m.w;
      if (m.x > 0) m.x -= m.w;
      m.row.style.transform = `translate3d(${m.x}px,0,0)`;
    }
  }

  /* =========================================================
     PROJECTS — pinned horizontal run
     ========================================================= */
  function setupHorizontal() {
    if (!hasGSAP) return;
    const section = $(".hs");
    const track = $(".hs-track");
    const bar = $(".hs-progress i");
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px)", () => {
      const dist = () => track.scrollWidth - innerWidth;
      const tween = gsap.to(track, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: section, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.8,
          invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (self) => (bar.style.transform = `scaleX(${self.progress.toFixed(4)})`),
        },
      });
      $$(".proj", track).forEach((p) => {
        gsap.from(p.querySelector(".proj-visual"), {
          scale: 0.85, rotate: 3, opacity: 0.3, ease: "none",
          scrollTrigger: { trigger: p, containerAnimation: tween, start: "left 100%", end: "left 35%", scrub: true },
        });
      });
      return () => {};
    });
  }

  function setupProjectToys() {
    // Hishob: live register + role tabs
    const amt = $("[data-ticker]");
    const roles = $$(".ph-roles span");
    let ri = 0, val = 12480;
    // Routine rings + timer
    const rings = $$(".ring");
    const timeEl = $("[data-routine-time]");
    let secs = 25 * 60;
    const setRings = () => rings.forEach((r) => {
      const len = 2 * Math.PI * r.r.baseVal.value;
      const p = rand(0.25, 0.95);
      r.style.transition = "stroke-dasharray 1.4s cubic-bezier(.22,1,.36,1)";
      r.style.strokeDasharray = `${len * p} ${len}`;
    });
    setRings();
    setInterval(() => {
      if (document.hidden) return;
      val += Math.round(rand(-300, 900) / 10) * 10;
      if (amt) amt.textContent = val.toLocaleString("en-IN");
    }, 2200);
    setInterval(() => {
      if (document.hidden) return;
      roles.forEach((r) => r.classList.remove("on"));
      ri = (ri + 1) % roles.length; roles[ri] && roles[ri].classList.add("on");
      setRings();
    }, 2600);
    setInterval(() => {
      secs = secs <= 0 ? 25 * 60 : secs - 1;
      if (timeEl) timeEl.textContent = fmtTime(secs);
    }, 1000);
  }

  /* =========================================================
     MEDALS — they hang on ribbons and swing when you brush them
     ========================================================= */
  const medals = $$(".medal-card").map((el) => ({ el, a: 0, v: 0 }));
  let medalsOn = false;
  function setupMedals() {
    const wrap = $("[data-medals]");
    if (!wrap) return;
    new IntersectionObserver(([en]) => {
      medalsOn = en.isIntersecting;
      if (medalsOn && !wrap.dataset.kicked) {
        wrap.dataset.kicked = 1;
        medals.forEach((m, i) => setTimeout(() => (m.v += (i % 2 ? -1 : 1) * rand(2, 3.5)), 300 + i * 120));
      }
    }, { threshold: 0.2 }).observe(wrap);
    wrap.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".medal-card");
      const m = card && medals.find((x) => x.el === card);
      if (m) m.v += clamp(e.movementX, -40, 40) * 0.045;
    }, { passive: true });
    wrap.addEventListener("click", (e) => {
      const card = e.target.closest(".medal-card");
      const m = medals.find((x) => x.el === card);
      if (m) m.v += rand(-5, 5);
    });
  }
  function updateMedals() {
    if (!medalsOn || reduced) return;
    for (const m of medals) {
      if (Math.abs(m.a) < 0.02 && Math.abs(m.v) < 0.02) { if (m.a !== 0) { m.a = 0; m.v = 0; m.el.style.transform = ""; } continue; }
      m.v += -m.a * 0.025;
      m.v *= 0.965;
      m.a = clamp(m.a + m.v, -32, 32);
      m.el.style.transform = `rotate(${m.a.toFixed(2)}deg)`;
    }
  }

  /* =========================================================
     COPYRIGHT STAMP
     ========================================================= */
  function setupStamp() { /* handled in CSS when .cr-card gets .in */ }

  /* =========================================================
     OFF THE CLOCK — weeks, 100 X's, excuses, Devils Circuit, paint
     ========================================================= */
  function onceVisible(el, fn, threshold = 0.35) {
    if (!el) return;
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { io.disconnect(); fn(); }
    }, { threshold });
    io.observe(el);
  }

  function setupLife() {
    // 12 weeks → 23K
    const weeks = $$(".weeks li");
    onceVisible($(".weeks"), () => weeks.forEach((w, i) => setTimeout(() => w.classList.add("on"), i * 110)));

    // 100 days, crossed off
    const grid = $("[data-xgrid]");
    if (grid) {
      grid.innerHTML = "<i></i>".repeat(100);
      const xs = $$("i", grid);
      onceVisible(grid, () => {
        xs.forEach((x, i) => setTimeout(() => x.classList.add("on"), reduced ? 0 : i * 18));
        setTimeout(() => $(".excuses").classList.add("on"), reduced ? 0 : 900);
      });
    }

    // Devils Circuit slideshow
    const stack = $("[data-cycle]");
    if (stack) {
      const imgs = $$("img", stack);
      let i = 0, timer = null;
      const next = () => { imgs[i].classList.remove("is-on"); i = (i + 1) % imgs.length; imgs[i].classList.add("is-on"); };
      new IntersectionObserver(([en]) => {
        clearInterval(timer);
        if (en.isIntersecting && !reduced) timer = setInterval(next, 2600);
      }).observe(stack);
      stack.parentElement.addEventListener("click", next);
    }

    setupPaint();
  }

  function setupPaint() {
    const cv = $("[data-paint]");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    let color = "#ff4b1f", drawing = false, last = null, lastW = 0, w0 = 0;

    const size = () => {
      const r = cv.getBoundingClientRect();
      if (Math.round(r.width) === w0) return;
      w0 = Math.round(r.width);
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      // a little signature squiggle so it's never empty
      ctx.strokeStyle = "rgba(12,11,10,.12)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const y = r.height * 0.78;
      ctx.moveTo(r.width * 0.12, y);
      for (let x = 0; x <= 1; x += 0.02) ctx.lineTo(r.width * (0.12 + x * 0.76), y + Math.sin(x * 14) * 10 * (1 - x));
      ctx.stroke();
      ctx.font = "500 22px Caveat, cursive";
      ctx.fillStyle = "rgba(12,11,10,.3)";
      ctx.fillText("draw anywhere ✎", r.width * 0.12, y - 24);
    };
    size();
    addEventListener("resize", size);

    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
    cv.addEventListener("pointerdown", (e) => {
      drawing = true; last = pos(e); lastW = 10; cv.setPointerCapture(e.pointerId);
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(last.x, last.y, 4, 0, Math.PI * 2); ctx.fill();
    });
    cv.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = pos(e);
      const d = Math.hypot(p.x - last.x, p.y - last.y);
      const speed = d / Math.max(1, p.t - last.t);
      const w = clamp(14 - speed * 5, 3, 14);
      lastW = lerp(lastW, w, 0.35);
      ctx.strokeStyle = color; ctx.lineWidth = lastW;
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    });
    const stop = () => { drawing = false; };
    cv.addEventListener("pointerup", stop);
    cv.addEventListener("pointercancel", stop);

    $$(".swatch").forEach((b) => b.addEventListener("click", () => {
      $$(".swatch").forEach((x) => x.classList.remove("on"));
      b.classList.add("on"); color = b.dataset.color;
    }));
    $("[data-clear]").addEventListener("click", () => { w0 = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); size(); });
  }

  /* =========================================================
     CONFETTI
     ========================================================= */
  const cc = $(".confetti");
  const cctx = cc.getContext("2d");
  let bits = [], confettiRaf = 0;
  function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 160) {
    if (reduced) n = 30;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cc.width = innerWidth * dpr; cc.height = innerHeight * dpr;
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#ff4b1f", "#d9ff43", "#f1ece3", "#7aa7ff", "#0c0b0a", "#ffb020"];
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0), sp = rand(6, 18);
      bits.push({ x, y, vx: Math.cos(a) * sp * rand(0.4, 1.2), vy: Math.sin(a) * sp, r: rand(0, 6), vr: rand(-0.3, 0.3), w: rand(6, 12), h: rand(8, 16), c: colors[(Math.random() * colors.length) | 0] });
    }
    if (!confettiRaf) confettiRaf = requestAnimationFrame(confettiLoop);
  }
  function confettiLoop() {
    cctx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter((b) => b.y < innerHeight + 40);
    for (const b of bits) {
      b.vy += 0.32; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      cctx.save(); cctx.translate(b.x, b.y); cctx.rotate(b.r);
      cctx.fillStyle = b.c; cctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2)));
      cctx.restore();
    }
    confettiRaf = bits.length ? requestAnimationFrame(confettiLoop) : 0;
    if (!bits.length) cctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  /* =========================================================
     FINISH — break the tape, copy the email
     ========================================================= */
  let tapeBroken = false;
  function breakTape() {
    const tape = $("[data-tape]");
    if (!tape) return;
    const r = tape.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height / 2, 220);
    if (tapeBroken) return;
    tapeBroken = true;
    tape.classList.add("is-broken");
    finished = true;
    hud.classList.add("is-finished");
    toast("🏁 Finished! Thanks for running the whole 23 km.");
  }
  function setupFinish() {
    const tape = $("[data-tape]");
    tape && tape.addEventListener("click", breakTape);
    const email = $("[data-copy]");
    const tip = $("[data-copy-tip]");
    email && email.addEventListener("click", async () => {
      const v = email.dataset.copy;
      try {
        await navigator.clipboard.writeText(v);
        tip.textContent = "copied ✓ — talk soon";
        toast("Email copied to clipboard");
        const r = email.getBoundingClientRect();
        confetti(r.left + 80, r.top, 60);
      } catch {
        location.href = "mailto:" + v;
      }
      setTimeout(() => (tip.textContent = "click to copy"), 2600);
    });
    const yr = $("[data-year]");
    if (yr) yr.textContent = new Date().getFullYear();
  }

  /* =========================================================
     EASTER EGG — type "run" anywhere
     ========================================================= */
  function sprint() {
    const d = document.createElement("div");
    d.textContent = "🏃";
    d.setAttribute("aria-hidden", "true");
    Object.assign(d.style, { position: "fixed", bottom: "16px", left: "-80px", fontSize: "64px", zIndex: 280, transform: "scaleX(-1)", pointerEvents: "none" });
    document.body.appendChild(d);
    const start = performance.now();
    const go = (t) => {
      const p = (t - start) / 2200;
      d.style.left = -80 + p * (innerWidth + 160) + "px";
      d.style.bottom = 16 + Math.abs(Math.sin(p * 30)) * 18 + "px";
      if (p < 1) requestAnimationFrame(go); else d.remove();
    };
    requestAnimationFrame(go);
    toast("You found the secret sprint. Keep going! 🏃");
  }

  /* =========================================================
     COMMAND PALETTE (⌘K / Ctrl+K / "/")
     ========================================================= */
  function setupPalette() {
    const pal = $("[data-palette]");
    const input = $(".palette-input", pal);
    const list = $(".palette-list", pal);
    const open = (url) => window.open(url, "_blank", "noopener");
    const cmds = [
      { ico: "00", label: "Start line", hint: "Section", run: () => scrollToTarget("#start") },
      { ico: "03", label: "Warm‑up — about me", hint: "Section", run: () => scrollToTarget("#about") },
      { ico: "07", label: "Day job — Persistent Systems", hint: "Section", run: () => scrollToTarget("#work") },
      { ico: "11", label: "Builds — projects", hint: "Section", run: () => scrollToTarget("#projects") },
      { ico: "15", label: "Podium — hackathons", hint: "Section", run: () => scrollToTarget("#podium") },
      { ico: "18", label: "On record — Springer paper & copyright", hint: "Section", run: () => scrollToTarget("#research") },
      { ico: "21", label: "Off the clock — running, painting, videos", hint: "Section", run: () => scrollToTarget("#life") },
      { ico: "23", label: "Finish line — contact", hint: "Section", run: () => scrollToTarget("#finish") },
      { ico: "↓", label: "Download résumé (PDF)", hint: "File", run: () => { const a = document.createElement("a"); a.href = "assets/Prajwal_Lalpotu_Resume.pdf"; a.download = ""; a.click(); } },
      { ico: "@", label: "Copy email address", hint: "Contact", run: () => $("[data-copy]").click() },
      { ico: "✉", label: "Write me an email", hint: "Contact", run: () => (location.href = "mailto:prajwal.lalpotu@gmail.com") },
      { ico: "in", label: "LinkedIn", hint: "Link", run: () => open("https://www.linkedin.com/in/prajwal-lalpotu") },
      { ico: "gh", label: "GitHub", hint: "Link", run: () => open("https://github.com/Prajwallalpotu") },
      { ico: "lc", label: "LeetCode", hint: "Link", run: () => open("https://leetcode.com/u/Prajwallalpotu/") },
      { ico: "▶", label: "YouTube — @prajwal_lalpotu", hint: "Link", run: () => open("https://www.youtube.com/@prajwal_lalpotu") },
      { ico: "ig", label: "Instagram — @prajwal_lalpotu", hint: "Link", run: () => open("https://www.instagram.com/prajwal_lalpotu/") },
      { ico: "🎉", label: "Throw confetti", hint: "Fun", run: () => confetti(innerWidth / 2, innerHeight * 0.7, 240) },
      { ico: "🏁", label: "Break the finish tape", hint: "Fun", run: () => { scrollToTarget("#finish"); setTimeout(breakTape, 1700); } },
      { ico: "🏃", label: "Sprint", hint: "Fun", run: sprint },
    ];
    let items = cmds, idx = 0;

    const render = () => {
      const q = input.value.trim().toLowerCase();
      items = cmds.filter((c) => !q || (c.label + " " + c.hint).toLowerCase().includes(q));
      idx = clamp(idx, 0, Math.max(0, items.length - 1));
      list.innerHTML = items.length
        ? items.map((c, i) => `<li role="option" data-i="${i}" class="${i === idx ? "is-active" : ""}" aria-selected="${i === idx}"><span class="ico mono">${c.ico}</span>${c.label}<span class="hint">${c.hint}</span></li>`).join("")
        : `<li class="palette-empty">No match. Try “resume”.</li>`;
    };
    const show = () => {
      pal.hidden = false; input.value = ""; idx = 0; render();
      lenis && lenis.stop();
      setTimeout(() => input.focus(), 10);
    };
    const hide = () => { pal.hidden = true; lenis && lenis.start(); };
    const exec = (i) => { const c = items[i]; if (!c) return; hide(); setTimeout(c.run, 60); };

    $$("[data-open-palette]").forEach((b) => b.addEventListener("click", show));
    $$("[data-close-palette]").forEach((b) => b.addEventListener("click", hide));
    input.addEventListener("input", () => { idx = 0; render(); });
    list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) exec(+li.dataset.i); });
    list.addEventListener("pointermove", (e) => {
      const li = e.target.closest("li[data-i]");
      if (li && +li.dataset.i !== idx) { idx = +li.dataset.i; render(); }
    });

    let buf = "";
    addEventListener("keydown", (e) => {
      const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.hidden ? show() : hide(); return; }
      if (!pal.hidden) {
        if (e.key === "Escape") hide();
        else if (e.key === "ArrowDown") { e.preventDefault(); idx = (idx + 1) % Math.max(1, items.length); render(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); idx = (idx - 1 + items.length) % Math.max(1, items.length); render(); }
        else if (e.key === "Enter") { e.preventDefault(); exec(idx); }
        return;
      }
      if (typing) return;
      if (e.key === "/") { e.preventDefault(); show(); return; }
      if (e.key.length === 1) {
        buf = (buf + e.key.toLowerCase()).slice(-3);
        if (buf === "run") { buf = ""; sprint(); }
      }
    });
  }

  /* =========================================================
     MAIN LOOP
     ========================================================= */
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(64, now - lastT);
    lastT = now;
    S.y = window.scrollY;
    const dy = S.y - S.lastY;
    S.lastY = S.y;
    S.v = lerp(S.v, dy * (16 / Math.max(1, dt)), 0.2);

    updateCursor();
    updateHud(now);
    drawParticles(now);
    updateMarquees(dt);
    updateMedals();
    requestAnimationFrame(frame);
  }

  /* =========================================================
     BOOT
     ========================================================= */
  async function boot() {
    window.scrollTo(0, 0);
    prepHeroIntro();
    setupReveals();
    setupTilt();
    setupPile();
    setupChat();
    setupHorizontal();
    setupProjectToys();
    setupMedals();
    setupStamp();
    setupLife();
    setupFinish();
    setupPalette();

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => {
      buildParticles();
      measureMarquees();
      if (hasGSAP) ST.refresh();
      computeAnchors();
    });
    if (hasGSAP) ST.addEventListener("refresh", () => { computeAnchors(); measureMarquees(); });
    // any late image (lazy-loaded) re-measures the scroll layout once things settle
    let imgT;
    const relayout = () => { clearTimeout(imgT); imgT = setTimeout(() => (hasGSAP ? ST.refresh() : computeAnchors()), 250); };
    $$("img").forEach((img) => { if (!img.complete) img.addEventListener("load", relayout, { once: true }); });
    if (!hasGSAP) addEventListener("resize", computeAnchors);

    let rt;
    let lastW = innerWidth;
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        // ignore height-only changes (mobile address bar)
        if (Math.abs(innerWidth - lastW) < 2 && P.list.length) { computeAnchors(); return; }
        lastW = innerWidth;
        buildParticles();
        measureMarquees();
        computeAnchors();
      }, 180);
    });

    requestAnimationFrame(frame);
    await runLoader();
    document.body.classList.remove("is-loading");
    lenis && lenis.start();
    playHeroIntro();
    if (hasGSAP) setTimeout(() => ST.refresh(), 400);
  }

  boot();
})();
