import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { closeChat, openChat, takePending, useBu } from "../../lib/bu";
import { SECTION_IDS, prefersReducedMotion } from "../../lib/scroll";
import { ArrowUp, Close } from "../Icons";
import BuRig from "./BuRig";
import { offlineAnswer } from "./offlineAnswers";

const GREETING = "Hi, I'm Bu! I can tell you about Richard's work, projects and skills. What would you like to know?";
const SUGGESTIONS = ["What's Richard's stack?", "What is Buhat?", "What does he do at UnifiedAR?", "How can I reach him?"];
const MAX_LEN = 500;
const KEY = "ask-bu-chat";

const load = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

// The last few turns, cleaned so roles alternate and it starts with a question.
const toHistory = (messages) => {
  const out = [];
  for (const m of messages) {
    if (!m.content) continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1] = m;
    else out.push({ role: m.role, content: m.content });
  }
  const recent = out.slice(-9);
  while (recent.length && recent[0].role !== "user") recent.shift();
  return recent;
};

// Streams Bu's answer from the serverless function. Throws { offline: true }
// when the live chat isn't available so we can fall back to pre-written answers.
const streamAnswer = async (history, onText, signal) => {
  let res;
  try {
    res = await fetch("/api/ask-bu", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history }),
      signal,
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw { offline: true };
  }
  const type = res.headers.get("content-type") || "";
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw { message: body.error || "I've had a lot of questions from you. Try again in a little while." };
  }
  if (!res.ok || !res.body || !type.startsWith("text/plain")) throw { offline: true };
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let got = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const t = dec.decode(value, { stream: true });
    if (t) {
      got = true;
      onText(t);
    }
  }
  if (!got) throw { offline: true };
};

const Bubble = ({ role, children }) => (
  <div
    className={`max-w-[85%] whitespace-pre-wrap rounded-[18px] px-3.5 py-2.5 text-[15px] leading-relaxed ${
      role === "user" ? "self-end rounded-br-md bg-cyan-300 text-ink" : "self-start rounded-bl-md bg-[#1c2130] text-white/90"
    }`}
  >
    {children}
  </div>
);

// What Bu says, once per visit, as each section comes into view.
const REMARKS = {
  projects: "Some things he built on his own.",
  about: "Here's a bit about Richard.",
  experience: "And here's where he's worked.",
  skills: "His toolbox. That's a lot of logos!",
  contact: "Want to say hi? I can answer questions too.",
};

const useRemarks = (enabled) => {
  const [remark, setRemark] = useState(null);
  const seen = useRef(new Set());
  useEffect(() => {
    if (!enabled) {
      setRemark(null);
      return;
    }
    let hide = 0;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id;
          if (!e.isIntersecting || !REMARKS[id] || seen.current.has(id)) continue;
          seen.current.add(id);
          setRemark({ id, text: REMARKS[id] });
          clearTimeout(hide);
          hide = setTimeout(() => setRemark(null), 3600);
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      io.disconnect();
      clearTimeout(hide);
    };
  }, [enabled]);
  return remark;
};

// Mobile keyboards can both shrink and pan the visible area without resizing
// the layout viewport that positions a fixed dialog.
function useChatViewport(open, panel, log) {
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const dialog = panel.current;
    const list = log.current;
    let lastHeight;
    let frame;

    const fit = () => {
      frame = null;
      const { height, offsetTop } = viewport;
      // Keep replies in view, but leave the greeting and older messages alone.
      const atEnd = height !== lastHeight && list.childElementCount > 1 &&
        list.scrollHeight - list.scrollTop - list.clientHeight <= 2;
      lastHeight = height;
      dialog.style.setProperty("--bu-height", `${height}px`);
      dialog.style.setProperty("--bu-bottom", `${offsetTop + height}px`);
      if (atEnd) list.scrollTop = list.scrollHeight;
    };
    const schedule = () => {
      frame ??= requestAnimationFrame(fit);
    };
    fit();
    viewport.addEventListener("resize", schedule);
    viewport.addEventListener("scroll", schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", schedule);
      viewport.removeEventListener("scroll", schedule);
    };
  }, [open, panel, log]);
}

