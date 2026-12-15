import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";

import { useRef } from "react";

import { experiences, profile } from "../constants";
import { openChat, startTour } from "../lib/bu";
import { scrollToId } from "../lib/scroll";
import BuRig from "./bu/BuRig";
import { ArrowUpRight, Download, GitHub, LinkedIn } from "./Icons";

const ease = [0.22, 1, 0.36, 1];

const Line = ({ children, delay }) => (
  <span className='block overflow-hidden pb-[0.08em]'>
    <motion.span className='block' initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1.1, ease, delay }}>
      {children}
    </motion.span>
  </span>
);

const fade = (delay) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease, delay } });

// Bu greets visitors and offers the tour. He's the mascot from Buhat, here only as a guide.
const BuStage = () => {
  const bu = useRef(null);
  const reduce = useReducedMotion();
  // Bu sways with how fast you scroll, and waves again when you come back up.
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 120, damping: 24 });
  const rotate = useTransform(velocity, [-2500, 0, 2500], [-7, 0, 7], { clamp: true });
  const lean = useTransform(velocity, [-2500, 0, 2500], [-10, 0, 14], { clamp: true });
  const away = useRef(false);
  useMotionValueEvent(scrollY, "change", (v) => {
    if (v > 700) away.current = true;
    else if (v < 120 && away.current) {
      away.current = false;
      bu.current?.hello(2600);
    }
  });
  return (
    <motion.div {...fade(0.6)} className='relative mx-auto w-full max-w-[520px] lg:mx-0 lg:justify-self-end'>
      <div className='relative aspect-square'>
        <div className='absolute inset-[10%_6%_4%] rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(205,244,100,0.28),rgba(126,240,196,0.08)_55%,transparent_72%)]' aria-hidden='true' />
        <motion.div style={reduce ? undefined : { rotate, y: lean }} className='absolute inset-0 origin-bottom'>
        <BuRig
          ref={bu}
          follow
          wave
          talkMs={1800}
          className='absolute bottom-0 left-[10%] w-[86%]'
          label='Bu, a friendly cartoon dog in a lime shirt, waving hello'
          onClick={() => bu.current?.hello()}
        />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 1.1 }}
          className='bu-bubble absolute left-0 top-[2%] max-w-[17rem] origin-bottom-left sm:-left-4'
        >
          <p className='font-display text-lg font-semibold'>Hi, I'm Bu!</p>
          <p className='mt-1 text-[15px] leading-snug text-[#3a3f4b]'>I'm {profile.firstName}'s guide here. Want me to show you around?</p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <button
              type='button'
              onClick={() => {
                bu.current?.hello(2400);
                startTour();
              }}
              className='rounded-full bg-bu-lime px-4 py-2 text-sm font-semibold text-[#151821] transition hover:-translate-y-0.5'
            >
              Show me his work
            </button>
            <button
              type='button'
              onClick={() => openChat()}
              className='rounded-full border border-black/15 bg-[#f2f4f0] px-4 py-2 text-sm font-semibold text-[#151821] transition hover:-translate-y-0.5'
            >
              Ask me something
            </button>
          </div>
        </motion.div>
      </div>
      <p className='mt-3 text-right text-xs text-white/45'>Bu is the mascot from Buhat, here as a guide. Not connected to the app or its data.</p>
    </motion.div>
  );
};

const Hero = () => {
  const current = experiences.find((e) => e.current);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 800], [0, -140]);
  const opacity = useTransform(scrollY, [0, 600], [1, 0]);

  return (
    <section id='top' className='relative flex min-h-[100svh] items-center' aria-label='Introduction'>
      <motion.div style={{ y, opacity }} className='container-page relative z-10 grid items-center gap-10 pb-24 pt-28 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:pt-32'>
        <div>
        <motion.p {...fade(0.3)} className='glass inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium tracking-wide text-white/80 sm:text-sm'>
          <span className='relative flex h-2 w-2'>
            <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-bu-lime opacity-60' />
            <span className='relative inline-flex h-2 w-2 rounded-full bg-bu-lime' />
          </span>
          {profile.firstName} {profile.lastName} · {profile.role}
        </motion.p>

        <h1 className='mt-8 font-display text-[clamp(2.6rem,7vw,6rem)] font-bold leading-[0.95] tracking-tight text-white'>
          <Line delay={0.45}>Building web apps</Line>
          <Line delay={0.58}>
            <span className='text-gradient'>end to end,</span>
          </Line>
          <Line delay={0.71}>
            <span className='text-white/45'>database to UI.</span>
          </Line>
        </h1>

        <motion.p {...fade(1.0)} className='mt-8 max-w-xl text-lg leading-relaxed text-white/65 sm:text-xl'>
          4+ years shipping {profile.stack.join(", ").replace(/, ([^,]*)$/, " and $1")} to production.
          {current && (
            <>
              {" "}Currently a {current.title.toLowerCase()} at <span className='text-white'>{current.company}</span>.
            </>
          )}
        </motion.p>

        <motion.div {...fade(1.15)} className='mt-10 flex flex-wrap items-center gap-3'>
          <a
            href='#projects'
            onClick={(e) => {
              e.preventDefault();
              scrollToId("projects");
            }}
            className='btn-primary'
          >
            View my work <ArrowUpRight width={18} height={18} />
          </a>
          <a href={profile.cv} download className='btn-ghost'>
            <Download width={18} height={18} /> Download CV
          </a>
          <span className='mx-1 hidden h-6 w-px bg-white/15 sm:block' />
          <a href={profile.github} target='_blank' rel='noopener noreferrer' className='icon-btn' aria-label='GitHub'>
            <GitHub />
          </a>
          <a href={profile.linkedin} target='_blank' rel='noopener noreferrer' className='icon-btn' aria-label='LinkedIn'>
            <LinkedIn />
          </a>
        </motion.div>
        </div>
        <BuStage />
      </motion.div>

      <motion.button
        type='button'
        onClick={() => scrollToId("projects")}
        {...fade(1.5)}
        className='absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/50 hover:text-white lg:flex'
        aria-label='Scroll to projects'
      >
        Scroll
        <span className='grid h-10 w-6 justify-center rounded-full border border-white/25 pt-2'>
          <span className='scroll-dot h-2 w-1 rounded-full bg-white/70' />
        </span>
      </motion.button>
    </section>
  );
};

export default Hero;
