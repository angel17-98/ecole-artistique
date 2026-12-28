// // app/plateforme/direction/groupes/page.tsx
// // Écran Groupes issu de la grille (03/12/2026). Remplace l'ancien écran où
// // les groupes se créaient à la main : chaque élève accepté apparaît dans le
// // groupe de son parcours, de son jour et de sa tranche d'âge.
// // L'accès est réservé à la direction par app/plateforme/direction/layout.tsx.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { STATUTS_GROUPES } from "@/lib/groupes";
// import { lireParametre } from "@/lib/parametres";
// import GrilleGroupesClient, { type EleveGroupe } from "./GrilleGroupesClient";

// export const dynamic = "force-dynamic";

// export default async function GroupesPage() {
//   const [{ data: lignes }, capacite] = await Promise.all([
//     supabaseAdmin
//       .from("candidatures")
//       .select("id, prenom, nom, age, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, pack_studio_artistes, acompte_paye_at, created_at")
//       .in("statut", [...STATUTS_GROUPES])
//       .order("created_at", { ascending: true }),
//     lireParametre("places_par_groupe"), // Direction → Réglages
//   ]);

//   const eleves: EleveGroupe[] = ((lignes ?? []) as any[]).map((c) => ({
//     id: c.id,
//     prenom: c.prenom ?? "",
//     nom: c.nom ?? "",
//     age: c.age ?? null,
//     parcours: c.parcours,
//     statut: c.statut,
//     tranche: c.tranche ?? null,
//     jours_possibles: c.jours_possibles ?? [],
//     jour_attribue: c.jour_attribue ?? null,
//     tranche_attribuee: c.tranche_attribuee ?? null,
//     pack: !!c.pack_studio_artistes,
//   }));

//   return <GrilleGroupesClient eleves={eleves} capacite={capacite} />;
// }

// app/plateforme/direction/groupes/page.tsx
// Écran Groupes (03/12/2026, catalogue étape 2) : les vrais groupes créés dans
// Direction → Parcours & groupes, et les élèves qui y sont placés.
// L'accès est réservé à la direction par app/plateforme/direction/layout.tsx.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { STATUTS_GROUPES, groupesProposes } from "@/lib/groupes";
import { lireParametre } from "@/lib/parametres";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import GrilleGroupesClient, { type EleveGroupe } from "./GrilleGroupesClient";

export const dynamic = "force-dynamic";

export default async function GroupesPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const [{ data: lignes }, capacite, cat] = await Promise.all([
    supabaseAdmin
      .from("candidatures")
      .select("id, prenom, nom, age, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, groupe_id, pack_studio_artistes, options, acompte_paye_at, created_at")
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
      demande: [c.tranche ?? null, ...(c.jours_possibles ?? [])].filter(Boolean).join(" · "),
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