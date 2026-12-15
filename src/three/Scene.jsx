import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshDistortMaterial, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { attachInput } from "../lib/floatInput";
import { createWorld, resizeWorld, stepWorld } from "../lib/physics";
import { pointer, prefersReducedMotion, scrollState } from "../lib/scroll";
import { makeDust, makeGeometries, makeGlass, makeGlowTexture } from "./materials";

// The site's colours.
const C = {
  cyan: "#67e8f9",
  sky: "#22d3ee",
  violet: "#a78bfa",
  indigo: "#7c6cff",
  pink: "#f472b6",
  blue: "#60a5fa",
  emerald: "#34d399",
};

// One keyframe per section (hero, projects, about, experience, skills, contact).
// x/y are fractions of the visible width/height; s is the blob size.
const KEYS = [
  { x: 0.3, y: 0.0, s: 0.85, color: C.indigo, distort: 0.36 }, // hero: right of the headline
  { x: 0.32, y: 0.2, s: 0.6, color: C.pink, distort: 0.38 }, // projects: top-right
  { x: 0.4, y: 0.24, s: 0.42, color: C.sky, distort: 0.3 }, // about: top-right corner
  { x: -0.3, y: -0.24, s: 0.5, color: C.violet, distort: 0.4 }, // experience: under the sticky heading
  { x: 0.3, y: 0.06, s: 0.55, color: C.emerald, distort: 0.28 }, // skills: behind the glass cards
  { x: 0.25, y: 0.0, s: 0.8, color: C.blue, distort: 0.44 }, // contact: behind the form
];

const smooth = (t) => t * t * (3 - 2 * t);
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const damp = THREE.MathUtils.damp;

const sample = (mobile) => {
  const f = scrollState.section;
  const i = Math.min(KEYS.length - 1, Math.floor(f));
  const j = Math.min(KEYS.length - 1, i + 1);
  const t = smooth(f - i);
  const a = KEYS[i];
  const b = KEYS[j];
  const lerp = (k) => a[k] + (b[k] - a[k]) * t;
  tmpA.set(a.color).lerp(tmpB.set(b.color), t);
  return {
    x: lerp("x") * (mobile ? 0.3 : 1),
    y: lerp("y") + (mobile && f < 1 ? -0.16 : 0),
    s: lerp("s") * (mobile ? 0.9 : 1),
    distort: lerp("distort"),
    color: tmpA,
  };
};

// The big iridescent blob that travels between sections, with a soft glow behind it.
const Blob = ({ reduced, low }) => {
  const group = useRef();
  const mesh = useRef();
  const mat = useRef();
  const halo = useRef();
  const glow = useMemo(makeGlowTexture, []);
  const { viewport } = useThree();
  const mobile = viewport.aspect < 0.8;
  const unit = Math.min(viewport.width, viewport.height) * 0.36;

  useEffect(() => () => glow.dispose(), [glow]);

  useFrame((state, dt) => {
    const k = sample(mobile);
    const g = group.current;
    g.position.x = damp(g.position.x, k.x * viewport.width + pointer.x * 0.25, 3, dt);
    g.position.y = damp(g.position.y, k.y * viewport.height + pointer.y * 0.18, 3, dt);
    const s = damp(g.scale.x, k.s * unit, 3, dt);
    g.scale.setScalar(s);
    g.rotation.y = damp(g.rotation.y, pointer.x * 0.6 + scrollState.progress * Math.PI * 2, 2.5, dt);
    g.rotation.x = damp(g.rotation.x, -pointer.y * 0.4 + scrollState.progress * Math.PI, 2.5, dt);
    if (!reduced) mesh.current.rotation.z += dt * 0.06;
    mat.current.color.lerp(k.color, 1 - Math.exp(-3 * dt));
    mat.current.distort = damp(mat.current.distort, reduced ? 0.22 : k.distort, 2, dt);

    const h = halo.current;
    h.position.set(g.position.x, g.position.y, -1.4);
    h.scale.setScalar(s * 3.4);
    h.material.color.copy(mat.current.color);
    h.material.opacity = 0.32 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.6) * 0.04);
  });

  return (
    <>
      <mesh ref={halo} renderOrder={-1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.32} toneMapped={false} />
      </mesh>
      <group ref={group} scale={unit}>
        <mesh ref={mesh}>
          <icosahedronGeometry args={[1, mobile || low ? 14 : 28]} />
          <MeshDistortMaterial
            ref={mat}
            color={KEYS[0].color}
            speed={reduced ? 0 : 1}
            distort={0.34}
            roughness={0.08}
            metalness={0.2}
            clearcoat={low ? 0 : 1}
            clearcoatRoughness={0.08}
            iridescence={low ? 0 : 1}
            iridescenceIOR={1.35}
            iridescenceThicknessRange={[120, 620]}
            envMapIntensity={1.45}
            transparent={mobile}
            opacity={mobile ? 0.55 : 1}
          />
        </mesh>
      </group>
    </>
  );
};

