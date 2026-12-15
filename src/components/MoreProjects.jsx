import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { lockScroll } from "../lib/scroll";
import { GeneratedCover, Links, Tags } from "./ProjectParts";

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

// The rest of the projects, in an accessible dialog: focus stays inside,
// Esc or a click on the backdrop closes it, and focus goes back to the button.
const MoreProjects = ({ open, projects, onClose, returnFocusRef }) => {
  const reduce = useReducedMotion();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const returnTo = returnFocusRef?.current;
    lockScroll(true);
    const t = setTimeout(() => closeRef.current?.focus(), 20);

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      lockScroll(false);
      returnTo?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  if (typeof document === "undefined") return null;

  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : {
        initial: { opacity: 0, y: 40, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 24, scale: 0.98 },
        transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
      };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key='more-projects'
          className='fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.25 }}
        >
          <div className='absolute inset-0 bg-ink/80 backdrop-blur-sm' onClick={onClose} aria-hidden='true' />
          <motion.div
            ref={dialogRef}
            role='dialog'
            aria-modal='true'
            aria-labelledby='more-projects-title'
            className='relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[1.6rem] border border-white/10 bg-ink-soft shadow-2xl sm:rounded-[1.6rem]'
            {...panelMotion}
          >
            <div className='flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4 sm:px-8'>
              <h3 id='more-projects-title' className='font-display text-xl font-semibold text-white sm:text-2xl'>
                More <span className='text-gradient'>projects</span>
              </h3>
              <button
                ref={closeRef}
                type='button'
                onClick={onClose}
                aria-label='Close more projects'
                className='grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white'
              >
                <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden='true'>
                  <path d='M6 6l12 12M18 6L6 18' />
                </svg>
              </button>
            </div>
            <ul className='grid gap-5 overflow-y-auto overscroll-contain p-6 sm:grid-cols-2 sm:p-8' data-lenis-prevent=''>
              {projects.map((p) => (
                <li key={p.name} className='card flex flex-col !p-0'>
                  <div className='aspect-[16/7] overflow-hidden rounded-t-[1.4rem]'>
                    {p.cover ? <img src={p.cover} alt={p.coverAlt || `Screenshot of ${p.name}`} className='h-full w-full object-cover' loading='lazy' /> : <GeneratedCover p={p} />}
                  </div>
                  <div className='flex flex-1 flex-col p-5'>
                    <p className='text-xs font-semibold uppercase tracking-[0.2em] text-white/45'>{p.kicker}</p>
                    <h4 className='mt-2 font-display text-lg font-semibold text-white'>{p.name}</h4>
                    <p className='mt-2 flex-1 text-sm leading-relaxed text-white/60'>{p.description}</p>
                    <Tags tags={p.tags} />
                    <Links p={p} />
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default MoreProjects;
