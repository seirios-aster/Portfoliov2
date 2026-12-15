import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Component, Suspense, lazy, useCallback, useState } from "react";

import RendererComparison from "./RendererComparison";

const RustScene = lazy(() => import("../rust/RustScene"));
const ThreeScene = lazy(() => import("../three/Scene"));

const hasWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
};

// A failed lazy import or render leaves the CSS background in place.
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    this.props.onFailure(err);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Large soft colour glows that drift slowly and move at different speeds as you scroll.
const ORBS = [
  { cls: "bg-orb-1", shift: "-14vh" },
  { cls: "bg-orb-2", shift: "-26vh" },
  { cls: "bg-orb-3", shift: "-38vh" },
];

const Orb = ({ cls, shift, progress, reduce }) => {
  const y = useTransform(progress, [0, 1], ["0vh", reduce ? "0vh" : shift]);
  return (
    <motion.div className={`bg-orb ${cls}`} style={{ y }}>
      <span />
    </motion.div>
  );
};

const Orbs = () => {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  return ORBS.map((o) => <Orb key={o.cls} {...o} progress={scrollYProgress} reduce={reduce} />);
};

const Background = () => {
  const [renderer] = useState(() => new URLSearchParams(window.location.search).get("renderer"));
  const rust = renderer !== "three";
  const Scene = rust ? RustScene : ThreeScene;
  const [failed, setFailed] = useState(() => !rust && !hasWebGL());
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback((error) => {
    console.warn("Background renderer unavailable", error);
    setFailed(true);
  }, []);
  const status = failed ? "CSS" : !ready ? "Loading" : rust ? "Rust" : "Three.js";

  return (
    <>
      {(renderer === "rust" || renderer === "three") && <RendererComparison rust={rust} status={status} />}
      <div aria-hidden='true' className='pointer-events-none fixed inset-0 z-0 overflow-hidden'>
        <div className='bg-aurora absolute inset-0' />
        <Orbs />
        {(!ready || failed) && <div className='css-blob' />}
        {!failed && (
          <SceneBoundary onFailure={onFailure}>
            <Suspense fallback={null}>
              <div className={`absolute inset-0 transition-opacity duration-[1500ms] ${ready ? "opacity-100" : "opacity-0"}`}>
                <Scene onReady={onReady} onFailure={onFailure} />
              </div>
            </Suspense>
          </SceneBoundary>
        )}
        <div className='bg-noise absolute inset-0' />
        <div className='bg-vignette absolute inset-0' />
      </div>
    </>
  );
};

export default Background;
