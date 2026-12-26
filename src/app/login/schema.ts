import { z } from "zod";

import { validate, type FieldErrors } from "@/lib/forms";

/** Se usa en el formulario (respuesta inmediata) y en la Server Action (la que vale). */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Escribí un email válido.")),
  password: z.string().min(1, "Escribí tu contraseña."),
});

export type LoginFieldErrors = FieldErrors<keyof z.infer<typeof loginSchema>>;

export function parseLogin(formData: FormData) {
  return validate(loginSchema, {
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });
}
