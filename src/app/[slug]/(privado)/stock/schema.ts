import { z } from "zod";

import { readText, validate, type FieldErrors } from "@/lib/forms";
import { parseQuantity } from "@/lib/products/quantity";

const EXAMPLE = {
  unidad: "Escribí un número entero. Por ejemplo: 12.",
  kilo: "Escribí los kilos. Por ejemplo: 2,5.",
};

/** La cantidad se lee según cómo se vende el producto, así que los campos van juntos. */
const quantitySchema = z.object({
  quantity: z
    .object({ text: z.string(), unit: z.enum(["unidad", "kilo"]) })
    .transform(({ text, unit }, context) => {
      const quantity = parseQuantity(text, unit);
      if (quantity !== null) return quantity;
      context.addIssue({ code: "custom", message: EXAMPLE[unit] });
      return z.NEVER;
    }),
});

const arrivalSchema = z.object({
  quantity: quantitySchema.shape.quantity.refine(
    (quantity) => quantity > 0,
    "Tiene que ser más que cero.",
  ),
});

export type QuantityErrors = FieldErrors<"quantity">;

function readQuantity(formData: FormData) {
  return { quantity: { text: readText(formData, "quantity"), unit: readText(formData, "unit") } };
}

/** Lo que llegó: más que cero. */
export function parseArrival(formData: FormData) {
  return validate(arrivalSchema, readQuantity(formData));
}

/** Lo que se contó: puede ser cero. */
export function parseCount(formData: FormData) {
  return validate(quantitySchema, readQuantity(formData));
}

/** Con cuánto avisar que queda poco. Vacío saca el aviso. */
export function parseMinimum(formData: FormData) {
  if (!readText(formData, "quantity")) return { data: { quantity: null }, errors: null };
  return parseCount(formData);
}
