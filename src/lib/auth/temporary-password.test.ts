import { expect, test } from "vitest";

import { generateTemporaryPassword } from "@/lib/auth/temporary-password";

test("genera contraseñas legibles y distintas", () => {
  const passwords = Array.from({ length: 200 }, generateTemporaryPassword);
  for (const password of passwords) {
    expect(password).toMatch(/^[a-hj-kmnp-z2-9]{4}(-[a-hj-kmnp-z2-9]{4}){2}$/);
  }
  expect(new Set(passwords).size).toBe(passwords.length);
});
