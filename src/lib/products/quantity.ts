import { formatMoney } from "@/lib/money";
import type { Enums } from "@/lib/supabase/database.types";

export type ProductUnit = Enums<"product_unit">;

/** Más que esto es un error de tipeo, y entra sobrado en numeric(12,3). */
const MAX_QUANTITY = 999_999;

// "12" o "1.500": las unidades son enteras y pueden llevar punto de miles.
const WHOLE = /^(\d+|\d{1,3}(\.\d{3})+)$/;
// "0,250" o "0.250": en un peso el punto es decimal, como en la balanza.
const WEIGHT = /^\d+([.,]\d{1,3})?$/;

/** Lee una cantidad escrita a mano, o null si no se entiende. */
export function parseQuantity(text: string, unit: ProductUnit): number | null {
  const clean = text.trim();
  if (unit === "unidad") return WHOLE.test(clean) ? inRange(clean.replaceAll(".", "")) : null;
  return WEIGHT.test(clean) ? inRange(clean.replace(",", ".")) : null;
}

function inRange(digits: string) {
  const quantity = Number(digits);
  return quantity <= MAX_QUANTITY ? quantity : null;
}

const formatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 });

/** "12" o "0,25 kg" */
export function formatQuantity(quantity: number, unit: ProductUnit) {
  const number = formatter.format(quantity);
  return unit === "kilo" ? `${number} kg` : number;
}

type SoldItem = { name: string; unit: ProductUnit; quantity: number };

/** "2 Leche, 0,25 kg Queso" */
export function describeItems(items: readonly SoldItem[]) {
  return items.map(({ name, unit, quantity }) => `${formatQuantity(quantity, unit)} ${name}`).join(", ");
}

/** "$ 1.500" o "$ 12.000 el kilo" */
export function formatPrice(price: number, unit: ProductUnit) {
  return unit === "kilo" ? `${formatMoney(price)} el kilo` : formatMoney(price);
}
