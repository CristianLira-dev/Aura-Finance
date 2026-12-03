import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("logout pelas configurações", () => {
  it("fecha o painel antes de iniciar o fluxo de logout", () => {
    const sidebarPath = fileURLToPath(new URL("../src/components/Sidebar/Sidebar.jsx", import.meta.url));
    const source = fs.readFileSync(sidebarPath, "utf8");
    const handlerStart = source.indexOf("const handleLogoutFromSettings");
    const closeIndex = source.indexOf("setSettingsOpen(false)", handlerStart);
    const logoutIndex = source.indexOf("onLogout?.()", handlerStart);

    expect(handlerStart).toBeGreaterThan(-1);
    expect(closeIndex).toBeGreaterThan(handlerStart);
    expect(logoutIndex).toBeGreaterThan(closeIndex);
    expect(source).toContain("onLogout={handleLogoutFromSettings}");
  });
});
