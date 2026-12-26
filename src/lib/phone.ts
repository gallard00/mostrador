// Código de área y número: 10 cifras. El único código de dos cifras es el 11.
const NATIONAL = /^(11|[23]\d)\d{8}$/;
// El 15 de los celulares va entre el código de área y el número: 11 15 5555-5555.
const WITH_15 = /^(11|[23]\d{2,3})15(\d{6,8})$/;

/**
 * Los 10 números de un teléfono argentino, o null si está incompleto. Acepta las formas
 * en que se suele escribir: "11 5555-5555", "+54 9 11 5555-5555" o "011 15 5555-5555".
 */
export function parsePhone(text: string): string | null {
  const digits = text
    .replace(/\D/g, "")
    .replace(/^549?(?=\d{10})/, "")
    .replace(/^0/, "")
    .replace(WITH_15, "$1$2");
  return NATIONAL.test(digits) ? digits : null;
}
