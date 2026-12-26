import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/productos/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function ProductosLayout({ children, params }: LayoutProps<"/[slug]/productos">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
