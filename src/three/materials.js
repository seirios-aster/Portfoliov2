import * as THREE from "three";

// Holographic glass: a clear body with a coloured rim that shifts through the site's palette
// with the viewing angle, plus two soft highlights. Drawn twice (back faces, then front faces)
// so you see the far wall through the near one, like real glass. Cheap: no extra render pass.
const glassVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const glassFragment = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform vec3 uC;
  uniform float uOpacity;
  uniform float uLayer;
  uniform float uBack;
  uniform float uTime;
  uniform float uSoft;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec3 n = normalize(vN) * (uBack > 0.5 ? -1.0 : 1.0);
    vec3 v = normalize(vV);
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 2.2);
    float band = 0.5 + 0.5 * sin(6.2831 * (ndv * 1.25 + n.y * 0.3 + uTime * 0.025));
    vec3 film = mix(mix(uA, uB, band), uC, smoothstep(0.45, 1.0, rim));
    vec3 r = reflect(-v, n);
    float s1 = pow(max(dot(r, normalize(vec3(0.55, 0.75, 0.6))), 0.0), 90.0);
    float s2 = pow(max(dot(r, normalize(vec3(-0.7, -0.25, 0.65))), 0.0), 18.0) * 0.3;
    vec3 col = film * (0.28 + rim * 1.5) + vec3(s1 + s2);
    // uSoft (0..1): near the Ask Bu button the highlights melt away and the rim
    // goes hazy, so the object looks softened, as if it's being pulled in.
    float a = (0.05 + rim * mix(0.8, 0.3, uSoft) + (s1 + s2) * (1.0 - uSoft)) * uOpacity * uLayer;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

export const makeGlass = ([a, b, c], back = false) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: new THREE.Color(a) },
      uB: { value: new THREE.Color(b) },
      uC: { value: new THREE.Color(c) },
      uOpacity: { value: 1 },
      uSoft: { value: 0 },
      uLayer: { value: back ? 0.45 : 1 },
      uBack: { value: back ? 1 : 0 },
      uTime: { value: 0 },
    },
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
    transparent: true,
    depthWrite: false,
    side: back ? THREE.BackSide : THREE.FrontSide,
  });

// Shapes are sized to fit inside a circle of radius 1 so they match their physics bodies.
export const makeGeometries = (mobile) => {
  const q = mobile ? 0.5 : 0.75;
  const seg = (n) => Math.max(8, Math.round(n * q));
  const capsule = new THREE.CapsuleGeometry(0.4, 0.9, seg(16), seg(40));
  capsule.rotateZ(Math.PI / 4);
  return {
    sphere: new THREE.SphereGeometry(0.9, seg(64), seg(48)),
    torus: new THREE.TorusGeometry(0.7, 0.28, seg(48), seg(128)),
    ring: new THREE.TorusGeometry(0.86, 0.1, seg(24), seg(160)),
    capsule,
    box: roundedBox(1.15, 0.26, seg(5)),
  };
};

// A rounded cube: a subdivided box with its corners pulled onto spheres.
const roundedBox = (size, radius, steps) => {
  const g = new THREE.BoxGeometry(size, size, size, steps * 2, steps * 2, steps * 2);
  const p = g.attributes.position;
  const inner = size / 2 - radius;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(THREE.MathUtils.clamp(v.x, -inner, inner), THREE.MathUtils.clamp(v.y, -inner, inner), THREE.MathUtils.clamp(v.z, -inner, inner));
    v.sub(c).normalize().multiplyScalar(radius).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

// Soft, round, twinkling dust (replaces the old square points).
const dustVertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPR;
  uniform float uMotion;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.07 + aSeed * 6.2831) * 0.18 * uMotion;
    p.y += cos(uTime * 0.05 + aSeed * 12.0) * 0.22 * uMotion;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPR * (7.0 / -mv.z);
    float tw = 0.6 + 0.4 * sin(uTime * (0.5 + aSeed) + aSeed * 40.0) * uMotion;
    vAlpha = tw * (aSize > 9.0 ? 0.28 : 0.85);
    vSeed = aSeed;
  }
`;

const dustFragment = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform vec3 uC;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    vec3 col = vSeed < 0.34 ? uA : (vSeed < 0.67 ? uB : uC);
    gl_FragColor = vec4(mix(col, vec3(1.0), 0.35), a * vAlpha);
    #include <colorspace_fragment>
  }
`;

export const makeDust = ([a, b, c], pr, motion) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: new THREE.Color(a) },
      uB: { value: new THREE.Color(b) },
      uC: { value: new THREE.Color(c) },
      uTime: { value: 0 },
      uPR: { value: pr },
      uMotion: { value: motion ? 1 : 0 },
    },
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

// A soft round glow texture for the halo behind the big blob.
export const makeGlowTexture = () => {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  [[0, 1], [0.18, 0.62], [0.4, 0.26], [0.65, 0.08], [1, 0]].forEach(([o, a]) => grd.addColorStop(o, `rgba(255,255,255,${a})`));
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
