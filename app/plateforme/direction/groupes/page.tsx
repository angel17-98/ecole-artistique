// app/plateforme/direction/groupes/page.tsx
// Écran Groupes issu de la grille (03/12/2026). Remplace l'ancien écran où
// les groupes se créaient à la main : chaque élève accepté apparaît dans le
// groupe de son parcours, de son jour et de sa tranche d'âge.
// L'accès est réservé à la direction par app/plateforme/direction/layout.tsx.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { STATUTS_GROUPES } from "@/lib/groupes";
import { lireParametre } from "@/lib/parametres";
import GrilleGroupesClient, { type EleveGroupe } from "./GrilleGroupesClient";

export const dynamic = "force-dynamic";

export default async function GroupesPage() {
  const [{ data: lignes }, capacite] = await Promise.all([
    supabaseAdmin
      .from("candidatures")
      .select("id, prenom, nom, age, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, pack_studio_artistes, acompte_paye_at, created_at")
      .in("statut", [...STATUTS_GROUPES])
      .order("created_at", { ascending: true }),
    lireParametre("places_par_groupe"), // Direction → Réglages
  ]);

  const eleves: EleveGroupe[] = ((lignes ?? []) as any[]).map((c) => ({
    id: c.id,
    prenom: c.prenom ?? "",
    nom: c.nom ?? "",
    age: c.age ?? null,
    parcours: c.parcours,
    statut: c.statut,
    tranche: c.tranche ?? null,
    jours_possibles: c.jours_possibles ?? [],
    jour_attribue: c.jour_attribue ?? null,
    tranche_attribuee: c.tranche_attribuee ?? null,
    pack: !!c.pack_studio_artistes,
  }));

  return <GrilleGroupesClient eleves={eleves} capacite={capacite} />;
}