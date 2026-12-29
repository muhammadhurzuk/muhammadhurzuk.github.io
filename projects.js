/* ==========================================================================
   PROJECT DATASET, INTERACTIVE VIDEO PROJECT MAP & ARCHIVE FILTER
   Source: github.com/HMAmmaar & local UCL Robotics Projects
   ========================================================================== */

const FEATURED_SYSTEMS = [
  {
    id: "01",
    shortName: "Spot Litter Fleet",
    year: "2026",
    category: "robotics",
    domains: ["robotics", "simulation"],
    channel: "blue",
    pos: { x: 21, y: 22 },
    links: ["02", "05", "04"],
    domain: "Autonomous Fleet · MuJoCo 4.0",
    title: "Highams Park Autonomous Spot Fleet (ECO SWARM)",
    summary:
      "Architected a 1:1 3D MuJoCo 4.0 park simulation for UCL AgentVerse 2026 coordinating five Spot robots to locate, grasp, and sort litter autonomously. Engineered the multi-robot task allocation, vision-language inference pipeline, and live radar dashboard.",
    metrics: [
      { k: "Terrain", v: "630 × 1004 m" },
      { k: "Fleet", v: "5 robots · 15m" },
      { k: "Telemetry", v: "15 Hz ZMQ" }
    ],
    stack: ["Python", "MuJoCo 4.0", "Modal GPU", "PaliGemma-3B", "FastAPI", "ZeroMQ"],
    media: {
      type: "video",
      src: "assets/spot-fleet-mujoco.webm",
      poster: "assets/spot-fleet-mujoco.png",
      alt: "Live MuJoCo 4.0 simulation of five Boston Dynamics Spot robots patrolling Highams Park and grasping litter with a 7-DOF arm"
    },
    repoUrl: "https://github.com/HMAmmaar/Spot-Litter-Picking-Robot"
  },
  {
    id: "02",
    shortName: "granular_mujoco",
    year: "2026",
    category: "robotics",
    domains: ["simulation", "robotics"],
    channel: "yellow",
    pos: { x: 50, y: 22 },
    links: ["01", "03"],
    domain: "Open-Source Physics Plugin · MuJoCo",
    title: "granular_mujoco: 3D Granular & RFT Simulator",
    summary:
      "Built an open-source granular soil physics engine for MuJoCo that lets any robot model simulate and visualize subsurface sand forces in real time. Validated across five published terramechanics benchmarks to guide hardware design iterations.",
    metrics: [
      { k: "Validation", v: "5/5 benchmarks" },
      { k: "Efficiency", v: "COT 4.05" },
      { k: "Peak torque", v: "0.57 N·m" }
    ],
    stack: ["Python", "MuJoCo", "3D RFT", "KKT Solver", "NumPy", "Pytest"],
    media: {
      type: "video",
      src: "assets/granular-mujoco-sim.webm",
      alt: "Live MuJoCo 3D Resistive Force Theory simulation showing real-time telemetry HUD and 3D granular force-vector arrows"
    },
    repoUrl: "https://github.com/HMAmmaar/mujoco_sand_sim"
  },
  {
    id: "06",
    shortName: "F1 Car CAD",
    year: "2026",
    category: "hardware",
    domains: ["cad"],
    channel: "yellow",
    pos: { x: 79, y: 22 },
    links: ["03", "07"],
    domain: "Mechanical CAD · Onshape Assembly",
    title: "F1 Car CAD: Aerodynamic Chassis & Wings",
    summary:
      "Modeled a complete Formula 1 chassis in Onshape with 615K-triangle surface detail across four aerodynamic sub-assemblies. Features multi-element front and rear wings, sculpted sidepods, cockpit halo, and suspension wheel hubs.",
    metrics: [
      { k: "Mesh", v: "615k triangles" },
      { k: "Platform", v: "Onshape 3D" },
      { k: "Aero", v: "4 sub-assemblies" }
    ],
    stack: ["Onshape CAD", "3D Surface Modeling", "STL Assembly", "Aero Packaging"],
    media: {
      type: "video",
      src: "assets/f1-car-cad.webm?v=22",
      poster: "assets/f1-car-cad.png",
      alt: "Cinematic 360-degree 3D CAD turntable of Muhammad Hurzuk's Onshape Formula 1 chassis, wings, sidepods, and cockpit halo"
    },
    repoUrl: "https://github.com/HMAmmaar/CAD-projects"
  },
  {
    id: "05",
    shortName: "X-Drive Robot",
    year: "2025",
    category: "robotics",
    domains: ["robotics", "cad"],
    channel: "blue",
    pos: { x: 21, y: 52 },
    links: ["01"],
    domain: "Science Fair 2025 · Holonomic Robotics",
    title: "Holonomic X-Drive Robot",
    summary:
      "Built a full-scale omnidirectional VEX V5 robot capable of instantaneous 360-degree strafing and zero-radius turning on the workshop floor. Paired the agile chassis with an active rubber-band intake and high-speed dual-flywheel launcher.",
    metrics: [
      { k: "Geometry", v: "45° X-Drive" },
      { k: "Drive", v: "4 omni wheels" },
      { k: "Motion", v: "3-DOF planar" }
    ],
    stack: ["VEX V5", "Holonomic X-Drive", "Intake & Flywheel", "Python", "CAD / DXF"],
    media: {
      type: "video",
      src: "assets/x-drive-robot.webm?v=21",
      alt: "Workshop bench test of the Science Fair 2025 VEX V5 holonomic X-Drive robot showing spinning flywheels and omnidirectional chassis motion"
    },
    repoUrl: "https://github.com/HMAmmaar/Science-Fair-2025"
  },
  {
    id: "03",
    shortName: "Karting Line Solver",
    year: "2026",
    category: "algorithms",
    domains: ["simulation", "software"],
    channel: "green",
    wip: true,
    pos: { x: 50, y: 52 },
    links: ["02", "06", "07"],
    domain: "Optimal Control · CasADi & IPOPT",
    title: "Karting Track Line Solver",
    summary:
      "Built a CasADi + IPOPT minimum-lap-time racing line solver and interactive 3D WebGL Driver POV map for TeamSport Docklands (BIZ EcoVolt GT). Models ground and mezzanine decks across warm and cold tyre grip regimes with live speed, lateral G, and elevation telemetry.",
    metrics: [
      { k: "Solver", v: "CasADi IPOPT" },
      { k: "Optimal lap", v: "42.18 s warm" },
      { k: "Discretization", v: "416 nodes · 3D" }
    ],
    stack: ["Python", "CasADi", "IPOPT", "WebGL", "NumPy", "Node.js"],
    media: {
      type: "video",
      src: "assets/karting-line-solver.webm",
      alt: "Live interactive 3D simulation of the CasADi 3.8.2 and IPOPT minimum-lap-time racing line solver tracing TeamSport Docklands circuit"
    },
    repoUrl: "https://github.com/HMAmmaar/karting-track-line-solver"
  },
  {
    id: "07",
    shortName: "F1 Car Simulator",
    year: "2026",
    category: "algorithms",
    domains: ["simulation", "software"],
    channel: "green",
    pos: { x: 79, y: 52 },
    links: ["03", "06", "04"],
    domain: "Motorsport Simulation · Python & Pygame",
    title: "Python F1 Car Simulator",
    summary:
      "Developed a 120 Hz circuit racing simulator in Python with custom F1 liveries, multi-track selection, and an autonomous AI opponent. Includes pixel-accurate boundary collisions, a zoomed chase camera, live gap telemetry, and a track minimap.",
    metrics: [
      { k: "Release", v: "v5 final" },
      { k: "Tick rate", v: "120 Hz" },
      { k: "Features", v: "AI + minimap" }
    ],
    stack: ["Python", "Pygame", "Waypoint AI", "Collision Masks", "Telemetry HUD"],
    media: {
      type: "video",
      src: "assets/f1-simulator-gameplay.webm",
      alt: "Live gameplay video of the Python F1 Car Simulator showing F1 cars racing around the circuit with live gap timer and minimap"
    },
    repoUrl: "https://github.com/HMAmmaar/Python-F1-Car-Simulator-"
  },
  {
    id: "04",
    shortName: "Relic Rush (C11)",
    year: "2026",
    category: "algorithms",
    domains: ["software"],
    channel: "red",
    pos: { x: 50, y: 81 },
    links: ["01", "07"],
    domain: "Systems Programming · C11 & Pathfinding",
    title: "Relic Rush: Fog-Aware Multi-Algorithm Engine",
    summary:
      "Engineered a real-time C11 terminal game pitting human players against autonomous BFS, Dijkstra, and A* bots under limited fog-of-war visibility. Built with strict pedantic compilation, custom ASCII interfaces, and five scaling procedural arenas.",
    metrics: [
      { k: "Planners", v: "BFS, Dijkstra, A*" },
      { k: "Standard", v: "C11 pedantic" },
      { k: "Arenas", v: "5 dynamic" }
    ],
    stack: ["C11", "ncurses", "A*", "Dijkstra", "BFS", "Makefile"],
    media: {
      type: "video",
      src: "assets/relic-rush-gameplay.webm",
      alt: "Live terminal gameplay capture of Relic Rush running in C11 and ncurses"
    },
    repoUrl: "https://github.com/HMAmmaar/Relic-Rush-Assesment-5"
  }
];

