import * as THREE from "three";

// A small, tileable noise source for the gas bands and the gaps in the rings.
// The GPU filters it, including mipmaps when the scene recedes on scroll.
export function makeNoise() {
  const data = new Uint8Array(256 * 256);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256;
  const map = new THREE.DataTexture(data, 256, 256, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export const vertex = /* glsl */ `
  varying vec3 vPosition;
  varying vec3 vNormal;
  void main() {
    vNormal = normalMatrix * normal;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const planet = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform vec3 uTint;
  varying vec3 vPosition;

  varying vec3 vNormal;
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    return texture2D(uNoise, (i + f*f*(3.0-2.0*f) + 0.5)/256.0).r - 0.5;
  }

  // Different wind speeds at each latitude shear the clouds into fine streaks.
  float clouds(vec2 p) {
    float sum = 0.0;
    float weight = 0.55;
    for (int i = 0; i < 6; i++) {
      sum += weight * noise(p);
      p = mat2(1.8, 1.0, -1.0, 1.8) * p + 19.0;
      weight *= 0.49;
    }
    return sum;
  }

  void main() {
    vec3 n = normalize(vPosition);
    vec3 viewNormal = normalize(vNormal);
    vec3 light = normalize(vec3(-0.76, 0.78, 0.14));
    float day = dot(viewNormal, light);
    float rim = 1.0 - max(viewNormal.z, 0.0);
    float t = uTime * 0.035;
    vec2 p = vec2(atan(n.x, n.z) + t, n.y);
    p.x += 0.16 * sin(8.0 * n.y + t);
    float wind = clouds(p * vec2(2.1, 4.0) + t);
    float vortex = clouds(p * vec2(4.0, 8.0) + 2.5 * wind);
    float latitude = p.y + 0.28 * wind + 0.08 * vortex;
    float bands = clouds(vec2(p.x * 2.0, latitude * 32.0));
    float silk = noise(vec2(p.x * 12.0, latitude * 300.0));
    float value = 0.47 + bands * 1.1 + vortex * 0.5 + silk * 0.22;

    vec3 indigo = mix(vec3(0.075, 0.025, 0.22), uTint, 0.22);
    vec3 sky = mix(vec3(0.16, 0.33, 0.98), vec3(0.18, 0.98, 1.0), smoothstep(0.12, 0.86, latitude));
    vec3 rose = mix(vec3(0.55, 0.18, 0.98), vec3(1.0, 0.48, 0.76), smoothstep(0.25, 0.8, value));
    vec3 tone = mix(rose, sky, smoothstep(-0.38, 0.45, latitude));
    vec3 gas = mix(indigo, tone, smoothstep(0.03, 0.67, value));
    gas = mix(gas, vec3(0.85, 0.97, 1.0), smoothstep(0.7, 1.1, value));

    vec3 color = gas * (0.1 + 0.94 * smoothstep(-0.48, 0.95, day));
    color += vec3(0.07, 0.02, 0.16) * (1.0 - smoothstep(-0.4, 0.3, day));
    vec3 air = mix(vec3(1.0, 0.28, 0.84), vec3(0.23, 0.9, 1.0), smoothstep(-0.5, 0.55, day));
    color += air * (0.74 * pow(rim, 3.5) + 0.58 * pow(rim, 14.0));
    color += vec3(0.7, 0.92, 1.0) * pow(max(day, 0.0), 6.0) * 0.48;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const rings = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform vec3 uTint;
  varying vec3 vPosition;

  float line(float d, float radius, float width) {
    return 1.0 - smoothstep(width, width + fwidth(d), abs(d - radius));
  }

  void main() {
    float d = length(vPosition.xy);
    float angle = atan(vPosition.y, vPosition.x);
    float grain = texture2D(uNoise, vec2(d * 1.45, 0.5)).r;
    float ice = texture2D(uNoise, vec2(d * 0.27, 0.1)).r;
    float belt = smoothstep(1.14, 1.39, d) * (1.0-smoothstep(1.58, 1.83, d));
    belt *= 0.16 + 0.65 * grain + 0.3 * ice;
    belt *= 1.0 - 0.96 * line(d, 1.53, 0.019);
    belt *= 1.0 - 0.7 * line(d, 1.34, 0.006);
    float strands = line(d, 1.14, 0.001) * 0.4 + line(d, 1.4, 0.004) * 0.72
      + line(d, 1.56, 0.002) * 0.65 + line(d, 1.79, 0.002) * 0.55
      + line(d, 1.85, 0.001) * 0.3 + line(d, 2.06, 0.001) * 0.6;
    float light = 0.73 + 0.27 * cos(angle * 2.0 - uTime * 0.12);
    vec3 tint = mix(vec3(0.34, 0.87, 1.0), vec3(1.0, 0.5, 0.89), smoothstep(-1.3, 1.3, vPosition.x));
    tint = mix(tint, uTint, 0.35 * ice);
    gl_FragColor = vec4(tint + 0.4 * strands, (belt + strands) * light);
  }
`;

export const halo = /* glsl */ `
  varying vec3 vPosition;
  void main() {
    vec2 p = vPosition.xy;
    float d = max(length(p) - 1.0, 0.0);
    float glow = exp(-d * 3.6) * 0.32 + exp(-d * 28.0) * 0.54;
    vec3 color = mix(vec3(0.7, 0.1, 1.0), vec3(0.14, 0.69, 1.0), smoothstep(-1.0, 1.0, p.y - p.x));
    gl_FragColor = vec4(color, glow);
  }
`;

export const starVertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uRatio;
  varying float vLight;
  varying float vSeed;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (2.0 + 4.0 * aSeed + 19.0 * pow(aSeed, 46.0)) * uRatio;
    vLight = 0.6 + 0.4 * sin(uTime * (0.4 + aSeed) + aSeed * 675.0);
    vSeed = aSeed;
  }
`;

export const starFragment = /* glsl */ `
  varying float vLight;
  varying float vSeed;
  void main() {
    vec2 p = abs(gl_PointCoord - 0.5);
    float r = length(p);
    float glow = exp(-r * 11.0);
    float flare = exp(-min(p.x, p.y) * 80.0) * exp(-r * 7.0);
    vec3 tone = mix(vec3(0.55,0.75,1.0), vec3(1.0,0.7,0.97), fract(vSeed * 14.0));
    gl_FragColor = vec4(tone, (glow + flare * smoothstep(0.96, 1.0, vSeed)) * vLight);
  }
`;
