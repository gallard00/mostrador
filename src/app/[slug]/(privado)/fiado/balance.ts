import { formatMoney } from "@/lib/money";

/** Cuánto debe un cliente, en palabras. Negativo es saldo a favor: se anuló algo que ya había pagado. */
export function describeBalance(balance: number) {
  if (balance === 0) return "Al día";
  return balance > 0 ? `Debe ${formatMoney(balance)}` : `A favor ${formatMoney(-balance)}`;
}
