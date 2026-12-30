// app/plateforme/direction/groupes/page.tsx
// Écran Groupes (03/12/2026, catalogue étape 2) : les vrais groupes créés dans
// Direction → Parcours & groupes, et les élèves qui y sont placés.
// L'accès est réservé à la direction par app/plateforme/direction/layout.tsx.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { STATUTS_GROUPES, groupesDemandes, groupesProposes } from "@/lib/groupes";
import { lireParametre } from "@/lib/parametres";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import GrilleGroupesClient, { type EleveGroupe } from "./GrilleGroupesClient";

export const dynamic = "force-dynamic";

export default async function GroupesPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const [{ data: lignes }, capacite, cat] = await Promise.all([
    supabaseAdmin
      .from("candidatures")
      .select("id, prenom, nom, age, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, groupe_id, groupes_souhaites, pack_studio_artistes, options, acompte_paye_at, created_at")
      .in("statut", [...STATUTS_GROUPES])
      .order("created_at", { ascending: true }),
    lireParametre("places_par_groupe"), // capacité par défaut (Réglages)
    chargerCatalogue(),
  ]);

  const eleves: EleveGroupe[] = ((lignes ?? []) as any[]).map((c) => {
    const p = cat.parSlug[c.parcours];
    const duParcours = p ? cat.groupes.filter((g) => g.parcours_id === p.id) : [];
    return {
      id: c.id,
      prenom: c.prenom ?? "",
      nom: c.nom ?? "",
      age: c.age ?? null,
      parcours: c.parcours,
      statut: c.statut,
      groupe_id: c.groupe_id ?? null,
      demande: groupesDemandes(c, duParcours).join(" ou "),
      proposes: c.groupe_id ? [] : groupesProposes(c, duParcours).map((g) => g.id),
      options: Array.isArray(c.options) ? c.options.length > 0 : !!c.pack_studio_artistes,
    };
  });

  return (
    <GrilleGroupesClient
      eleves={eleves}
      parcours={cat.parcours.filter((p) => !p.archive)}
      groupes={cat.groupes}
      capaciteDefaut={capacite}
      parcoursInitial={sp.p ?? null}
    />
  );
}