const REPOSITORY_INDEX = [
  {
    key: "burrowing-robot-cad",
    channel: "yellow",
    year: "2026",
    category: "hardware",
    name: "burrowing-robot-cad",
    description:
      "Complete v6.1 CAD & fabrication package for UCL COMP0205: 25 STL parts, Bambu Lab .3mf plates, laser-cut DXF profiles, Fusion 360 scripts, assembly manual, and physical prototype/sand-box trial photos.",
    domain: "Mechanical CAD / v6.1",
    stack: "Fusion 360 · Python · STL · DXF",
    url: "https://github.com/HMAmmaar/burrowing-robot-cad",
    media: {
      type: "video",
      src: "assets/burrower-v6-1-working.webm?v=18",
      poster: "assets/burrower-v6-1-cad.png"
    }
  },
  {
    key: "granular_mujoco",
    channel: "yellow",
    year: "2026",
    category: "robotics",
    name: "granular_mujoco (mujoco_sand_sim)",
    description:
      "Open-source 3D Resistive Force Theory (RFT) & KKT granular soil physics plugin for MuJoCo, validated across 5 benchmarks and 22 burrowing iterations.",
    domain: "Terramechanics / Sim",
    stack: "Python · MuJoCo · NumPy · Pytest",
    url: "https://github.com/HMAmmaar/mujoco_sand_sim",
    media: {
      type: "video",
      src: "assets/granular-mujoco-sim.webm"
    }
  },
  {
    key: "spot-fleet",
    channel: "blue",
    year: "2026",
    category: "robotics",
    name: "Spot-Litter-Picking-Robot",
    description:
      "Autonomous 5-robot Boston Dynamics Spot park-cleaning fleet in a 1:1 MuJoCo 4.0 Highams Park digital twin built for UCL AgentVerse 2026.",
    domain: "Legged Robotics / VLM",
    stack: "Python · MuJoCo · Modal · FastAPI · ZMQ",
    url: "https://github.com/HMAmmaar/Spot-Litter-Picking-Robot",
    media: {
      type: "video",
      src: "assets/spot-fleet-mujoco.webm",
      poster: "assets/spot-fleet-mujoco.png"
    }
  },
  {
    key: "karting-line-solver",
    channel: "green",
    year: "2026",
    category: "algorithms",
    name: "Karting Track Racing Line Solver (karting-track-line-solver)",
    wip: true,
    description:
      "CasADi 3.8.2 / IPOPT minimum-lap-time racing line solver & interactive 3D WebGL Driver POV map (BIZ EcoVolt GT, N = 416 nodes, 3.5 m mezzanine ramps, 42.18 s warm lap) for TeamSport Docklands.",
    domain: "Optimal Control / OCP",
    stack: "Python · CasADi · IPOPT · WebGL · Node.js",
    url: "https://github.com/HMAmmaar/karting-track-line-solver",
    media: {
      type: "video",
      src: "assets/karting-line-solver.webm"
    }
  },
  {
    key: "relic-rush",
    channel: "red",
    year: "2026",
    category: "algorithms",
    name: "Relic Rush",
    description:
      "Fog-aware C11 terminal engine comparing BFS, Dijkstra, and trap-weighted A* against human players in ncurses.",
    domain: "Algorithms / C11",
    stack: "C11 · ncurses · GCC · Make",
    url: "https://github.com/HMAmmaar/Relic-Rush-Assesment-5",
    media: {
      type: "video",
      src: "assets/relic-rush-gameplay.webm"
    }
  },
  {
    key: "allergenscan",
    channel: "red",
    year: "2026",
    category: "software",
    name: "Allergen Scan (allergenscan)",
    wip: true,
    description:
      "Mobile-first, evidence-based allergen and halal menu aid featuring a tested safety engine (23 Vitest specs) and Google Places API (New) venue discovery, details, and photo proxy.",
    domain: "Applied Software",
    stack: "TypeScript · Next.js · Google Places API · Vitest",
    url: "https://github.com/HMAmmaar/allergenscan",
    media: null
  },
  {
    key: "buildscout",
    channel: "red",
    year: "2026",
    category: "software",
    name: "BuildScout",
    description:
      "Built at UCL Build Night (UCL AI Society × TinyFish): live-web engineering project discovery and personalized build-path generator.",
    domain: "AI Tooling / Hackathon",
    stack: "JavaScript · TinyFish · GitHub Analysis",
    url: "https://github.com/HMAmmaar/BuildScout",
    media: null
  },
  {
    key: "cad-projects",
    channel: "yellow",
    year: "2026",
    category: "hardware",
    name: "CAD-projects",
    description:
      "Mechanical CAD assemblies and fabrication-ready DXF engineering drawings for the Onshape F1 Car and Holonomic X-Drive robot.",
    domain: "Mechanical CAD",
    stack: "Onshape · STL · DXF",
    url: "https://github.com/HMAmmaar/CAD-projects",
    media: {
      type: "video",
      src: "assets/f1-car-cad.webm?v=22",
      poster: "assets/f1-car-cad.png"
    }
  },
  {
    key: "f1-simulator",
    channel: "green",
    year: "2026",
    category: "algorithms",
    name: "Python-F1-Car-Simulator-",
    description:
      "Five-iteration Pygame racing simulator featuring AI opponent pathing, boundary collision handling, lap telemetry, and leaderboards.",
    domain: "Simulation / Python",
    stack: "Python · Pygame",
    url: "https://github.com/HMAmmaar/Python-F1-Car-Simulator-",
    media: {
      type: "video",
      src: "assets/f1-simulator-gameplay.webm"
    }
  },
  {
    key: "x-drive",
    channel: "blue",
    year: "2025",
    category: "robotics",
    name: "Science-Fair-2025",
    description:
      "Science Fair 2025 holonomic X-Drive robotics hardware & Python control codebase.",
    domain: "Holonomic Robotics",
    stack: "Python · VEX V5 · X-Drive",
    url: "https://github.com/HMAmmaar/Science-Fair-2025",
    media: {
      type: "video",
      src: "assets/x-drive-robot.webm?v=21"
    }
  }
];

