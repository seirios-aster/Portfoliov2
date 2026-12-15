import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { openChat, startTour, useBu } from "../../lib/bu";
import { prefersReducedMotion } from "../../lib/scroll";
import { Close } from "../Icons";
import BuRig from "./BuRig";

const KEY = "bu-greeted";

// Bu says hi once per visit, near the Ask Bu button, while you're at the top of the page.
// It sits over the page, so the site's own layout stays as it is.
const BuGreeter = () => {
  const chatOpen = useBu((s) => s.chatOpen);
  const touring = useBu((s) => s.tour >= 0);
  const [show, setShow] = useState(false);
  const bu = useRef(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      /* storage blocked: greet anyway */
    }
    if (seen) return;
    const t = setTimeout(() => {
      if (window.scrollY < 300) setShow(true);
    }, prefersReducedMotion() ? 800 : 2200);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    setShow(false);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* fine */
    }
  };

  // Scrolling away, opening the chat or starting the tour puts the greeting away.
  useEffect(() => {
    if (!show) return;
    const onScroll = () => window.scrollY > 500 && dismiss();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [show]);
  useEffect(() => {
    if (show && (chatOpen || touring)) dismiss();
  }, [show, chatOpen, touring]);

  return (
    <AnimatePresence>
      {show && (
        <motion.aside
          aria-label='Bu, your guide'
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className='fixed bottom-[5.5rem] right-4 z-40 flex w-[min(21rem,calc(100vw-2rem))] items-end gap-1 sm:right-5'
        >
          <div className='bu-bubble flex-1'>
            <button
              type='button'
              onClick={dismiss}
              className='absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full text-[#151821]/50 hover:bg-black/5 hover:text-[#151821]'
              aria-label='Close'
            >
              <Close width={16} height={16} />
            </button>
            <p className='pr-6 font-display text-lg font-semibold'>Hi, I'm Bu!</p>
            <p className='mt-1 text-[15px] leading-snug text-[#3a3f4b]'>I'm Richard's guide here. Want a quick tour, or got a question?</p>
            <div className='mt-3 flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={() => {
                  dismiss();
                  startTour();
                }}
                className='rounded-full bg-gradient-to-r from-cyan-300 to-violet-300 px-4 py-2 text-sm font-semibold text-ink transition hover:-translate-y-0.5'
              >
                Show me around
              </button>
              <button
                type='button'
                onClick={() => {
                  dismiss();
                  openChat();
                }}
                className='rounded-full border border-black/15 bg-[#f2f3f7] px-4 py-2 text-sm font-semibold text-[#151821] transition hover:-translate-y-0.5'
              >
                Ask Bu
              </button>
            </div>
          </div>
          <BuRig ref={bu} wave talkMs={1600} className='w-24 shrink-0 sm:w-28' label='Bu, a friendly cartoon dog, waving hello' onClick={() => bu.current?.hello()} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default BuGreeter;
