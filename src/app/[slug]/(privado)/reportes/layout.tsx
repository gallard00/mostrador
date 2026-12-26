import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/reportes/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function ReportesLayout({ children, params }: LayoutProps<"/[slug]/reportes">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
