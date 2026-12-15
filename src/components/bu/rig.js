// Bu's animation engine. Bu is the current "Ultimate Bu" from the Buhat app,
// drawn from his own layers inside a 576 x 599.04 px room, the same rig the app uses.
// One requestAnimationFrame loop poses every Bu on the page.
import { prefersReducedMotion } from "../../lib/scroll";

export const ROOM = { w: 576, h: 599.04 };

const smoothstep = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const w01 = (t, n) => 0.5 - 0.5 * Math.cos(2 * Math.PI * t * n);
// Two blinks per 4 s breath cycle: 0 open, 1 half, 2 shut.
const blinkAt = (t) => {
  const u = t >= 0.43 && t < 0.48 ? (t - 0.43) / 0.05 : t >= 0.88 && t < 0.93 ? (t - 0.88) / 0.05 : -1;
  return u < 0 ? 0 : u < 0.15 ? 1 : u < 0.55 ? 2 : u < 0.8 ? 1 : 0;
};
const BEATS = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0];
// Mouth shape for talking: -1 closed (hidden), 0 small, 1 open.
const talkAt = (t) => {
  const b = t * 12;
  const u = b % 1;
  return u >= 0.6 ? -1 : u >= 0.12 && u < 0.48 && BEATS[Math.floor(b) % 12] ? 1 : 0;
};

const rigs = new Set();
let raf = 0;
let pointerBound = false;

const onPointer = (e) => {
  rigs.forEach((b) => {
    if (!b.follow || !b.el) return;
    const r = b.el.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width * 0.53;
    const cy = r.top + r.height * 0.4;
    b.look = [Math.max(-1, Math.min(1, (e.clientX - cx) / 400)), Math.max(-1, Math.min(1, (e.clientY - cy) / 400))];
  });
};

const pose = (b, now, still) => {
  const p = b.parts;
  if (!p.body) return;
  const t = (now / 4000) % 1;
  if (b.waveUntil && now > b.waveUntil) {
    b.waveTo = 0;
    b.waveUntil = 0;
  }
  // With reduced motion Bu holds a calm, still pose.
  b.wave = still ? 0 : b.wave + (b.waveTo - b.wave) * 0.08;
  const breath = still ? 0 : w01(t, 2);
  p.body.style.transform = `scaleY(${1 + 0.012 * breath})`;
  p.head.style.transform = `translateY(${-2.6 * breath}px)`;

  const cell = still ? 0 : 1 + Math.min(59, Math.floor(((now / 6000) % 1) * 60));
  p.tail.style.transform = `translate(${-(cell % 8) * 240}px,${-Math.floor(cell / 8) * 256}px)`;

  const talking = !still && (b.talkForever || now < b.talkUntil);
  const bl = still ? 0 : blinkAt(t);
  const i = Math.max(0, Math.min(2, Math.round(1 + b.look[0])));
  const j = Math.max(0, Math.min(4, Math.round(2 + 2 * b.look[1])));
  const eye = b.wave > 0.5 && talking ? 17 : bl === 1 ? 15 : bl === 2 ? 16 : j * 3 + i;
  p.eyes.style.transform = `translate(${-(eye % 5) * 320}px,${-Math.floor(eye / 5) * 192}px)`;

  const m = talking ? talkAt((now / 1000) % 1) : -1;
  p.mouth.style.visibility = m < 0 ? "hidden" : "visible";
  if (m >= 0) p.mouthImg.style.transform = `translateX(${-m * 72}px)`;

  const k = b.wave;
  const sw = -9 + 24 * w01((now / 1000) % 1, 1);
  const out = 27 * k;
  const lift = 14 * k;
  const turn = (149 + sw) * k;
  const curl = (-7 - sw * 0.35) * k;
  const ang = Math.atan2(44 - lift, 26 + out) - Math.atan2(44, 26);
  p.upper.style.transform = `translate(${out / 2}px,${-lift / 2}px) rotate(${ang}rad)`;
  p.fore.style.transform = `translate(${out}px,${-(lift + 2.4 * breath)}px) rotate(${turn}deg)`;
  p.paw.style.transform = `rotate(${curl}deg)`;
  p.shade.style.opacity = String(1 - smoothstep(0, 26, turn));
};

const loop = (now) => {
  const still = prefersReducedMotion();
  rigs.forEach((b) => {
    // Skip Bus that are off screen to save work.
    if (b.visible !== false) pose(b, now, still);
  });
  raf = rigs.size && !still ? requestAnimationFrame(loop) : 0;
};

export const createRig = ({ follow = false, wave = false, waveMs = 4200, talkMs = 0 } = {}) => {
  const now = performance.now();
  return {
    el: null,
    parts: {},
    follow,
    look: [0, 0],
    wave: 0,
    waveTo: wave ? 1 : 0,
    waveUntil: wave ? now + waveMs : 0,
    talkUntil: talkMs ? now + talkMs : 0,
    talkForever: false,
    visible: true,
  };
};

export const addRig = (b) => {
  rigs.add(b);
  if (!pointerBound) {
    window.addEventListener("pointermove", onPointer, { passive: true });
    pointerBound = true;
  }
  if (prefersReducedMotion()) pose(b, performance.now(), true);
  else if (!raf) raf = requestAnimationFrame(loop);
};

export const removeRig = (b) => {
  rigs.delete(b);
  if (!rigs.size) {
    cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener("pointermove", onPointer);
    pointerBound = false;
  }
};

// Wave and say a few words.
export const hello = (b, ms = 3200) => {
  if (!b) return;
  const now = performance.now();
  b.waveTo = 1;
  b.waveUntil = now + ms;
  b.talkUntil = now + Math.min(ms, 1800);
  if (prefersReducedMotion()) pose(b, now, true);
};

export const talk = (b, ms = 1600) => {
  if (b) b.talkUntil = performance.now() + ms;
};
