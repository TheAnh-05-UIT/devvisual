import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: process.env.DEVVISUAL_API_ORIGIN ?? "http://127.0.0.1:19000",
      },
    },
  },
  test: {
    // Component tests opt in to jsdom with a comment at the top of the file.
    environment: "node",
    setupFiles: ["./src/test-setup.ts"],
    clearMocks: true,
  },
});
