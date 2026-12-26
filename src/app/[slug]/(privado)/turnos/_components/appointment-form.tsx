"use client";

import { useState } from "react";

import type { AppointmentState } from "@/app/[slug]/(privado)/turnos/actions";
import type { Service } from "@/app/[slug]/(privado)/turnos/queries";
import { parseAppointment } from "@/app/[slug]/(privado)/turnos/schema";
import { CustomerPicker } from "@/components/customer-picker";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useValidatedForm } from "@/components/use-validated-form";
import type { CustomerListItem } from "@/lib/customers/queries";
import { formatDuration } from "@/lib/dates";

type AppointmentFormProps = {
  /** bookAppointment, con el negocio ya puesto. */
  action: (previous: AppointmentState, formData: FormData) => Promise<AppointmentState>;
  services: readonly Service[];
  customers: readonly CustomerListItem[];
  defaultDay: string;
};

export function AppointmentForm({
  action,
  services,
  customers,
  defaultDay,
}: AppointmentFormProps) {
  const { pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parseAppointment,
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <CustomerFields customers={customers} error={errors?.customer} />
      <FormField name="serviceId" label="Servicio" error={errors?.serviceId}>
        {(field) => (
          <Select {...field} defaultValue={services.length === 1 ? services[0].id : ""}>
            <option value="" disabled>
              Elegí uno
            </option>
            {services.map(({ id, name, duration_minutes }) => (
              <option key={id} value={id}>
                {name} ({formatDuration(duration_minutes)})
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField name="day" label="Día" error={errors?.day}>
          {(field) => <Input {...field} type="date" defaultValue={defaultDay} />}
        </FormField>
        <FormField name="time" label="Hora" error={errors?.time}>
          {(field) => <Input {...field} type="time" step={300} />}
        </FormField>
      </div>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Guardar turno
      </SubmitButton>
    </form>
  );
}

type CustomerFieldsProps = { customers: readonly CustomerListItem[]; error?: string };

/** Un cliente de la lista o los datos de uno nuevo, que queda guardado en Clientes. */
function CustomerFields({ customers, error }: CustomerFieldsProps) {
  const [isNew, setIsNew] = useState(customers.length === 0);

  return (
    <div className="grid gap-3">
      {isNew ? (
        <>
          <FormField name="customerName" label="Nombre del cliente nuevo">
            {(field) => <Input {...field} autoComplete="off" autoCapitalize="words" />}
          </FormField>
          <FormField name="customerPhone" label="Teléfono (opcional)">
            {(field) => <Input {...field} type="tel" autoComplete="off" />}
          </FormField>
        </>
      ) : (
        <CustomerPicker customers={customers} />
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {customers.length > 0 && (
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => setIsNew(!isNew)}
        >
          {isNew ? "Elegir de la lista" : "Es un cliente nuevo"}
        </Button>
      )}
    </div>
  );
}
