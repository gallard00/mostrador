import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mostrador", template: "%s · Mostrador" },
  description: "Caja, stock, turnos y clientes de tu negocio en un solo lugar.",
  appleWebApp: { title: "Mostrador", capable: true },
};

export const viewport: Viewport = { themeColor: "#fbfaf6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
