import { ComingSoon } from "@/app/[slug]/(privado)/_components/coming-soon";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { requireModule } from "@/lib/organizations/membership";

export default async function TurnosPage({ params }: PageProps<"/[slug]/turnos">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return <ComingSoon name={manifest.name} />;
}
