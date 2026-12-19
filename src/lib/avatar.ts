// Avatars are compressed/resized at upload time (see compressAvatar) so we
// can serve the original files directly from Supabase Storage without
// hitting the paid `/render/image/` transformation endpoint.
//
// This helper is kept as a no-op pass-through so existing callers continue
// to work — they no longer trigger billable image transformations.
export function transformAvatarUrl(
  url: string | null | undefined,
  _cssPixelSize?: number,
): string | undefined {
  if (!url) return undefined;
  return url;
}
