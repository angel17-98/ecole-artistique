// app/plateforme/direction/parcours/page.tsx
// Direction → Parcours, cours et ateliers (03/12/2026) : le catalogue de l'école.
// Une fiche par parcours (prix, inscription, dossier, site) et ses groupes.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { chargerCriteres, chargerGroupes, chargerParcours } from "@/lib/catalogue-serveur";
import { STATUTS_GROUPES } from "@/lib/groupes";
import { lireParametres } from "@/lib/parametres";
import ParcoursClient from "./ParcoursClient";

export const dynamic = "force-dynamic";

export default async function ParcoursPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const [parcours, groupes, criteres, reglages, { data: cands }] = await Promise.all([
    chargerParcours(true),
    chargerGroupes(true),
    chargerCriteres(),
    lireParametres(),
    supabaseAdmin.from("candidatures")
      .select("id, parcours, statut, groupe_id")
      .not("statut", "in", "(refusee,annulee)"),
  ]);

  // Demandes par parcours, et élèves placés par groupe (candidatures.groupe_id)
  const elevesParParcours: Record<string, number> = {};
  const elevesParGroupe: Record<string, number> = {};
  const statutsGroupe = new Set<string>(STATUTS_GROUPES as readonly string[]);
  for (const c of (cands ?? []) as any[]) {
    elevesParParcours[c.parcours] = (elevesParParcours[c.parcours] ?? 0) + 1;
    if (c.groupe_id && statutsGroupe.has(c.statut)) elevesParGroupe[c.groupe_id] = (elevesParGroupe[c.groupe_id] ?? 0) + 1;
  }

  return (
    <ParcoursClient
      parcours={parcours}
      groupes={groupes}
      criteres={criteres}
      capaciteDefaut={reglages.places_par_groupe}
      reductionUnique={reglages.reduction_paiement_unique}
      elevesParParcours={elevesParParcours}
      elevesParGroupe={elevesParGroupe}
      selectionInitiale={sp.p ?? null}
    />
  );
}