import { expect, test } from "vitest";

import { isSuperadmin } from "@/lib/auth/roles";

test("reconoce al superadmin por app_metadata", () => {
  expect(isSuperadmin({ app_metadata: { role: "superadmin" } })).toBe(true);
});

test("ignora user_metadata, que lo edita el propio usuario", () => {
  const claims = { app_metadata: {}, user_metadata: { role: "superadmin" } };
  expect(isSuperadmin(claims)).toBe(false);
  expect(isSuperadmin(null)).toBe(false);
});