// The objects you can knock around. r is the radius in CSS pixels on a 1440px-wide screen,
// hx/hy is the spot each one floats back to (fractions of the screen).
const FLOATERS = [
  { shape: "torus", r: 62, hx: 0.075, hy: 0.32, colors: [C.cyan, C.violet, C.pink] },
  { shape: "sphere", r: 42, hx: 0.925, hy: 0.24, colors: [C.violet, C.pink, C.cyan] },
  { shape: "ring", r: 54, hx: 0.93, hy: 0.66, colors: [C.cyan, C.blue, C.violet] },
  { shape: "capsule", r: 46, hx: 0.06, hy: 0.74, colors: [C.pink, C.violet, C.cyan] },
  { shape: "box", r: 38, hx: 0.86, hy: 0.72, colors: [C.emerald, C.cyan, C.violet] },
  { shape: "sphere", r: 26, hx: 0.15, hy: 0.93, colors: [C.cyan, C.pink, C.violet] },
  { shape: "torus", r: 30, hx: 0.82, hy: 0.42, colors: [C.violet, C.cyan, C.pink] },
];

const floaterDefs = (mobile, low, width) => {
  const scale = mobile ? 0.62 : THREE.MathUtils.clamp(width / 1440, 0.8, 1.15);
  return FLOATERS.slice(0, mobile || low ? 5 : FLOATERS.length).map((d, i) => ({ ...d, r: Math.round(d.r * scale), seed: i * 0.37 }));
};

const Floaters = ({ reduced, mobile, low, geos }) => {
  const { size, viewport } = useThree();
  const defs = useMemo(() => floaterDefs(mobile, low, size.width), [mobile, low]); // eslint-disable-line react-hooks/exhaustive-deps
  const world = useMemo(() => createWorld(defs, size.width, size.height), [defs]); // eslint-disable-line react-hooks/exhaustive-deps
  const mats = useMemo(() => defs.map((d) => [makeGlass(d.colors, true), makeGlass(d.colors)]), [defs]);
  const outer = useRef([]);
  const inner = useRef([]);
  const input = useRef(null);

  useEffect(() => resizeWorld(world, size.width, size.height), [world, size.width, size.height]);
  useEffect(() => () => mats.flat().forEach((m) => m.dispose()), [mats]);
  useEffect(() => {
    if (reduced) return undefined;
    const handle = attachInput(world, { mobile });
    input.current = handle;
    return () => {
      handle.destroy();
      input.current = null;
    };
  }, [world, reduced, mobile]);

  useFrame((state, dt) => {
    const d = Math.min(dt, 1 / 30);
    if (input.current) stepWorld(world, d, input.current.frame(d));
    const k = viewport.width / size.width;
    const t = state.clock.elapsedTime;
    world.bodies.forEach((b, i) => {
      const o = outer.current[i];
      if (!o) return;
      o.position.set((b.x - size.width / 2) * k, -(b.y - size.height / 2) * k, 0);
      o.scale.setScalar(b.r * k * (1 - b.soft * 0.12));
      o.rotation.z = -b.angle;
      if (!reduced) {
        inner.current[i].rotation.x = Math.sin(t * 0.2 + b.seed * 7) * 0.6;
        inner.current[i].rotation.y += d * (0.14 + b.seed * 0.05);
      }
      // Fade a little while it slips behind a card, brighten while held.
      // Near the Ask Bu button it fades and goes soft, as if pulled into the horizon.
      const target = (b.ghost ? 0.4 : b.held ? 1.2 : 1) * (1 - b.soft * 0.5);
      for (const m of mats[i]) {
        m.uniforms.uOpacity.value = damp(m.uniforms.uOpacity.value, target, 5, d);
        m.uniforms.uSoft.value = b.soft;
        m.uniforms.uTime.value = t;
      }
    });
  });

  return defs.map((def, i) => (
    <group key={i} ref={(el) => (outer.current[i] = el)}>
      <group ref={(el) => (inner.current[i] = el)} rotation={[def.seed * 2, def.seed * 5, 0]}>
        <mesh geometry={geos[def.shape]} material={mats[i][0]} renderOrder={2} />
        <mesh geometry={geos[def.shape]} material={mats[i][1]} renderOrder={3} />
      </group>
    </group>
  ));
};

// A few dim glass shapes far behind everything, drifting slowly with a little parallax for depth.
const DEPTH = [
  { shape: "torus", x: -0.28, y: 0.26, z: -6, s: 0.95, par: 0.5, colors: [C.violet, C.cyan, C.pink] },
  { shape: "sphere", x: 0.3, y: -0.28, z: -7, s: 0.7, par: 0.35, colors: [C.cyan, C.violet, C.pink] },
  { shape: "ring", x: 0.04, y: -0.46, z: -5, s: 0.85, par: 0.6, colors: [C.pink, C.violet, C.cyan] },
];

