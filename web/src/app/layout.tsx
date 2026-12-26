import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Inter, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-editorial",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-classical",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-medical",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F1EA" },
    { media: "(prefers-color-scheme: dark)", color: "#141A18" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://di-rumah.com"),
  title: "Belajar bersama Seya",
  applicationName: "di-rumah",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "di-rumah",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=seya5", sizes: "any" },
      { url: "/seya-icon.png?v=seya5", type: "image/png", sizes: "256x256" },
    ],
    shortcut: "/favicon.ico?v=seya5",
    apple: "/seya-apple-icon.png?v=seya5",
  },
  description:
    "Catatan blok, latihan soal pretest-posttest, dan teman belajar bareng Seya untuk mahasiswa preklinik dan koas.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://di-rumah.com",
    siteName: "di-rumah",
    title: "Belajar bersama Seya",
    description:
      "Catatan blok, latihan soal pretest-posttest, dan teman belajar bareng Seya untuk mahasiswa preklinik dan koas.",
    images: [
      {
        url: "/images/seya/og-card.jpg",
        width: 1200,
        height: 630,
        alt: "Belajar bersama Seya di-rumah",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Belajar bersama Seya",
    description:
      "Catatan blok, latihan soal pretest-posttest, dan teman belajar bareng Seya untuk mahasiswa preklinik dan koas.",
    images: ["/images/seya/og-card.jpg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="light" className={`${dmSerif.variable} ${newsreader.variable} ${plusJakarta.variable} ${inter.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
