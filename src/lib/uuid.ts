import { z } from "zod";

/** Un id que llega por la URL puede ser cualquier texto, y Postgres falla si no es un uuid. */
export function isUuid(value: string) {
  return z.guid().safeParse(value).success;
}
