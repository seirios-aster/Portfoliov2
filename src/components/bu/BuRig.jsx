import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";

import { ROOM, addRig, createRig, hello, removeRig, talk } from "./rig";

const box = (x, y, w, h) => ({ left: x, top: y, width: w, height: h });
const src = (f) => `/bu/${f}`;

// Bu, built from his own layers. Size him with a width on className or style;
// the room scales to fit and keeps his proportions.
const BuRig = forwardRef(function BuRig(
  { follow = false, wave = false, waveMs, talkMs, talking = false, className = "", style, label = "Bu, a friendly cartoon dog, waving", decorative = false, onClick },
  ref
) {
  const wrap = useRef(null);
  const room = useRef(null);
  const parts = useRef({});
  const rig = useRef(null);
  if (!rig.current) rig.current = createRig({ follow, wave, waveMs, talkMs });

  useImperativeHandle(ref, () => ({
    hello: (ms) => hello(rig.current, ms),
    talk: (ms) => talk(rig.current, ms),
  }));

  useEffect(() => {
    rig.current.talkForever = talking;
  }, [talking]);

  useLayoutEffect(() => {
    const b = rig.current;
    b.el = wrap.current;
    b.parts = parts.current;
    const fit = () => {
      if (wrap.current && room.current) room.current.style.transform = `scale(${wrap.current.clientWidth / ROOM.w})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap.current);
    const io = new IntersectionObserver(([e]) => {
      b.visible = e.isIntersecting;
    });
    io.observe(wrap.current);
    addRig(b);
    return () => {
      ro.disconnect();
      io.disconnect();
      removeRig(b);
    };
  }, []);

  const set = (k) => (el) => {
    parts.current[k] = el;
  };
  const a11y = decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label };

  return (
    <div ref={wrap} className={`bu-rig ${onClick ? "cursor-pointer" : ""} ${className}`} style={style} onClick={onClick} {...a11y}>
      <div ref={room} className='bu-room'>
        <div ref={set("body")} className='bu-g bu-body'>
          <div className='bu-win' style={box(336, 336, 240, 256)}>
            <img ref={set("tail")} src={src("tail.webp")} alt='' draggable='false' style={{ width: 1920, height: 2048 }} />
          </div>
          <img src={src("torso.webp")} alt='' draggable='false' style={box(104, 320, 384, 272)} />
          <img src={src("shade.webp")} alt='' draggable='false' style={box(152, 392, 152, 104)} />
          <img ref={set("shade")} src={src("shade.webp")} alt='' draggable='false' style={{ ...box(312, 392, 152, 104), transform: "scaleX(-1)" }} />
          <img src={src("left-upper.webp")} alt='' draggable='false' style={box(160, 352, 128, 120)} />
          <img ref={set("upper")} src={src("right-upper.webp")} alt='' draggable='false' style={box(328, 352, 128, 120)} />
        </div>
        <div ref={set("head")} className='bu-g bu-head'>
          <div className='bu-win' style={box(144, 168, 320, 192)}>
            <img ref={set("eyes")} src={src("eyes.webp")} alt='' draggable='false' style={{ width: 1600, height: 768 }} />
          </div>
          <img src={src("head.webp")} alt='' draggable='false' style={box(16, 8, 544, 416)} />
          <div ref={set("mouth")} className='bu-win' style={{ ...box(280, 304, 72, 48), visibility: "hidden" }}>
            <img ref={set("mouthImg")} src={src("mouths.png")} alt='' draggable='false' style={{ width: 216, height: 48 }} />
          </div>
        </div>
        <div className='bu-arm' style={{ ...box(136, 384, 160, 104), transformOrigin: "40% 38.4615%" }}>
          <img src={src("left-forearm.webp")} alt='' draggable='false' style={box(0, 0, 160, 104)} />
          <img src={src("left-paw.webp")} alt='' draggable='false' style={box(80, 32, 80, 80)} />
        </div>
        <div ref={set("fore")} className='bu-arm' style={{ ...box(320, 384, 160, 104), transformOrigin: "60% 38.4615%" }}>
          <img src={src("right-forearm.webp")} alt='' draggable='false' style={box(0, 0, 160, 104)} />
          <img ref={set("paw")} src={src("right-paw.webp")} alt='' draggable='false' style={{ ...box(0, 32, 80, 80), transformOrigin: "50% 50%" }} />
        </div>
      </div>
    </div>
  );
});

export default BuRig;
