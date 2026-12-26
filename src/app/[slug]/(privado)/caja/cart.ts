import { addMoney, multiplyMoney } from "@/lib/money";
import type { ProductListItem } from "@/lib/products/queries";
import { parseQuantity } from "@/lib/products/quantity";

/** Un producto en la venta. La cantidad es texto porque se puede estar escribiendo. */
export type CartLine = { product: ProductListItem; quantity: string };

/** Suma una unidad, o agrega el producto. El peso se escribe a mano, así que arranca vacío. */
export function addToCart(lines: readonly CartLine[], product: ProductListItem): CartLine[] {
  const existing = lines.find((line) => line.product.id === product.id);
  if (!existing) return [...lines, { product, quantity: product.unit === "kilo" ? "" : "1" }];
  if (product.unit === "kilo") return [...lines];
  return changeQuantity(lines, product.id, String(Number(existing.quantity) + 1));
}

export function changeQuantity(
  lines: readonly CartLine[],
  productId: string,
  quantity: string,
): CartLine[] {
  return lines.map((line) => (line.product.id === productId ? { ...line, quantity } : line));
}

export function removeFromCart(lines: readonly CartLine[], productId: string): CartLine[] {
  return lines.filter((line) => line.product.id !== productId);
}

export function lineTotal({ product, quantity }: CartLine) {
  return multiplyMoney(product.price, parseQuantity(quantity, product.unit) ?? 0);
}

export function cartTotal(lines: readonly CartLine[]) {
  return addMoney(...lines.map(lineTotal));
}
