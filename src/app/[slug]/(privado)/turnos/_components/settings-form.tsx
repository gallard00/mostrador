"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import type { SettingsState } from "@/app/[slug]/(privado)/turnos/actions";
import type { BookingSettings } from "@/app/[slug]/(privado)/turnos/queries";
import { MAX_CAPACITY, parseSettings } from "@/app/[slug]/(privado)/turnos/schema";
import { WEEKDAYS, type DayHours, type DayKey } from "@/app/[slug]/(privado)/turnos/weekdays";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";

type SettingsFormProps = {
  /** saveSettings, con el negocio ya puesto. */
  action: (previous: SettingsState, formData: FormData) => Promise<SettingsState>;
  settings: BookingSettings;
};

export function SettingsForm({ action, settings }: SettingsFormProps) {
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parseSettings,
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6">
      <CheckField name="onlineEnabled" defaultChecked={settings.onlineEnabled}>
        Recibir reservas por el link
      </CheckField>

      <FormField
        name="capacity"
        label="¿Cuántas personas atienden a la vez?"
        error={errors?.capacity}
      >
        {(field) => (
          <Input
            {...field}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_CAPACITY}
            defaultValue={settings.capacity}
          />
        )}
      </FormField>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">¿Qué días y a qué hora atendés?</legend>
        <div className="divide-y rounded-lg border bg-card">
          {WEEKDAYS.map(({ key, weekday, label }) => (
            <DayFields
              key={key}
              dayKey={key}
              label={label}
              hours={settings.hours.find((day) => day.weekday === weekday)}
              error={errors?.[key]}
            />
          ))}
        </div>
      </fieldset>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Guardar
      </SubmitButton>

      <p role="status" className="text-center font-medium text-primary empty:hidden">
        {state.saved && !pending && !errors && (
          <>
            <Check className="mr-1 inline size-5 align-text-bottom" aria-hidden />
            Guardado.
          </>
        )}
      </p>
    </form>
  );
}

type DayFieldsProps = { dayKey: DayKey; label: string; hours?: DayHours; error?: string };

function DayFields({ dayKey, label, hours, error }: DayFieldsProps) {
  const [isOpen, setIsOpen] = useState(!!hours);
  const [hasBreak, setHasBreak] = useState(!!hours?.reopens_at);

  return (
    <div className="grid gap-3 px-4 py-3">
      <CheckField name={`${dayKey}.isOpen`} checked={isOpen} onCheckedChange={setIsOpen}>
        {label}
      </CheckField>
      {isOpen && (
        <>
          <TimeRange
            from={{
              name: `${dayKey}.opens`,
              label: `${label}: abre`,
              value: hours?.opens_at ?? "09:00",
            }}
            to={{
              name: `${dayKey}.closes`,
              label: `${label}: cierra`,
              value: hours?.closes_at ?? "18:00",
            }}
          />
          {hasBreak && (
            <TimeRange
              from={{
                name: `${dayKey}.reopens`,
                label: `${label}: vuelve a abrir`,
                value: hours?.reopens_at ?? "",
              }}
              to={{
                name: `${dayKey}.recloses`,
                label: `${label}: cierra a la tarde`,
                value: hours?.recloses_at ?? "",
              }}
            />
          )}
          <Button
            type="button"
            variant="ghost"
            className="justify-self-start px-2 text-muted-foreground"
            onClick={() => setHasBreak(!hasBreak)}
          >
            {hasBreak ? "Atiendo de corrido" : "Corto al mediodía"}
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type TimeField = { name: string; label: string; value: string };

function TimeRange({ from, to }: { from: TimeField; to: TimeField }) {
  return (
    <div className="flex items-center gap-2">
      <TimeInput {...from} />
      <span className="text-muted-foreground">a</span>
      <TimeInput {...to} />
    </div>
  );
}

function TimeInput({ name, label, value }: TimeField) {
  return (
    <Input
      type="time"
      name={name}
      aria-label={label}
      // Postgres devuelve la hora con segundos, y el campo no los usa.
      defaultValue={value.slice(0, 5)}
    />
  );
}

type CheckFieldProps = {
  name: string;
  children: React.ReactNode;
  defaultChecked?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

function CheckField({ name, children, onCheckedChange, ...props }: CheckFieldProps) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 font-medium">
      <input
        type="checkbox"
        name={name}
        className="size-5 accent-primary"
        onChange={onCheckedChange && ((event) => onCheckedChange(event.target.checked))}
        {...props}
      />
      {children}
    </label>
  );
}