const DepthShapes = ({ reduced, geos }) => {
  const { viewport } = useThree();
  const refs = useRef([]);
  const mats = useMemo(
    () =>
      DEPTH.map((d) => {
        const pair = [makeGlass(d.colors, true), makeGlass(d.colors)];
        pair.forEach((m) => (m.uniforms.uOpacity.value = 0.42));
        return pair;
      }),
    []
  );
  useEffect(() => () => mats.flat().forEach((m) => m.dispose()), [mats]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const o = DEPTH[i];
      const persp = (6 - o.z) / 6;
      const move = reduced ? 0 : 1;
      const x = o.x * viewport.width * persp + move * (Math.sin(t * 0.08 + i * 2) * 0.4 - pointer.x * 0.3 * o.par);
      const y = (o.y + move * (scrollState.progress - 0.5) * o.par * 0.6) * viewport.height * persp + move * (Math.cos(t * 0.06 + i) * 0.35 - pointer.y * 0.2 * o.par);
      g.position.x = damp(g.position.x, x, 2, dt);
      g.position.y = damp(g.position.y, y, 2, dt);
      if (!reduced) {
        g.rotation.x += dt * 0.05;
        g.rotation.y += dt * 0.07;
      }
      for (const m of mats[i]) m.uniforms.uTime.value = t;
    });
  });

  return DEPTH.map((o, i) => (
    <group key={i} ref={(el) => (refs.current[i] = el)} position={[o.x * viewport.width, o.y * viewport.height, o.z]} scale={o.s} rotation={[i, i * 2, 0]}>
      <mesh geometry={geos[o.shape]} material={mats[i][0]} renderOrder={0} />
      <mesh geometry={geos[o.shape]} material={mats[i][1]} renderOrder={1} />
    </group>
  ));
};

const Dust = ({ count, reduced, pr }) => {
  const ref = useRef();
  const { viewport } = useThree();
  const geo = useMemo(() => {
    const p = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * viewport.width * 2.2;
      p[i * 3 + 1] = (Math.random() - 0.5) * viewport.height * 3;
      p[i * 3 + 2] = -1 - Math.random() * 6;
      // Mostly fine specks, with a few big soft bokeh dots.
      size[i] = Math.random() < 0.07 ? 10 + Math.random() * 14 : 1.5 + Math.random() * 3.5;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => makeDust([C.cyan, C.violet, C.pink], pr, !reduced), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  useFrame((state, dt) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uPR.value = pr;
    const pts = ref.current;
    if (!reduced) pts.rotation.y += dt * 0.008;
    pts.position.y = damp(pts.position.y, scrollState.progress * viewport.height * 0.8, 3, dt);
  });

  return <points ref={ref} geometry={geo} material={mat} />;
};

// Draws at most 60 frames a second, even on 90 and 120 Hz screens (twice the work
// for a background nobody can tell apart), and nothing at all while the tab is hidden.
const FrameCap = ({ fps = 60 }) => {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const step = 1000 / fps - 1;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || t - last < step) return;
      last = t;
      invalidate();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, fps]);
  return null;
};

// Phones and lower-powered laptops get a lighter scene: fewer, simpler shapes and
// a lower drawing resolution.
const isLowPower = () => {
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  return cores <= 4 || memory <= 4 || !!navigator.connection?.saveData;
};

const Scene = ({ onReady }) => {
  const reduced = prefersReducedMotion();
  const [mobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  const [low] = useState(isLowPower);
  const maxDpr = mobile || low ? 1 : 1.5;
  const [dpr, setDpr] = useState(() => Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, maxDpr));
  const geos = useMemo(() => makeGeometries(mobile || low), [mobile, low]);

  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos]);

  return (
    <Canvas
      dpr={dpr}
      frameloop='demand'
      camera={{ position: [0, 0, 6], fov: 45 }}
      gl={{ antialias: !(mobile || low), alpha: true, powerPreference: "high-performance" }}
      onCreated={() => onReady?.()}
    >
      <FrameCap />
      {/* Drop the resolution on slower devices so it stays smooth. */}
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, Math.min(d, 1) - 0.25))} onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, maxDpr))} flipflops={3} onFallback={() => setDpr(0.75)} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      {/* Procedural studio lighting: no HDR download needed. */}
      <Environment resolution={mobile || low ? 128 : 256} frames={1}>
        <Lightformer form='ring' intensity={4} color={C.violet} position={[0, 3, -6]} scale={6} />
        <Lightformer form='rect' intensity={3} color={C.sky} position={[-6, 0, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form='rect' intensity={3} color={C.pink} position={[6, -1, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form='circle' intensity={2} color='#ffffff' position={[0, -4, 4]} scale={4} />
      </Environment>
      <Dust count={mobile || low ? 160 : 420} reduced={reduced} pr={dpr} />
      <DepthShapes reduced={reduced} geos={geos} />
      <Blob reduced={reduced} low={low} />
      <Floaters reduced={reduced} mobile={mobile} low={low} geos={geos} />
    </Canvas>
  );
};

export default Scene;
