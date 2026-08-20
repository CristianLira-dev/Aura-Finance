import { describe, expect, it } from "vitest";
<<<<<<< HEAD
import { normalizeApiBase } from "../src/lib/apiBase";

describe("origem da API", () => {
  it("usa a API relativa quando localhost foi configurado em uma página publicada", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "aura-finance.vercel.app" })).toBe("");
=======
import { normalizeApiBase, PRODUCTION_API_BASE } from "../src/lib/apiBase";

describe("origem da API", () => {
  it("usa o backend Render quando a página publicada não tem VITE_API_URL", () => {
    expect(normalizeApiBase("", { hostname: "aura-finance-system.vercel.app" })).toBe(PRODUCTION_API_BASE);
  });

  it("substitui uma URL localhost configurada quando a página está publicada", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "aura-finance-system.vercel.app" })).toBe(PRODUCTION_API_BASE);
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  });

  it("mantém localhost durante o desenvolvimento local", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "localhost" })).toBe("http://localhost:3001");
<<<<<<< HEAD
  });

  it("usa o backend local padrão quando VITE_API_URL não foi definido", () => {
    expect(normalizeApiBase("", { hostname: "localhost" })).toBe("http://localhost:3001");
    expect(normalizeApiBase("", { hostname: "127.0.0.1" })).toBe("http://localhost:3001");
  });

  it("remove barras e o sufixo /api de uma API remota", () => {
    expect(normalizeApiBase("https://api.aura.finance/api/", { hostname: "aura-finance.vercel.app" })).toBe("https://api.aura.finance");
=======
    expect(normalizeApiBase("", { hostname: "127.0.0.1" })).toBe("http://localhost:3001");
  });

  it("remove barras e o sufixo /api de uma API remota configurada", () => {
    expect(normalizeApiBase("https://aura-finance-3js8.onrender.com/api/", { hostname: "aura-finance-system.vercel.app" })).toBe("https://aura-finance-3js8.onrender.com");
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  });
});
