import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { education, profile, stats } from "../constants";
import { Download } from "./Icons";
import { Reveal, SectionHeading } from "./Reveal";

// Each word brightens as the paragraph scrolls through the viewport.
const Word = ({ children, range, progress }) => {
  const opacity = useTransform(progress, range, [0.35, 1]);
  return (
    <span className='relative mr-[0.25em] inline-block'>
      <motion.span style={{ opacity }}>{children}</motion.span>
    </span>
  );
};

const ScrollWords = ({ text }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const reduce = useReducedMotion();
  const words = text.split(" ");
  if (reduce) return <p className='text-lg leading-relaxed text-white/80'>{text}</p>;
  return (
    <p ref={ref} className='text-lg leading-relaxed text-white/80'>
      <span className='sr-only'>{text}</span>
      <span aria-hidden='true'>
        {words.map((w, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
            {w}
          </Word>
        ))}
      </span>
    </p>
  );
};

const Counter = ({ value, suffix }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
};

const About = () => (
  <section id='about' className='section !py-20 sm:!py-24' aria-labelledby='about-title'>
    <div className='container-page'>
      <SectionHeading index={2} eyebrow='About' title={<span id='about-title'>A bit</span>} accent='about me' />
      <div className='-mt-6 max-w-2xl sm:-mt-10'>
        <ScrollWords text={profile.summary} />
      </div>

      <div className='mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08} className='card'>
            <p className='font-display text-4xl font-bold text-white'>
              <Counter value={s.value} suffix={s.suffix} />
            </p>
            <p className='mt-3 text-sm text-white/55'>{s.label}</p>
          </Reveal>
        ))}
        <Reveal delay={0.24} className='card flex flex-col justify-between'>
          <div>
            <p className='text-xs uppercase tracking-[0.2em] text-white/40'>Education</p>
            <p className='mt-3 font-display text-lg font-semibold text-white'>{education.degree}</p>
            <p className='text-sm text-white/55'>{education.school}</p>
            <p className='mt-1 text-sm text-white/40'>{education.date}</p>
          </div>
          <a href={profile.cv} download className='mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-white'>
            <Download width={16} height={16} /> Full CV (PDF)
          </a>
        </Reveal>
      </div>
    </div>
  </section>
);

export default About;
