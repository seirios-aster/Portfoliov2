import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export const ease = [0.22, 1, 0.36, 1];

// Fades, lifts and un-blurs its content the first time it scrolls into view.
// With reduced motion it only fades.
export const Reveal = ({ children, delay = 0, y = 36, className = "", as = "div", ...rest }) => {
  const M = motion[as];
  const reduce = useReducedMotion();
  return (
    <M
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y, scale: 0.98, filter: "blur(8px)" }}
      whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: reduce ? 0.4 : 0.9, ease, delay }}
      {...rest}
    >
      {children}
    </M>
  );
};

// A list whose items come in one after another.
const staggerParent = (gap, delay) => ({ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } });
const staggerChild = (reduce) => ({
  hidden: reduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.92 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: reduce ? 0.3 : 0.55, ease } },
});

export const Stagger = ({ children, as = "div", gap = 0.05, delay = 0, className = "", ...rest }) => {
  const M = motion[as];
  return (
    <M className={className} variants={staggerParent(gap, delay)} initial='hidden' whileInView='show' viewport={{ once: true, margin: "0px 0px -10% 0px" }} {...rest}>
      {children}
    </M>
  );
};

export const StaggerItem = ({ children, as = "div", className = "", ...rest }) => {
  const M = motion[as];
  const reduce = useReducedMotion();
  return (
    <M className={className} variants={staggerChild(reduce)} {...rest}>
      {children}
    </M>
  );
};

// Each section's content eases up and into focus as it scrolls in,
// so moving between sections reads as one continuous move.
export const SectionBody = ({ children, className = "" }) => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.45"] });
  const y = useTransform(scrollYProgress, [0, 1], [90, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.965, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [0.25, 1]);
  return (
    <motion.div ref={ref} style={reduce ? undefined : { y, scale, opacity }} className={`container-page ${className}`}>
      {children}
    </motion.div>
  );
};

// A word that rises into place behind a mask.
const Rise = ({ children, delay, reduce }) => (
  <span className='inline-block overflow-hidden pb-[0.1em] align-bottom'>
    <motion.span
      className='inline-block'
      initial={reduce ? { opacity: 0 } : { y: "105%", rotate: 4 }}
      whileInView={reduce ? { opacity: 1 } : { y: 0, rotate: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease, delay }}
    >
      {children}
    </motion.span>
  </span>
);

const textOf = (node) => (typeof node === "string" ? node : node?.props?.children ?? "");

export const SectionHeading = ({ index, eyebrow, title, accent, children }) => {
  const reduce = useReducedMotion();
  // The id the title carries (for aria-labelledby) moves onto the heading itself.
  const id = title?.props?.id;
  const words = String(textOf(title)).split(" ").filter(Boolean);
  const accentWords = accent ? accent.split(" ") : [];
  return (
    <div className='mb-14 sm:mb-20'>
      <Reveal>
        <p className='eyebrow'>
          <span className='text-white/40'>{String(index).padStart(2, "0")}</span>
          <motion.span
            className='mx-3 inline-block h-px w-10 origin-left bg-gradient-to-r from-bu-lime to-bu-mint align-middle'
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease, delay: 0.15 }}
          />
          {eyebrow}
        </p>
      </Reveal>
      <h2 id={id} className='section-title' aria-label={[...words, ...accentWords].join(" ")}>
        <span aria-hidden='true'>
          {words.map((w, i) => (
            <Rise key={`w${i}`} delay={0.08 + i * 0.06} reduce={reduce}>
              {w}&nbsp;
            </Rise>
          ))}
          {accentWords.map((w, i) => (
            <Rise key={`a${i}`} delay={0.08 + (words.length + i) * 0.06} reduce={reduce}>
              <span className='text-gradient'>{w}</span>
              {i < accentWords.length - 1 ? " " : ""}
            </Rise>
          ))}
        </span>
      </h2>
      {children && (
        <Reveal delay={0.2}>
          <p className='mt-6 max-w-2xl text-lg leading-relaxed text-white/60'>{children}</p>
        </Reveal>
      )}
    </div>
  );
};
