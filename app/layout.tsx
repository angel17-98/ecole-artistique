// app/layout.tsx
// 28/12/2026 : le pied de page est masqué dans les espaces connectés par
// MasquerSurPlateforme (qui suit chaque changement de page), et non plus par
// l'en-tête x-pathname, qui ne se mettait pas à jour en navigant.
// 30/12/2026 : l'appel à headers() est gardé exprès. Il rend toutes les pages
// dynamiques, comme avant ; sans lui, Next.js pré-génère certaines pages au
// build (ex. /plateforme/register) et le build échoue sur useSearchParams.
import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./components/vitrine.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import MasquerSurPlateforme from "./components/MasquerSurPlateforme";
import { headers } from "next/headers";
import type { ParcoursMenu } from "@/lib/navigation";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Titres du site public (voir « VITRINE » dans components/vitrine.css)
const titres = Bricolage_Grotesque({
  variable: "--font-titres",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CREA'STAR",
  description:
    "Centre artistique musical dédié à la création, à l'expression et à l'artiste complet.",
};

/** Les parcours du menu : ceux qui sont « affichés sur le site » (01/01/2027) */
async function parcoursDuMenu(): Promise<ParcoursMenu[]> {
  const { data, error } = await supabaseAdmin.from("catalogue_parcours").select("slug, nom, accroche")
    .eq("visible_site", true).eq("archive", false).eq("type", "annuel_candidature").order("ordre").order("nom");
  if (error) console.error("Parcours du menu error:", error);
  return (data ?? []) as ParcoursMenu[];
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await headers(); // garde toutes les pages dynamiques (voir plus haut)
  const parcours = await parcoursDuMenu();

  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${titres.variable} bg-background text-foreground antialiased`}
      >
        <div className="min-h-screen flex flex-col">
          <Header parcours={parcours} />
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