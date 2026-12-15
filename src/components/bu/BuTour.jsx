import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";

import { endTour, openChat, setTourStep, useBu } from "../../lib/bu";
import { scrollToId } from "../../lib/scroll";
import { Close } from "../Icons";
import BuRig from "./BuRig";

export const TOUR = [
  { id: "projects", title: "His work", text: "Here's what Richard has built. Buhat is my home app, so I'm a little biased." },
  { id: "about", title: "About Richard", text: "He builds web apps start to finish: .NET Core APIs, Angular front ends and SQL Server underneath." },
  {
    id: "experience",
    title: "Where he's worked",
    text: "He's at UnifiedAR now, a US company, working on a customer payments platform. Before that, three teams here in the Philippines.",
  },
  { id: "skills", title: "His toolbox", text: "Back end, front end, cloud, and the patterns that keep them tidy." },
  { id: "contact", title: "Say hi", text: "That's the tour! You can email him from here, or ask me anything about his work." },
];

const BuTour = () => {
  const step = useBu((s) => s.tour);
  const bu = useRef(null);
  const next = useRef(null);
  const active = step >= 0 && step < TOUR.length;

  useEffect(() => {
    if (!active) return;
    scrollToId(TOUR[step].id);
    bu.current?.talk(1800);
    if (step === TOUR.length - 1) bu.current?.hello(2600);
    next.current?.focus({ preventScroll: true });
  }, [step, active]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      if (e.key === "Escape") endTour();
      if (e.key === "ArrowRight" && step < TOUR.length - 1) setTourStep(step + 1);
      if (e.key === "ArrowLeft" && step > 0) setTourStep(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, step]);

  const s = active ? TOUR[step] : null;
  const last = step === TOUR.length - 1;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          role='dialog'
          aria-label='Tour with Bu'
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className='fixed bottom-4 left-4 z-50 w-[min(380px,calc(100vw-2rem))] rounded-[26px] border border-white/15 bg-[#10131c]/95 p-4 shadow-[0_30px_80px_-20px_#000] backdrop-blur-xl'
        >
          <div className='flex items-start gap-3'>
            <BuRig ref={bu} decorative className='-mb-2 -ml-1 w-20 shrink-0' />
            <div className='min-w-0 flex-1 pt-1' aria-live='polite'>
              <p className='text-xs font-semibold uppercase tracking-[0.2em] text-bu-lime'>
                {step + 1} of {TOUR.length} · {s.title}
              </p>
              <p className='mt-1.5 text-[15px] leading-snug text-white/85'>{s.text}</p>
            </div>
            <button type='button' onClick={endTour} className='-mr-1 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white' aria-label='End the tour'>
              <Close width={18} height={18} />
            </button>
          </div>
          <div className='mt-3 flex items-center gap-2'>
            <div className='flex flex-1 gap-1.5' aria-hidden='true'>
              {TOUR.map((t, i) => (
                <span key={t.id} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-bu-lime" : "w-1.5 bg-white/25"}`} />
              ))}
            </div>
            {step > 0 && (
              <button type='button' onClick={() => setTourStep(step - 1)} className='btn-ghost !px-4 !py-2 text-sm'>
                Back
              </button>
            )}
            {last ? (
              <button ref={next} type='button' onClick={() => openChat()} className='btn-primary !px-4 !py-2 text-sm'>
                Ask Bu
              </button>
            ) : (
              <button ref={next} type='button' onClick={() => setTourStep(step + 1)} className='btn-primary !px-4 !py-2 text-sm'>
                Next
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BuTour;
