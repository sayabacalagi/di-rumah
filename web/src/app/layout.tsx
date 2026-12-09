import type { Metadata } from "next";
import { DM_Serif_Display, Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-editorial",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-sans",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-medical",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://di-rumah.com"),
  title: "di-rumah — Ruang Belajar & Komunitas Sejawat",
  description:
    "Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna. Ruang belajar kedokteran untuk mahasiswa preklinik dan koas.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://di-rumah.com",
    siteName: "di-rumah",
    title: "di-rumah — Ruang Belajar & Komunitas Sejawat",
    description:
      "Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna. Ruang belajar kedokteran untuk mahasiswa preklinik dan koas.",
    images: [
      {
        url: "/images/og-card.jpg",
        width: 1200,
        height: 630,
        alt: "di-rumah — Ruang Belajar & Komunitas Sejawat",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "di-rumah — Ruang Belajar & Komunitas Sejawat",
    description:
      "Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna. Ruang belajar kedokteran untuk mahasiswa preklinik dan koas.",
    images: ["/images/og-card.jpg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="light" className={`${dmSerif.variable} ${plusJakarta.variable} ${inter.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
