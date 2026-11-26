import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Playwright build and reports.
    ".next-e2e/**",
    "test-results/**",
    "playwright-report/**",
    // Claude Code keeps git worktrees here. Each one is a full copy of this
    // repo, so without this eslint lints the project two or more times over
    // (and reports its build output as errors).
    ".claude/**",
  ]),
]);

export default eslintConfig;
