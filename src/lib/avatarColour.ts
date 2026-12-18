/** Initials-avatar colours for people without a photo. */
// Fallback colours for people without a photo (each passes AA with its text colour).
const FALLBACKS = [
  "bg-[#2F5AE3] text-white",
  "bg-[#19202C] text-white",
  "bg-[#FF6B57] text-[#19202C]",
  "bg-[#F6C945] text-[#19202C]",
  "bg-[#047857] text-white",
  "bg-[#7C3AED] text-white",
];
export const fallbackColour = (name?: string | null) => {
  const key = name || "?";
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return FALLBACKS[h % FALLBACKS.length];
};
