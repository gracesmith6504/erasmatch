/**
 * Detects the built-in browsers inside Instagram, TikTok, Facebook and
 * similar apps. Google blocks sign-in in these ("disallowed_useragent"),
 * so the auth page offers email first and a way out to a real browser.
 */
const IN_APP_RE = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|TikTok|musical_ly|Bytedance|BytedanceWebview|Snapchat|LinkedInApp|Line\/|MicroMessenger|Pinterest/i;

export type InAppInfo = { inApp: boolean; app: string | null; os: "android" | "ios" | "other" };

export function detectInAppBrowser(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): InAppInfo {
  const m = ua.match(IN_APP_RE);
  const os = /Android/i.test(ua) ? "android" : /iPhone|iPad|iPod/i.test(ua) ? "ios" : "other";
  if (!m) return { inApp: false, app: null, os };
  const raw = m[0].toLowerCase();
  const app = raw.startsWith("instagram")
    ? "Instagram"
    : raw.startsWith("fb")
      ? "Facebook"
      : raw.includes("tiktok") || raw.includes("musical") || raw.includes("bytedance")
        ? "TikTok"
        : raw.startsWith("snapchat")
          ? "Snapchat"
          : raw.startsWith("linkedin")
            ? "LinkedIn"
            : null;
  return { inApp: true, app, os };
}

/** Android: opens the current page in Chrome. */
export function chromeIntentUrl(href: string): string {
  const url = new URL(href);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}
