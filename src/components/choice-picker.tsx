type ChoicePickerProps<Value extends string> = {
  name: string;
  legend: string;
  options: readonly Value[];
  labels: Record<Value, string>;
  defaultValue?: Value;
  onChange?: (value: Value) => void;
  error?: string;
};

/** Opciones como botones: se elige con un toque, sin abrir una lista. */
export function ChoicePicker<Value extends string>({
  name,
  legend,
  options,
  labels,
  defaultValue,
  onChange,
  error,
}: ChoicePickerProps<Value>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex h-12 grow cursor-pointer items-center justify-center rounded-md border border-input bg-background px-4 font-medium transition-colors has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={option}
              defaultChecked={option === defaultValue}
              onChange={() => onChange?.(option)}
              className="sr-only"
            />
            {labels[option]}
          </label>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </fieldset>
  );
}
