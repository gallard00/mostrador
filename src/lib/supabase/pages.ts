import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";

/** Lo máximo que devuelve Supabase por consulta (max_rows). */
const PAGE_SIZE = 1000;

type Page<Row> = PromiseLike<{ data: Row[] | null; error: PostgrestError | null }>;

/**
 * Todas las filas de una consulta, pidiéndolas de a páginas: si no, a partir de la 1001
 * faltarían sin ningún aviso. La consulta tiene que venir ordenada por algo único.
 */
export async function fetchAllRows<Row>(fetchPage: (from: number, to: number) => Page<Row>) {
  const rows: Row[] = [];
  while (true) {
    const { data, error } = await fetchPage(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}
