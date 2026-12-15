import { useEffect, useState } from "react";

// Measure browser animation callbacks, independent of the background's draw cap.
export default function RendererComparison({ rust, status }) {
  const [rate, setRate] = useState(null);
  useEffect(() => {
    let start = performance.now();
    let count = 0;
    let raf;
    const tick = (now) => {
      count++;
      if (now - start >= 1000) {
        setRate(Math.round(count * 1000 / (now - start)));
        start = now;
        count = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <aside className='fixed bottom-4 left-2 z-40 flex flex-col items-center min-[400px]:left-4 min-[400px]:flex-row min-[400px]:gap-3 rounded-2xl border border-white/20 bg-ink/95 px-3 text-xs text-white'>
      <span className='pt-1 tabular-nums min-[400px]:pt-0'>{status} · {rate ?? "…"} rAF/s</span>
      <a className='py-1 text-cyan-300 min-[400px]:py-3' href={rust ? "/?renderer=three" : "/?renderer=rust"}>
        Try {rust ? "Three.js" : "Rust"}
      </a>
    </aside>
  );
}
