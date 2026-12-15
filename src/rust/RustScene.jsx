import { useEffect, useRef } from "react";

import { KEYS } from "../lib/sceneKeys";
import { scrollState } from "../lib/scroll";
import init from "./blob.wasm?init";

const keys = KEYS.map(({ color, ...key }) => {
  const rgb = parseInt(color.slice(1), 16);
  return { ...key, r: rgb >> 16, g: (rgb >> 8) & 255, b: rgb & 255 };
});

function animate(canvas, wasm, onReady) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable");
  const size = wasm.size();
  canvas.width = canvas.height = size;
  const bytes = new Uint8ClampedArray(wasm.memory.buffer, wasm.pixels(), size * size * 4);
  const image = new ImageData(bytes, size, size);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let raf;
  let last = -Infinity;

  function draw(now) {
    if (now - last < 1000 / 30 - 1) {
      raf = requestAnimationFrame(draw);
      return;
    }
    last = now;

    const f = scrollState.section;
    const i = Math.floor(f);
    const a = keys[i];
    const b = keys[i + 1] ?? a;
    const t = f - i;
    const blend = t * t * (3 - 2 * t);
    const sample = (field) => a[field] + (b[field] - a[field]) * blend;
    const portrait = window.innerWidth / window.innerHeight < 0.8;
    const x = sample("x") * (portrait ? 0.3 : 1);
    const y = sample("y") - (portrait ? 0.16 * Math.max(0, 1 - f) : 0);
    const scale = sample("s") * (portrait ? 0.9 : 1);
    canvas.style.transform = `translate(-50%, -50%) translate(${x * 100}vw, ${-y * 100}vh) scale(${scale})`;
    wasm.render(motion.matches ? 0 : now / 1000, sample("distort"), sample("r"), sample("g"), sample("b"));
    ctx.putImageData(image, 0, 0);
    if (!motion.matches) raf = requestAnimationFrame(draw);
  }

  function restart() {
    cancelAnimationFrame(raf);
    last = -Infinity;
    if (!document.hidden) draw(performance.now());
  }
  restart();
  onReady();
  motion.addEventListener("change", restart);
  document.addEventListener("visibilitychange", restart);
  return () => {
    cancelAnimationFrame(raf);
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

  return <canvas ref={ref} className='absolute left-1/2 top-1/2 w-[94vmin] opacity-50 md:opacity-80' />;
}
