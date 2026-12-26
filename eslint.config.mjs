import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Las dependencias van en un solo sentido: app -> components -> lib.
// Ver docs/guia-de-codigo.md.
function forbidImports(files, group, message) {
  return { files, rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] } };
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  forbidImports(
    ["src/lib/**"],
    ["**/app/**", "**/components/**"],
    "src/lib no depende de pantallas ni de componentes.",
  ),
  forbidImports(
    ["src/components/**"],
    ["**/app/**"],
    "Un componente compartido no depende de una pantalla. Pasale lo que necesita por props o movelo a src/lib.",
  ),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
