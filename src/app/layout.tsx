import type { Metadata } from "next";
import { Montserrat, Inter, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { DEFAULT_OG_IMAGE } from "@/lib/config";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const sourceSerif4 = Source_Serif_4({
  variable: "--font-source-serif-4",
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.autoridad.legal"),
  title: "Autoridad Legal | Plataforma Jurídica",
  description: "Plataforma de alto rendimiento para servicios legales de alta especialización.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    siteName: "Autoridad Legal",
    type: "website",
    locale: "es_ES",
    title: "Autoridad Legal | Plataforma Jurídica",
    description: "Plataforma de alto rendimiento para servicios legales de alta especialización.",
    url: "https://www.autoridad.legal",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Autoridad Legal - Defensa penal de tráfico 24h · Barcelona",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Autoridad Legal | Plataforma Jurídica",
    description: "Plataforma de alto rendimiento para servicios legales de alta especialización.",
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${montserrat.variable} ${inter.variable} ${sourceSerif4.variable} antialiased`}
        suppressHydrationWarning={true}
      >
        {children}
      </body>
    </html>
  );
}
