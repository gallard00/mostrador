"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLinkProps = {
  href: string;
  /** Marcado solo en esa ruta exacta y no en las de adentro. Es para "Inicio". */
  exact?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** Link del menú que se marca cuando es la pantalla abierta. */
export function NavLink({ href, exact = false, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const isCurrent = pathname === href || (!exact && pathname.startsWith(`${href}/`));

  return <Link href={href} aria-current={isCurrent ? "page" : undefined} {...props} />;
}
