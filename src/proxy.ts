import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Todo menos los archivos estáticos y los de la app instalable.
  matcher: ["/((?!_next/static|_next/image|manifest.webmanifest|icons/|icon.svg|apple-icon.png).*)"],
};
