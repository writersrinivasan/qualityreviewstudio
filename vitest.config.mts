import { defineConfig } from "vitest/config";
import path from "node:path";

/* Unit + integration tests (TS-01…TS-06). Run: npm test   ·   with coverage: npm run test:coverage */
export default defineConfig({
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(import.meta.dirname, "src") },
      // Node needs pdf.js's legacy build; the browser bundle uses the modern one.
      { find: /^pdfjs-dist$/, replacement: "pdfjs-dist/legacy/build/pdf.mjs" },
    ],
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    testTimeout: 30_000,
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/app/api/**/*.ts", "src/config/**/*.ts"],
      exclude: ["src/lib/data/**", "src/lib/workspace.ts", "src/lib/settings.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      thresholds: { lines: 70, functions: 70, branches: 60, statements: 70 },
    },
  },
});
