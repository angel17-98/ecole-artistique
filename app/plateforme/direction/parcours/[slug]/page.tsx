// app/plateforme/direction/parcours/[slug]/page.tsx
// Direction → Parcours & groupes → Page publique (30/12/2026) : ce que le site
// raconte d'un parcours. La direction est vérifiée par direction/layout.tsx.

import { notFound } from "next/navigation";
import { brouillonParcours } from "@/lib/parcours-public";
import PagePubliqueClient from "./PagePubliqueClient";

export const dynamic = "force-dynamic";

export default async function PagePubliquePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await brouillonParcours(slug);
  if (!b) notFound();
  return (
    <PagePubliqueClient key={b.id} id={b.id} slug={slug} nom={b.parcours.nom} type={b.parcours.type} couleur={b.parcours.couleur}
      options={b.parcours.options.map((o) => o.libelle)} nbGroupes={b.parcours.groupes.length}
      visible={b.visible} publieLe={b.publieLe} aPublier={b.aPublier} initiale={b.parcours.page} />
  );
}