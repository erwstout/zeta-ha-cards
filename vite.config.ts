import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

// Lit's license asks for its text in every copy, and people only get this one file.
const litLicense = readFileSync(new URL("./node_modules/lit/LICENSE", import.meta.url), "utf8").trim();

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
    rolldownOptions: {
      output: { banner: `/*! ZETA cards: MIT license, https://github.com/erwstout/zeta-ha-cards\n\nIncludes Lit (https://lit.dev):\n\n${litLicense}\n*/` },
    },
  },
  test: {
    environment: "happy-dom",
  },
});
