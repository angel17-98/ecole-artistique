"use client";
// app/components/MasquerSurPlateforme.tsx
// 28/12/2026 : n'affiche son contenu (le pied de page du site) que sur le site
// public. Dans un espace connecté (/plateforme/…), il disparaît.
//
// Pourquoi un composant à part : app/layout.tsx est rendu une seule fois. Quand
// on passe d'une page à l'autre en cliquant (sans recharger), Next.js ne le
// recalcule pas, donc le test qu'il faisait (en-tête x-pathname) restait figé
// sur la première page ouverte. Le pied de page apparaissait ou non selon par
// où on était arrivé. usePathname, lui, suit chaque changement de page.

import { usePathname } from "next/navigation";

export default function MasquerSurPlateforme({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  if (pathname === "/plateforme" || pathname.startsWith("/plateforme/")) return null;
  return <>{children}</>;
}