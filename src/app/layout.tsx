import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXTAUTH_URL ||
  "https://nexo-finanzas.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Nexo — Finanzas Inteligentes",
    template: "%s | Nexo",
  },
  description:
    "Gestiona tus finanzas personales: controla ingresos, gastos, presupuestos y metas de ahorro.",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/favicon.png",
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "/",
    siteName: "Nexo",
    title: "Nexo — Finanzas Inteligentes",
    description:
      "Gestiona tus finanzas personales: controla ingresos, gastos, presupuestos y metas de ahorro.",
    images: [
      {
        url: "/favicon.png",
        width: 512,
        height: 512,
        alt: "Nexo — Finanzas Inteligentes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nexo — Finanzas Inteligentes",
    description:
      "Gestiona tus finanzas personales: controla ingresos, gastos, presupuestos y metas de ahorro.",
    images: ["/favicon.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={inter.variable}>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
