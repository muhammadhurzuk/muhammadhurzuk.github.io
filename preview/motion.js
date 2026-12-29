/* ==========================================================================
   MOTION ENGINE: Luckywebs 6-Pattern Architecture (Lenis + GSAP + ScrollTrigger)
   Obsidian Documentary Preview — Muhammad Hurzuk Portfolio (v20)
   ========================================================================== */

(function initObsidianMotion() {
  if (typeof window === "undefined") return;

  window.__PREVIEW_DOC__ = {
    theme: "obsidian-documentary",
    version: "v20"
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let booted = false;

  /* ------------------------------------------------------------------------
     Anchor .timeline-track strictly between dot #1 and dot #5 centers
     ------------------------------------------------------------------------ */
  const getOffsetTopWithin = (el, ancestor) => {
    let y = 0;
    let cur = el;
    while (cur && cur !== ancestor) {
      y += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return y;
  };

  const syncTimelineTrack = () => {
    const container = document.getElementById("process-timeline");
    const track = container?.querySelector(".timeline-track");
    const items = container ? Array.from(container.querySelectorAll(".timeline-item")) : [];
    if (!container || !track || items.length < 2) return;

    const firstNode = items[0].querySelector(".timeline-node");
    const lastNode = items[items.length - 1].querySelector(".timeline-node");
    if (!firstNode || !lastNode) return;

    const firstY = getOffsetTopWithin(firstNode, container) + firstNode.offsetHeight * 0.5;
    const lastY = getOffsetTopWithin(lastNode, container) + lastNode.offsetHeight * 0.5;
    const span = Math.max(1, lastY - firstY);

    track.style.top = `${firstY.toFixed(1)}px`;
    track.style.bottom = "auto";
    track.style.height = `${span.toFixed(1)}px`;
  };

  const setStaticFinishedState = () => {
    syncTimelineTrack();
    window.addEventListener("load", syncTimelineTrack);
    document.querySelectorAll(".timeline-item").forEach((item) => item.classList.add("is-active"));
    const fill = document.getElementById("timeline-fill");
    if (fill) fill.style.clipPath = "inset(0% 0% 0% 0%)";
  };

  const boot = () => {
    if (booted || !document.getElementById("main-content")) return;
    booted = true;

    if (prefersReducedMotion) {
      setStaticFinishedState();
      return;
    }

    const gsapLib = window.gsap;
    const ScrollTriggerLib = window.ScrollTrigger;
    const LenisLib = window.Lenis;

    if (!gsapLib || !ScrollTriggerLib) {
      setStaticFinishedState();
      return;
    }

    gsapLib.registerPlugin(ScrollTriggerLib);

    // ----------------------------------------------------------------------
    // Lenis Smooth Scroll synced to GSAP Ticker & ScrollTrigger
    // ----------------------------------------------------------------------
    let lenis = null;
    if (typeof LenisLib === "function") {
      lenis = new LenisLib({
        duration: 1.12,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1.0
      });
      lenis.on("scroll", ScrollTriggerLib.update);
      gsapLib.ticker.add((time) => lenis.raf(time * 1000));
      gsapLib.ticker.lagSmoothing(0);
    }
    window.__LENIS__ = lenis;

    // Smooth internal anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { offset: -20 });
        } else {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    // ----------------------------------------------------------------------
    // Pattern 1: Hero Masked Headline Reveal + Backdrop Zoom on Scroll
    // ----------------------------------------------------------------------
    const heroLines = gsapLib.utils.toArray(".hero-line");
    if (heroLines.length) {
      gsapLib.fromTo(
        heroLines,
        { yPercent: 105 },
        {
          yPercent: 0,
          duration: 0.78,
          stagger: 0.09,
          delay: 0.08,
          ease: "power3.out",
          clearProps: "transform"
        }
      );
    }

    const heroMeta = document.querySelectorAll(".hero-kicker, .hero-lead, .hero-actions, .hero-dossier, .hero-bottom-bar");
    if (heroMeta.length) {
      gsapLib.from(heroMeta, {
        y: 20,
        opacity: 0,
        duration: 0.75,
        stagger: 0.07,
        delay: 0.22,
        ease: "power3.out",
        clearProps: "transform,opacity"
      });
    }

    const heroSection = document.querySelector(".hero");
    const heroBackdrop = document.querySelector(".hero-backdrop");
    if (heroSection && heroBackdrop) {
      gsapLib.fromTo(
        heroBackdrop,
        { scale: 1.08, opacity: 1 },
        {
          scale: 1.0,
          opacity: 0.16,
          ease: "none",
          scrollTrigger: {
            trigger: heroSection,
            start: "top top",
            end: "bottom top",
            scrub: true
          }
        }
      );
    }

    // ----------------------------------------------------------------------
    // Pattern 2: Flagship Expanding Media on Scroll (clip-path + scale)
    // ----------------------------------------------------------------------
    const flagshipStage = document.querySelector(".flagship-expand-stage");
    const flagshipFrame = document.querySelector(".flagship-expand-frame");
    const flagshipImg = document.querySelector(".flagship-expand-img");
    if (flagshipStage && flagshipFrame && flagshipImg) {
      const mmFlagship = gsapLib.matchMedia();

      mmFlagship.add("(min-width: 768px)", () => {
        gsapLib.fromTo(
          flagshipFrame,
          { clipPath: "inset(0% 14% 0% 14% round 10px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 2px)",
            ease: "none",
            scrollTrigger: {
              trigger: flagshipStage,
              start: "top 86%",
              end: "top 22%",
              scrub: 0.85
            }
          }
        );
        gsapLib.fromTo(
          flagshipImg,
          { scale: 1.08 },
          {
            scale: 1.0,
            ease: "none",
            scrollTrigger: {
              trigger: flagshipStage,
              start: "top 86%",
              end: "bottom 30%",
              scrub: 0.85
            }
          }
        );
      });

      mmFlagship.add("(max-width: 767px)", () => {
        gsapLib.fromTo(
          flagshipFrame,
          { clipPath: "inset(0% 4% 0% 4% round 8px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 2px)",
            ease: "none",
            scrollTrigger: {
              trigger: flagshipStage,
              start: "top 92%",
              end: "top 38%",
              scrub: 0.65
            }
          }
        );
      });
    }

    // Smooth GSAP accordion animation for Engineering Notes drawer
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

        if (isExpanded) {
          engNotes.classList.add("is-open");
          if (chevron) gsapLib.set(chevron, { rotation: 180 });
          if (scanline) gsapLib.set(scanline, { scaleX: 1, opacity: 0.78 });
        }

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

            if (!wasOpen) {
              gsapLib.set(blocks, { opacity: 0, y: 14 });
            }

            activeTl = gsapLib.timeline({
              onComplete: () => {
                gsapLib.set(body, { height: "auto", overflow: "visible" });
                gsapLib.set(blocks, { clearProps: "transform,opacity" });
                ScrollTriggerLib.refresh();
                if (lenis) lenis.resize();
                activeTl = null;
              }
            });

            activeTl.to(body, { height: targetHeight, duration: 0.48, ease: "power3.out" }, 0);
            if (chevron) {
              activeTl.to(chevron, { rotation: 180, duration: 0.42, ease: "power3.out" }, 0);
            }
            if (scanline) {
              activeTl.fromTo(
                scanline,
                { scaleX: 0, opacity: 0.9 },
                { scaleX: 1, opacity: 0.78, duration: 0.52, ease: "power3.out" },
                0.04
              );
            }
            if (blocks.length) {
              activeTl.to(
                blocks,
                { opacity: 1, y: 0, duration: 0.38, stagger: 0.065, ease: "power3.out" },
                0.1
              );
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
                { opacity: 0, y: -6, duration: 0.2, stagger: { each: 0.03, from: "end" }, ease: "power2.in" },
                0
              );
            }
            if (scanline) {
              activeTl.to(scanline, { scaleX: 0, opacity: 0, duration: 0.26, ease: "power2.in" }, 0);
            }
            if (chevron) {
              activeTl.to(chevron, { rotation: 0, duration: 0.34, ease: "power2.inOut" }, 0.04);
            }
            activeTl.to(body, { height: 0, duration: 0.36, ease: "power3.inOut" }, 0.06);
          }
        });
      }
    }

    // ----------------------------------------------------------------------
    // Pattern 3: Pinned Horizontal Scroll Gallery + Velocity Skew (>= 1024px)
    // ----------------------------------------------------------------------
    const pinWrap = document.getElementById("systems-pin-wrap");
    const viewport = document.getElementById("systems-gallery-viewport");
    const track = document.getElementById("systems-track");
    const progressFill = document.getElementById("systems-progress-fill");
    const counterEl = document.getElementById("systems-counter");
    const cards = track ? gsapLib.utils.toArray(".system-card", track) : [];

    if (pinWrap && viewport && track && cards.length) {
      const mmGallery = gsapLib.matchMedia();

      mmGallery.add("(min-width: 1024px)", () => {
        const totalCards = cards.length;
        const containerPad = () => {
          const inner = track.parentElement;
          if (!inner) return 0;
          return parseFloat(getComputedStyle(inner).paddingLeft) || 0;
        };
        const getScrollDistance = () => {
          const visibleW = viewport.clientWidth - containerPad() * 2;
          return Math.max(0, track.scrollWidth - visibleW);
        };

        const skewSetters = cards.map((card) =>
          gsapLib.quickTo(card, "skewX", { duration: 0.38, ease: "power3.out" })
        );
        let skewResetTimer = null;

        const tween = gsapLib.to(track, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: pinWrap,
            start: "top top",
            end: () => `+=${Math.round(getScrollDistance() * 1.15 + 120)}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              const rightInset = Math.max(0, Math.min(100, (1 - Math.max(1 / totalCards, p)) * 100));
              if (progressFill) {
                progressFill.style.clipPath = `inset(0% ${rightInset.toFixed(2)}% 0% 0%)`;
              }
              if (counterEl) {
                const idx = Math.min(totalCards, Math.max(1, Math.round(p * (totalCards - 1)) + 1));
                counterEl.textContent = `${String(idx).padStart(2, "0")} / ${String(totalCards).padStart(2, "0")}`;
              }

              const skew = gsapLib.utils.clamp(-5, 5, self.getVelocity() / -360);
              skewSetters.forEach((fn) => fn(skew));
              if (skewResetTimer) clearTimeout(skewResetTimer);
              skewResetTimer = setTimeout(() => {
                skewSetters.forEach((fn) => fn(0));
              }, 110);
            }
          }
        });

        return () => {
          if (skewResetTimer) clearTimeout(skewResetTimer);
          tween.kill();
          gsapLib.set(track, { clearProps: "transform" });
          gsapLib.set(cards, { clearProps: "transform" });
        };
      });
    }

    // Active nav highlight (registered after mmGallery so pinned #systems spacer is measured accurately)
    gsapLib.utils.toArray('.nav-link[href^="#"]').forEach((link) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      ScrollTriggerLib.create({
        trigger: target,
        start: "top 45%",
        end: "bottom 45%",
        toggleClass: { targets: link, className: "is-active" }
      });
    });

    // ----------------------------------------------------------------------
    // Pattern 4: Animated Amber Process Timeline (un-squished clip-path)
    // ----------------------------------------------------------------------
    const timelineEl = document.getElementById("process-timeline");
    const timelineTrack = timelineEl?.querySelector(".timeline-track");
    const timelineFill = document.getElementById("timeline-fill");
    const timelineItems = gsapLib.utils.toArray(".timeline-item");

    if (timelineEl && timelineFill) {
      syncTimelineTrack();
      gsapLib.fromTo(
        timelineFill,
        { clipPath: "inset(0% 0% 100% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: {
            trigger: timelineTrack || timelineEl,
            start: "top 72%",
            end: "bottom 72%",
            scrub: true
          }
        }
      );

      timelineItems.forEach((item) => {
        gsapLib.set(item, { opacity: 0.42, x: 16 });
        ScrollTriggerLib.create({
          trigger: item,
          start: "top 72%",
          end: "bottom top",
          onEnter: () => {
            item.classList.add("is-active");
            gsapLib.to(item, { opacity: 1, x: 0, duration: 0.48, ease: "power3.out", overwrite: "auto" });
          },
          onLeaveBack: () => {
            item.classList.remove("is-active");
            gsapLib.to(item, { opacity: 0.42, x: 16, duration: 0.34, ease: "power2.out", overwrite: "auto" });
          }
        });
      });
    }

    // ----------------------------------------------------------------------
    // Pattern 5: Archive Rows & Stack Stagger + Magnetic Primary CTAs
    // ----------------------------------------------------------------------
    [
      { selector: ".archive-row", y: 18, stagger: 0.04, duration: 0.45 },
      { selector: ".stack-col", y: 20, stagger: 0.06, duration: 0.5 }
    ].forEach(({ selector, y, stagger, duration }) => {
      const els = gsapLib.utils.toArray(selector);
      if (!els.length) return;
      gsapLib.set(els, { opacity: 0, y });
      ScrollTriggerLib.batch(els, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          const vis = batch.filter((el) => !el.classList.contains("is-hidden"));
          if (!vis.length) return;
          gsapLib.to(vis, {
            opacity: 1,
            y: 0,
            duration,
            stagger,
            ease: "power3.out",
            clearProps: "transform,opacity"
          });
        }
      });
    });

    if (finePointer) {
      document.querySelectorAll(".btn-magnetic").forEach((btn) => {
        const moveX = gsapLib.quickTo(btn, "x", { duration: 0.32, ease: "power3.out" });
        const moveY = gsapLib.quickTo(btn, "y", { duration: 0.32, ease: "power3.out" });
        btn.addEventListener("pointermove", (e) => {
          const r = btn.getBoundingClientRect();
          moveX(gsapLib.utils.clamp(-10, 10, (e.clientX - r.left - r.width / 2) * 0.24));
          moveY(gsapLib.utils.clamp(-8, 8, (e.clientY - r.top - r.height / 2) * 0.24));
        });
        btn.addEventListener("pointerleave", () => {
          gsapLib.to(btn, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
        });
      });
    }

    // ----------------------------------------------------------------------
    // Pattern 6: Lazy Off-Screen Video Playback + Resize/Load Sync
    // ----------------------------------------------------------------------
    const lazyVideos = document.querySelectorAll("video[data-lazy-video]");
    if (lazyVideos.length && "IntersectionObserver" in window) {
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
        { rootMargin: "280px 0px", threshold: 0.01 }
      );
      lazyVideos.forEach((vid) => obs.observe(vid));
    }

    ScrollTriggerLib.addEventListener("refresh", syncTimelineTrack);
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncTimelineTrack();
        ScrollTriggerLib.refresh();
      }, 160);
    });

    window.addEventListener("load", () => {
      syncTimelineTrack();
      ScrollTriggerLib.refresh();
    });

    // Post-unlock measurement passes (window.load may already have fired before decryption)
    requestAnimationFrame(() => {
      syncTimelineTrack();
      ScrollTriggerLib.refresh();
      if (lenis) lenis.resize();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        syncTimelineTrack();
        ScrollTriggerLib.refresh();
        if (lenis) lenis.resize();
      });
    }
    setTimeout(() => {
      syncTimelineTrack();
      ScrollTriggerLib.refresh();
      if (lenis) lenis.resize();
    }, 260);
  };

  window.__INIT_OBSIDIAN_MOTION__ = boot;

  const autoStart = () => {
    if (document.getElementById("main-content")) {
      boot();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
})();
