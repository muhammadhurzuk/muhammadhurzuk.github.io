/* ==========================================================================
   KINETIC EDITORIAL HYBRID — Real Three.js Curved 3D Video Filmstrip (v28)
   True cylindrical arc geometry + live VideoTextures + Fresnel rim +
   additive bloom halo + curved floor reflection + drag/wheel inertia
   ========================================================================== */
import * as THREE from "three";

const PANEL_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vViewFacing;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vec3 worldNorm = normalize(mat3(modelMatrix) * normal);
    vWorldNormal = worldNorm;
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
    vViewFacing = dot(worldNorm, viewDir);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PANEL_FRAG = /* glsl */ `
  uniform sampler2D uVideoTex;
  uniform sampler2D uPosterTex;
  uniform float uHasPoster;
  uniform float uVideoReady;
  uniform float uVideoAspect;
  uniform float uPanelAspect;
  uniform float uFocus;
  uniform float uHover;
  uniform float uPointerX;
  uniform float uPointerY;
  uniform float uVelocity;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vViewFacing;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  vec2 coverUv(vec2 uv, float mediaAspect, float boxAspect) {
    vec2 outUv = uv;
    if (mediaAspect > boxAspect) {
      float scale = boxAspect / mediaAspect;
      outUv.x = (uv.x - 0.5) * scale + 0.5;
    } else {
      float scale = mediaAspect / boxAspect;
      outUv.y = (uv.y - 0.5) * scale + 0.5;
    }
    return clamp(outUv, 0.0, 1.0);
  }

  void main() {
    // Discard rear-facing side of cylinder so back panels never clutter behind title
    float frontVis = smoothstep(-0.18, 0.30, vViewFacing);
    if (frontVis <= 0.002) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.5);

    // Media cover UV inside full panel frame
    vec2 mediaUv = coverUv(vUv, uVideoAspect, uPanelAspect);
    vec3 vidCol = texture2D(uVideoTex, mediaUv).rgb;
    vec3 posterCol = texture2D(uPosterTex, mediaUv).rgb;

    // Fallback studio slate gradient if no poster and video frame not decoded yet
    vec3 slateCol = mix(vec3(0.06, 0.07, 0.095), vec3(0.13, 0.145, 0.18), vUv.y * 0.7 + vUv.x * 0.3);
    float shimmer = 0.03 * sin(vUv.x * 10.0 + uTime * 1.4 + vUv.y * 4.0);
    slateCol += vec3(shimmer * 0.8, shimmer * 0.75, shimmer);

    vec3 fallbackCol = mix(slateCol, posterCol, uHasPoster);
    vec3 mediaCol = mix(fallbackCol, vidCol, uVideoReady);

    // Cinema focus depth grading (subtle atmospheric coolness off-center)
    float luma = dot(mediaCol, vec3(0.299, 0.587, 0.114));
    vec3 desat = mix(vec3(luma), mediaCol, mix(0.62, 1.06, uFocus));
    vec3 coolTint = vec3(0.76, 0.84, 0.96);
    float brightness = mix(0.50, 1.04, uFocus) + uHover * 0.08;
    vec3 graded = mix(desat * coolTint, desat, uFocus) * brightness;

    // Subtle film vignette inside frame
    vec2 vc = vUv - 0.5;
    float vig = 1.0 - dot(vc, vc) * 0.42;
    graded *= clamp(vig, 0.74, 1.04);

    // Pointer-tracked specular glass sweep across curved cylinder surface
    vec3 lightDir = normalize(vec3(uPointerX * 0.9 + uVelocity * 0.25, 0.55 - uPointerY * 0.45, 1.0));
    vec3 H = normalize(lightDir + V);
    float spec = pow(max(dot(N, H), 0.0), 34.0) * (0.14 + uFocus * 0.16 + uHover * 0.08);
    vec3 specCol = mix(vec3(0.72, 0.86, 1.0), vec3(1.0, 0.88, 0.78), 0.55);
    graded += specCol * spec;

    // Fresnel iridescent rim light (warm peach/amber on active, cool steel-sky on flanks)
    vec3 warmRim = vec3(0.965, 0.659, 0.541);
    vec3 skyRim = vec3(0.541, 0.784, 0.949);
    vec3 rimCol = mix(skyRim * 0.68, mix(warmRim, skyRim, smoothstep(0.0, 1.0, vUv.x)), uFocus);
    graded += rimCol * fresnel * (0.28 + uFocus * 0.46 + uHover * 0.22);

    // Crisp rounded inner window mask
    float boxD = sdRoundedBox(vUv - 0.5, vec2(0.494, 0.488), 0.022);
    float mask = 1.0 - smoothstep(-0.004, 0.004, boxD);

    // Thin edge hairline highlight around the rounded screen
    float border = (1.0 - smoothstep(0.0, 0.007, abs(boxD + 0.002))) * (0.16 + uFocus * 0.48 + uHover * 0.22);
    vec3 borderCol = mix(vec3(0.85, 0.88, 0.94), warmRim, uFocus * 0.82);
    vec3 finalCol = mix(graded, borderCol, border);

    float alpha = mask * frontVis * mix(0.46, 1.0, uFocus);
    // Keep front & side curved frames crisp and legible
    alpha = max(alpha, 0.0);
    if (alpha <= 0.005) discard;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const FRAME_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vViewFacing;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vec3 worldNorm = normalize(mat3(modelMatrix) * normal);
    vWorldNormal = worldNorm;
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
    vViewFacing = dot(worldNorm, viewDir);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAME_FRAG = /* glsl */ `
  uniform float uFocus;
  uniform float uHover;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vViewFacing;

  void main() {
    float frontVis = smoothstep(-0.18, 0.30, vViewFacing);
    if (frontVis <= 0.002) discard;

    // Dark 35mm cinema strip base
    vec3 baseCol = vec3(0.042, 0.046, 0.062);

    // Subtle 35mm sprocket perforations in slim top & bottom margins
    float inTopBand = step(0.952, vUv.y) * step(vUv.y, 0.980);
    float inBotBand = step(0.020, vUv.y) * step(vUv.y, 0.048);
    float band = max(inTopBand, inBotBand);
    float xRep = fract(vUv.x * 22.0);
    float holeX = step(0.32, xRep) * step(xRep, 0.68);
    float edgePad = step(0.025, vUv.x) * step(vUv.x, 0.975);
    float sprocket = band * holeX * edgePad;

    // Bevel metallic top/bottom edge trim
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float rimLine = 1.0 - smoothstep(0.0, 0.010, min(edgeY * 1.6, edgeX));

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.8);

    vec3 warmRim = vec3(0.965, 0.659, 0.541);
    vec3 coolRim = vec3(0.541, 0.784, 0.949);
    vec3 trimCol = mix(coolRim * 0.48, warmRim * 0.9, uFocus);

    vec3 col = baseCol;
    col = mix(col, vec3(0.16, 0.175, 0.21) + trimCol * 0.14, sprocket * (0.38 + uFocus * 0.34));
    col += trimCol * (rimLine * (0.24 + uFocus * 0.38 + uHover * 0.2) + fresnel * (0.14 + uFocus * 0.18));

    float alpha = frontVis * mix(0.46, 0.97, uFocus);
    gl_FragColor = vec4(col, alpha);
  }
