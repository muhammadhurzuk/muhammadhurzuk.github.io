/* Quiet Hardware Lab — Full 5-Beat Motion Engine (v25) */
(function initPreviewMotion() {
  if (typeof window === "undefined") return;

  window.__PREVIEW_DOC__ = {
    theme: "quiet-hardware-lab",
    version: "v25-full"
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let booted = false;

  const boot = () => {
    if (booted || !document.getElementById("hero-headline")) return;
    booted = true;

    requestAnimationFrame(() => {
      document.documentElement.classList.add("is-ready");
    });

    // Header scroll backing (transparent over Hero, frosted obsidian below)
    const header = document.querySelector(".site-header");
    const syncHeader = () => {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 72);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });

    // Mobile drawer + secondary Lock Preview button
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
        try {
          window.sessionStorage.removeItem("mh_preview_pass");
        } catch {
          // ignore
        }
        window.location.reload();
      });
    }

    // Hero video
    const heroVideo = document.getElementById("hero-video");
    if (heroVideo) {
      if (prefersReducedMotion) {
        heroVideo.pause();
      } else {
        const p = heroVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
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
        { rootMargin: "260px 0px", threshold: 0.01 }
      );
      lazyVideos.forEach((vid) => obs.observe(vid));
    }

    if (prefersReducedMotion) return;

    const gsapLib = window.gsap;
    const ScrollTriggerLib = window.ScrollTrigger;
    const LenisLib = window.Lenis;
    if (!gsapLib || !ScrollTriggerLib) return;

    gsapLib.registerPlugin(ScrollTriggerLib);

    let lenis = null;
    if (typeof LenisLib === "function") {
      lenis = new LenisLib({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true
      });
      lenis.on("scroll", ScrollTriggerLib.update);
      lenis.on("scroll", syncHeader);
      gsapLib.ticker.add((time) => lenis.raf(time * 1000));
      gsapLib.ticker.lagSmoothing(0);
    }
    window.__LENIS__ = lenis;

    // Smooth internal anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = href === "#top" ? document.body : document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(href === "#top" ? 0 : target, { offset: href === "#top" ? 0 : -16 });
        } else if (href === "#top") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    // Active nav highlight
    gsapLib.utils.toArray('.nav-link[href^="#"]').forEach((link) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      ScrollTriggerLib.create({
        trigger: target,
        start: "top 48%",
        end: "bottom 48%",
        toggleClass: { targets: link, className: "is-active" }
      });
    });

    // Deliberate unidirectional chapter / plate reveals (700ms ease-out)
    const reveals = gsapLib.utils.toArray("[data-plate-reveal]");
    reveals.forEach((el) => {
      gsapLib.fromTo(
        el,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.72,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true
          }
        }
      );
    });

    // Smooth GSAP accordion for Engineering Notes drawer
    const engNotes = document.querySelector(".eng-notes");
    if (engNotes) {
      const summary = engNotes.querySelector(".eng-notes-summary");
      const body = engNotes.querySelector(".eng-notes-body");
      const chevron = engNotes.querySelector(".eng-notes-chevron");
      const scanline = engNotes.querySelector(".eng-notes-scanline");
      const blocks = gsapLib.utils.toArray(".eng-note-block", engNotes);

      if (summary && body) {
        engNotes.classList.add("is-js-animated");
        let activeTl = null;
        let isExpanded = engNotes.open;

        summary.addEventListener("click", (e) => {
          e.preventDefault();
          if (activeTl) {
            activeTl.kill();
            activeTl = null;
          }

          if (!isExpanded) {
            isExpanded = true;
            const wasOpen = engNotes.open;
            const startHeight = wasOpen ? body.offsetHeight : 0;

            engNotes.open = true;
            engNotes.classList.add("is-open");

            gsapLib.set(body, { height: "auto", overflow: "hidden" });
            const targetHeight = body.scrollHeight;
            gsapLib.set(body, { height: startHeight, overflow: "hidden" });

            if (!wasOpen) gsapLib.set(blocks, { opacity: 0, y: 12 });

            activeTl = gsapLib.timeline({
              onComplete: () => {
                gsapLib.set(body, { height: "auto", overflow: "visible" });
                gsapLib.set(blocks, { clearProps: "transform,opacity" });
                ScrollTriggerLib.refresh();
                if (lenis) lenis.resize();
                activeTl = null;
              }
            });

            activeTl.to(body, { height: targetHeight, duration: 0.5, ease: "power3.out" }, 0);
            if (chevron) activeTl.to(chevron, { rotation: 180, duration: 0.45, ease: "power3.out" }, 0);
            if (scanline) {
              activeTl.fromTo(
                scanline,
                { scaleX: 0, opacity: 0.9 },
                { scaleX: 1, opacity: 0.72, duration: 0.55, ease: "power3.out" },
                0.04
              );
            }
            if (blocks.length) {
              activeTl.to(blocks, { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: "power3.out" }, 0.08);
            }
          } else {
            isExpanded = false;
            engNotes.classList.remove("is-open");

            const startHeight = body.offsetHeight;
            gsapLib.set(body, { height: startHeight, overflow: "hidden" });

            activeTl = gsapLib.timeline({
              onComplete: () => {
                engNotes.open = false;
                gsapLib.set(body, { clearProps: "height,overflow" });
                gsapLib.set(blocks, { clearProps: "transform,opacity" });
                if (scanline) gsapLib.set(scanline, { scaleX: 0, opacity: 0 });
                ScrollTriggerLib.refresh();
                if (lenis) lenis.resize();
                activeTl = null;
              }
            });

            if (blocks.length) {
              activeTl.to(
                blocks,
                { opacity: 0, y: -6, duration: 0.22, stagger: { each: 0.03, from: "end" }, ease: "power2.in" },
                0
              );
            }
            if (scanline) activeTl.to(scanline, { scaleX: 0, opacity: 0, duration: 0.28, ease: "power2.in" }, 0);
            if (chevron) activeTl.to(chevron, { rotation: 0, duration: 0.45, ease: "power2.inOut" }, 0.02);
            activeTl.to(body, { height: 0, duration: 0.45, ease: "power3.inOut" }, 0.06);
          }
        });
      }
    }

    // Post-unlock ScrollTrigger measurement
    requestAnimationFrame(() => {
      ScrollTriggerLib.refresh();
      if (lenis) lenis.resize();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        ScrollTriggerLib.refresh();
        if (lenis) lenis.resize();
      });
    }
    setTimeout(() => {
      ScrollTriggerLib.refresh();
      if (lenis) lenis.resize();
    }, 300);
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
