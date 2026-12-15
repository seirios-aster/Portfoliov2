import { useRef } from "react";

import { prefersReducedMotion } from "../lib/scroll";

// Lifts and tilts toward the pointer (mouse/pen only), with a moving glare and a
// lime edge light that follows the pointer. Reduced motion keeps only the light.
const TiltCard = ({ children, className = "", max = 8, onPointerEnter }) => {
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    if (e.pointerType === "touch" || prefersReducedMotion()) return;
    el.style.transform = `perspective(1100px) translateY(-6px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg)`;
  };
  const reset = () => {
    ref.current.style.transform = "";
  };

  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} onPointerEnter={onPointerEnter} className={`tilt ${className}`}>
      {children}
      <div className='tilt-glare' aria-hidden='true' />
      <div className='tilt-edge' aria-hidden='true' />
    </div>
  );
};

export default TiltCard;
