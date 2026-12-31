/* ==========================================================================
   KINETIC EDITORIAL HYBRID — 3D Curved Filmstrip, Bento, Focus-Drum & Archive (v26)
   ========================================================================== */
(function initPreviewProjects() {
  if (typeof window === "undefined") return;

  const PREVIEW_SYSTEMS = [
    {
      id: "burrower",
      shortName: "Sand Burrower v6.1",
      bgTitle: "Sand Burrower",
      domain: "Mechatronics · Zero Electronics",
      domains: ["robotics", "cad"],
      title: "Mechanical Sand Burrower v6.1",
      summary:
        "Designed and 3D-printed for UCL Mechatronics (COMP0205) with zero motors or batteries. One hand-crank drives mirrored Hoeken linkages so paddles open on power stroke and tuck flush during recovery across 22 simulation runs.",
      metrics: [
        { k: "Sim speed", v: "24.23 mm/s (6.6×)" },
        { k: "Chassis", v: "174 × 80 × 42.8 mm" },
        { k: "Package", v: "25 STLs · ~0.5 kg" }
      ],
      stack: ["Fusion 360", "3×13T Gears", "Hoeken Linkage", "3D Printing", "MuJoCo RFT"],
      src: "../assets/burrower-v6-1-working.webm?v=18",
      poster: "../assets/burrower-v6-1-cad.png",
      repoUrl: "https://github.com/HMAmmaar/burrowing-robot-cad",
      extraUrl: "https://a360.co/4acrTyc",
      extraLabel: "3D Viewer",
      notes: [
        { k: "Problem", v: "Sand resists forward push equally in both directions unless paddles break drag symmetry mechanically." },
        { k: "Iterations (v1 → v6.1)", v: "Matched 3×13T spur gears (m = 2.0 mm) with mirrored Hoeken linkages and a 3 mm acrylic window across 22 sim runs." },
        { k: "Result", v: "Reached 24.23 mm/s simulated speed (6.6× baseline) inside a chassis under 500 g." }
      ]
    },
    {
      id: "spot-fleet",
      shortName: "Spot Litter Fleet",
      bgTitle: "Spot Litter Fleet",
      domain: "Autonomous Fleet · MuJoCo 4.0",
      domains: ["robotics", "simulation"],
      title: "Highams Park Spot Fleet",
      summary:
        "Coordinated five Boston Dynamics Spot robots across a 1:1 MuJoCo 4.0 park twin for UCL AgentVerse 2026. Wired PaliGemma-3B vision inference to a live 15 Hz ZeroMQ dashboard.",
      metrics: [
        { k: "Terrain", v: "630 × 1004 m" },
        { k: "Fleet", v: "5 robots" },
        { k: "Telemetry", v: "15 Hz ZMQ" }
      ],
      stack: ["Python", "MuJoCo 4.0", "Modal GPU", "PaliGemma-3B", "FastAPI", "ZeroMQ"],
      src: "../assets/spot-fleet-mujoco.webm",
      poster: "../assets/spot-fleet-mujoco.png",
      repoUrl: "https://github.com/HMAmmaar/Spot-Litter-Picking-Robot"
    },
    {
      id: "granular",
      shortName: "granular_mujoco",
      bgTitle: "granular_mujoco",
      domain: "Physics Plugin · MuJoCo",
      domains: ["simulation", "robotics"],
      title: "granular_mujoco: 3D RFT Solver",
      summary:
        "Open-source 3D Resistive Force Theory solver for MuJoCo that visualizes subsurface sand drag live. Tested against five published terramechanics benchmarks to tune the v6.1 burrower.",
      metrics: [
        { k: "Validation", v: "5 / 5 passed" },
        { k: "Efficiency", v: "COT 4.05" },
        { k: "Peak torque", v: "0.57 N·m" }
      ],
      stack: ["Python", "MuJoCo", "3D RFT", "KKT Solver", "NumPy", "Pytest"],
      src: "../assets/granular-mujoco-sim.webm",
      repoUrl: "https://github.com/HMAmmaar/mujoco_sand_sim"
    },
    {
      id: "x-drive",
      shortName: "Holonomic X-Drive",
      bgTitle: "X-Drive Robot",
      domain: "Holonomic Hardware · VEX V5",
      domains: ["robotics", "cad"],
      title: "Holonomic X-Drive Robot",
      summary:
        "Built a full-scale VEX V5 chassis with 45° omni wheels for instant strafing and zero-radius turns. Pairs an active intake and dual-flywheel launcher with the fabrication CAD assembly.",
      metrics: [
        { k: "Geometry", v: "45° X-Drive" },
        { k: "Drive", v: "4 omni wheels" },
        { k: "Control", v: "VEX V5 + CAD" }
      ],
      stack: ["VEX V5", "Holonomic Drive", "Python", "CAD / DXF", "Flywheel"],
      src: "../assets/x-drive-robot.webm?v=21",
      repoUrl: "https://github.com/HMAmmaar/Science-Fair-2025"
    },
    {
      id: "f1-cad",
      shortName: "Onshape F1 CAD",
      bgTitle: "F1 Chassis CAD",
      domain: "Surface CAD · Onshape Assembly",
      domains: ["cad"],
      title: "Onshape F1 Chassis CAD",
      summary:
        "Modeled an aerodynamic Formula 1 assembly in Onshape across four sub-assemblies. Multi-element front and rear wings, sculpted sidepods, cockpit halo, and wheel hubs exported at 615k triangles.",
      metrics: [
        { k: "Mesh", v: "615k triangles" },
        { k: "Platform", v: "Onshape 3D" },
        { k: "Aero", v: "4 assemblies" }
      ],
      stack: ["Onshape CAD", "Surface Modeling", "STL Assembly", "Aero Packaging"],
      src: "../assets/f1-car-cad.webm?v=22",
      poster: "../assets/f1-car-cad.png",
      repoUrl: "https://github.com/HMAmmaar/CAD-projects"
    },
    {
      id: "karting",
      shortName: "Karting Line Solver",
      bgTitle: "Karting Solver",
      domain: "Optimal Control · WIP",
      domains: ["simulation", "software"],
      title: "Karting Track Line Solver (WIP)",
      summary:
        "Minimum-lap-time trajectory optimizer for the BIZ EcoVolt GT at TeamSport Docklands using CasADi and IPOPT across a 3.5 m mezzanine overpass. Paired with a 3D WebGL driver POV map.",
      metrics: [
        { k: "Solver", v: "CasADi · IPOPT" },
        { k: "Warm lap", v: "42.18 s" },
        { k: "Nodes", v: "416 · 3D" }
      ],
      stack: ["Python", "CasADi", "IPOPT", "WebGL", "NumPy", "Node.js"],
      src: "../assets/karting-line-solver.webm",
      repoUrl: "https://github.com/HMAmmaar/karting-track-line-solver"
    },
    {
      id: "relic-rush",
      shortName: "Relic Rush (C11)",
      bgTitle: "Relic Rush",
      domain: "Systems Software · C11",
      domains: ["software"],
      title: "Relic Rush (C11)",
      summary:
        "Real-time C11 ncurses dungeon game running BFS, Dijkstra, and trap-weighted A* bots head-to-head under fog of war.",
      metrics: [
        { k: "Language", v: "C11 · ncurses" },
        { k: "Bots", v: "BFS / Dijkstra / A*" },
        { k: "Mode", v: "Fog of war" }
      ],
      stack: ["C11", "ncurses", "Make", "Graph Search"],
      src: "../assets/relic-rush-gameplay.webm",
      repoUrl: "https://github.com/HMAmmaar/Relic-Rush-Assesment-5"
    },
    {
      id: "f1-sim",
      shortName: "Python F1 Sim",
      bgTitle: "F1 Simulator",
      domain: "Motorsport Simulation · Pygame",
      domains: ["simulation", "software"],
      title: "Python F1 Simulator",
      summary:
        "120 Hz Pygame racer featuring custom liveries, pixel boundary collisions, live gap telemetry, minimap, and an AI opponent.",
      metrics: [
        { k: "Loop", v: "120 Hz Pygame" },
        { k: "Opponent", v: "AI racer" },
        { k: "HUD", v: "Live minimap" }
      ],
      stack: ["Python", "Pygame", "2D Physics", "AI Waypoints"],
      src: "../assets/f1-simulator-gameplay.webm",
      repoUrl: "https://github.com/HMAmmaar/Python-F1-Car-Simulator-"
    }
  ];

  const EXPERIENCE_ITEMS = [
    {
      num: "01",
      year: "2026 – 2030",
      loc: "London",
      title: "UCL MEng Robotics & AI",
      desc: "Integrated Master of Engineering in UCL Computer Science covering C11 systems, mechatronics fabrication, and MuJoCo simulation.",
      tags: ["COMP0205 Mechatronics", "C11 Systems", "MuJoCo Simulation"]
    },
    {
      num: "02",
      year: "2025",
      loc: "London Underground",
      title: "Transport for London Placement",
      desc: "Shadowed Underground signalling upgrades (CBTC / 4LM with Hitachi) and Bentley MicroStation station CAD clearances on Piccadilly line 2024 Tube Stock.",
      tags: ["CBTC / 4LM Signalling", "Bentley MicroStation", "Station CAD Clearances"]
    },
    {
      num: "03",
      year: "2026",
      loc: "UCL Computer Science",
      title: "UCL Academic Rep & AgentVerse / Build Night",
      desc: "Represent the Robotics & AI cohort on lab tooling. Built the 5-robot Spot fleet at AgentVerse 2026 and shipped BuildScout at UCL Build Night.",
      tags: ["Academic Rep", "AgentVerse 2026", "BuildScout"]
    },
    {
      num: "04",
      year: "2022 – 2026",
      loc: "Eton & Schools",
      title: "UCL Eton Fives Champion & VEX IQ Coaching",
      desc: "Won UCL's first Men's Universities Eton Fives title since 2020. Coached junior VEX IQ teams in drivetrain mechanics and match strategy.",
      tags: ["Universities Champion", "VEX IQ Mentoring", "Drivetrain Mechanics"],
      linkUrl: "https://www.etonfives.com/competition-archive/university-competitions/3950-ucl-are-top-of-the-class",
      linkLabel: "Match Report ↗"
    },
    {
      num: "05",
      year: "2022 – 2026",
      loc: "London",
      title: "Seven Spikes Relief Foundation",
      desc: "Four years of voluntary fundraising service. Rowed to 1st place in the An Noor Charity Boat Race toward £33,760.22 raised.",
      tags: ["1st Place Boat Race", "£33,760.22 Raised", "4 Years Service"]
    }
  ];

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let initialized = false;

  const pad2 = (n) => String(n).padStart(2, "0");

  const init = () => {
    if (initialized) return;
    const cylinder = document.getElementById("reel-cylinder");
    if (!cylinder) return;
    initialized = true;

    let currentDomain = "all";
    let filtered = [...PREVIEW_SYSTEMS];
    let activeIdx = 0;
    let displayPos = 0; // smooth continuous index for drag/lerp
    let viewMode = "reel";
    let drawerIdx = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartPos = 0;
    let dragMoved = false;
    let rafId = null;

    // Elements
    const reelViewport = document.getElementById("reel-viewport");
    const reelBgTitle = document.getElementById("reel-bg-title");
    const reelVernier = document.getElementById("reel-vernier");
    const reelCounter = document.getElementById("reel-counter");
    const reelCat = document.getElementById("reel-cat");
    const reelTitle = document.getElementById("reel-title");
    const reelDesc = document.getElementById("reel-desc");
    const reelMetrics = document.getElementById("reel-metrics");
    const reelInspectBtn = document.getElementById("reel-inspect-btn");
    const reelGithubLink = document.getElementById("reel-github-link");
    const reelPrev = document.getElementById("reel-prev");
    const reelNext = document.getElementById("reel-next");
    const reelModeEl = document.getElementById("reel-mode");
    const bentoModeEl = document.getElementById("bento-mode");
    const bentoGrid = document.getElementById("bento-grid");
    const bentoCountNum = document.getElementById("bento-count-num");
    const bentoBackReel = document.getElementById("bento-back-reel");
    const filterButtons = Array.from(document.querySelectorAll("#gallery-filters .filter-pill"));
    const toggleButtons = Array.from(document.querySelectorAll(".view-toggle .toggle-btn"));

    // Drawer elements
    const drawer = document.getElementById("project-drawer");
    const drawerPanel = drawer?.querySelector(".drawer-panel");
    const drawerIndex = document.getElementById("drawer-index");
    const drawerVideo = document.getElementById("drawer-video");
    const drawerDomain = document.getElementById("drawer-domain");
    const drawerTitle = document.getElementById("drawer-title");
    const drawerSummary = document.getElementById("drawer-summary");
    const drawerMetrics = document.getElementById("drawer-metrics");
    const drawerStack = document.getElementById("drawer-stack");
    const drawerNotes = document.getElementById("drawer-notes");
    const drawerRepo = document.getElementById("drawer-repo-link");
    const drawerExtra = document.getElementById("drawer-extra-link");
    const drawerExtraLabel = document.getElementById("drawer-extra-label");
    const drawerPrev = document.getElementById("drawer-prev");
    const drawerNext = document.getElementById("drawer-next");

    let cardEls = [];
    let vernierBtns = [];

    const getReelDims = () => {
      const vw = reelViewport ? reelViewport.clientWidth : 1200;
      const isMobile = vw < 680;
      const cardW = isMobile ? Math.max(240, Math.min(310, Math.round(vw * 0.72))) : Math.max(330, Math.min(430, Math.round(vw * 0.34)));
      const cardH = Math.round(cardW * 0.625);
      const n = filtered.length;
      const isRing = n >= 5;
      const stepDeg = isRing ? 360 / n : 36;
      const radius = isRing
        ? Math.max(cardW * 0.92, Math.round((cardW + (isMobile ? 28 : 54)) / (2 * Math.tan(Math.PI / n))))
        : Math.round(cardW * (isMobile ? 1.18 : 1.45));
      return { cardW, cardH, stepDeg, radius, isRing, n };
    };

    const wrapIdx = (idx, n) => ((idx % n) + n) % n;

    const shortestDelta = (i, pos, n, isRing) => {
      let d = i - pos;
      if (isRing && n > 1) {
        while (d > n / 2) d -= n;
        while (d < -n / 2) d += n;
      }
      return d;
    };

    const syncVideoPlayback = () => {
      if (viewMode !== "reel") {
        cardEls.forEach((el) => {
          const v = el.querySelector("video");
          if (v && !v.paused) v.pause();
        });
        return;
      }
      const { n, isRing } = getReelDims();
      cardEls.forEach((el, i) => {
        const v = el.querySelector("video");
        if (!v) return;
        const d = Math.abs(shortestDelta(i, activeIdx, n, isRing));
        if (d <= 1.05 && !prefersReducedMotion) {
          if (v.readyState === 0) v.load();
          const p = v.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    };

    const updateReadout = () => {
      const item = filtered[activeIdx];
      if (!item) return;

      if (reelBgTitle) reelBgTitle.textContent = item.bgTitle || item.shortName;
      if (reelCounter) reelCounter.textContent = `${pad2(activeIdx + 1)} / ${pad2(filtered.length)}`;
      if (reelCat) reelCat.textContent = item.domain;
      if (reelTitle) reelTitle.textContent = item.title;
      if (reelDesc) reelDesc.textContent = item.summary;
      if (reelGithubLink) reelGithubLink.href = item.repoUrl;

      if (reelMetrics) {
        reelMetrics.innerHTML = item.metrics
          .map((m) => `<div><dt>${m.k}</dt><dd>${m.v}</dd></div>`)
          .join("");
      }

      if (window.gsap && !prefersReducedMotion) {
        window.gsap.fromTo(
          [reelTitle, reelDesc, reelMetrics],
          { opacity: 0.45, y: 6 },
          { opacity: 1, y: 0, duration: 0.32, ease: "power2.out", overwrite: true }
        );
      }
    };

    const updateVernier = () => {
      const totalTicks = vernierBtns.length;
      if (!totalTicks || !filtered.length) return;
      const n = filtered.length;
      const maxPos = Math.max(1, n - 1);
      const frac = n === 1 ? 0.5 : (wrapIdx(Math.round(displayPos), n) / maxPos);
      // smooth continuous position normalized 0..1
      let smoothFrac = 0.5;
      if (n > 1) {
        let p = displayPos % n;
        if (p < 0) p += n;
        smoothFrac = Math.min(1, Math.max(0, p / maxPos));
      }
      const centerTick = smoothFrac * (totalTicks - 1);

      vernierBtns.forEach((btn, idx) => {
        const dist = Math.abs(idx - centerTick);
        const h = Math.round(9 + 23 * Math.exp(-(dist * dist) / 9));
        btn.style.height = `${h}px`;
        const targetIdx = Number(btn.dataset.projectIdx);
        btn.classList.toggle("is-active", targetIdx === activeIdx && dist < 1.2);
        btn.setAttribute("aria-selected", String(targetIdx === activeIdx && dist < 1.2));
      });
      void frac;
    };

    const applyCylinderTransforms = () => {
      const dims = getReelDims();
      const { cardW, cardH, stepDeg, radius, isRing, n } = dims;
      cylinder.style.setProperty("--reel-card-w", `${cardW}px`);
      cylinder.style.setProperty("--reel-card-h", `${cardH}px`);

      cardEls.forEach((el, i) => {
        const delta = shortestDelta(i, displayPos, n, isRing);
        const angle = delta * stepDeg;
        const absD = Math.abs(delta);
        const zPull = isRing ? -radius : -radius * 0.92;
        const scale = Math.max(0.84, 1 - absD * 0.055);
        const opacity = absD > 2.6 ? 0.12 : Math.max(0.32, 1 - absD * 0.24);
        el.style.transform = `translateZ(${zPull}px) rotateY(${angle}deg) translateZ(${radius}px) scale(${scale})`;
        el.style.opacity = String(opacity.toFixed(3));
        el.style.zIndex = String(Math.round(100 - absD * 10));
        el.classList.toggle("is-active", i === activeIdx);
      });

      updateVernier();
    };

    const tickLoop = () => {
      const dims = getReelDims();
      let target = activeIdx;
      if (dims.isRing && dims.n > 1) {
        const d = shortestDelta(activeIdx, displayPos, dims.n, true);
        target = displayPos + d;
      }
      const diff = target - displayPos;
      if (!isDragging) {
        if (Math.abs(diff) < 0.002) {
          displayPos = wrapIdx(activeIdx, dims.n);
          applyCylinderTransforms();
          rafId = null;
          return;
        }
        displayPos += diff * 0.14;
      }
      applyCylinderTransforms();
      rafId = window.requestAnimationFrame(tickLoop);
    };

    const scheduleTick = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(tickLoop);
    };

    const goToIndex = (nextIdx) => {
      const n = filtered.length;
      if (!n) return;
      const dims = getReelDims();
      activeIdx = dims.isRing ? wrapIdx(nextIdx, n) : Math.max(0, Math.min(n - 1, nextIdx));
      updateReadout();
      syncVideoPlayback();
      scheduleTick();
    };

    const buildVernier = () => {
      if (!reelVernier) return;
      const n = filtered.length;
      const ticks = 29;
      reelVernier.innerHTML = "";
      vernierBtns = [];
      for (let i = 0; i < ticks; i += 1) {
        const projIdx = n === 1 ? 0 : Math.round((i / (ticks - 1)) * (n - 1));
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "vernier-tick";
        btn.dataset.projectIdx = String(projIdx);
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-label", `Jump to ${filtered[projIdx]?.shortName || "project"}`);
        if (n > 1 && i === Math.round((projIdx / (n - 1)) * (ticks - 1))) {
          btn.classList.add("is-major");
        }
        btn.addEventListener("click", () => goToIndex(projIdx));
        reelVernier.appendChild(btn);
        vernierBtns.push(btn);
      }
    };

    const buildReel = () => {
      cylinder.innerHTML = "";
      cardEls = filtered.map((item, i) => {
        const card = document.createElement("div");
        card.className = "reel-card";
        card.dataset.id = item.id;
        card.dataset.index = String(i);
        const posterAttr = item.poster ? ` poster="${item.poster}"` : "";
        card.innerHTML = `
          <div class="reel-card-inner">
            <video src="${item.src}"${posterAttr} muted loop playsinline preload="metadata"></video>
            <div class="reel-card-label">
              <span>${pad2(i + 1)} · ${item.shortName}</span>
              <span>${item.metrics[0].v}</span>
            </div>
          </div>`;
        card.addEventListener("click", () => {
          if (dragMoved) return;
          if (i === activeIdx) {
            openDrawer(i);
          } else {
            goToIndex(i);
          }
        });
        cylinder.appendChild(card);
        return card;
      });
      buildVernier();
      applyCylinderTransforms();
      updateReadout();
      syncVideoPlayback();
    };

    const buildBento = () => {
      if (!bentoGrid) return;
      if (bentoCountNum) bentoCountNum.textContent = pad2(filtered.length);
      bentoGrid.innerHTML = filtered
        .map((item, i) => {
          const posterAttr = item.poster ? ` poster="${item.poster}"` : "";
          return `
            <article class="bento-card" data-bento-idx="${i}">
              <div class="bento-card-media">
                <video src="${item.src}"${posterAttr} muted loop playsinline preload="metadata"></video>
                <span class="bento-card-top">${item.metrics[0].v}</span>
                <div class="bento-card-overlay">
                  <div class="bento-card-bottom">
                    <div>
                      <span class="bento-card-cat">${pad2(i + 1)} · ${item.domain}</span>
                      <h3 class="bento-card-title">${item.title}</h3>
                    </div>
                    <button type="button" class="bento-plus" aria-label="Inspect ${item.title}">+</button>
                  </div>
                </div>
              </div>
            </article>`;
        })
        .join("");

      bentoGrid.querySelectorAll(".bento-card").forEach((card) => {
        const idx = Number(card.dataset.bentoIdx);
        const vid = card.querySelector("video");
        card.addEventListener("click", () => openDrawer(idx));
        card.addEventListener("pointerenter", () => {
          if (vid && !prefersReducedMotion) {
            if (vid.readyState === 0) vid.load();
            const p = vid.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
          }
        });
        card.addEventListener("pointerleave", () => {
          if (vid && !vid.paused) vid.pause();
        });
      });

      if (viewMode === "bento" && !prefersReducedMotion) {
        const vids = Array.from(bentoGrid.querySelectorAll("video")).slice(0, 2);
        vids.forEach((v) => {
          if (v.readyState === 0) v.load();
          const p = v.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        });
      }
    };

    const setViewMode = (mode) => {
      viewMode = mode;
      toggleButtons.forEach((btn) => {
        const isOn = btn.dataset.viewMode === mode;
        btn.classList.toggle("is-active", isOn);
        btn.setAttribute("aria-pressed", String(isOn));
      });
      if (reelModeEl) reelModeEl.hidden = mode !== "reel";
      if (bentoModeEl) bentoModeEl.hidden = mode !== "bento";

      if (mode === "bento") {
        buildBento();
        if (window.gsap && !prefersReducedMotion) {
          window.gsap.fromTo(
            bentoGrid.querySelectorAll(".bento-card"),
            { opacity: 0.35, y: 20 },
            { opacity: 1, y: 0, duration: 0.45, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" }
          );
        }
      } else {
        applyCylinderTransforms();
      }
      syncVideoPlayback();
      window.ScrollTrigger?.refresh?.();
      window.__LENIS__?.resize?.();
    };

    const applyFilter = (domain) => {
      currentDomain = domain;
      filtered = domain === "all" ? [...PREVIEW_SYSTEMS] : PREVIEW_SYSTEMS.filter((p) => p.domains.includes(domain));
      activeIdx = 0;
      displayPos = 0;
      filterButtons.forEach((btn) => {
        const active = btn.dataset.domain === domain;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      buildReel();
      if (viewMode === "bento") buildBento();
      window.ScrollTrigger?.refresh?.();
      window.__LENIS__?.resize?.();
    };

    // Drawer controls (clean opacity + y slide, zero FLIP overshoot)
    const renderDrawer = (idx) => {
      drawerIdx = wrapIdx(idx, filtered.length);
      const item = filtered[drawerIdx];
      if (!item || !drawer) return;
      if (drawerIndex) drawerIndex.textContent = `${pad2(drawerIdx + 1)} / ${pad2(filtered.length)}`;
      if (drawerDomain) drawerDomain.textContent = item.domain;
      if (drawerTitle) drawerTitle.textContent = item.title;
      if (drawerSummary) drawerSummary.textContent = item.summary;
      if (drawerRepo) drawerRepo.href = item.repoUrl;
      if (drawerExtra && drawerExtraLabel) {
        if (item.extraUrl) {
          drawerExtra.hidden = false;
          drawerExtra.href = item.extraUrl;
          drawerExtraLabel.textContent = item.extraLabel || "View";
        } else {
          drawerExtra.hidden = true;
        }
      }
      if (drawerMetrics) {
        drawerMetrics.innerHTML = item.metrics.map((m) => `<div><dt>${m.k}</dt><dd>${m.v}</dd></div>`).join("");
      }
      if (drawerStack) {
        drawerStack.innerHTML = item.stack.map((s) => `<span>${s}</span>`).join("");
      }
      if (drawerNotes) {
        if (item.notes && item.notes.length) {
          drawerNotes.hidden = false;
          drawerNotes.innerHTML = item.notes
            .map((n) => `<div class="drawer-note-item"><strong>${n.k}</strong><p>${n.v}</p></div>`)
            .join("");
        } else {
          drawerNotes.hidden = true;
          drawerNotes.innerHTML = "";
        }
      }
      if (drawerVideo) {
        drawerVideo.pause();
        drawerVideo.src = item.src;
        if (item.poster) drawerVideo.poster = item.poster;
        else drawerVideo.removeAttribute("poster");
        drawerVideo.load();
        const p = drawerVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    };

    const openDrawer = (idx) => {
      if (!drawer) return;
      renderDrawer(idx);
      drawer.hidden = false;
      drawer.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      window.__LENIS__?.stop?.();
      if (window.gsap && !prefersReducedMotion && drawerPanel) {
        window.gsap.fromTo(drawerPanel, { x: 40, opacity: 0.7 }, { x: 0, opacity: 1, duration: 0.34, ease: "power3.out" });
      }
    };

    const closeDrawer = () => {
      if (!drawer || drawer.hidden) return;
      if (drawerVideo) drawerVideo.pause();
      drawer.hidden = true;
      drawer.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      window.__LENIS__?.start?.();
    };

    // Bind Reel controls & drag
    reelPrev?.addEventListener("click", () => goToIndex(activeIdx - 1));
    reelNext?.addEventListener("click", () => goToIndex(activeIdx + 1));
    reelInspectBtn?.addEventListener("click", () => openDrawer(activeIdx));
    bentoBackReel?.addEventListener("click", () => setViewMode("reel"));

    reelViewport?.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); goToIndex(activeIdx + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); goToIndex(activeIdx - 1); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDrawer(activeIdx); }
    });

    reelViewport?.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".reel-nav")) return;
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartPos = displayPos;
      reelViewport.classList.add("is-dragging");
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      const dims = getReelDims();
      const rawPos = dragStartPos - dx / Math.max(160, dims.cardW * 0.65);
      displayPos = dims.isRing ? rawPos : Math.max(-0.35, Math.min(dims.n - 0.65, rawPos));
      const nearest = dims.isRing ? wrapIdx(Math.round(displayPos), dims.n) : Math.max(0, Math.min(dims.n - 1, Math.round(displayPos)));
      if (nearest !== activeIdx) {
        activeIdx = nearest;
        updateReadout();
      }
      applyCylinderTransforms();
    });

    window.addEventListener("pointerup", () => {
      if (!isDragging) return;
      isDragging = false;
      reelViewport?.classList.remove("is-dragging");
      syncVideoPlayback();
      scheduleTick();
      window.setTimeout(() => { dragMoved = false; }, 60);
    });

    filterButtons.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn.dataset.domain || "all")));
    toggleButtons.forEach((btn) => btn.addEventListener("click", () => setViewMode(btn.dataset.viewMode || "reel")));

    drawer?.querySelectorAll("[data-drawer-close]").forEach((el) => el.addEventListener("click", closeDrawer));
    drawerPrev?.addEventListener("click", () => renderDrawer(drawerIdx - 1));
    drawerNext?.addEventListener("click", () => renderDrawer(drawerIdx + 1));
    window.addEventListener("keydown", (e) => {
      if (drawer && !drawer.hidden) {
        if (e.key === "Escape") closeDrawer();
        if (e.key === "ArrowRight") renderDrawer(drawerIdx + 1);
        if (e.key === "ArrowLeft") renderDrawer(drawerIdx - 1);
      }
    });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => applyCylinderTransforms(), 80);
    });

    // TinyWins Numbered Hairline Focus-Drum (Experience)
    const drumItems = Array.from(document.querySelectorAll("#experience-drum .drum-item"));
    const drumMeta = document.getElementById("drum-card-meta");
    const drumTitle = document.getElementById("drum-card-title");
    const drumDesc = document.getElementById("drum-card-desc");
    const drumTags = document.getElementById("drum-card-tags");
    const drumLink = document.getElementById("drum-card-link");
    const drumCard = document.getElementById("drum-focus-card");

    let activeDrum = 0;
    const selectDrum = (idx) => {
      const item = EXPERIENCE_ITEMS[idx];
      if (!item || idx === activeDrum) return;
      activeDrum = idx;
      drumItems.forEach((btn, i) => {
        const on = i === idx;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
      });
      if (drumMeta) drumMeta.textContent = `${item.num} · ${item.year} · ${item.loc}`;
      if (drumTitle) drumTitle.textContent = item.title;
      if (drumDesc) drumDesc.textContent = item.desc;
      if (drumTags) drumTags.innerHTML = item.tags.map((t) => `<span>${t}</span>`).join("");
      if (drumLink) {
        if (item.linkUrl) {
          drumLink.hidden = false;
          drumLink.href = item.linkUrl;
          drumLink.textContent = item.linkLabel || "View ↗";
        } else {
          drumLink.hidden = true;
        }
      }
      if (window.gsap && !prefersReducedMotion && drumCard) {
        window.gsap.fromTo(
          drumCard,
          { opacity: 0.55, y: 8 },
          { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", overwrite: true }
        );
      }
    };

    drumItems.forEach((btn, idx) => {
      btn.addEventListener("click", () => selectDrum(idx));
      btn.addEventListener("pointerenter", () => {
        if (window.matchMedia("(hover: hover)").matches) selectDrum(idx);
      });
      btn.addEventListener("focus", () => selectDrum(idx));
    });

    // Archive Filter (10 repositories)
    const archBtns = Array.from(document.querySelectorAll(".archive-controls .tab-btn[data-filter]"));
    const archRows = Array.from(document.querySelectorAll("#archive-list .archive-row"));
    archBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter || "all";
        archBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        const shown = [];
        archRows.forEach((row) => {
          const match = filter === "all" || row.dataset.category === filter;
          row.classList.toggle("is-hidden", !match);
          if (match) shown.push(row);
        });
        if (window.gsap && !prefersReducedMotion && shown.length) {
          window.gsap.fromTo(
            shown,
            { opacity: 0.35, y: 8 },
            { opacity: 1, y: 0, duration: 0.34, stagger: 0.025, ease: "power3.out", clearProps: "transform,opacity" }
          );
        }
        window.ScrollTrigger?.refresh?.();
        window.__LENIS__?.resize?.();
      });
    });

    // Expose safe debug snapshot
    window.__GALLERY_STATE__ = () => ({
      viewMode,
      domain: currentDomain,
      activeIdx,
      count: filtered.length,
      activeTitle: filtered[activeIdx]?.title || null,
      drawerOpen: drawer ? !drawer.hidden : false,
      activeDrum
    });

    // Initial render
    buildReel();
  };

  window.__INIT_OBSIDIAN_ARCHIVE__ = init;

  const autoStart = () => {
    if (document.getElementById("reel-cylinder")) init();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
})();
