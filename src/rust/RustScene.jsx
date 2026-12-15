import { useEffect, useRef } from "react";

import { sampleScene } from "../lib/sceneKeys";
import { scrollState } from "../lib/scroll";
import init from "./blob.wasm?init";

function animate(container, wasm, onReady) {
  const canvas = container.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable");
  const size = wasm.size();
  canvas.width = canvas.height = size;
  const bytes = new Uint8ClampedArray(wasm.memory.buffer, wasm.pixels(), size * size * 4);
  const image = new ImageData(bytes, size, size);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const orientation = window.matchMedia("(orientation: portrait)");
  let raf;
  let last = -Infinity;
  let lastSection;
  let pose;

  function draw(now) {
    if (now - last < 1000 / 30 - 1) {
      raf = requestAnimationFrame(draw);
      return;
    }
    last = now;

    const section = scrollState.section;
    if (lastSection !== section) {
      lastSection = section;
      pose = sampleScene(section);
      const portrait = orientation.matches;
      const x = pose.x * (portrait ? 1.25 : 0.8);
      const y = pose.y + (portrait ? 0.18 * Math.min(1, Math.max(0, 2 - 2 * section)) : 0);
      const scale = pose.s * (portrait ? 0.64 : 0.72);
      container.style.transform = `translate(-50%, -50%) translate(${x * 100}vw, ${-y * 100}vh) scale(${scale})`;
    }
    wasm.render(motion.matches ? 0 : now / 1000, pose.distort, pose.r, pose.g, pose.b);
    ctx.putImageData(image, 0, 0);
    if (!motion.matches) raf = requestAnimationFrame(draw);
  }

  function restart() {
    cancelAnimationFrame(raf);
    last = -Infinity;
    lastSection = undefined;
    if (!document.hidden) draw(performance.now());
  }
  restart();
  onReady();
  orientation.addEventListener("change", restart);
  motion.addEventListener("change", restart);
  document.addEventListener("visibilitychange", restart);
  return () => {
    cancelAnimationFrame(raf);
    orientation.removeEventListener("change", restart);
    motion.removeEventListener("change", restart);
    document.removeEventListener("visibilitychange", restart);
  };
}

export default function RustScene({ onReady, onFailure }) {
  const ref = useRef(null);
  useEffect(() => {
    let disposed = false;
    let stop;
    init().then(({ exports }) => {
      if (!disposed) stop = animate(ref.current, exports, onReady);
    }).catch((error) => {
      if (!disposed) onFailure(error);
    });
    return () => {
      disposed = true;
      stop?.();
    };
  }, [onReady, onFailure]);

  return (
    <div ref={ref} className='rust-planet absolute left-1/2 top-1/2 w-[94vmin] opacity-45 lg:opacity-80'>
      <canvas className='w-full' />
    </div>
  );
}
