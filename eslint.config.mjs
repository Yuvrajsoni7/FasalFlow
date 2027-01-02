import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  { rules: {
    "@next/next/no-img-element": "off",
    "@typescript-eslint/no-unused-vars": ["warn", { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" }]
  }},
  globalIgnores([".next/**", ".next-verify/**", ".next-local/**", ".next-professional/**", ".next-pro-build/**", ".next-release/**", ".data/**", ".share-tools/**", "node_modules/**", "public/**", "next-env.d.ts"])
]);
