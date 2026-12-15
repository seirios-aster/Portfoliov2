import { Component, Suspense, lazy, useCallback, useEffect, useState } from "react";

import RendererComparison from "./RendererComparison";

const RustScene = lazy(() => import("../rust/RustScene"));
const ThreeScene = lazy(() => import("../three/Scene"));

// Use input capabilities as well as width so a landscape phone or large
// touch-only tablet doesn't download the desktop scene. Unknown RAM is fine.
const desktop = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const requested = new URLSearchParams(window.location.search).get("renderer");
const comparing = requested === "rust" || requested === "three";

function chooseRenderer() {
  if (comparing) return requested;
  const limited = navigator.connection?.saveData || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  return desktop.matches && !limited ? "three" : "rust";
}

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

function Backdrop({ renderer, onFailure }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const rust = renderer === "rust";
  const Scene = rust ? RustScene : ThreeScene;
  const status = renderer === "css" ? "CSS" : !ready ? "Loading" : rust ? "Rust" : "Three.js";

  return (
    <>
      {comparing && <RendererComparison rust={requested === "rust"} status={status} />}
      <div aria-hidden='true' data-renderer={renderer} className='pointer-events-none fixed inset-0 z-0 overflow-hidden'>
        <div className='bg-aurora absolute inset-0' />
        {!ready && <div className='css-blob' />}
        {renderer !== "css" && (
          <SceneBoundary onFailure={onFailure}>
            <Suspense fallback={null}>
              <div className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}>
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
}

export default function Background() {
  const [preferred, setPreferred] = useState(chooseRenderer);
  const [fallback, setFallback] = useState(null);
  const renderer = fallback ?? preferred;

  useEffect(() => {
    if (comparing) return;
    const update = () => setPreferred(chooseRenderer());
    desktop.addEventListener("change", update);
    navigator.connection?.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      navigator.connection?.removeEventListener("change", update);
    };
  }, []);

  const onFailure = useCallback((err) => {
    console.warn("Background renderer unavailable", err);
    setFallback(renderer === "three" ? "rust" : "css");
  }, [renderer]);

  return <Backdrop key={renderer} renderer={renderer} onFailure={onFailure} />;
}
