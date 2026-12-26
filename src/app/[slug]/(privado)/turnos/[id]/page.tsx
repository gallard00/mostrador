import { MessageCircle, Phone } from "lucide-react";
import { notFound } from "next/navigation";

import { ActionButton } from "@/app/[slug]/(privado)/turnos/_components/action-button";
import { changeStatus } from "@/app/[slug]/(privado)/turnos/actions";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { buildAppointmentMessage } from "@/app/[slug]/(privado)/turnos/message";
import { getAppointment } from "@/app/[slug]/(privado)/turnos/queries";
import { NEXT_STATUSES, STATUS_LABEL } from "@/app/[slug]/(privado)/turnos/status";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { Button } from "@/components/ui/button";
import { dayOf, formatDay, formatTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";
import { parsePhone } from "@/lib/phone";
import { whatsappChatUrl, whatsappShareUrl } from "@/lib/whatsapp";

export default async function AppointmentPage({ params }: PageProps<"/[slug]/turnos/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const appointment = await getAppointment(organization.id, id);
  if (!appointment) notFound();

  const { status, starts_at, ends_at, service_name, price, booked_online_as, customers } =
    appointment;
  const day = dayOf(starts_at);
  const next = NEXT_STATUSES[status];
  const message = buildAppointmentMessage(appointment, organization.name);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/turnos?dia=${day}`}>Turnos</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight break-words">{customers.name}</h1>
      <p className="mt-1 text-lg">
        <span className="inline-block first-letter:uppercase">{formatDay(day)}</span>, de{" "}
        {formatTime(starts_at)} a {formatTime(ends_at)}
      </p>
      <dl className="mt-6 divide-y rounded-lg border bg-card px-4">
        <Row label="Estado" value={STATUS_LABEL[status]} />
        <Row label="Servicio" value={service_name} />
        {price !== null && <Row label="Precio" value={formatMoney(price)} />}
        {customers.phone && <Row label="Teléfono" value={customers.phone} />}
        {booked_online_as && <Row label="Reservó por el link" value={booked_online_as} />}
      </dl>

      {/* Con otra key por estado: así no queda abierta la pregunta de cancelar. */}
      <ResetOnVisit>
        <div key={status} className="mt-6 grid gap-3">
          {next.includes("confirmado") && (
            <ActionButton action={changeStatus.bind(null, slug, id, "confirmado")}>
              Confirmar turno
            </ActionButton>
          )}
          {message && (
            <Button asChild size="lg" variant="outline">
              <a href={notifyUrl(customers.phone, message)} target="_blank" rel="noreferrer">
                <MessageCircle />
                Avisar por WhatsApp
              </a>
            </Button>
          )}
          {customers.phone && (
            <Button asChild size="lg" variant="outline">
              <a href={`tel:${customers.phone.replace(/[^\d+]/g, "")}`}>
                <Phone />
                Llamar
              </a>
            </Button>
          )}
          {next.includes("cumplido") && (
            <ActionButton action={changeStatus.bind(null, slug, id, "cumplido")}>
              Ya lo atendí
            </ActionButton>
          )}
          {next.includes("cancelado") && (
            <ConfirmForm
              action={changeStatus.bind(null, slug, id, "cancelado")}
              label="Cancelar turno"
              question="Ese horario queda libre para otra persona. Acordate de avisarle al cliente."
              confirmLabel="Sí, cancelar"
            />
          )}
        </div>
      </ResetOnVisit>
    </div>
  );
}

/** Al chat del cliente. Si el teléfono está incompleto, WhatsApp deja elegir el contacto. */
function notifyUrl(phone: string | null, message: string) {
  const number = phone && parsePhone(phone);
  return number ? whatsappChatUrl(number, message) : whatsappShareUrl(message);
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
    </div>
  );
}
