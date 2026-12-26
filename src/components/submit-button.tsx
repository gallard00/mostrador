import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

type SubmitButtonProps = React.ComponentProps<typeof Button> & {
  pending: boolean;
  pendingLabel: string;
};

/** Botón de enviar: mientras trabaja se bloquea, para que no se mande dos veces. */
export function SubmitButton({ pending, pendingLabel, children, ...props }: SubmitButtonProps) {
  return (
    <Button type="submit" size="lg" disabled={pending} {...props}>
      {pending && <LoaderCircle className="animate-spin" />}
      {pending ? pendingLabel : children}
    </Button>
  );
}
