/* ==========================================================================
   KINETIC EDITORIAL HYBRID — Living 3D Iridescent Orb (v28)
   OFF+BRAND-inspired persistent WebGL pearlescent sphere with organic
   Simplex vertex breathing, swirling multi-lobe iridescence, Fresnel sheen,
   feathered silhouette, and soft atmospheric aura halo
   ========================================================================== */
import * as THREE from "three";

const ORB_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScrollVel;
  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vPos;
  varying float vNoise;

  // Compact 3D Simplex noise (Ashima Arts)
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main() {
    float t = uTime * 0.28;
    float velBoost = clamp(abs(uScrollVel) * 0.015, 0.0, 0.04);
    float n1 = snoise(normal * 1.15 + vec3(t, -t * 0.7, t * 0.55));
    float n2 = snoise(normal * 2.05 + vec3(-t * 0.65, t * 0.9, uPointer.x * 0.4));
    float disp = (n1 * 0.036 + n2 * 0.014) * (1.0 + velBoost * 8.0);

    vec3 displaced = position + normal * disp;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);

    vPos = displaced;
    vNoise = n1 * 0.6 + n2 * 0.4;
    vNormal = normalize(mat3(modelMatrix) * (normal + vec3(n2 * 0.06, n1 * 0.06, 0.0)));
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ORB_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vPos;
  varying float vNoise;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.2);

    float t = uTime * 0.34;

    // OFF+BRAND pearlescent iridescent color palette
    vec3 pearl = vec3(1.000, 0.972, 0.950);
    vec3 peach = vec3(0.965, 0.608, 0.478);
    vec3 amber = vec3(0.969, 0.835, 0.459);
    vec3 coral = vec3(0.945, 0.467, 0.631);
    vec3 sky   = vec3(0.506, 0.788, 0.957);

    // Swirling internal lobes oriented across the 3D surface
    vec3 p = normalize(vPos);
    float w1 = smoothstep(-0.45, 0.68, dot(p, normalize(vec3(cos(t * 0.9), sin(t * 0.7), 0.55))) + vNoise * 0.35);
    float w2 = smoothstep(-0.35, 0.75, dot(p, normalize(vec3(-sin(t * 0.65), cos(t * 0.8), 0.35))) - vNoise * 0.25);
    float w3 = smoothstep(-0.25, 0.80, dot(p, normalize(vec3(sin(t * 0.5 + 1.8), -0.6, cos(t * 0.6)))) + vNoise * 0.3);
    float w4 = smoothstep(-0.20, 0.85, dot(p, normalize(vec3(0.65 + uPointer.x * 0.25, 0.45 - uPointer.y * 0.25, 0.5))));

    vec3 col = pearl;
    col = mix(col, peach, w1 * 0.82);
    col = mix(col, amber, w2 * 0.66);
    col = mix(col, coral, w3 * 0.58);
    col = mix(col, sky, fresnel * 0.85 + smoothstep(0.35, 0.95, -p.x * 0.4 - p.y * 0.5 + vNoise * 0.2) * 0.45);

    // Velvety subsurface highlight tracking cursor
    vec3 lightDir = normalize(vec3(-0.48 + uPointer.x * 0.35, 0.56 - uPointer.y * 0.28, 0.92));
    float diff = clamp(dot(N, lightDir) * 0.5 + 0.5, 0.0, 1.0);
    col = mix(col * 0.92, col * 1.06 + pearl * 0.22, pow(diff, 2.0));

    // Soft glass specular glint
    vec3 H = normalize(lightDir + V);
    float spec = pow(max(dot(N, H), 0.0), 18.0);
    col += pearl * spec * 0.42;

    // Gentle iridescent Fresnel edge brightening
    vec3 edgeGlow = mix(peach, sky, clamp(p.x * 0.5 + 0.5 + sin(t) * 0.2, 0.0, 1.0));
    col = mix(col, edgeGlow, fresnel * 0.34);

    // Feathered soft silhouette so the sphere melts into warm stone (#E5E4E0)
    float edgeFeather = smoothstep(0.0, 0.30, ndotv);
    float alpha = edgeFeather * uAlpha;
    if (alpha <= 0.003) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

