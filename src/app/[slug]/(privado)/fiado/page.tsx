import { ComingSoon } from "@/app/[slug]/(privado)/_components/coming-soon";
import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import { requireModule } from "@/lib/organizations/membership";

export default async function FiadoPage({ params }: PageProps<"/[slug]/fiado">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);
  return <ComingSoon name={manifest.name} />;
}
