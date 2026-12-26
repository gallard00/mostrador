import { z } from "zod";

import { readText, validate, type FieldErrors } from "@/lib/forms";

const optional = (schema: z.ZodString) => schema.transform((text) => text || null);

/** Se usa en el formulario (respuesta inmediata) y en la Server Action (la que vale). */
const customerSchema = z.object({
  name: z.string().min(1, "Escribí el nombre.").max(80, "Usá hasta 80 letras."),
  phone: optional(
    z.string().regex(/^([\d\s()+-]{6,30})?$/, "Usá solo números. Por ejemplo: 11 5555-5555."),
  ),
  notes: optional(z.string().max(500, "Usá hasta 500 letras.")),
});

export type CustomerErrors = FieldErrors<keyof z.infer<typeof customerSchema>>;

export function parseCustomer(formData: FormData) {
  return validate(customerSchema, {
    name: readText(formData, "name"),
    phone: readText(formData, "phone"),
    notes: readText(formData, "notes"),
  });
}
