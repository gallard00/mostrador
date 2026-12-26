import { z } from "zod";

const MIN_LENGTH = 8;
// Supabase guarda la contraseña con bcrypt, que no acepta más de 72 bytes.
const MAX_BYTES = 72;

const newPasswordSchema = z
  .string()
  .min(MIN_LENGTH, `Usá al menos ${MIN_LENGTH} letras o números.`)
  .refine(
    (password) => new TextEncoder().encode(password).length <= MAX_BYTES,
    "Es demasiado larga. Usá una más corta.",
  );

export function parseNewPassword(formData: FormData) {
  const result = newPasswordSchema.safeParse(formData.get("password") ?? "");
  return result.success
    ? { password: result.data, error: null }
    : { password: null, error: result.error.issues[0].message };
}
