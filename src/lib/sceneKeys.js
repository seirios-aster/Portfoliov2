// The site's colours.
const C = {
  sky: "#22d3ee",
  violet: "#a78bfa",
  indigo: "#7c6cff",
  pink: "#f472b6",
  blue: "#60a5fa",
  emerald: "#34d399",
};

// One keyframe per section (hero, projects, about, experience, skills, contact).
// x/y are fractions of the visible width/height; s is the planet size.
export const KEYS = [
  { x: 0.3, y: 0.0, s: 0.85, color: C.indigo, distort: 0.36 }, // hero: right of the headline
  { x: 0.32, y: 0.2, s: 0.6, color: C.pink, distort: 0.38 }, // projects: top-right
  { x: 0.4, y: 0.24, s: 0.42, color: C.sky, distort: 0.3 }, // about: top-right corner
  { x: -0.3, y: -0.24, s: 0.5, color: C.violet, distort: 0.4 }, // experience: under the sticky heading
  { x: 0.3, y: 0.06, s: 0.55, color: C.emerald, distort: 0.28 }, // skills: behind the glass cards
  { x: 0.25, y: 0.0, s: 0.8, color: C.blue, distort: 0.44 }, // contact: behind the form
].map(({ color, ...key }) => {
  const rgb = parseInt(color.slice(1), 16);
  return { ...key, r: rgb >> 16, g: (rgb >> 8) & 255, b: rgb & 255 };
});

// The tracker samples the viewport centre. Hold each pose through the first
// half of its section so the planet crosses only once the copy scrolls past.
export function sampleScene(section) {
  const i = Math.floor(section);
  const a = KEYS[i];
  const b = KEYS[i + 1] ?? a;
  const t = Math.max(0, 2 * (section - i) - 1);
  const blend = t * t * (3 - 2 * t);
  const mix = (key) => a[key] + (b[key] - a[key]) * blend;
  return {
    x: mix("x"), y: mix("y"), s: mix("s"), distort: mix("distort"),
    r: mix("r"), g: mix("g"), b: mix("b"),
  };
}
