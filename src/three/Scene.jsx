import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { KEYS, sampleScene } from "../lib/sceneKeys";
import { pointer, prefersReducedMotion, scrollState } from "../lib/scroll";
import { halo, makeNoise, planet, rings, starFragment, starVertex, vertex } from "./materials";

const { damp } = THREE.MathUtils;

function Starfield({ ratio, reduced }) {
  const stars = useRef();
  const { width, height } = useThree((s) => s.size);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uRatio: { value: 1 } }), []);
  const count = 1400;
  const [positions, seeds] = useMemo(() => {
    const xyz = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      xyz[3 * i] = Math.random() - 0.5;
      xyz[3 * i + 1] = Math.random() - 0.5;
      seeds[i] = Math.random();
    }
    return [xyz, seeds];
  }, []);

  useFrame(({ clock }, dt) => {
    uniforms.uRatio.value = ratio;
    if (reduced) return;
    uniforms.uTime.value = clock.elapsedTime;
    const p = stars.current.position;
    p.x = damp(p.x, -pointer.x * 24, 2, dt);
    p.y = damp(p.y, scrollState.progress * height * 0.32 - pointer.y * 20, 2, dt);
  });

  return (
    <points ref={stars} position={[0, 0, -950]} scale={[width * 1.1, height * 1.8, 1]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial uniforms={uniforms} vertexShader={starVertex} fragmentShader={starFragment}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function PlanetSystem({ reduced }) {
  const system = useRef();
  const orbit = useRef();
  const axis = useRef();
  const { width, height } = useThree((s) => s.size);
  const radius = Math.min(width * 0.134, height * 0.224, 230);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uNoise: { value: makeNoise() },
    uTint: { value: new THREE.Vector3(KEYS[0].r, KEYS[0].g, KEYS[0].b).divideScalar(255) },
  }), []);
  useEffect(() => () => uniforms.uNoise.value.dispose(), [uniforms]);

  useFrame(({ clock }, dt) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    const pose = sampleScene(scrollState.section);
    const group = system.current;
    const x = pose.x * Math.min(width * 0.77, 1100);
    const y = pose.y * height;
    group.position.x = damp(group.position.x, x + pointer.x * 21, 3, dt);
    group.position.y = damp(group.position.y, y + pointer.y * 14 + 7 * Math.sin(t * 0.4), 3, dt);
    group.scale.setScalar(damp(group.scale.x, radius * pose.s / KEYS[0].s, 3, dt));
    axis.current.rotation.z = damp(axis.current.rotation.z, 0.43 + pointer.x * 0.09 - scrollState.progress * 0.85, 2, dt);
    axis.current.rotation.x = damp(axis.current.rotation.x, 0.18 - pointer.y * 0.09 + 0.045 * Math.sin(t * 0.2), 2, dt);
    orbit.current.rotation.z = 0.24 + t * 0.08 + scrollState.progress * 2;
    uniforms.uTime.value = t;
    uniforms.uTint.value.set(pose.r, pose.g, pose.b).divideScalar(255);
  });

  return (
    <group ref={system} position={[Math.min(width * 0.23, 330), 0, 0]} scale={radius}>
      <mesh position={[0, 0, -2.2]} renderOrder={1}>
        <planeGeometry args={[5, 5]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <group ref={axis} rotation={[0.18, 0, 0.43]}>
        <mesh>
          <sphereGeometry args={[1, 128, 96]} />
          <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={planet} />
        </mesh>
        <group rotation-x={-Math.PI / 2 + 0.11}>
          <mesh renderOrder={2}>
            <ringGeometry args={[1.08, 2.12, 320]} />
            <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={rings}
              transparent side={THREE.DoubleSide} depthWrite={false} forceSinglePass />
          </mesh>
          <group ref={orbit}>
            <mesh position={[2.06, 0, 0]}>
              <sphereGeometry args={[0.075, 32, 24]} />
              <meshStandardMaterial color="#ded3ff" />
            </mesh>
            <mesh position={[-1.7, -1.16, 0]}>
              <sphereGeometry args={[0.05, 24, 16]} />
              <meshStandardMaterial color="#9deaff" />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

// Keep the scene below 60 Hz even on high refresh displays.
function FrameCap() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf;
    let last = 0;
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - last < 1000 / 60 - 1) return;
      last = now;
      invalidate();
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [invalidate]);
  return null;
}

export default function Scene({ onReady, onFailure }) {
  const reduced = prefersReducedMotion();
  const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const [ratio, setRatio] = useState(maxDpr);
  const canvas = useRef();
  useEffect(() => {
    const el = canvas.current;
    el.addEventListener("webglcontextlost", onFailure);
    return () => el.removeEventListener("webglcontextlost", onFailure);
  }, [onFailure]);

  return (
    <Canvas ref={canvas} orthographic camera={{ position: [0, 0, 1200], far: 3000 }}
      dpr={ratio} frameloop="demand" onCreated={onReady}>
      {!reduced && <FrameCap />}
      <PerformanceMonitor
        onDecline={() => setRatio((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setRatio(maxDpr)}
        flipflops={3}
        onFallback={() => setRatio(0.75)}
      />
      <ambientLight intensity={0.18} />
      <directionalLight position={[-3, 4, 2]} intensity={4} color="#b8eaff" />
      <directionalLight position={[3, -2, -3]} intensity={2} color="#cc7aff" />
      <Starfield ratio={ratio} reduced={reduced} />
      <PlanetSystem reduced={reduced} />
    </Canvas>
  );
}
