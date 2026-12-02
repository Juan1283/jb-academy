import type { Metadata } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import "./globals.css";

const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const head = Inter_Tight({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-head" });

export const metadata: Metadata = {
  title: "JB Academy — Formations IA",
  description: "Apprenez à créer et vendre des agents IA vocaux et WhatsApp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${body.variable} ${head.variable}`}>
      <body>{children}</body>
    </html>
  );
}
