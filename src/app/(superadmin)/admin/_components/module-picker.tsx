"use client";

import { toggleModule, type Module } from "@/lib/organizations/modules";

type ModulePickerProps = {
  catalog: readonly Module[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
};

/** Lista de módulos para marcar. Cada marca viaja en el formulario con el nombre "modules". */
export function ModulePicker({ catalog, selected, onChange }: ModulePickerProps) {
  const nameOf = (key: string) => catalog.find((module) => module.key === key)?.name ?? key;

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {catalog.map((module) => (
        <label
          key={module.key}
          className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border bg-card px-3 py-2 has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
        >
          <input
            type="checkbox"
            name="modules"
            value={module.key}
            checked={selected.includes(module.key)}
            onChange={() => onChange(toggleModule(catalog, selected, module.key))}
            className="size-5 shrink-0 accent-primary outline-none"
          />
          <span>
            <span className="block font-medium">{module.name}</span>
            {module.depends_on.length > 0 && (
              <span className="block text-sm text-muted-foreground">
                Necesita {module.depends_on.map(nameOf).join(" y ")}
              </span>
            )}
          </span>
        </label>
      ))}
    </div>
  );
}
