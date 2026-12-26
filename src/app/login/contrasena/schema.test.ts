import { expect, test } from "vitest";

import { parseNewPassword } from "@/app/login/contrasena/schema";

function parse(password: string) {
  const formData = new FormData();
  formData.set("password", password);
  return parseNewPassword(formData);
}

test("acepta entre 8 letras y 72 bytes", () => {
  expect(parse("mate1234").password).toBe("mate1234");
  expect(parse("a".repeat(72)).error).toBeNull();
  expect(parse("mate123").error).toMatch(/al menos 8/);
  // Cada ñ ocupa dos bytes.
  expect(parse("ñ".repeat(37)).error).toMatch(/demasiado larga/);
});