const AURA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float glow = exp(-r * r * 3.1) * smoothstep(1.0, 0.32, r);
    vec3 peach = vec3(0.965, 0.659, 0.541);
    vec3 sky   = vec3(0.541, 0.784, 0.949);
    vec3 col = mix(peach, sky, smoothstep(-0.8, 0.8, p.x + sin(uTime * 0.32) * 0.25));
    float alpha = glow * 0.26 * uAlpha;
    if (alpha <= 0.002) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createLivingOrb({ canvas, ring }) {
  if (!canvas) return null;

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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  // Generous Z frustum so the 3D sphere (scaled up to baseR ~280-420px) stays
  // strictly inside [near, far] with true 1:1:1 X/Y/Z spherical normals.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2800);
  camera.position.z = 1400;

  const orbGroup = new THREE.Group();
  scene.add(orbGroup);

  const orbGeo = new THREE.IcosahedronGeometry(1.0, 48);
  const orbMat = new THREE.ShaderMaterial({
    vertexShader: ORB_VERT,
    fragmentShader: ORB_FRAG,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0.96 },
      uScrollVel: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) }
    }
  });
  const orbMesh = new THREE.Mesh(orbGeo, orbMat);
  orbGroup.add(orbMesh);

  const auraGeo = new THREE.PlaneGeometry(3.2, 3.2);
  const auraMat = new THREE.ShaderMaterial({
    vertexShader: AURA_VERT,
    fragmentShader: AURA_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0.96 }
    }
  });
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.position.z = -1.3;
  orbGroup.add(auraMesh);

  // Shared mutable state driven smoothly by GSAP ScrollTrigger in motion.js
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

  let width = 1440;
  let height = 900;
  let rafId = null;
  let isDestroyed = false;
  let lastTime = performance.now();

  const resize = () => {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
  };

  const onPointerMove = (e) => {
    state.tmx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    state.tmy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  const draw = (now = performance.now()) => {
    if (isDestroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    state.t += dt;
    state.mx += (state.tmx - state.mx) * Math.min(1, dt * 3.5);
    state.my += (state.tmy - state.my) * Math.min(1, dt * 3.5);
    state.scrollVel *= Math.exp(-6.0 * dt);

    const baseR = Math.min(width, height) * (width < 768 ? 0.36 : 0.335) * state.rScale;
    const cx = (state.x - 0.5) * width + state.mx * 26;
    const cy = (0.5 - state.y) * height - state.my * 20;

    orbGroup.position.set(cx, cy, 0);
    orbGroup.scale.set(baseR, baseR, baseR);

    orbMat.uniforms.uTime.value = state.t;
    orbMat.uniforms.uAlpha.value = state.alpha;
    orbMat.uniforms.uScrollVel.value = state.scrollVel;
    orbMat.uniforms.uPointer.value.set(state.mx, state.my);

    auraMat.uniforms.uTime.value = state.t;
    auraMat.uniforms.uAlpha.value = state.alpha;

    if (ring) {
      ring.style.transform = `translate(calc(-50% + ${((state.x - 0.5) * 34 + state.mx * 10).toFixed(1)}vw), calc(-50% + ${((state.y - 0.5) * 26 + state.my * 8).toFixed(1)}vh)) rotate(${(state.ringRot + state.t * 3.2).toFixed(2)}deg)`;
      ring.style.opacity = String(Math.max(0.18, Math.min(0.95, state.alpha)).toFixed(2));
    }

    renderer.render(scene, camera);
  };

  const loop = (now) => {
    if (isDestroyed || document.hidden) {
      rafId = null;
      return;
    }
    draw(now);
    rafId = window.requestAnimationFrame(loop);
  };

  const onVisibilityChange = () => {
    if (!document.hidden && rafId === null && !isDestroyed) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(loop);
    }
  };

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);

  draw();
  rafId = window.requestAnimationFrame(loop);

  const api = {
    state,
    isWebGL: true,
    draw,
    destroy() {
      isDestroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      orbGeo.dispose();
      orbMat.dispose();
      auraGeo.dispose();
      auraMat.dispose();
      renderer.dispose();
    }
  };

  window.__AMBIENT_ORB__ = api;
  return api;
}

window.__CREATE_LIVING_ORB__ = createLivingOrb;
window.dispatchEvent(new CustomEvent("preview-orb3d-ready"));
