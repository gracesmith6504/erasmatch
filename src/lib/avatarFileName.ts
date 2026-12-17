/** Storage path for a new avatar: `<userId>/<uuid>.<ext>`, with the extension
 * taken from the file's type. Using the original filename's extension broke
 * when a file had none ("My Photo" became the "extension", spaces and all). */
const EXT_BY_TYPE: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
};

export function avatarExtension(file: { type?: string; name?: string }): string {
  const byType = file.type ? EXT_BY_TYPE[file.type.toLowerCase()] : undefined;
  if (byType) return byType;
  const fromName = file.name?.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  return /^[a-z0-9]{2,5}$/.test(fromName) ? fromName : "jpg";
}
