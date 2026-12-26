import type { Metadata } from "next";

import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { requireModule } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: manifest.name };

export default async function TurnosLayout({ children, params }: LayoutProps<"/[slug]/turnos">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return children;
}
