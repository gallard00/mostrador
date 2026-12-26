import "server-only";

import { headers } from "next/headers";

/** Link público del negocio, en el mismo dominio desde el que se está usando la app. */
export async function getOrganizationUrl(slug: string) {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  return `${protocol}://${host}/${slug}`;
}
