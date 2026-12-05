import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    exclude: ["node_modules", ".next", "ev-engineer/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      // Vendored CubeTwin snapshot (src/vendor/cubetwin), same aliases as tsconfig.json.
      "@cubetwin/core": path.resolve(import.meta.dirname, "./src/vendor/cubetwin/packages/core/src/index.ts"),
      "@cubetwin/three": path.resolve(import.meta.dirname, "./src/vendor/cubetwin/packages/three/src/index.ts"),
      "@cubetwin/experience": path.resolve(import.meta.dirname, "./src/vendor/cubetwin/packages/experience/src/index.ts"),
    },
  },
});
