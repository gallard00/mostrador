import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export function BackLink() {
  return (
    <Link
      href="/admin"
      className="-ml-1 inline-flex items-center gap-1 py-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden />
      Negocios
    </Link>
  );
}
