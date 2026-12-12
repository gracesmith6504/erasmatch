/**
 * After a send succeeds, what should stay in the input box? The box stays
 * editable while sending, so the user may have typed more. Keep only the new
 * part, never the text that was just sent (that would send it twice).
 */
export function keepTypedAfterSend(current: string, sent: string): string {
  if (current === sent) return "";
  if (current.startsWith(sent)) return current.slice(sent.length).trimStart();
  return current;
}

/** Enter that should send: not Shift+Enter, and not confirming an IME
 * composition (Safari reports those with keyCode 229). */
export function isSendEnter(e: {
  key: string;
  shiftKey: boolean;
  keyCode?: number;
  nativeEvent: { isComposing?: boolean };
}): boolean {
  return e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229;
}
