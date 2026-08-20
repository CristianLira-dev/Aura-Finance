import { beforeEach, describe, expect, it } from "vitest";
import {
  EMAIL_CODE_MAX_ATTEMPTS,
  EMAIL_CODE_TTL_MINUTES,
  EMAIL_VERIFICATION_INTERVAL_DAYS,
  generateVerificationCode,
  hashVerificationCode,
<<<<<<< HEAD
=======
  isEmailVerificationExempt,
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  normalizeEmail,
} from "../backend/email-auth.js";

describe("Email authentication helpers", () => {
  beforeEach(() => {
    process.env.EMAIL_VERIFICATION_SECRET = "test-email-verification-secret";
<<<<<<< HEAD
=======
    delete process.env.EMAIL_VERIFICATION_EXEMPT_EMAILS;
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  });

  it("generates a five-digit numeric code", () => {
    expect(generateVerificationCode(() => 12345)).toBe("12345");
    expect(generateVerificationCode(() => 99999)).toMatch(/^\d{5}$/);
  });

  it("normalizes email addresses and rejects invalid values", () => {
    expect(normalizeEmail(" Cristian@Example.COM ")).toBe("cristian@example.com");
    expect(() => normalizeEmail("invalid-email")).toThrow("Informe um e-mail válido.");
  });

  it("hashes the same code deterministically and changes with the secret", () => {
    const firstHash = hashVerificationCode("12345");
    expect(firstHash).toHaveLength(64);
    expect(hashVerificationCode("12345")).toBe(firstHash);
    expect(hashVerificationCode("54321")).not.toBe(firstHash);
    process.env.EMAIL_VERIFICATION_SECRET = "another-secret";
    expect(hashVerificationCode("12345")).not.toBe(firstHash);
  });

<<<<<<< HEAD
=======
  it("applies verification exemptions only to configured accounts", () => {
    process.env.EMAIL_VERIFICATION_EXEMPT_EMAILS = "teste@gmail.com, cristian@gmail.com";

    expect(isEmailVerificationExempt("TESTE@GMAIL.COM")).toBe(true);
    expect(isEmailVerificationExempt(" cristian@gmail.com ")).toBe(true);
    expect(isEmailVerificationExempt("outra@gmail.com")).toBe(false);
  });

>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  it("keeps the configured security limits explicit", () => {
    expect(EMAIL_CODE_TTL_MINUTES).toBe(15);
    expect(EMAIL_CODE_MAX_ATTEMPTS).toBe(5);
    expect(EMAIL_VERIFICATION_INTERVAL_DAYS).toBe(30);
  });
});
