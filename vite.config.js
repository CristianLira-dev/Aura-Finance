import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const localApi = "http://localhost:3001";
const publicApi = "https://aura-finance-system.vercel.app";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api/joint-accounts": {
        target: publicApi,
        changeOrigin: true,
        secure: true,
      },
      "/api": {
        target: localApi,
      },
    },
  },
});
