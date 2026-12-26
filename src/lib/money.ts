/** El máximo que entra en numeric(12,2). */
const MAX_AMOUNT = 9_999_999_999.99;

// "1500", "1500,5" o "1500.50": sin puntos de miles.
const PLAIN = /^\d+([.,]\d{1,2})?$/;
// "1.500" o "1.234.567,50": con puntos de miles.
const GROUPED = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/;

/** Lee un monto como se escribe en Argentina, o null si no se entiende. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[$\s]/g, "");
  if (GROUPED.test(clean)) return toAmount(clean.replaceAll(".", "").replace(",", "."));
  if (PLAIN.test(clean)) return toAmount(clean.replace(",", "."));
  return null;
}

function toAmount(digits: string) {
  const amount = Number(digits);
  return amount <= MAX_AMOUNT ? amount : null;
}

const formatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

/** 1500 → "$ 1.500" */
export function formatMoney(amount: number) {
  return formatter.format(amount);
}

/**
 * Suma para mostrar en pantalla antes de guardar. Pasa por centavos enteros porque
 * 0.1 + 0.2 no da 0.3. Los totales que se guardan los calcula siempre la base.
 */
export function addMoney(...amounts: number[]) {
  const cents = amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0);
  return cents / 100;
}

/** Precio por cantidad, redondeado al centavo. También es solo para mostrar en pantalla. */
export function multiplyMoney(price: number, quantity: number) {
  return Math.round((Math.round(price * 100) * Math.round(quantity * 1000)) / 1000) / 100;
}

const textFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

/** El monto como se escribe en un MoneyInput: 1500.5 → "1.500,5" */
export function toMoneyText(amount: number) {
  return textFormatter.format(amount);
}
