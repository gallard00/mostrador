import Link from "next/link";

import { SettingsForm } from "@/app/[slug]/(privado)/turnos/_components/settings-form";
import { saveSettings } from "@/app/[slug]/(privado)/turnos/actions";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { getBookingSettings } from "@/app/[slug]/(privado)/turnos/queries";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { ShareMessage } from "@/components/share-message";
import { Button } from "@/components/ui/button";
import { requireModule } from "@/lib/organizations/membership";
import { getOrganizationUrl } from "@/lib/organizations/url";

export default async function HoursPage({ params }: PageProps<"/[slug]/turnos/horarios">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const [settings, url] = await Promise.all([
    getBookingSettings(organization.id),
    getOrganizationUrl(slug),
  ]);
  const takesBookings = settings.onlineEnabled && settings.hours.length > 0;

  return (
    <div className="mx-auto grid max-w-xl gap-8">
      <div>
        <BackLink href={`/${slug}/turnos`}>Turnos</BackLink>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Horarios y link</h1>
      </div>

      {takesBookings && (
        <section className="grid gap-4 rounded-lg border bg-card p-4">
          <h2 className="text-lg font-semibold">El link para tus clientes</h2>
          <ShareMessage message={`Reservá tu turno en ${organization.name}: ${url}/reservar`} />
          <Button asChild variant="ghost">
            <Link href={`/${slug}/reservar`} target="_blank">
              Ver cómo queda
            </Link>
          </Button>
        </section>
      )}

      {/* La misma regla que save_booking_settings() aplica en la base. */}
      {organization.role === "admin" ? (
        <ResetOnVisit>
          <SettingsForm action={saveSettings.bind(null, slug)} settings={settings} />
        </ResetOnVisit>
      ) : (
        <p className="text-muted-foreground">Los horarios los cambia el dueño del negocio.</p>
      )}
    </div>
  );
}
