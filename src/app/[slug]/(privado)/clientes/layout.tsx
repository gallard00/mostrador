import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/clientes/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function ClientesLayout({ children, params }: LayoutProps<"/[slug]/clientes">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
