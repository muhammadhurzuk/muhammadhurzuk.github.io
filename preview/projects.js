/* Quiet Hardware Lab — Archive Filter Controller (v25) */
(function initArchiveController() {
  if (typeof window === "undefined") return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let initialized = false;

  const initArchiveFilter = () => {
    if (initialized) return;
    const buttons = Array.from(document.querySelectorAll(".archive-controls .tab-btn[data-filter]"));
    const rows = Array.from(document.querySelectorAll("#archive-list .archive-row"));
    if (!buttons.length || !rows.length) return;
    initialized = true;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter || "all";
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));

        const shown = [];
        rows.forEach((row) => {
          const matches = filter === "all" || row.dataset.category === filter;
          row.classList.toggle("is-hidden", !matches);
          if (matches) shown.push(row);
        });

        if (window.gsap && !prefersReducedMotion && shown.length) {
          window.gsap.fromTo(
            shown,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.035,
              ease: "power3.out",
              clearProps: "transform,opacity"
            }
          );
        }

        window.ScrollTrigger?.refresh?.();
        window.__LENIS__?.resize?.();
      });
    });
  };

  window.__INIT_OBSIDIAN_ARCHIVE__ = initArchiveFilter;

  const autoStart = () => {
    if (document.getElementById("archive-list")) {
      initArchiveFilter();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
})();
