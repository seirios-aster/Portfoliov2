import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

import { navLinks, profile } from "../constants";
import { scrollToId } from "../lib/scroll";
import { Close, Download, GitHub, LinkedIn, Menu } from "./Icons";

const useActiveSection = () => {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const ids = ["top", ...navLinks.map((l) => l.id)];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id));
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
};

const go = (e, id, after) => {
  e.preventDefault();
  scrollToId(id);
  after?.();
};

const Socials = ({ className = "" }) => (
  <div className={`flex items-center gap-1.5 ${className}`}>
    <a href={profile.github} target='_blank' rel='noopener noreferrer' aria-label='GitHub (opens in a new tab)' className='grid h-10 w-10 place-items-center rounded-full text-white/70 transition-colors duration-300 hover:bg-white/[0.06] hover:text-white'>
      <GitHub width={18} height={18} />
    </a>
    <a href={profile.linkedin} target='_blank' rel='noopener noreferrer' aria-label='LinkedIn (opens in a new tab)' className='grid h-10 w-10 place-items-center rounded-full text-white/70 transition-colors duration-300 hover:bg-white/[0.06] hover:text-white'>
      <LinkedIn width={18} height={18} />
    </a>
  </div>
);

// Keep every destination visible. Vertical labels leave room for the page on phones.
const SideRail = ({ active }) => {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });
  return (
    <nav aria-label='Sections' className='section-rail fixed top-1/2 z-40 -translate-y-1/2 lg:right-6'>
      <span aria-hidden='true' className='rail-track absolute w-px bg-white/15' />
      <motion.span
        aria-hidden='true'
        style={{ scaleY: reduce ? scrollYProgress : smooth }}
        className='rail-track absolute w-px origin-top bg-gradient-to-b from-cyan-300 via-violet-300 to-pink-400'
      />
      <ul className='relative flex flex-col items-end'>
        {navLinks.map((l) => {
          const on = active === l.id;
          return (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                onClick={(e) => go(e, l.id)}
                aria-current={on ? "true" : undefined}
                aria-label={l.label}
                className='group flex items-center justify-end rounded-full'
              >
                <span
                  aria-hidden='true'
                  className={`rail-label whitespace-nowrap rounded-full border py-1 font-medium transition-colors duration-300 ${
                    on
                      ? "border-white/15 bg-ink/90 text-white"
                      : "border-transparent bg-ink/60 text-white/60 group-hover:text-white group-focus-visible:text-white"
                  }`}
                >
                  {l.label}
                </span>
                <span
                  aria-hidden='true'
                  className={`h-[11px] w-[11px] shrink-0 rounded-full border transition duration-300 ${
                    on
                      ? "scale-125 border-transparent bg-gradient-to-br from-cyan-300 to-violet-300 shadow-[0_0_12px_rgba(103,232,249,0.6)]"
                      : "border-white/40 bg-ink group-hover:border-white/80"
                  }`}
                />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

const Nav = () => {
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color] duration-500 ${scrolled ? "bg-ink/85" : "bg-transparent"}`}
      >
        {/* No border at the top of the page; a faint line fades in once you scroll. */}
        <span
          aria-hidden='true'
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-0"}`}
        />
        <div className={`mx-auto flex max-w-7xl items-center justify-between px-5 transition-all duration-500 sm:px-8 ${scrolled ? "py-3" : "py-5"}`}>
          <a href='/' onClick={(e) => go(e, "top")} className='group flex items-center gap-2 sm:gap-3' aria-label={`${profile.firstName} ${profile.lastName}, back to top`}>
            <span className='grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 font-display text-sm font-bold text-white transition group-hover:border-white/40'>
              RP
            </span>
            <span className='font-display text-sm font-semibold tracking-wide text-white/80 max-[359px]:text-xs'>
              {profile.firstName} {profile.lastName}
            </span>
          </a>

          <div className='flex items-center gap-2'>
            <Socials className='max-md:hidden' />
            <a
              href={profile.cv}
              download
              aria-label='Download CV'
              className='btn-ghost max-md:h-11 max-md:bg-gradient-to-r max-md:from-cyan-300 max-md:to-violet-300 max-md:px-4 max-md:text-sm max-md:font-semibold max-md:text-ink'
            >
              <Download width={16} height={16} /> CV
            </a>
            <button
              type='button'
              onClick={() => setOpen(true)}
              className='glass grid h-11 w-11 place-items-center rounded-full text-white md:hidden'
              aria-label='Open menu'
              aria-expanded={open}
              aria-controls='mobile-menu'
            >
              <Menu />
            </button>
          </div>
        </div>
      </motion.header>

      <SideRail active={active} />

      <AnimatePresence>
        {open && (
          <motion.div
            id='mobile-menu'
            role='dialog'
            aria-modal='true'
            aria-label='Menu'
            className='fixed inset-0 z-[60] flex flex-col overflow-y-auto overscroll-contain bg-ink/[0.97] px-6 pb-10 pt-5 md:hidden'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className='flex items-center justify-between'>
              <Socials />
              <button type='button' onClick={() => setOpen(false)} className='glass grid h-11 w-11 place-items-center rounded-full text-white' aria-label='Close menu' autoFocus>
                <Close />
              </button>
            </div>
            <nav aria-label='Mobile' className='mb-6 mt-10 flex flex-1 flex-col gap-2'>
              {navLinks.map((l, i) => (
                <motion.a
                  key={l.id}
                  href={`#${l.id}`}
                  onClick={(e) => go(e, l.id, () => setOpen(false))}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className='flex items-baseline gap-4 border-b border-white/10 py-4 font-display text-4xl font-semibold text-white'
                >
                  <span className='text-sm text-white/40'>0{i + 1}</span>
                  {l.label}
                </motion.a>
              ))}
            </nav>
            <a href={profile.cv} download className='btn-primary justify-center'>
              <Download width={18} height={18} /> Download CV
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Nav;
