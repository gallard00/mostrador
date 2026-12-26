import { House } from "lucide-react";

import { NavLink } from "@/app/[slug]/(privado)/_components/nav-link";
import type { MenuItem } from "@/app/[slug]/(privado)/_modules/menu";
import { cn } from "@/lib/utils";

/** Los que entran cómodos en un celular, además de Inicio, que los muestra todos. */
const MAX_ITEMS_ON_PHONE = 4;

const LINK_STYLE =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:text-primary md:flex-none md:flex-row md:gap-2 md:px-3 md:text-sm md:aria-[current=page]:bg-primary/10 [&_svg]:size-6 md:[&_svg]:size-4";

type MainMenuProps = { homeHref: string; items: readonly MenuItem[] };

/** Barra fija abajo en el celular, al alcance del pulgar; arriba en pantallas grandes. */
export function MainMenu({ homeHref, items }: MainMenuProps) {
  return (
    <nav
      aria-label="Menú"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-card md:static md:border-t-0 md:border-b"
    >
      <div className="mx-auto flex w-full max-w-4xl px-1 md:gap-1 md:px-4 md:py-1.5">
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
