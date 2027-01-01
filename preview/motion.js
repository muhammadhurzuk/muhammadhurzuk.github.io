/* ==========================================================================
   KINETIC EDITORIAL HYBRID — Living Ambient Orb & Flowing Motion Engine (v26)
   ========================================================================== */
(function initPreviewMotion() {
  if (typeof window === "undefined") return;

  window.__PREVIEW_DOC__ = {
    theme: "kinetic-editorial-hybrid",
    version: "v28-webgl-orb-reel"
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let booted = false;

  // Persistent OFF+BRAND-style iridescent living orb (WebGL 3D preferred, 2D canvas fallback)
  const initAmbientOrb = () => {
    const canvas = document.getElementById("ambient-orb-canvas");
    const ring = document.getElementById("ambient-orbit-ring");
    if (!canvas) return null;

    if (!prefersReducedMotion && typeof window.__CREATE_LIVING_ORB__ === "function") {
      const webglOrb = window.__CREATE_LIVING_ORB__({ canvas, ring });
      if (webglOrb) return webglOrb.state;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const state = {
      x: 0.54,
      y: 0.36,
      rScale: 1.06,
      alpha: 0.96,
      mx: 0,
      my: 0,
      tmx: 0,
      tmy: 0,
      t: 0,
      ringRot: 0,
      scrollVel: 0
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    window.addEventListener(
      "pointermove",
      (e) => {
        state.tmx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        state.tmy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      state.mx += (state.tmx - state.mx) * 0.045;
      state.my += (state.tmy - state.my) * 0.045;
      if (!prefersReducedMotion) state.t += 0.008;

      const baseR = Math.min(w, h) * (w < 768 ? 0.38 : 0.33) * state.rScale;
      const cx = w * state.x + state.mx * 26;
      const cy = h * state.y + state.my * 20;

      ctx.save();
      ctx.globalAlpha = state.alpha;

      // Soft ambient outer bloom
      const halo = ctx.createRadialGradient(cx, cy, baseR * 0.4, cx, cy, baseR * 1.48);
      halo.addColorStop(0, "rgba(246, 168, 138, 0.24)");
      halo.addColorStop(0.55, "rgba(138, 200, 242, 0.14)");
      halo.addColorStop(1, "rgba(229, 228, 224, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.48, 0, Math.PI * 2);
      ctx.fill();

      // Clip sphere body
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.clip();

      // Base pearl shell
      const base = ctx.createRadialGradient(
        cx - baseR * 0.28,
        cy - baseR * 0.3,
        baseR * 0.08,
        cx,
        cy,
        baseR * 1.08
      );
      base.addColorStop(0, "#FFF9F2");
      base.addColorStop(0.52, "#F6D9CD");
      base.addColorStop(1, "#D8D2EC");
      ctx.fillStyle = base;
      ctx.fillRect(cx - baseR, cy - baseR, baseR * 2, baseR * 2);

      // Orbiting iridescent internal color lobes
      const lobes = [
        { ang: state.t * 0.9, dist: 0.42, rad: 0.92, col: "rgba(246, 168, 138, 0.72)" }, // peach
        { ang: state.t * 0.7 + 2.1, dist: 0.46, rad: 0.88, col: "rgba(245, 212, 122, 0.68)" }, // amber
        { ang: -state.t * 0.8 + 3.9, dist: 0.48, rad: 0.86, col: "rgba(138, 200, 242, 0.72)" }, // sky
        { ang: state.t * 0.6 + 5.1, dist: 0.44, rad: 0.78, col: "rgba(242, 139, 165, 0.56)" } // coral
      ];
      lobes.forEach((l) => {
        const lx = cx + Math.cos(l.ang) * baseR * l.dist + state.mx * 18;
        const ly = cy + Math.sin(l.ang * 1.1) * baseR * l.dist + state.my * 14;
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, baseR * l.rad);
        g.addColorStop(0, l.col);
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(cx - baseR, cy - baseR, baseR * 2, baseR * 2);
      });

      // Soft 3D specular highlight & rim shading
      const spec = ctx.createRadialGradient(
        cx - baseR * 0.34,
        cy - baseR * 0.36,
        baseR * 0.04,
        cx - baseR * 0.25,
        cy - baseR * 0.28,
        baseR * 0.62
      );
      spec.addColorStop(0, "rgba(255, 255, 255, 0.78)");
      spec.addColorStop(0.55, "rgba(255, 255, 255, 0.12)");
      spec.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = spec;
      ctx.fillRect(cx - baseR, cy - baseR, baseR * 2, baseR * 2);

      const rim = ctx.createRadialGradient(cx, cy, baseR * 0.72, cx, cy, baseR);
      rim.addColorStop(0, "rgba(22, 23, 26, 0)");
      rim.addColorStop(1, "rgba(22, 23, 26, 0.08)");
      ctx.fillStyle = rim;
      ctx.fillRect(cx - baseR, cy - baseR, baseR * 2, baseR * 2);
      ctx.restore();

      if (ring) {
        ring.style.transform = `translate(calc(-50% + ${((state.x - 0.5) * 34 + state.mx * 10).toFixed(1)}vw), calc(-50% + ${((state.y - 0.5) * 26 + state.my * 8).toFixed(1)}vh)) rotate(${(state.ringRot + state.t * 4).toFixed(2)}deg)`;
      }

      if (!prefersReducedMotion) {
        window.requestAnimationFrame(draw);
      }
    };

    window.__AMBIENT_ORB__ = { state, isWebGL: false, draw };
    draw();
    return state;
  };

  // Smooth GSAP Engineering Notes Accordion
  const initEngNotesAccordion = (gsapLib) => {
    document.querySelectorAll("details.eng-notes").forEach((details) => {
      const summary = details.querySelector(".eng-notes-summary");
      const body = details.querySelector(".eng-notes-body");
      const scanline = details.querySelector(".eng-notes-scanline");
      const blocks = Array.from(details.querySelectorAll(".eng-note-block"));
      if (!summary || !body) return;

      let animating = false;
      summary.addEventListener("click", (e) => {
        if (prefersReducedMotion || !gsapLib) return;
        e.preventDefault();
        if (animating) return;
        animating = true;

        if (!details.open) {
          details.open = true;
          const targetH = body.scrollHeight;
          gsapLib.fromTo(
            body,
            { height: 0, opacity: 0 },
            {
              height: targetH,
              opacity: 1,
              duration: 0.44,
              ease: "power3.out",
              onComplete: () => {
                body.style.height = "auto";
                animating = false;
                window.ScrollTrigger?.refresh?.();
                window.__LENIS__?.resize?.();
              }
            }
          );
          if (scanline) {
            gsapLib.fromTo(scanline, { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "power2.out" });
          }
          if (blocks.length) {
            gsapLib.fromTo(
              blocks,
              { opacity: 0, y: 8 },
              { opacity: 1, y: 0, duration: 0.36, stagger: 0.055, delay: 0.08, ease: "power2.out" }
            );
          }
        } else {
          gsapLib.to(body, {
            height: 0,
            opacity: 0,
            duration: 0.28,
            ease: "power2.in",
            onComplete: () => {
              details.open = false;
              body.style.height = "";
              body.style.opacity = "";
              animating = false;
              window.ScrollTrigger?.refresh?.();
              window.__LENIS__?.resize?.();
            }
          });
        }
      });
    });
  };

  const boot = () => {
    if (booted || !document.getElementById("hero-headline")) return;
    booted = true;

    let orbState = initAmbientOrb();
    let orbTimeline = null;
    const bindOrbTimeline = (state) => {
      if (!state || !window.gsap || !window.ScrollTrigger) return;
      if (orbTimeline) orbTimeline.kill();
      orbTimeline = window.gsap
        .timeline({
          scrollTrigger: {
            trigger: "#main-content",
            start: "top top",
            end: "bottom bottom",
            scrub: 0.85,
            onUpdate: (self) => {
              state.scrollVel = self.getVelocity ? self.getVelocity() * 0.002 : 0;
            }
          }
        })
        .to(state, { x: 0.08, y: 0.44, rScale: 1.12, alpha: 0.38, ringRot: 36, ease: "none" })
        .to(state, { x: 0.84, y: 0.38, rScale: 1.02, alpha: 0.94, ringRot: 78, ease: "none" })
        .to(state, { x: 0.16, y: 0.52, rScale: 1.18, alpha: 0.92, ringRot: 122, ease: "none" })
        .to(state, { x: 0.82, y: 0.34, rScale: 1.06, alpha: 0.88, ringRot: 162, ease: "none" })
        .to(state, { x: 0.52, y: 0.58, rScale: 1.36, alpha: 0.86, ringRot: 204, ease: "none" });
    };

    // Upgrade cleanly if orb3d.js ES module finishes right after unlock
    window.addEventListener("preview-orb3d-ready", () => {
      if (prefersReducedMotion || window.__AMBIENT_ORB__?.isWebGL) return;
      const canvas = document.getElementById("ambient-orb-canvas");
      const ring = document.getElementById("ambient-orbit-ring");
      if (!canvas || typeof window.__CREATE_LIVING_ORB__ !== "function") return;
      const webglOrb = window.__CREATE_LIVING_ORB__({ canvas, ring });
      if (webglOrb) {
        orbState = webglOrb.state;
        bindOrbTimeline(orbState);
        window.ScrollTrigger?.refresh?.();
      }
    });

    const header = document.getElementById("site-header");
    const cinemaBand = document.getElementById("gallery");

    // Flip floating pill header to dark glass over the obsidian cinema band
    const syncHeaderTheme = () => {
      if (!header || !cinemaBand) return;
      const rect = cinemaBand.getBoundingClientRect();
      const overCinema = rect.top <= 72 && rect.bottom >= 72;
      header.classList.toggle("is-dark", overCinema);
    };
    syncHeaderTheme();
    window.addEventListener("scroll", syncHeaderTheme, { passive: true });

    // Mobile drawer
    const menuBtn = document.getElementById("nav-menu-btn");
    const mobileMenu = document.getElementById("mobile-menu");
    if (menuBtn && mobileMenu) {
      menuBtn.addEventListener("click", () => {
        const nextOpen = mobileMenu.hidden;
        mobileMenu.hidden = !nextOpen;
        menuBtn.setAttribute("aria-expanded", String(nextOpen));
        menuBtn.textContent = nextOpen ? "Close" : "Menu";
      });
      mobileMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          mobileMenu.hidden = true;
          menuBtn.setAttribute("aria-expanded", "false");
          menuBtn.textContent = "Menu";
        });
      });
    }

    const mobileLock = document.getElementById("preview-lock-btn-mobile");
    if (mobileLock) {
      mobileLock.addEventListener("click", () => {
        try { window.sessionStorage.removeItem("mh_preview_pass"); } catch {}
        window.location.reload();
      });
    }

    // Play hero video cleanly
    const heroVideo = document.getElementById("hero-video");
    if (heroVideo && !prefersReducedMotion) {
      const p = heroVideo.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }

    // Lazy video playback via IntersectionObserver
    const lazyVideos = document.querySelectorAll("video[data-lazy-video]");
    if (!prefersReducedMotion && lazyVideos.length && "IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const vid = entry.target;
            if (entry.isIntersecting) {
              if (vid.readyState === 0) vid.load();
              const p = vid.play();
              if (p && typeof p.catch === "function") p.catch(() => {});
            } else if (!vid.paused) {
              vid.pause();
            }
          });
        },
        { rootMargin: "320px 0px", threshold: 0.01 }
      );
      lazyVideos.forEach((vid) => obs.observe(vid));
    }

    const gsapLib = window.gsap;
    const ScrollTriggerLib = window.ScrollTrigger;
    const LenisLib = window.Lenis;

    initEngNotesAccordion(gsapLib);
    if (prefersReducedMotion || !gsapLib || !ScrollTriggerLib) return;

    gsapLib.registerPlugin(ScrollTriggerLib);

    let lenis = null;
    if (typeof LenisLib === "function") {
      lenis = new LenisLib({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true
      });
      lenis.on("scroll", ScrollTriggerLib.update);
      lenis.on("scroll", syncHeaderTheme);
      gsapLib.ticker.add((time) => lenis.raf(time * 1000));
      gsapLib.ticker.lagSmoothing(0);
    }
    window.__LENIS__ = lenis;

    // Smooth internal anchors
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = href === "#top" ? document.body : document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(href === "#top" ? 0 : target, { offset: href === "#top" ? 0 : -64 });
        else target.scrollIntoView({ behavior: "smooth" });
      });
    });

    // Subtle Hero entrance (starts crisp and readable so nothing ever feels faded)
    gsapLib.fromTo(
      "[data-hero-reveal]",
      { opacity: 0.92, y: 12 },
      { opacity: 1, y: 0, duration: 0.55, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" }
    );

    // Persistent Orb scroll-linked journey across ALL sections
    if (orbState) {
      bindOrbTimeline(orbState);
    }

    // Flowing Hero film depth scale
    const heroFilm = document.getElementById("hero-film-frame");
    if (heroFilm) {
      gsapLib.fromTo(
        heroFilm,
        { scale: 1, y: 0 },
        {
          scale: 0.965,
          y: -18,
          ease: "none",
          scrollTrigger: { trigger: heroFilm, start: "top 60%", end: "bottom top", scrub: 0.6 }
        }
      );
    }

    // Anti-blank-screen flowing reveals (always starts visible >= 0.35 opacity!)
    document.querySelectorAll("[data-flow-reveal]").forEach((el) => {
      gsapLib.fromTo(
        el,
        { opacity: 0.38, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 95%",
            once: true,
            fastScrollEnd: true
          }
        }
      );
    });

    // Active nav highlight
    const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));
    ["gallery", "work", "experience", "archive", "contact"].forEach((id) => {
      const sec = document.getElementById(id);
      if (!sec) return;
      ScrollTriggerLib.create({
        trigger: sec,
        start: "top 45%",
        end: "bottom 45%",
        onToggle: ({ isActive }) => {
          navLinks.forEach((lnk) => {
            if (lnk.getAttribute("href") === `#${id}`) lnk.classList.toggle("is-active", isActive);
          });
        }
      });
    });

    window.setTimeout(() => ScrollTriggerLib.refresh(), 250);
  };

  window.__INIT_OBSIDIAN_MOTION__ = boot;

  const autoStart = () => {
    if (document.getElementById("hero-headline")) boot();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
})();