const BuChat = () => {
  const open = useBu((s) => s.chatOpen);
  const pending = useBu((s) => s.pending);
  const [messages, setMessages] = useState(load);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [input, setInput] = useState("");
  const log = useRef(null);
  const panel = useRef(null);
  const fab = useRef(null);
  const bu = useRef(null);
  const abort = useRef(null);
  const fabBu = useRef(null);
  useChatViewport(open, panel, log);
  const remark = useRemarks(!open);
  useEffect(() => {
    if (remark) fabBu.current?.hello(1800);
  }, [remark]);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      /* storage full or blocked: fine */
    }
  }, [messages]);

  // Follow the conversation only after the visitor sends something, and only
  // inside the chat's own message list. This never moves the page itself.
  const follow = useRef(false);
  useEffect(() => {
    if (!open) follow.current = false;
  }, [open]);
  useEffect(() => {
    const el = log.current;
    if (!open || !follow.current || !el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [open, messages, busy]);

  const ask = useCallback(
    async (q) => {
      const text = q.trim().slice(0, MAX_LEN);
      if (!text || busy) return;
      follow.current = true;
      const history = [...messages, { role: "user", content: text }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setBusy(true);
      const append = (t) =>
        setMessages((m) => {
          const copy = m.slice();
          const last = copy[copy.length - 1];
          copy[copy.length - 1] = { ...last, content: last.content + t };
          return copy;
        });
      const replace = (t) =>
        setMessages((m) => {
          const copy = m.slice();
          copy[copy.length - 1] = { role: "assistant", content: t };
          return copy;
        });
      abort.current = new AbortController();
      try {
        if (offline) throw { offline: true };
        await streamAnswer(toHistory(history), append, abort.current.signal);
      } catch (e) {
        if (e?.name === "AbortError") return;
        if (e?.offline) {
          setOffline(true);
          await new Promise((r) => setTimeout(r, prefersReducedMotion() ? 0 : 600));
          replace(offlineAnswer(text));
        } else replace(e?.message || "Something went wrong on my side. Please try again.");
      } finally {
        setBusy(false);
        bu.current?.talk(900);
      }
    },
    [busy, messages, offline]
  );

  // A question sent from elsewhere on the page ("Ask Bu about this").
  useEffect(() => {
    if (!open || !pending || busy) return;
    const p = takePending();
    if (p) ask(p.q);
  }, [open, pending, busy, ask]);

  useEffect(() => {
    // No focus is moved into the chat when it opens: on phones that can scroll the
    // page itself. The visitor taps or clicks into the input when they're ready.
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && closeChat();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    closeChat();
    setTimeout(() => fab.current?.focus({ preventScroll: true }), 50);
  };
  useEffect(() => () => abort.current?.abort(), []);

  const streaming = busy && messages[messages.length - 1]?.content;
  const thinking = busy && !streaming;

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.div
            key='fab'
            className='bu-horizon fixed bottom-5 right-5 z-40'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ delay: 0.2 }}
          >
            <i className='bu-ripple' aria-hidden='true' />
            <i className='bu-ripple bu-ripple-2' aria-hidden='true' />
            <button
              ref={fab}
              type='button'
              onClick={() => openChat()}
              className='relative z-[1] flex items-center gap-2.5 rounded-full bg-[#151a24] py-1.5 pl-1.5 pr-5 font-semibold text-white shadow-[0_18px_50px_-12px_rgba(0,0,0,0.8)] transition hover:bg-[#1b2130]'
              aria-label='Ask Bu a question about Richard'
            >
              <span className='bu-avatar h-11 w-11 bg-gradient-to-b from-bu-cream to-[#e7e1d4]'>
                <BuRig ref={fabBu} decorative className='absolute left-1/2 top-[6%] w-[150%] -translate-x-1/2' />
              </span>
              Ask Bu
              <span className='h-2 w-2 rounded-full bg-violet-300' aria-hidden='true' />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {remark && !open && (
          <motion.p
            key={remark.id}
            aria-hidden='true'
            className='bu-peek origin-bottom-right'
            initial={{ opacity: 0, y: 10, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            {remark.text}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            role='dialog'
            aria-label='Chat with Bu'
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 24 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            style={{ transformOrigin: "bottom right" }}
            className='bu-chat fixed right-3 z-[55] flex w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[26px] border border-white/15 bg-[#10131c] shadow-[0_30px_80px_-20px_#000] sm:right-5'
          >
            <header className='relative flex shrink-0 items-center gap-3 border-b border-white/10 p-3'>
              <div className='bu-avatar h-14 w-14 bg-gradient-to-b from-bu-cream to-[#e7e1d4]'>
                <BuRig ref={bu} decorative talking={!!streaming} className='absolute left-1/2 top-[6%] w-[150%] -translate-x-1/2' />
              </div>
              <div className='min-w-0'>
                <p className='font-semibold text-white'>Bu</p>
                <p className='bu-details text-[13px] text-white/50'>{offline ? "Richard's guide · offline answers" : "Richard's guide · answers from his resume"}</p>
                <p className='bu-compact-note hidden text-xs text-white/60'>{offline ? "Offline answers" : "Bu can make mistakes."}</p>
              </div>
              <button type='button' onClick={close} className='ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 text-white/80 hover:bg-white/10 hover:text-white' aria-label='Close chat'>
                <Close width={18} height={18} />
              </button>
            </header>

            <div ref={log} className='min-h-0 flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain p-4' aria-live='polite' aria-busy={busy}>
              <Bubble role='assistant'>{GREETING}</Bubble>
              {messages.map((m, i) => (m.content ? <Bubble key={i} role={m.role}>{m.content}</Bubble> : null))}
              {thinking && (
                <div className='flex gap-1 self-start rounded-[18px] rounded-bl-md bg-[#1c2130] px-4 py-3.5' aria-label='Bu is typing'>
                  <i className='typing-dot' />
                  <i className='typing-dot' />
                  <i className='typing-dot' />
                </div>
              )}
            </div>

            {messages.length < 2 && (
              <div className='bu-suggestions flex shrink-0 gap-2 overflow-x-auto px-4 pb-2.5'>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type='button'
                    onClick={() => ask(s)}
                    disabled={busy}
                    className='min-h-[38px] shrink-0 rounded-full border border-violet-300/35 bg-violet-300/[0.08] px-3.5 text-sm font-medium text-violet-300 hover:bg-violet-300/15'
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <p className='bu-details px-4 pb-2 text-xs text-white/45'>Bu answers from Richard's resume and project notes. It can make mistakes.</p>
            <form
              className='flex shrink-0 gap-2 border-t border-white/10 px-3 pb-3 pt-2.5'
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
                setInput("");
              }}
            >
              <label htmlFor='ask-bu-input' className='sr-only'>
                Your question for Bu
              </label>
              <input
                id='ask-bu-input'
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={MAX_LEN}
                autoComplete='off'
                placeholder='Ask about Richard…'
                className='bu-input min-h-[46px] min-w-0 flex-1 rounded-full border border-white/20 bg-white/[0.05] px-4 text-base text-white placeholder-white/50 transition-shadow focus:outline-none motion-reduce:transition-none'
              />
              <button
                type='submit'
                disabled={busy || !input.trim()}
                className='grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-gradient-to-r from-cyan-300 to-violet-300 text-ink transition disabled:opacity-40'
                aria-label='Send'
              >
                <ArrowUp width={18} height={18} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default BuChat;
