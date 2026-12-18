import { useSyncExternalStore } from "react";

// Whether a one-to-one conversation is open full screen on a phone.
// The bottom tab bar hides while it is, so it never covers the message input.
let open = false;
const listeners = new Set<() => void>();

export const setMobileChatOpen = (value: boolean) => {
  if (open === value) return;
  open = value;
  listeners.forEach((l) => l());
};

export const useMobileChatOpen = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
    () => false,
  );
