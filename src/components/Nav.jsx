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

// A slim rail on the right with a dot for each section. The line fills as
// you scroll and the dot for the current section glows. On phones it sits
// right at the edge with finger-sized tap areas, and the section's name shows
// for a moment when you tap a dot or scroll into a new section, then hides so
// it doesn't cover the text.
const SideRail = ({ active }) => {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (active === "top") return undefined;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1600);
    return () => clearTimeout(t);
  }, [active]);

  return (
    <nav aria-label='Sections' className='group/rail fixed right-0 top-1/2 z-40 -translate-y-1/2 md:right-4 lg:right-6'>
      <span aria-hidden='true' className='absolute bottom-5 right-[17px] top-5 w-px bg-white/15 md:bottom-2 md:right-[5px] md:top-2' />
      <motion.span
        aria-hidden='true'
        style={{ scaleY: reduce ? scrollYProgress : smooth }}
        className='absolute bottom-5 right-[17px] top-5 w-px origin-top bg-gradient-to-b from-cyan-300 via-violet-300 to-pink-400 md:bottom-2 md:right-[5px] md:top-2'
      />
      <ul className='relative flex flex-col items-end gap-0 md:gap-5'>
        {navLinks.map((l) => {
          const on = active === l.id;
          return (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                onClick={(e) => go(e, l.id)}
                aria-current={on ? "true" : undefined}
                aria-label={l.label}
                className='relative flex h-11 w-9 items-center justify-end rounded-full pr-3 md:h-auto md:w-auto md:pr-0'
              >
                <span
                  aria-hidden='true'
                  className={`pointer-events-none absolute right-full top-1/2 mr-1 -translate-y-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs md:mr-3 font-medium transition duration-300 ${
                    on
                      ? `border border-white/10 bg-ink/90 text-white ${flash ? "opacity-100" : "translate-x-1.5 opacity-0"} md:translate-x-0 md:opacity-100`
                      : "translate-x-1.5 text-white/60 opacity-0 md:group-hover/rail:translate-x-0 md:group-hover/rail:opacity-100 md:group-focus-within/rail:translate-x-0 md:group-focus-within/rail:opacity-100"
                  }`}
                >
                  {l.label}
                </span>
                <span
                  aria-hidden='true'
                  className={`h-[11px] w-[11px] shrink-0 rounded-full border transition duration-300 ${
                    on
                      ? "scale-125 border-transparent bg-gradient-to-br from-cyan-300 to-violet-300 shadow-[0_0_12px_rgba(103,232,249,0.6)]"
                      : "border-white/40 bg-ink hover:border-white/80"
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
          <a href='/' onClick={(e) => go(e, "top")} className='group flex items-center gap-3' aria-label={`${profile.firstName} ${profile.lastName}, back to top`}>
            <span className='grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 font-display text-sm font-bold text-white transition group-hover:border-white/40'>
              RP
            </span>
            <span className='hidden font-display text-sm font-semibold tracking-wide text-white/80 sm:block'>
              {profile.firstName} {profile.lastName}
            </span>
          </a>



          <div className='flex items-center gap-2'>
            <Socials />
            <a href={profile.cv} download className='btn-ghost hidden sm:inline-flex'>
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
            className='fixed inset-0 z-[60] flex flex-col bg-ink/[0.97] px-6 pb-10 pt-5 md:hidden'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className='flex justify-end'>
              <button type='button' onClick={() => setOpen(false)} className='glass grid h-11 w-11 place-items-center rounded-full text-white' aria-label='Close menu' autoFocus>
                <Close />
              </button>
            </div>
            <nav aria-label='Mobile' className='mt-10 flex flex-1 flex-col gap-2'>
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
