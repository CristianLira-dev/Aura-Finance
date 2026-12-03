import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function read(relativePath) {
  return fs.readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8");
}

describe("configuração PWA do Aura Finance", () => {
  it("declara um manifesto instalável com início no painel Aura", () => {
    const manifest = JSON.parse(read("../public/manifest.webmanifest"));

    expect(manifest.id).toBe("/");
    expect(manifest.start_url).toBe("/aura");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
  });

  it("registra service worker apenas no build de produção", () => {
    const mainSource = read("../src/main.jsx");
    const pwaSource = read("../src/lib/pwaInstall.js");

    expect(mainSource).toContain("if (import.meta.env.PROD) initializePwa();");
    expect(pwaSource).toContain('navigator.serviceWorker.register("/sw.js")');
    expect(pwaSource).toContain('window.addEventListener("beforeinstallprompt"');
    expect(pwaSource).toContain('typeof navigator.install === "function"');
  });

  it("não coloca respostas da API no cache offline", () => {
    const serviceWorker = read("../public/sw.js");
    expect(serviceWorker).toContain('url.pathname.startsWith("/api/")');
  });

  it("mostra o convite de instalação dentro do layout autenticado do Aura", () => {
    const auraSource = read("../src/pages/aura.jsx");
    const promptSource = read("../src/components/PwaInstallPrompt/PwaInstallPrompt.jsx");

    expect(auraSource).toContain("<PwaInstallPrompt />");
    expect(promptSource).toContain("Instale o aplicativo");
    expect(promptSource).toContain("Adicionar à Tela de Início");
    expect(promptSource).toContain("requestPwaInstall()");
  });

  it("liga o manifesto e os ícones ao documento principal", () => {
    const html = read("../index.html");
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('href="/pwa-icon-192.png"');
    expect(html).toContain('rel="apple-touch-icon"');
  });
});