`;

const REFLECT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vViewFacing;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 worldNorm = normalize(mat3(modelMatrix) * normal);
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
    vViewFacing = dot(worldNorm, viewDir);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const REFLECT_FRAG = /* glsl */ `
  uniform sampler2D uVideoTex;
  uniform sampler2D uPosterTex;
  uniform float uHasPoster;
  uniform float uVideoReady;
  uniform float uVideoAspect;
  uniform float uPanelAspect;
  uniform float uFocus;

  varying vec2 vUv;
  varying float vViewFacing;

  vec2 coverUv(vec2 uv, float mediaAspect, float boxAspect) {
    vec2 outUv = uv;
    if (mediaAspect > boxAspect) {
      float scale = boxAspect / mediaAspect;
      outUv.x = (uv.x - 0.5) * scale + 0.5;
    } else {
      float scale = mediaAspect / boxAspect;
      outUv.y = (uv.y - 0.5) * scale + 0.5;
    }
    return clamp(outUv, 0.0, 1.0);
  }

  void main() {
    float frontVis = smoothstep(-0.1, 0.35, vViewFacing);
    if (frontVis <= 0.002) discard;

    // Flip Y for mirror reflection directly beneath the curved panel
    vec2 flipUv = vec2(vUv.x, 1.0 - vUv.y);
    vec2 mediaUv = coverUv(flipUv, uVideoAspect, uPanelAspect);
    vec3 vidCol = texture2D(uVideoTex, mediaUv).rgb;
    vec3 posterCol = texture2D(uPosterTex, mediaUv).rgb;
    vec3 fallback = mix(vec3(0.08, 0.09, 0.12), posterCol, uHasPoster);
    vec3 col = mix(fallback, vidCol, uVideoReady);

    // Subtle cool reflection fade into obsidian studio floor
    float fadeY = pow(clamp(vUv.y, 0.0, 1.0), 2.9);
    float fadeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float alpha = fadeY * fadeX * frontVis * mix(0.08, 0.24, uFocus);
    if (alpha <= 0.003) discard;

    gl_FragColor = vec4(col * vec3(0.84, 0.90, 1.0), alpha);
  }
