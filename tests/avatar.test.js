import { describe, expect, it } from "vitest";
import {
  isValidAvatarFile,
  isValidAvatarUrl,
  MAX_AVATAR_FILE_SIZE,
  normalizeAvatarUrl,
} from "../src/components/SidebarSettings/avatar";

describe("avatar helpers", () => {
  it("accepts normalized http and https image URLs", () => {
    expect(isValidAvatarUrl(" https://cdn.example.com/avatar.png ")).toBe(true);
    expect(normalizeAvatarUrl(" https://cdn.example.com/avatar.png ")).toBe("https://cdn.example.com/avatar.png");
    expect(isValidAvatarUrl("javascript:alert(1)")).toBe(false);
    expect(isValidAvatarUrl("data:image/png;base64,abc")).toBe(false);
  });

  it("rejects malformed URLs", () => {
    expect(normalizeAvatarUrl("avatar.png")).toBe("");
    expect(normalizeAvatarUrl("")).toBe("");
  });

  it("accepts supported image files up to one megabyte", () => {
    expect(isValidAvatarFile({ type: "image/png", size: MAX_AVATAR_FILE_SIZE })).toBe(true);
    expect(isValidAvatarFile({ type: "image/svg+xml", size: 100 })).toBe(false);
    expect(isValidAvatarFile({ type: "image/jpeg", size: MAX_AVATAR_FILE_SIZE + 1 })).toBe(false);
  });
});
