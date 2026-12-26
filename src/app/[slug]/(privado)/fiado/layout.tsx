import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function FiadoLayout({ children, params }: LayoutProps<"/[slug]/fiado">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
