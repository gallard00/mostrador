import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/stock/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function StockLayout({ children, params }: LayoutProps<"/[slug]/stock">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
