import { expect, test } from "vitest";

import { safeInternalPath } from "@/lib/auth/safe-path";

test.each([
  ["/la-vid", "/la-vid"],
  ["/la-vid/caja?dia=hoy", "/la-vid/caja?dia=hoy"],
])("acepta la ruta interna %s", (value, expected) => {
  expect(safeInternalPath(value)).toBe(expected);
});

test.each([
  "https://otro.com",
  "//otro.com",
  "/\\otro.com",
  "/\t/otro.com",
  "/.//otro.com",
  "javascript:alert(1)",
  "/login?next=/admin",
  "/",
  "",
  null,
  ["/la-vid"],
])("rechaza %j", (value) => {
  expect(safeInternalPath(value)).toBeNull();
});
