import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function CajaLayout({ children, params }: LayoutProps<"/[slug]/caja">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