const CHANNEL_HEX = {
  blue: "#2D8CFF",
  yellow: "#F5C400",
  green: "#22D36B",
  red: "#FF3B30"
};

if (typeof window !== "undefined") {
  window.PORTFOLIO_DATA = { FEATURED_SYSTEMS, REPOSITORY_INDEX };

  document.addEventListener("DOMContentLoaded", () => {
    // ======================================================================
    // 1. Archive Table Domain Filter (clean 10-row list with GSAP Flip)
    // ======================================================================
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const archiveButtons = document.querySelectorAll(".archive-controls .filter-btn[data-filter]");
    const archiveRows = Array.from(document.querySelectorAll("#archive-list .archive-row"));
    if (archiveButtons.length && archiveRows.length) {
      archiveButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const filter = btn.dataset.filter || "all";
          archiveButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
          const FlipLib = window.Flip;
          const gsapLib = window.gsap;
          const state = FlipLib && !prefersReducedMotion ? FlipLib.getState(archiveRows) : null;

          archiveRows.forEach((row) => {
            const matches = filter === "all" || row.dataset.category === filter;
            row.classList.toggle("is-hidden", !matches);
          });

          if (FlipLib && state && gsapLib) {
            FlipLib.from(state, {
              duration: 0.42,
              ease: "power2.inOut",
              stagger: 0.02,
              prune: true,
              onEnter: (els) =>
                gsapLib.fromTo(
                  els,
                  { opacity: 0, y: 10 },
                  { opacity: 1, y: 0, duration: 0.34, ease: "power2.out", clearProps: "transform,opacity" }
                ),
              onLeave: (els) =>
                gsapLib.to(els, { opacity: 0, y: -8, duration: 0.22 }),
              onComplete: () => {
                if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === "function") {
                  window.ScrollTrigger.refresh();
                }
                window.__LENIS__?.resize?.();
              }
            });
          } else {
            if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === "function") {
              window.ScrollTrigger.refresh();
            }
            window.__LENIS__?.resize?.();
          }
        });
      });
    }

    // ======================================================================
    // 2. Interactive 2D Video Project Map (#systems)
    // ======================================================================
    const mapShell = document.getElementById("systems-map-shell");
    const gridBoard = document.getElementById("projects-board");
    const viewButtons = document.querySelectorAll("[data-systems-view]");
    const filterButtons = document.querySelectorAll("[data-board-filter]");
    const mapCanvas = document.getElementById("systems-map-canvas");
    const wiresSvg = document.getElementById("systems-map-wires");
    const nodesHost = document.getElementById("systems-map-nodes");
    const inspector = document.getElementById("systems-inspector");

    if (!mapCanvas || !nodesHost || !inspector) return;

    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const desktopLayoutQuery = window.matchMedia("(min-width: 960px)");

    let activeFilter = "all";
    let selectedId = FEATURED_SYSTEMS[0].id;
    let hoveredId = null;
    let hoverPreviewTimer = null;

    const sysById = Object.fromEntries(FEATURED_SYSTEMS.map((s) => [s.id, s]));

    // Deduplicated undirected edge list
    const edges = [];
    const seen = new Set();
    FEATURED_SYSTEMS.forEach((sys) => {
      (sys.links || []).forEach((tid) => {
        if (!sysById[tid]) return;
        const key = [sys.id, tid].sort().join("::");
        if (seen.has(key)) return;
        seen.add(key);
        edges.push({ a: sys, b: sysById[tid], key });
      });
    });

    const SVG_NS = "http://www.w3.org/2000/svg";
    const edgeEls = [];
    const nodeEls = new Map();

    // Build 1:1 pixel-matched SVG PCB substrate (zero oval/text distortion)
    const renderPcbSvg = () => {
      if (!wiresSvg) return;
      const W = Math.round(mapCanvas.clientWidth || 0);
      const H = Math.round(mapCanvas.clientHeight || 0);
      if (W < 100 || H < 100) return;

      wiresSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      wiresSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      wiresSvg.innerHTML = "";
      edgeEls.length = 0;

      const addSvg = (tag, attrs) => {
        const el = document.createElementNS(SVG_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
        wiresSvg.appendChild(el);
        return el;
      };

      // Silkscreen board perimeter
      addSvg("rect", {
        x: 14, y: 14, width: W - 28, height: H - 28, rx: 10,
        fill: "none", stroke: "rgba(255,255,255,0.10)", "stroke-width": 1.2,
        class: "pcb-silk-border"
      });
      addSvg("rect", {
        x: 22, y: 22, width: W - 44, height: H - 44, rx: 6,
        fill: "none", stroke: "rgba(255,255,255,0.045)", "stroke-width": 1,
        "stroke-dasharray": "4 6"
      });

      // Coordinate silkscreen ticks (A–C top, 1–3 left)
      [
        { x: W * 0.21, label: "A" },
        { x: W * 0.5, label: "B" },
        { x: W * 0.79, label: "C" }
      ].forEach(({ x, label }) => {
        const t = addSvg("text", { x: x.toFixed(1), y: 38, "text-anchor": "middle", class: "pcb-coord-label" });
        t.textContent = label;
      });
      [
        { y: H * 0.22, label: "1" },
        { y: H * 0.52, label: "2" },
        { y: H * 0.81, label: "3" }
      ].forEach(({ y, label }) => {
        const t = addSvg("text", { x: 35, y: (y + 4).toFixed(1), "text-anchor": "middle", class: "pcb-coord-label" });
        t.textContent = label;
      });

      // Corner PCB silkscreen etch (kept clear of bottom-right mounting hole)
      const etch = addSvg("text", { x: W - 52, y: H - 28, "text-anchor": "end", class: "pcb-etch-label" });
      etch.textContent = "4-LAYER BUS · MH-26";

      // 4 Corner mounting holes (true circular copper pads + dark drill center)
      [
        [32, 32],
        [W - 32, 32],
        [32, H - 32],
        [W - 32, H - 32]
      ].forEach(([cx, cy]) => {
        addSvg("circle", { cx, cy, r: 9, fill: "#1b1610", stroke: "rgba(245,196,0,0.42)", "stroke-width": 2 });
        addSvg("circle", { cx, cy, r: 4.5, fill: "#030405", stroke: "rgba(255,255,255,0.16)", "stroke-width": 0.8 });
      });

      // Subtle background passive copper traces scaled proportionally to W & H
      const px = (f) => (W * f).toFixed(1);
      const py = (f) => (H * f).toFixed(1);
      [
        `M ${px(0.07)} ${py(0.11)} L ${px(0.17)} ${py(0.11)} L ${px(0.20)} ${py(0.14)} L ${px(0.36)} ${py(0.14)}`,
        `M ${px(0.93)} ${py(0.11)} L ${px(0.83)} ${py(0.11)} L ${px(0.80)} ${py(0.14)} L ${px(0.64)} ${py(0.14)}`,
        `M ${px(0.08)} ${py(0.86)} L ${px(0.22)} ${py(0.86)} L ${px(0.25)} ${py(0.81)} L ${px(0.38)} ${py(0.81)}`,
        `M ${px(0.92)} ${py(0.86)} L ${px(0.78)} ${py(0.86)} L ${px(0.75)} ${py(0.81)} L ${px(0.62)} ${py(0.81)}`,
        `M ${px(0.09)} ${py(0.35)} L ${px(0.13)} ${py(0.35)} L ${px(0.15)} ${py(0.38)} L ${px(0.15)} ${py(0.66)} L ${px(0.18)} ${py(0.69)}`,
        `M ${px(0.91)} ${py(0.35)} L ${px(0.87)} ${py(0.35)} L ${px(0.85)} ${py(0.38)} L ${px(0.85)} ${py(0.66)} L ${px(0.82)} ${py(0.69)}`
      ].forEach((d) => {
        addSvg("path", {
          d, fill: "none", stroke: "rgba(255,255,255,0.065)", "stroke-width": 1.1,
          "stroke-linecap": "round", "stroke-linejoin": "round"
        });
      });

      // Passive test-point vias
      [
        [0.17, 0.11], [0.36, 0.14], [0.64, 0.14], [0.22, 0.86], [0.78, 0.86], [0.15, 0.66], [0.85, 0.66]
      ].forEach(([fx, fy]) => {
        addSvg("circle", { cx: px(fx), cy: py(fy), r: 2.3, fill: "#050608", stroke: "rgba(255,255,255,0.14)", "stroke-width": 1 });
      });

      // 45°-chamfered signal bus path builder
      const buildChamferPath = (x1, y1, x2, y2, frac = 0.5) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        if (Math.abs(dy) < 4 || Math.abs(dx) < 4) {
          return { d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`, vias: [[(x1 + x2) / 2, (y1 + y2) / 2]] };
        }
        const midX = x1 + dx * frac;
        const dirX = dx >= 0 ? 1 : -1;
        const dirY = dy >= 0 ? 1 : -1;
        const c = Math.min(20, Math.abs(dy) * 0.36, Math.abs(midX - x1) * 0.45, Math.abs(x2 - midX) * 0.45);
        const d = [
          `M ${x1.toFixed(1)} ${y1.toFixed(1)}`,
          `L ${(midX - c * dirX).toFixed(1)} ${y1.toFixed(1)}`,
          `L ${midX.toFixed(1)} ${(y1 + c * dirY).toFixed(1)}`,
          `L ${midX.toFixed(1)} ${(y2 - c * dirY).toFixed(1)}`,
          `L ${(midX + c * dirX).toFixed(1)} ${y2.toFixed(1)}`,
          `L ${x2.toFixed(1)} ${y2.toFixed(1)}`
        ].join(" ");
        return { d, vias: [[midX, y1 + c * dirY], [midX, y2 - c * dirY]] };
      };

      // Active 4-channel chamfered copper traces + animated signal pulse overlay
      edges.forEach((edge, idx) => {
        const x1 = (edge.a.pos.x / 100) * W;
        const y1 = (edge.a.pos.y / 100) * H;
        const x2 = (edge.b.pos.x / 100) * W;
        const y2 = (edge.b.pos.y / 100) * H;
        const frac = 0.5 + ((idx % 3) - 1) * 0.08;
        const { d, vias } = buildChamferPath(x1, y1, x2, y2, frac);
        const color = CHANNEL_HEX[edge.a.channel] || "#2D8CFF";

        const path = addSvg("path", {
          d, class: "repo-wire", stroke: color, "stroke-width": 1.85,
          "stroke-linecap": "round", "stroke-linejoin": "round"
        });

        const pulse = addSvg("path", {
          d, class: "pcb-signal-pulse", stroke: color, "stroke-width": 2.4,
          "stroke-linecap": "round", "stroke-linejoin": "round"
        });

        const viaEls = vias.map(([vx, vy]) =>
          addSvg("circle", {
            cx: vx.toFixed(1), cy: vy.toFixed(1), r: 3.6,
            fill: "#050608", stroke: color, "stroke-width": 1.6,
            class: "repo-wire-via"
          })
        );

        edgeEls.push({ edge, path, pulse, viaEls });
      });
    };

    // Build Surface-Mount IC Package Project Nodes (U1–U7)
    const icRefMap = { "01": "U1", "02": "U2", "06": "U3", "05": "U4", "03": "U5", "07": "U6", "04": "U7" };
    nodesHost.innerHTML = "";
    FEATURED_SYSTEMS.forEach((sys) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `sys-node repo-node repo-node--${sys.channel}`;
      btn.dataset.sysId = sys.id;
      btn.style.left = `${sys.pos.x}%`;
      btn.style.top = `${sys.pos.y}%`;
      btn.setAttribute("aria-pressed", String(sys.id === selectedId));

      const refDes = icRefMap[sys.id] || `U${sys.id}`;
      const thumbHtml =
        sys.media.type === "video"
          ? `<video class="sys-node-thumb" src="${sys.media.src}"${sys.media.poster ? ` poster="${sys.media.poster}"` : ""} muted playsinline preload="metadata" aria-hidden="true"></video>`
          : `<img class="sys-node-thumb" src="${sys.media.src}" alt="" loading="lazy">`;

      btn.innerHTML = `
        <span class="ic-pin-row ic-pin-row--top" aria-hidden="true"></span>
        <span class="ic-pin-row ic-pin-row--bot" aria-hidden="true"></span>
        <span class="ic-pin1" style="background:${CHANNEL_HEX[sys.channel]}" aria-hidden="true"></span>
        <span class="sys-node-media">${thumbHtml}</span>
        <span class="repo-node-text">
          <span class="sys-node-ref">${refDes} · ${sys.year}${sys.wip ? ' <span class="repo-node-wip">WIP</span>' : ""}</span>
          <span class="repo-node-name">${sys.shortName}</span>
          <span class="repo-node-meta">${sys.domains.join(" / ")}</span>
        </span>
      `;

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!matchesFilter(sys)) return;
        if (hoverPreviewTimer) {
          clearTimeout(hoverPreviewTimer);
          hoverPreviewTimer = null;
        }
        selectSystem(sys.id, true);
        if (!desktopLayoutQuery.matches) {
          inspector.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "nearest" });
        }
      });

      btn.addEventListener("pointerenter", () => {
        if (!matchesFilter(sys)) return;
        hoveredId = sys.id;
        syncHighlights();
        if (finePointerQuery.matches && desktopLayoutQuery.matches) {
          if (window.gsap && !prefersReducedMotion) {
            window.gsap.to(btn, {
              y: -4,
              scale: 1.03,
              duration: 0.26,
              ease: "power3.out",
              overwrite: "auto"
            });
          }
          if (hoverPreviewTimer) clearTimeout(hoverPreviewTimer);
          hoverPreviewTimer = setTimeout(() => {
            hoverPreviewTimer = null;
            if (hoveredId === sys.id && selectedId !== sys.id && matchesFilter(sys)) {
              selectSystem(sys.id, true);
            }
          }, 90);
        }
      });

      btn.addEventListener("pointerleave", () => {
        if (hoverPreviewTimer) {
          clearTimeout(hoverPreviewTimer);
          hoverPreviewTimer = null;
        }
        hoveredId = null;
        syncHighlights();
        if (finePointerQuery.matches && desktopLayoutQuery.matches && window.gsap && !prefersReducedMotion) {
          window.gsap.to(btn, {
            y: 0,
            scale: 1,
            duration: 0.24,
            ease: "power2.out",
            overwrite: "auto"
          });
        }
      });

      nodesHost.appendChild(btn);
      nodeEls.set(sys.id, btn);
    });

    if (desktopLayoutQuery.addEventListener) {
      desktopLayoutQuery.addEventListener("change", () => {
        if (!window.gsap) return;
        nodeEls.forEach((el) => {
          window.gsap.set(el, { clearProps: "transform" });
        });
      });
    }

    const matchesFilter = (sys) => activeFilter === "all" || sys.domains.includes(activeFilter);

    const syncHighlights = () => {
      const isFiltered = activeFilter !== "all";
      const focusId = hoveredId || selectedId;
      const focusSys = sysById[focusId];
      const neighbors = new Set(focusSys ? [focusId, ...(focusSys.links || [])] : []);

      FEATURED_SYSTEMS.forEach((sys) => {
        const el = nodeEls.get(sys.id);
        if (!el) return;
        const ok = matchesFilter(sys);
        const isSel = sys.id === selectedId && ok;
        const isConn = neighbors.has(sys.id) && ok;

        el.classList.toggle("is-selected", isSel);
        el.classList.toggle("is-connected", isConn && !isSel);
        el.classList.toggle("is-filter-match", isFiltered && ok && !isSel);
        el.classList.toggle("is-filtered-out", !ok);
        el.classList.toggle("is-dimmed", ok && !isConn && hoveredId !== null);
        el.setAttribute("aria-pressed", String(isSel));
        el.setAttribute("aria-disabled", String(!ok));
        el.tabIndex = ok ? 0 : -1;
      });

      edgeEls.forEach(({ edge, path, pulse, viaEls }) => {
        const bothMatch = matchesFilter(edge.a) && matchesFilter(edge.b);
        const active = bothMatch && (edge.a.id === focusId || edge.b.id === focusId);
        path.classList.toggle("is-active", active);
        path.classList.toggle("is-dimmed", !active);
        if (pulse) {
          pulse.classList.toggle("is-active", active);
        }
        viaEls.forEach((via) => {
          via.classList.toggle("is-active", active);
          via.classList.toggle("is-dimmed", !active);
        });
      });
    };

    const renderInspector = (sys, animate = false) => {
      const accent = CHANNEL_HEX[sys.channel] || "#F5C400";
      inspector.style.setProperty("--insp-accent", accent);

      const mediaHtml =
        sys.media.type === "video"
          ? `<video class="sys-insp-video" src="${sys.media.src}"${sys.media.poster ? ` poster="${sys.media.poster}"` : ""} autoplay muted loop playsinline preload="auto" aria-label="${sys.media.alt}"></video>`
          : `<img class="sys-insp-video" src="${sys.media.src}" alt="${sys.media.alt}">`;

      const metricsHtml = (sys.metrics || [])
        .map(
          (m) => `
          <div class="sys-insp-metric">
            <span class="system-metric-k">${m.k}</span>
            <span class="system-metric-v">${m.v}</span>
          </div>`
        )
        .join("");

      const stackHtml = (sys.stack || [])
        .map((s) => `<span class="spec-pill">${s}</span>`)
        .join("");

      const connHtml = (sys.links || [])
        .map((id) => sysById[id])
        .filter(Boolean)
        .map(
          (r) => `
          <button type="button" class="repo-conn-chip" data-jump-sys="${r.id}">
            <span class="conn-dot" style="background:${CHANNEL_HEX[r.channel]}"></span>
            <span>${r.shortName}</span>
          </button>`
        )
        .join("");

      inspector.innerHTML = `
        <div class="repo-insp-inner">
          <div class="sys-insp-media">${mediaHtml}</div>
          <div class="repo-insp-top">
            <span class="repo-insp-domain" style="color:${accent}">${sys.domain}</span>
            <span class="repo-insp-year">${sys.year}${sys.wip ? " · WIP" : ""}</span>
          </div>
          <h3 class="serif-heading repo-insp-title">${sys.title}</h3>
          <p class="repo-insp-desc">${sys.summary}</p>
          <div class="sys-insp-metrics">${metricsHtml}</div>
          <div class="repo-insp-stack">${stackHtml}</div>
          ${
            connHtml
              ? `<div class="repo-insp-conn">
                  <span class="repo-insp-label">Connected projects</span>
                  <div class="repo-conn-list">${connHtml}</div>
                </div>`
              : ""
          }
          <div class="repo-insp-actions">
            <a class="btn btn-secondary" href="${sys.repoUrl}" target="_blank" rel="noopener noreferrer">
              <span class="btn-sweep" aria-hidden="true"></span>
              <span class="btn-content">GitHub <span class="arrow-shift" aria-hidden="true">↗</span></span>
            </a>
          </div>
        </div>
      `;

      const vid = inspector.querySelector("video");
      if (vid) {
        const p = vid.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }

      inspector.querySelectorAll("[data-jump-sys]").forEach((chip) => {
        chip.addEventListener("click", () => {
          const targetId = chip.dataset.jumpSys;
          const targetSys = sysById[targetId];
          if (targetSys && !matchesFilter(targetSys)) {
            activeFilter = "all";
            const allBtn = document.querySelector('[data-board-filter="all"]');
            if (allBtn) allBtn.click();
          }
          selectSystem(targetId, true);
        });
      });

      if (animate && window.gsap && !prefersReducedMotion) {
        const inner = inspector.querySelector(".repo-insp-inner");
        const media = inspector.querySelector(".sys-insp-media");
        if (media) {
          window.gsap.fromTo(
            media,
            { clipPath: "inset(0% 0% 10% 0% round 2px)" },
            { clipPath: "inset(0% 0% 0% 0% round 2px)", duration: 0.34, ease: "power3.out", clearProps: "clipPath" }
          );
        }
        if (inner) {
          window.gsap.fromTo(
            inner,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.32, ease: "power3.out", clearProps: "transform,opacity" }
          );
        }
      }
    };

    const selectSystem = (id, animate = true) => {
      if (!sysById[id]) return;
      selectedId = id;
      syncHighlights();
      renderInspector(sysById[id], animate);
    };

    // Sync #systems domain filters with the Map highlight
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        hoveredId = null;
        activeFilter = btn.dataset.boardFilter || "all";
        if (activeFilter !== "all" && !matchesFilter(sysById[selectedId])) {
          const first = FEATURED_SYSTEMS.find(matchesFilter);
          if (first) {
            selectedId = first.id;
            renderInspector(first, true);
          }
        }
        syncHighlights();
      });
    });

    // Grid / Map toggle inside #systems (smooth GSAP enter + video autoplay)
    viewButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.systemsView || "grid";
        viewButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        if (mapShell) mapShell.hidden = mode !== "map";
        if (gridBoard) gridBoard.hidden = mode !== "grid";

        if (mode === "map" && desktopLayoutQuery.matches) {
          requestAnimationFrame(() => {
            renderPcbSvg();
            syncHighlights();
          });
        }

        const targetPanel = mode === "map" ? mapShell : gridBoard;
        if (targetPanel) {
          targetPanel.querySelectorAll("video").forEach((vid) => {
            if (vid.readyState === 0) vid.load();
            const p = vid.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
          });
          if (window.gsap && !prefersReducedMotion) {
            window.gsap.fromTo(
              targetPanel,
              { opacity: 0, y: 12 },
              { opacity: 1, y: 0, duration: 0.36, ease: "power3.out", clearProps: "transform,opacity" }
            );
          }
        }
        if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === "function") {
          window.ScrollTrigger.refresh();
        }
        window.__LENIS__?.resize?.();
      });
    });

    if (typeof ResizeObserver !== "undefined") {
      let pcbResizeTimer = null;
      const ro = new ResizeObserver(() => {
        if (!mapShell || mapShell.hidden || !desktopLayoutQuery.matches) return;
        if (pcbResizeTimer) clearTimeout(pcbResizeTimer);
        pcbResizeTimer = setTimeout(() => {
          renderPcbSvg();
          syncHighlights();
        }, 80);
      });
      ro.observe(mapCanvas);
    }

    if (mapShell && !mapShell.hidden && desktopLayoutQuery.matches) {
      renderPcbSvg();
    }
    selectSystem(selectedId, false);
  });
}
