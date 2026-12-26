import { expect, test } from "vitest";

import { redirectFor } from "@/lib/auth/access-rules";

const superadmin = { isSuperadmin: true, mustChangePassword: false };
const member = { isSuperadmin: false, mustChangePassword: false };

function get(pathname: string, search = "") {
  return { method: "GET", pathname, search };
}

test.each([
  ["/", "", "/login"],
  ["/login", "", null],
  ["/la-vid/caja", "?dia=hoy", "/login?next=%2Fla-vid%2Fcaja%3Fdia%3Dhoy"],
])("sin sesión, %s%s va a %s", (pathname, search, expected) => {
  expect(redirectFor(get(pathname, search), null)).toBe(expected);
});

test("sin sesión, una Server Action también va al login", () => {
  expect(redirectFor({ ...get("/admin"), method: "POST" }, null)).toBe("/login?next=%2Fadmin");
});

test.each([
  ["/login", "/admin"],
  ["/", "/admin"],
  ["/admin", null],
  ["/admin/negocios", null],
])("el superadmin en %s va a %s", (pathname, expected) => {
  expect(redirectFor(get(pathname), superadmin)).toBe(expected);
});

test.each([
  ["/login", "/"],
  ["/login/contrasena", "/"],
  ["/", null],
  ["/admin", "/"],
  ["/admin/negocios", "/"],
  ["/administracion", null],
])("un usuario común en %s va a %s", (pathname, expected) => {
  expect(redirectFor(get(pathname), member)).toBe(expected);
});

test("con sesión, las Server Actions siguen de largo", () => {
  expect(redirectFor({ ...get("/login"), method: "POST" }, member)).toBeNull();
});

test.each([
  ["/login", "/login/contrasena"],
  ["/", "/login/contrasena"],
  ["/la-vid", "/login/contrasena?next=%2Fla-vid"],
  ["/login/contrasena", null],
])("con una contraseña temporal, %s va a %s", (pathname, expected) => {
  expect(redirectFor(get(pathname), { ...member, mustChangePassword: true })).toBe(expected);
});
