import { formatQuantity, type ProductUnit } from "@/lib/products/quantity";
import type { Enums } from "@/lib/supabase/database.types";

/** Un producto y cuánto hay. `level` es null si todavía no se contó. */
export type StockProduct = {
  id: string;
  name: string;
  unit: ProductUnit;
  level: { quantity: number; min_quantity: number | null } | null;
};

/** Si queda poco. Sin un aviso elegido, recién cuando se termina. */
export function isLow({ level }: Pick<StockProduct, "level">) {
  return level !== null && level.quantity <= (level.min_quantity ?? 0);
}

/** Primero lo que hay que reponer; el resto sigue en el orden que traía. */
export function lowFirst(products: readonly StockProduct[]) {
  return products.toSorted((a, b) => Number(isLow(b)) - Number(isLow(a)));
}

/** "12", "2,5 kg" o "Sin contar" */
export function listLabel({ level, unit }: Pick<StockProduct, "level" | "unit">) {
  return level ? formatQuantity(level.quantity, unit) : "Sin contar";
}

export const REASON_LABEL: Record<Enums<"stock_reason">, string> = {
  venta: "Venta",
  anulacion: "Venta anulada",
  ingreso: "Llegó mercadería",
  conteo: "Conteo",
};
