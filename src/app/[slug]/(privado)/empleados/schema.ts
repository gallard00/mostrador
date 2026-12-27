import { z } from "zod";

import { readText, validate, type FieldErrors } from "@/lib/forms";

const NAME_MAX_LENGTH = 80;

const employeeSchema = z.object({
  name: z
    .string()
    .min(1, "Escribí el nombre.")
    .max(NAME_MAX_LENGTH, `Usá hasta ${NAME_MAX_LENGTH} letras.`),
  email: z.string().toLowerCase().pipe(z.email("Escribí un email válido.")),
});

export type EmployeeErrors = FieldErrors<keyof z.infer<typeof employeeSchema>>;

export function parseEmployee(formData: FormData) {
  return validate(employeeSchema, {
    name: readText(formData, "name"),
    email: readText(formData, "email"),
  });
}
