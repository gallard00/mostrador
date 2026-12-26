import { ComingSoon } from "@/app/[slug]/(privado)/_components/coming-soon";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { requireModule } from "@/lib/organizations/membership";

export default async function CajaPage({ params }: PageProps<"/[slug]/caja">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return <ComingSoon name={manifest.name} />;
}
