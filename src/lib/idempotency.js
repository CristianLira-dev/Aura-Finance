export function createIdempotencyKey(scope = "mutation") {
  const normalizedScope = String(scope || "mutation").replace(/[^a-z0-9_-]/gi, "-");
  const randomUuid = globalThis.crypto?.randomUUID?.();
  if (randomUuid) return `${normalizedScope}-${randomUuid}`;

  const randomPart = Math.random().toString(36).slice(2);
  return `${normalizedScope}-${Date.now().toString(36)}-${randomPart}`;
}
