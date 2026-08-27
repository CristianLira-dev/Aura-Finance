import { describe, expect, it } from "vitest";
import { registerJointAccountRoutes } from "../backend/joint-account-routes.js";

function createRouteRecorder() {
  const routes = [];
  const app = new Proxy({}, {
    get: (_target, method) => (...args) => {
      routes.push({ method, path: args[0] });
    },
  });
  return { app, routes };
}

describe("Rotas de transações da Conta Conjunta", () => {
  it("registra leitura e todas as operações CRUD", () => {
    const { app, routes } = createRouteRecorder();
    const authenticate = (_req, _res, next) => next();
    const asyncRoute = (handler) => handler;

    registerJointAccountRoutes(app, { authenticate, asyncRoute });

    expect(routes).toEqual(expect.arrayContaining([
      { method: "get", path: "/api/joint-accounts/:id/transactions" },
      { method: "post", path: "/api/joint-accounts/:id/transactions" },
      { method: "patch", path: "/api/joint-accounts/:id/transactions/:transactionId" },
      { method: "delete", path: "/api/joint-accounts/:id/transactions/:transactionId" },
    ]));
  });
});
