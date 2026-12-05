/**
 * Only allow same-site paths like "/u/abc" or "/messages?user=...". Blocks
 * "//evil.com", "/\evil.com" and absolute URLs, which React Router can turn
 * into an open redirect. Returns null for anything else.
 */
export function safeReturnTo(raw: string | null | undefined): string | null {
  return raw && /^\/(?![/\\])[^\s\\]*$/.test(raw) ? raw : null;
}
