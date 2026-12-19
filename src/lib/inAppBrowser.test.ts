import { describe, expect, it } from "vitest";
import { detectInAppBrowser, chromeIntentUrl } from "./inAppBrowser";

describe("detectInAppBrowser", () => {
  it("spots Instagram on iOS", () => {
    const r = detectInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0.0.0");
    expect(r).toEqual({ inApp: true, app: "Instagram", os: "ios" });
  });
  it("spots TikTok on Android", () => {
    const r = detectInAppBrowser("Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6");
    expect(r.inApp).toBe(true);
    expect(r.app).toBe("TikTok");
    expect(r.os).toBe("android");
  });
  it("spots Facebook", () => {
    expect(detectInAppBrowser("Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/400.0]").app).toBe("Facebook");
  });
  it("leaves normal Safari and Chrome alone", () => {
    expect(detectInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1").inApp).toBe(false);
    expect(detectInAppBrowser("Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36").inApp).toBe(false);
  });
  it("builds a Chrome intent link", () => {
    expect(chromeIntentUrl("https://www.erasmatch.com/auth?mode=signup")).toBe(
      "intent://www.erasmatch.com/auth?mode=signup#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fwww.erasmatch.com%2Fauth%3Fmode%3Dsignup;end",
    );
  });
});
