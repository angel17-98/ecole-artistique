// app/layout.tsx
// 28/12/2026 : le pied de page est masqué dans les espaces connectés par
// MasquerSurPlateforme (qui suit chaque changement de page), et non plus par
// l'en-tête x-pathname, qui ne se mettait pas à jour en navigant.
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import MasquerSurPlateforme from "./components/MasquerSurPlateforme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CREA'STAR",
  description:
    "Centre artistique musical dédié à la création, à l'expression et à l'artiste complet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-background text-foreground antialiased`}
      >
        <div className="min-h-screen flex flex-col">
          <Header />
          {/*
            pt-24 toujours présent pour les pages publiques.
            Les pages /plateforme/* utilisent -mt-24 dans leur propre
            layout/composant pour annuler ce padding et gérer leur
            propre espacement sous le header.
          */}
          <main className="flex-1 pt-24">
            {children}
          </main>
          <MasquerSurPlateforme>
            <Footer />
          </MasquerSurPlateforme>
        </div>
      </body>
    </html>
  );
}