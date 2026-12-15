import { useSyncExternalStore } from "react";

// Tiny shared store for Bu: whether the chat is open, a question waiting to be
// asked, and which tour stop is showing (-1 = no tour).
let state = { chatOpen: false, pending: null, tour: -1 };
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
  set({ chatOpen: true, tour: -1, pending: question ? { q: question, id: Date.now() } : state.pending });
export const closeChat = () => set({ chatOpen: false });
export const takePending = () => {
  const p = state.pending;
  if (p) state = { ...state, pending: null };
  return p;
};

export const startTour = () => set({ tour: 0, chatOpen: false });
export const setTourStep = (i) => set({ tour: i });
export const endTour = () => set({ tour: -1 });