`;

const HALO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAG = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d2 = p.x * p.x * 1.15 + p.y * p.y * 1.8;
    float glow = exp(-d2 * 2.6);
    float mixCol = smoothstep(-0.7, 0.7, p.x + sin(uTime * 0.45) * 0.25);
    vec3 warm = vec3(0.965, 0.659, 0.541);
    vec3 sky = vec3(0.541, 0.784, 0.949);
    vec3 col = mix(warm, sky, mixCol);
    float alpha = glow * uIntensity;
    if (alpha <= 0.002) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const wrapIdx = (idx, n) => (n > 0 ? ((idx % n) + n) % n : 0);

const shortestDelta = (i, pos, n, isRing) => {
  let d = i - pos;
  if (isRing && n > 1) {
    while (d > n / 2) d -= n;
    while (d < -n / 2) d += n;
  }
  return d;
};

const createPlaceholderTex = () => {
  const data = new Uint8Array([16, 18, 24, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

export function createCurvedReel({
  canvas,
  viewport,
  items = [],
  onSelectChange,
  onInspect,
  onFrame
}) {
  if (!canvas || !viewport) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60);
  camera.position.set(0, 0.24, 9.6);
  camera.lookAt(0, -0.08, 0);

  const rootGroup = new THREE.Group();
  const cylinderGroup = new THREE.Group();
  rootGroup.add(cylinderGroup);
  scene.add(rootGroup);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(99, 99);
  const textureLoader = new THREE.TextureLoader();
  const fallbackTex = createPlaceholderTex();

  // State
  let currentItems = [];
  let panels = [];
  let hitTargets = [];
  let isRing = true;
  let slotAngle = (Math.PI * 2) / 8;
  let radius = 5.35;
  let panelHeight = 2.1;
  let panelArc = slotAngle * 0.8;
  let activeIdx = 0;
  let displayPos = 0;
  let velocity = 0; // slots/sec
  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartPos = 0;
  let lastDragX = 0;
  let lastDragTime = 0;
  let hoveredIdx = -1;
  let ptrX = 0;
  let ptrY = 0;
  let tPtrX = 0;
  let tPtrY = 0;
  let isPaused = false;
  let isOffscreen = false;
  let isDestroyed = false;
  let rafId = null;
  let lastTime = performance.now();
  let elapsedTime = 0;
  let curvedZSpan = 0;
  let haloMesh = null;
  let haloMat = null;
  let lastSyncedActive = -1;

  const updateCameraFit = () => {
    const w = Math.max(1, viewport.clientWidth);
    const h = Math.max(1, viewport.clientHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // Frame front curved panel + flanking curved panels generously across desktop widths
    const baseDist = aspect < 2.1 ? 11.4 : aspect < 2.55 ? 10.65 : 10.1;
    camera.position.set(0, 0.08, baseDist);
    camera.lookAt(0, -0.06, 0);
    camera.updateProjectionMatrix();
  };

  const disposePanelGroup = () => {
    panels.forEach((p) => {
      try {
        p.video.pause();
        p.video.removeAttribute("src");
        p.video.load();
      } catch {
        // ignore video teardown errors
      }
      p.videoTex?.dispose?.();
      if (p.posterTex && p.posterTex !== fallbackTex) {
        p.posterTex.dispose();
      }
      p.videoGeo?.dispose?.();
      p.frameGeo?.dispose?.();
      p.reflectGeo?.dispose?.();
      p.videoMat?.dispose?.();
      p.frameMat?.dispose?.();
      p.reflectMat?.dispose?.();
      cylinderGroup.remove(p.group);
    });
    panels = [];
    hitTargets = [];

    if (haloMesh) {
      rootGroup.remove(haloMesh);
      haloMesh.geometry.dispose();
      haloMat?.dispose?.();
      haloMesh = null;
      haloMat = null;
    }
  };

  const syncVideos = () => {
    const n = panels.length;
    if (!n) return;
    panels.forEach((p, i) => {
      const dist = Math.abs(shortestDelta(i, activeIdx, n, isRing));
      if (dist <= 1.55 && !isPaused && !isOffscreen) {
        if (p.video.readyState === 0) {
          p.video.load();
        }
        if (p.video.paused) {
          const pr = p.video.play();
          if (pr && typeof pr.catch === "function") pr.catch(() => {});
        }
      } else if (dist > 2.2 && !p.video.paused) {
        p.video.pause();
      }
    });
  };

  const buildPanels = (nextItems) => {
    disposePanelGroup();
    currentItems = [...nextItems];
    const n = currentItems.length;
    if (!n) {
      curvedZSpan = 0;
      return;
    }

    isRing = n >= 5;
    radius = 5.35;
    slotAngle = isRing ? (Math.PI * 2) / n : THREE.MathUtils.degToRad(44);
    // Keep hero panel balanced even when filtered down to 2-4 projects
    panelArc = Math.min(isRing ? slotAngle * 0.80 : slotAngle * 0.78, THREE.MathUtils.degToRad(38));
    const arcWidth = radius * panelArc;
    panelHeight = THREE.MathUtils.clamp(arcWidth / 1.6, 1.82, 2.34);

    // Subtle additive curved halo glow anchored right behind front active slot
    const haloGeo = new THREE.CylinderGeometry(
      radius - 0.16,
      radius - 0.16,
      panelHeight * 1.62,
      36,
      1,
      true,
      -panelArc * 0.78,
      panelArc * 1.56
    );
    haloMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERT,
      fragmentShader: HALO_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uIntensity: { value: 0.24 },
        uTime: { value: 0 }
      }
    });
    haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.y = 0.08;
    rootGroup.add(haloMesh);

    const framePadArc = 0.026;
    const framePadH = 0.20;
    const reflectH = panelHeight * 0.52;

    panels = currentItems.map((item, i) => {
      const group = new THREE.Group();
      group.rotation.y = i * slotAngle;

      // Real curved cylindrical segment geometry (48 horizontal segments)
      const videoGeo = new THREE.CylinderGeometry(
        radius,
        radius,
        panelHeight,
        48,
        16,
        true,
        -panelArc / 2,
        panelArc
      );
      if (i === 0) {
        videoGeo.computeBoundingBox();
        const bb = videoGeo.boundingBox;
        curvedZSpan = bb ? Number((bb.max.z - bb.min.z).toFixed(4)) : 0;
      }

      const frameGeo = new THREE.CylinderGeometry(
        radius - 0.025,
        radius - 0.025,
        panelHeight + framePadH,
        48,
        2,
        true,
        -(panelArc + framePadArc) / 2,
        panelArc + framePadArc
      );

      const reflectGeo = new THREE.CylinderGeometry(
        radius - 0.01,
        radius - 0.01,
        reflectH,
        36,
        1,
        true,
        -panelArc / 2,
        panelArc
      );

      const video = document.createElement("video");
      video.src = item.src;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.crossOrigin = "anonymous";
      video.preload = "metadata";
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");

      const videoTex = new THREE.VideoTexture(video);
      videoTex.colorSpace = THREE.SRGBColorSpace;
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      videoTex.generateMipmaps = false;

      let posterTex = fallbackTex;
      let hasPoster = 0;
      if (item.poster) {
        hasPoster = 1;
        posterTex = textureLoader.load(item.poster);
        posterTex.colorSpace = THREE.SRGBColorSpace;
        posterTex.minFilter = THREE.LinearFilter;
        posterTex.magFilter = THREE.LinearFilter;
      }

      const uniforms = {
        uVideoTex: { value: videoTex },
        uPosterTex: { value: posterTex },
        uHasPoster: { value: hasPoster },
        uVideoReady: { value: 0 },
        uVideoAspect: { value: 1.6 },
        uPanelAspect: { value: arcWidth / panelHeight },
        uFocus: { value: i === 0 ? 1 : 0 },
        uHover: { value: 0 },
        uPointerX: { value: 0 },
        uPointerY: { value: 0 },
        uVelocity: { value: 0 },
        uTime: { value: 0 }
      };

      const videoMat = new THREE.ShaderMaterial({
        vertexShader: PANEL_VERT,
        fragmentShader: PANEL_FRAG,
        uniforms,
        transparent: true,
        side: THREE.FrontSide
      });

      const frameMat = new THREE.ShaderMaterial({
        vertexShader: FRAME_VERT,
        fragmentShader: FRAME_FRAG,
        uniforms: {
          uFocus: { value: i === 0 ? 1 : 0 },
          uHover: { value: 0 }
        },
        transparent: true,
        side: THREE.FrontSide
      });

      const reflectMat = new THREE.ShaderMaterial({
        vertexShader: REFLECT_VERT,
        fragmentShader: REFLECT_FRAG,
        uniforms: {
          uVideoTex: { value: videoTex },
          uPosterTex: { value: posterTex },
          uHasPoster: { value: hasPoster },
          uVideoReady: { value: 0 },
          uVideoAspect: { value: 1.6 },
          uPanelAspect: { value: arcWidth / panelHeight },
          uFocus: { value: i === 0 ? 1 : 0 }
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide
      });

      const videoMesh = new THREE.Mesh(videoGeo, videoMat);
      videoMesh.userData.panelIndex = i;
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.userData.panelIndex = i;
      const reflectMesh = new THREE.Mesh(reflectGeo, reflectMat);
      reflectMesh.position.y = -(panelHeight / 2 + reflectH / 2 + framePadH * 0.56);

      group.add(frameMesh);
      group.add(videoMesh);
      group.add(reflectMesh);
      cylinderGroup.add(group);
      hitTargets.push(videoMesh);

      return {
        item,
        index: i,
        group,
        video,
        videoTex,
        posterTex,
        videoGeo,
        frameGeo,
        reflectGeo,
        videoMat,
        frameMat,
        reflectMat,
        videoReadyVal: 0,
        hoverVal: 0
      };
    });

    activeIdx = 0;
    displayPos = 0;
    velocity = 0;
    lastSyncedActive = 0;
    syncVideos();
    renderOnce(0);
    if (typeof onSelectChange === "function") onSelectChange(0);
  };

  const goTo = (nextIdx) => {
    const n = panels.length;
    if (!n) return;
    const clamped = isRing ? wrapIdx(nextIdx, n) : THREE.MathUtils.clamp(nextIdx, 0, n - 1);
    activeIdx = clamped;
    velocity = 0;
    if (activeIdx !== lastSyncedActive) {
      lastSyncedActive = activeIdx;
      if (typeof onSelectChange === "function") onSelectChange(activeIdx);
    }
    syncVideos();
    ensureRunning();
  };

  const updateHitTest = () => {
    if (!hitTargets.length || isDragging) {
      hoveredIdx = -1;
      return;
    }
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitTargets, false);
    if (hits.length) {
      const idx = hits[0].object.userData.panelIndex;
      hoveredIdx = typeof idx === "number" ? idx : -1;
      viewport.style.cursor = "pointer";
    } else {
      hoveredIdx = -1;
      viewport.style.cursor = isDragging ? "grabbing" : "grab";
    }
  };

  const renderOnce = (dt) => {
    const n = panels.length;
    if (!n) {
      renderer.clear();
      return;
    }

    elapsedTime += dt;
    ptrX += (tPtrX - ptrX) * Math.min(1, dt * 6.5);
    ptrY += (tPtrY - ptrY) * Math.min(1, dt * 6.5);

    if (!isDragging) {
      if (Math.abs(velocity) >= 0.45) {
        displayPos += velocity * dt;
        velocity *= Math.exp(-5.0 * dt);
        if (!isRing) {
          if (displayPos < -0.25) {
            displayPos = -0.25;
            velocity *= -0.25;
          } else if (displayPos > n - 0.75) {
            displayPos = n - 0.75;
            velocity *= -0.25;
          }
        }
        const nearest = isRing
          ? wrapIdx(Math.round(displayPos), n)
          : THREE.MathUtils.clamp(Math.round(displayPos), 0, n - 1);
        if (nearest !== activeIdx) {
          activeIdx = nearest;
          lastSyncedActive = activeIdx;
          if (typeof onSelectChange === "function") onSelectChange(activeIdx);
          syncVideos();
        }
      } else {
        // Smooth damped settle to nearest integer slot
        let target = activeIdx;
        if (isRing && n > 1) {
          const d = shortestDelta(activeIdx, displayPos, n, true);
          target = displayPos + d;
        }
        const diff = target - displayPos;
        displayPos += diff * Math.min(1, dt * 8.5) + velocity * dt * 0.25;
        velocity *= Math.exp(-10.0 * dt);
        if (Math.abs(diff) < 0.0008 && Math.abs(velocity) < 0.01) {
          displayPos = wrapIdx(activeIdx, n);
          velocity = 0;
        }
      }
    }

    // Rotate cylinder so displayPos panel faces camera (+Z)
    cylinderGroup.rotation.y = -displayPos * slotAngle;

    // Velocity-coupled motion juice: subtle pullback, roll banking, pointer tilt
    const absVel = Math.abs(velocity);
    rootGroup.position.z = -Math.min(0.42, absVel * 0.09);
    rootGroup.position.y = 0.14;
    rootGroup.rotation.z = THREE.MathUtils.clamp(velocity * 0.016, -0.055, 0.055);
    rootGroup.rotation.x = THREE.MathUtils.clamp(ptrY * 0.038, -0.042, 0.042);
    rootGroup.rotation.y = THREE.MathUtils.clamp(ptrX * 0.045, -0.052, 0.052);

    if (haloMat) {
      const hoverBoost = hoveredIdx === activeIdx ? 0.07 : 0;
      haloMat.uniforms.uIntensity.value = 0.20 + Math.min(0.14, absVel * 0.03) + hoverBoost;
      haloMat.uniforms.uTime.value = elapsedTime;
    }

    // Update each curved panel shader & live VideoTexture readiness
    panels.forEach((p, i) => {
      const d = Math.abs(shortestDelta(i, displayPos, n, isRing));
      const focus = THREE.MathUtils.clamp(1.0 - d * 0.72, 0.0, 1.0);
      const smoothFocus = focus * focus * (3 - 2 * focus);

      const ready = p.video.readyState >= 2 && p.video.videoWidth > 0;
      if (ready) {
        p.videoReadyVal += (1 - p.videoReadyVal) * Math.min(1, dt * 7.0 + 0.12);
        const asp = p.video.videoWidth / Math.max(1, p.video.videoHeight);
        p.videoMat.uniforms.uVideoAspect.value = asp;
        p.reflectMat.uniforms.uVideoAspect.value = asp;
      }

      const targetHover = i === hoveredIdx ? 1 : 0;
      p.hoverVal += (targetHover - p.hoverVal) * Math.min(1, dt * 9.0);

      const u = p.videoMat.uniforms;
      u.uVideoReady.value = p.videoReadyVal;
      u.uFocus.value = smoothFocus;
      u.uHover.value = p.hoverVal;
      u.uPointerX.value = ptrX;
      u.uPointerY.value = ptrY;
      u.uVelocity.value = velocity;
      u.uTime.value = elapsedTime;

      p.frameMat.uniforms.uFocus.value = smoothFocus;
      p.frameMat.uniforms.uHover.value = p.hoverVal;

      p.reflectMat.uniforms.uVideoReady.value = p.videoReadyVal;
      p.reflectMat.uniforms.uFocus.value = smoothFocus;
    });

    renderer.render(scene, camera);

    if (typeof onFrame === "function") {
      onFrame({ displayPos, activeIdx, velocity });
    }
  };

  const loop = (now) => {
    if (isDestroyed || isPaused || isOffscreen) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    renderOnce(dt);
    rafId = window.requestAnimationFrame(loop);
  };

  const ensureRunning = () => {
    if (isDestroyed || isPaused || isOffscreen || rafId !== null) return;
    lastTime = performance.now();
    rafId = window.requestAnimationFrame(loop);
  };

  // Input listeners
  const onPointerDown = (e) => {
    if (e.target.closest?.(".reel-nav")) return;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartPos = displayPos;
    lastDragX = e.clientX;
    lastDragTime = performance.now();
    velocity = 0;
    viewport.classList.add("is-dragging");
    viewport.style.cursor = "grabbing";
    ensureRunning();
  };

  const onPointerMove = (e) => {
    const rect = viewport.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    pointerNdc.set(nx, ny);
    tPtrX = THREE.MathUtils.clamp(nx, -1, 1);
    tPtrY = THREE.MathUtils.clamp(ny, -1, 1);

    if (!isDragging) {
      updateHitTest();
      return;
    }

    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 6) dragMoved = true;

    const now = performance.now();
    const stepDt = Math.max(0.008, (now - lastDragTime) / 1000);
    const stepDx = e.clientX - lastDragX;
    lastDragX = e.clientX;
    lastDragTime = now;

    const pxPerSlot = Math.max(190, rect.width * 0.25);
    const rawPos = dragStartPos - dx / pxPerSlot;
    displayPos = isRing ? rawPos : THREE.MathUtils.clamp(rawPos, -0.35, panels.length - 0.65);

    const instVel = -(stepDx / pxPerSlot) / stepDt;
    velocity = velocity * 0.55 + THREE.MathUtils.clamp(instVel, -10, 10) * 0.45;

    const nearest = isRing
      ? wrapIdx(Math.round(displayPos), panels.length)
      : THREE.MathUtils.clamp(Math.round(displayPos), 0, panels.length - 1);
    if (nearest !== activeIdx) {
      activeIdx = nearest;
      lastSyncedActive = activeIdx;
      if (typeof onSelectChange === "function") onSelectChange(activeIdx);
      syncVideos();
    }
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    viewport.classList.remove("is-dragging");
    viewport.style.cursor = "grab";

    if (!dragMoved) {
      const rect = viewport.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length) {
        const hitIdx = hits[0].object.userData.panelIndex;
        if (hitIdx === activeIdx) {
          if (typeof onInspect === "function") onInspect(activeIdx);
        } else {
          goTo(hitIdx);
        }
      }
    } else if (Math.abs(velocity) < 0.45) {
      const snapped = isRing
        ? wrapIdx(Math.round(displayPos), panels.length)
        : THREE.MathUtils.clamp(Math.round(displayPos), 0, panels.length - 1);
      goTo(snapped);
    }

    syncVideos();
    window.setTimeout(() => {
      dragMoved = false;
    }, 50);
  };

  const onPointerLeave = () => {
    tPtrX = 0;
    tPtrY = 0;
    hoveredIdx = -1;
    pointerNdc.set(99, 99);
  };

  const onWheel = (e) => {
    const useWheel = e.shiftKey || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2);
    if (!useWheel) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    velocity = THREE.MathUtils.clamp(velocity + delta * 0.015, -9, 9);
    ensureRunning();
  };

  const onResize = () => updateCameraFit();

  viewport.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp);
  viewport.addEventListener("pointerleave", onPointerLeave);
  viewport.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("resize", onResize);

  const io = "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          isOffscreen = !entries.some((en) => en.isIntersecting);
          syncVideos();
          if (!isOffscreen) ensureRunning();
        },
        { rootMargin: "220px 0px", threshold: 0.01 }
      )
    : null;
  io?.observe(viewport);

  updateCameraFit();
  buildPanels(items);
  ensureRunning();

  const getStats = () => ({
    active: !isDestroyed && !isPaused,
    isWebGL: true,
    mode: "webgl",
    meshCount: panels.length,
    segmentCount: 48,
    curvedZSpan,
    videoTexturesReady: panels.filter((p) => p.video.readyState >= 2 && p.video.videoWidth > 0).length,
    activeIdx,
    displayPos: Number(displayPos.toFixed(4)),
    velocity: Number(velocity.toFixed(4))
  });

  window.__REEL_3D__ = getStats();

  // Keep stats fresh via getter on window.__REEL_3D__
  Object.defineProperty(window, "__REEL_3D__", {
    configurable: true,
    get: getStats
  });

  return {
    setItems(nextItems) {
      buildPanels(nextItems);
      ensureRunning();
    },
    goTo,
    setPaused(flag) {
      isPaused = Boolean(flag);
      syncVideos();
      if (!isPaused) ensureRunning();
    },
    resize: updateCameraFit,
    getActiveIdx: () => activeIdx,
    getDisplayPos: () => displayPos,
    getStats,
    destroy() {
      isDestroyed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      io?.disconnect();
      viewport.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      viewport.removeEventListener("pointerleave", onPointerLeave);
      viewport.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      disposePanelGroup();
      fallbackTex.dispose();
      renderer.dispose();
      try {
        delete window.__REEL_3D__;
      } catch {
        window.__REEL_3D__ = null;
      }
    }
  };
}

window.__CREATE_CURVED_REEL__ = createCurvedReel;
window.dispatchEvent(new CustomEvent("preview-reel3d-ready"));
