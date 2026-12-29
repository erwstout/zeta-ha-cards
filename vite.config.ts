import { defineConfig } from "vitest/config";

// HACS installs one file, named like the repository, so everything (Lit included) goes in it.
export default defineConfig({
  define: {
    __VERSION__: JSON.stringify(process.env.ZETA_CARDS_VERSION || "dev"),
  },
  build: {
    target: "es2022",
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "zeta-ha-cards.js",
    },
  },
  test: {
    environment: "happy-dom",
  },
});
