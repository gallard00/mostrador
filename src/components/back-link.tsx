import { ChevronLeft } from "lucide-react";
import Link from "next/link";

type BackLinkProps = { href: string; children: React.ReactNode };

export function BackLink({ href, children }: BackLinkProps) {
  return (
    <Link
      href={href}
      className="-ml-1 inline-flex items-center gap-1 py-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden />
      {children}
    </Link>
  );
}
