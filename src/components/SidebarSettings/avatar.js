export const MAX_AVATAR_FILE_SIZE = 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function normalizeAvatarUrl(value) {
  const candidate = String(value || "").trim();
  if (!candidate) return "";

  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function isValidAvatarUrl(value) {
  return Boolean(normalizeAvatarUrl(value));
}

export function isValidAvatarFile(file) {
  return Boolean(
    file
    && ALLOWED_IMAGE_TYPES.includes(file.type)
    && file.size <= MAX_AVATAR_FILE_SIZE,
  );
}
