import { House } from "lucide-react";

import { NavLink } from "@/app/[slug]/(privado)/_components/nav-link";
import type { MenuItem } from "@/app/[slug]/(privado)/_modules/menu";
import { cn } from "@/lib/utils";

/** Los que entran cómodos en un celular, además de Inicio, que los muestra todos. */
const MAX_ITEMS_ON_PHONE = 4;

const LINK_STYLE =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:text-primary lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-3 lg:text-base lg:hover:bg-accent lg:aria-[current=page]:bg-primary/10 [&_svg]:size-6 [&_svg]:shrink-0 lg:[&_svg]:size-5";

type MainMenuProps = { homeHref: string; items: readonly MenuItem[] };

/**
 * Columna fija a la izquierda en la computadora. En el celular y la tablet, donde una
 * columna le saca lugar al contenido, barra fija abajo, al alcance del pulgar.
 */
export function MainMenu({ homeHref, items }: MainMenuProps) {
  return (
    <nav
      aria-label="Menú"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-card lg:inset-y-0 lg:right-auto lg:w-64 lg:overflow-y-auto lg:border-t-0 lg:border-r"
    >
      <p className="hidden px-6 pt-6 pb-4 text-xl font-semibold tracking-tight text-primary lg:block">
        Mostrador
      </p>
      <div className="mx-auto flex w-full max-w-4xl px-1 lg:flex-col lg:gap-1 lg:px-3 lg:pb-6">
        <NavLink href={homeHref} exact className={LINK_STYLE}>
          <House aria-hidden />
          Inicio
        </NavLink>
        {items.map(({ href, label, icon: Icon }, index) => (
          <NavLink
            key={href}
            href={href}
            className={cn(LINK_STYLE, index >= MAX_ITEMS_ON_PHONE && "hidden md:flex")}
          >
            <Icon aria-hidden />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
