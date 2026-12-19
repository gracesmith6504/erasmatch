// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { captureFromSearch, getPendingCity, getPendingRef, savePendingRef } from "./pendingSignup";

describe("pendingSignup", () => {
  beforeEach(() => localStorage.clear());
  it("keeps a valid ref from the URL", () => {
    captureFromSearch("?ref=grace_12&signupCity=Madrid");
    expect(getPendingRef()).toBe("grace_12");
    expect(getPendingCity()).toBe("Madrid");
  });
  it("ignores junk refs", () => {
    savePendingRef("<script>");
    expect(getPendingRef()).toBeNull();
  });
  it("expires after 30 days", () => {
    savePendingRef("abc");
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 31 * 24 * 60 * 60 * 1000);
    expect(getPendingRef()).toBeNull();
    vi.restoreAllMocks();
  });
});
