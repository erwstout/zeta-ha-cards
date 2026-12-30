import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

// These licenses ask for their text in every copy, and people only get this one file.
const license = (dependency: string) => readFileSync(new URL(`./node_modules/${dependency}/LICENSE`, import.meta.url), "utf8").trim();
const banner = `/*! ZETA cards: MIT license, https://github.com/erwstout/zeta-ha-cards

Includes Lit (https://lit.dev):

${license("lit")}

Includes the font Bricolage Grotesque:

${license("@fontsource/bricolage-grotesque")}
*/`;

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
      output: { banner },
    },
  },
  test: {
    environment: "happy-dom",
  },
});
