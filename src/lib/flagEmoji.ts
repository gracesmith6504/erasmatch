let cached: boolean | undefined;

/**
 * Windows doesn't draw flag emoji: 🇪🇸 shows up as the letters "ES".
 * Draw one on a canvas and check for colour to see if this device can show flags.
 */
export function supportsFlagEmoji(): boolean {
  if (cached !== undefined) return cached;
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 20;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return (cached = true);
    ctx.textBaseline = "top";
    ctx.font = "16px sans-serif";
    ctx.fillText("\u{1F1EA}\u{1F1F8}", 0, 0);
    const data = ctx.getImageData(0, 0, 20, 20).data;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
      if (a > 0 && (Math.abs(r - g) > 30 || Math.abs(g - b) > 30)) return (cached = true);
    }
    return (cached = false);
  } catch {
    return (cached = true);
  }
}

/** The flag followed by a space, or "" where flags would show as letters. */
export const flagPrefix = (flag: string | undefined) =>
  flag && supportsFlagEmoji() ? `${flag} ` : "";
