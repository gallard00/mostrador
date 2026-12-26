import Link from "next/link";

import { Button } from "@/components/ui/button";

export function NotFoundMessage() {
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Esta página no está disponible</h1>
      <p className="text-muted-foreground">
        Puede que el link esté mal escrito o que tu negocio no tenga activada esta parte.
      </p>
      <Button asChild size="lg">
        {/* "/" lleva a cada uno a su negocio. */}
        <Link href="/">Ir al inicio</Link>
      </Button>
    </div>
  );
}
