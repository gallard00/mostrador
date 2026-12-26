import { z } from "zod";

/** Se usa en el formulario (respuesta inmediata) y en la Server Action (la que vale). */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Escribí un email válido.")),
  password: z.string().min(1, "Escribí tu contraseña."),
});

export type LoginFieldErrors = { email?: string; password?: string };

export function parseLogin(formData: FormData) {
  const result = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });
  if (result.success) return { data: result.data, errors: null };

  const { fieldErrors } = z.flattenError(result.error);
  const errors: LoginFieldErrors = {
    email: fieldErrors.email?.[0],
    password: fieldErrors.password?.[0],
  };
  return { data: null, errors };
}
