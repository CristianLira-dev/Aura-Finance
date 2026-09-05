import { registerFlexibleReminderRoutes } from "./flexible-reminder-routes.js";

const shouldListen = process.env.NODE_ENV !== "test" && !process.env.VERCEL;
if (shouldListen) process.env.VERCEL = "aura-runtime";

const { app } = await import("./server.js");
registerFlexibleReminderRoutes(app);

if (shouldListen) {
  const port = Number(process.env.PORT || 3001);
  app.listen(port, () => {
    console.log(`API Aura Finance disponível na porta ${port}.`);
  });
}

export { app };
