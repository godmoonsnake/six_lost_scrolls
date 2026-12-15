import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { modulePreload: false, chunkSizeWarningLimit: 1700 },
  server: { proxy: { "/v1": "http://127.0.0.1:8787" } },
});
