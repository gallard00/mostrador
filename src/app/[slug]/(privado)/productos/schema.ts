import { z } from "zod";

import { UNITS } from "@/app/[slug]/(privado)/productos/units";
import { positiveMoneyField, readText, validate, type FieldErrors } from "@/lib/forms";

/** Se usa en el formulario (respuesta inmediata) y en la Server Action (la que vale). */
const productSchema = z.object({
  name: z.string().min(1, "Escribí el nombre.").max(80, "Usá hasta 80 letras."),
  unit: z.enum(UNITS, "Elegí cómo se vende."),
  price: positiveMoneyField,
});

export type ProductErrors = FieldErrors<keyof z.infer<typeof productSchema>>;

export function parseProduct(formData: FormData) {
  return validate(productSchema, {
    name: readText(formData, "name"),
    unit: readText(formData, "unit"),
    price: readText(formData, "price"),
  });
}
