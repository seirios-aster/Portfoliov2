import { useSyncExternalStore } from "react";

// Tiny shared store for Bu: whether the chat is open and a question waiting to be asked.
let state = { chatOpen: false, pending: null };
const listeners = new Set();

const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useBu = (select) => useSyncExternalStore(subscribe, () => select(state), () => select(state));

export const openChat = (question) =>
  set({ chatOpen: true, pending: question ? { q: question, id: Date.now() } : state.pending });
export const closeChat = () => set({ chatOpen: false });
export const takePending = () => {
  const p = state.pending;
  if (p) state = { ...state, pending: null };
  return p;
};

