/* Quiet Hardware Lab — Hero-Only Preview Motion Controller (v24) */
(function initPreviewHero() {
  if (typeof window === "undefined") return;

  window.__PREVIEW_DOC__ = {
    theme: "quiet-hardware-lab",
    version: "v24-hero-only"
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let booted = false;

  const boot = () => {
    if (booted || !document.getElementById("hero-headline")) return;
    booted = true;

    requestAnimationFrame(() => {
      document.documentElement.classList.add("is-ready");
    });

    const video = document.getElementById("hero-video");
    if (video) {
      if (prefersReducedMotion) {
        video.pause();
      } else {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    }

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
  };

  window.__INIT_OBSIDIAN_MOTION__ = boot;

  const autoStart = () => {
    if (document.getElementById("hero-headline")) {
      boot();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
})();
