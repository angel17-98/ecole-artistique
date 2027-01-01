// app/cours/parcours/[slug]/page.tsx
// La page d'un parcours (30/12/2026). Le rendu est dans app/components/PageOffre.tsx.
// ?apercu=1 montre le brouillon, à la direction seulement.

import { cache } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PageOffre from "@/app/components/PageOffre";
import { estCours } from "@/lib/catalogue";
import { estDirection } from "@/lib/direction";
import { lireParametres } from "@/lib/parametres";
import { brouillonParcours, coursPublics, parcoursPublics } from "@/lib/parcours-public";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ apercu?: string }> };

const charger = cache(async (slug: string, apercu: boolean) => {
  if (apercu && (await estDirection())) {
    const b = await brouillonParcours(slug);
    return b ? { p: b.parcours, direction: true } : null;
  }
  const p = (await parcoursPublics()).find((x) => x.slug === slug);
  return p ? { p, direction: false } : null;
});

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, { apercu }] = await Promise.all([params, searchParams]);
  const p = (await charger(slug, apercu === "1"))?.p;
  return p ? { title: `${p.nom} | Crea'Star`, description: p.page.accroche || undefined } : {};
}

export default async function PageParcoursPublic({ params, searchParams }: Props) {
  const [{ slug }, { apercu }] = await Promise.all([params, searchParams]);
  const [trouve, r] = await Promise.all([charger(slug, apercu === "1"), lireParametres()]);
  if (!trouve) {
    // Un cours ou un atelier : sa page est à côté
    if ((await coursPublics()).some((x) => x.slug === slug)) redirect(`/cours/ateliers/${slug}`);
    notFound();
  }
  if (estCours(trouve.p.type)) redirect(`/cours/ateliers/${slug}?apercu=1`);
  const reglages = { acompte: r.acompte_pourcentage, enUneFois: r.reduction_paiement_unique, menage: r.reduction_menage_pourcentage, premium: r.reduction_premium_cours };
  return <PageOffre p={trouve.p} reglages={reglages} direction={trouve.direction} />;
}