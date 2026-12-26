import { useId, type ReactNode } from "react";

import { Label } from "@/components/ui/label";

type FieldProps = {
  id: string;
  name: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type FormFieldProps = {
  name: string;
  label: string;
  error?: string;
  /** Recibe las props que conectan el campo con su etiqueta y su error. */
  children: (field: FieldProps) => ReactNode;
};

/** Etiqueta, campo y mensaje de error. Sirve para cualquier campo, no solo para Input. */
export function FormField({ name, label, error, children }: FormFieldProps) {
  // No se usa el nombre como id: Next deja ocultas las pantallas visitadas, y dos
  // formularios con el mismo campo tendrían el id repetido.
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        name,
        "aria-invalid": !!error,
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
