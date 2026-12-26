"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type FormEvent } from "react";

import { ModulePicker } from "@/app/(superadmin)/admin/_components/module-picker";
import { OwnerAccessCard } from "@/app/(superadmin)/admin/_components/owner-access-card";
import { createOrganization } from "@/app/(superadmin)/admin/nuevo/actions";
import {
  parseNewOrganization,
  type NewOrganizationErrors,
} from "@/app/(superadmin)/admin/nuevo/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  BUSINESS_TYPE_INFO,
  BUSINESS_TYPES,
  type BusinessType,
} from "@/lib/organizations/business-types";
import type { Module } from "@/lib/organizations/modules";
import { slugify } from "@/lib/organizations/slug";

type NewOrganizationProps = { catalog: readonly Module[] };

export function NewOrganization(props: NewOrganizationProps) {
  // Next conserva el estado de una pantalla al salir. Acá no conviene: al volver a
  // entrar reaparecerían la contraseña y los datos del negocio anterior.
  const { bfcacheId } = useRouter();
  return <NewOrganizationForm key={bfcacheId} {...props} />;
}

function NewOrganizationForm({ catalog }: NewOrganizationProps) {
  const [state, submit, pending] = useActionState(createOrganization, {});
  const [clientErrors, setClientErrors] = useState<NewOrganizationErrors | null>(null);
  const [name, setName] = useState("");
  // null: todavía no lo tocaron, así que el link sigue al nombre.
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  const [modules, setModules] = useState<string[]>([]);

  if (state.created) {
    return (
      <>
        <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">
          {state.created.organizationName} ya está listo
        </h1>
        <OwnerAccessCard access={state.created} />
        <Button asChild variant="ghost" size="lg" className="mt-4 w-full">
          <Link href="/admin">Volver a los negocios</Link>
        </Button>
      </>
    );
  }

  const errors = clientErrors ?? state.errors;
  const slug = customSlug ?? slugify(name);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Se envía a mano y no con action={...} porque React vacía el formulario al
    // terminar, y si hubo un error habría que cargar todo de nuevo.
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = parseNewOrganization(formData);
    setClientErrors(result.errors);
    if (!result.errors) startTransition(() => submit(formData));
  }

  return (
    <>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Nuevo negocio</h1>
      <form onSubmit={handleSubmit} noValidate className="grid gap-6">
        <FormField name="name" label="Nombre del negocio" error={errors?.name}>
          {(field) => (
            <Input
              {...field}
              autoComplete="off"
              placeholder="La Vid"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </FormField>

        <FormField name="slug" label="Link" error={errors?.slug}>
          {(field) => (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground" aria-hidden>
                /
              </span>
              <Input
                {...field}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="la-vid"
                value={slug}
                onChange={(event) => setCustomSlug(event.target.value)}
              />
            </div>
          )}
        </FormField>

        <FormField name="businessType" label="Rubro" error={errors?.businessType}>
          {(field) => (
            <Select
              {...field}
              defaultValue=""
              onChange={(event) => {
                const businessType = event.target.value as BusinessType;
                setModules([...BUSINESS_TYPE_INFO[businessType].suggestedModules]);
              }}
            >
              <option value="" disabled>
                Elegí un rubro
              </option>
              {BUSINESS_TYPES.map((businessType) => (
                <option key={businessType} value={businessType}>
                  {BUSINESS_TYPE_INFO[businessType].label}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <fieldset aria-describedby={errors?.modules ? "modules-error" : undefined}>
          <legend className="text-sm font-medium">Módulos</legend>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">
            Al elegir el rubro se marcan los sugeridos. Podés cambiarlos.
          </p>
          <ModulePicker catalog={catalog} selected={modules} onChange={setModules} />
          {errors?.modules && (
            <p id="modules-error" className="mt-2 text-sm text-destructive">
              {errors.modules}
            </p>
          )}
        </fieldset>

        <FormField name="ownerName" label="Nombre del dueño" error={errors?.ownerName}>
          {(field) => <Input {...field} autoComplete="off" />}
        </FormField>

        <FormField name="ownerEmail" label="Email del dueño" error={errors?.ownerEmail}>
          {(field) => <Input {...field} type="email" autoComplete="off" autoCapitalize="none" />}
        </FormField>

        {state.message && !pending && !clientErrors && <FormMessage>{state.message}</FormMessage>}

        <SubmitButton pending={pending} pendingLabel="Creando…">
          Crear negocio
        </SubmitButton>
      </form>
    </>
  );
}
