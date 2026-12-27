import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The socket of a gateway to work with: `LIMENTIN_SOCKET=/tmp/limentin.sock pnpm dev`.
const socketPath = process.env.LIMENTIN_SOCKET ?? "/run/limentin/admin.sock";

export default defineConfig({
  // The console works below any path.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    port: 18498,
    strictPort: true,
    proxy: {
      "/api": {
        target: { socketPath, host: "localhost", port: 80 },
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test-setup.ts"],
  },
});
