// // app/plateforme/direction/parcours/page.tsx
// // Direction → Parcours & groupes (03/12/2026) : le catalogue de l'école.
// // Une fiche par parcours (prix, inscription, dossier, site) et ses groupes.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { chargerGroupes, chargerParcours } from "@/lib/catalogue-serveur";
// import { jourEffectif, trancheEffective, STATUTS_GROUPES } from "@/lib/groupes";
// import { JOURS } from "@/lib/catalogue";
// import { lireParametre } from "@/lib/parametres";
// import ParcoursClient from "./ParcoursClient";

// export const dynamic = "force-dynamic";

// export default async function ParcoursPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
//   const sp = await searchParams;
//   const [parcours, groupes, capaciteDefaut, { data: cands }] = await Promise.all([
//     chargerParcours(true),
//     chargerGroupes(true),
//     lireParametre("places_par_groupe"),
//     supabaseAdmin.from("candidatures")
//       .select("id, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee")
//       .not("statut", "in", "(refusee,annulee)"),
//   ]);

//   // Élèves par parcours, et par groupe (en attendant le lien direct candidature → groupe
//   // de l'étape 2 : même parcours, même jour, même tranche d'âge)
//   const elevesParParcours: Record<string, number> = {};
//   const elevesParGroupe: Record<string, number> = {};
//   const statutsGroupe = new Set<string>(STATUTS_GROUPES as readonly string[]);
//   for (const c of (cands ?? []) as any[]) {
//     elevesParParcours[c.parcours] = (elevesParParcours[c.parcours] ?? 0) + 1;
//     if (!statutsGroupe.has(c.statut)) continue;
//     const p = parcours.find((x) => x.slug === c.parcours);
//     const jour = jourEffectif(c), tranche = trancheEffective(c);
//     if (!p || !jour || !tranche) continue;
//     const g = groupes.find((x) => x.parcours_id === p.id && !x.archive && x.tranche === tranche && JOURS[x.jour - 1].toLowerCase() === jour);
//     if (g) elevesParGroupe[g.id] = (elevesParGroupe[g.id] ?? 0) + 1;
//   }

//   return (
//     <ParcoursClient
//       parcours={parcours}
//       groupes={groupes}
//       capaciteDefaut={capaciteDefaut}
//       elevesParParcours={elevesParParcours}
//       elevesParGroupe={elevesParGroupe}
//       selectionInitiale={sp.p ?? null}
//     />
//   );
// }

// app/plateforme/direction/parcours/page.tsx
// Direction → Parcours & groupes (03/12/2026) : le catalogue de l'école.
// Une fiche par parcours (prix, inscription, dossier, site) et ses groupes.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { chargerGroupes, chargerParcours } from "@/lib/catalogue-serveur";
import { STATUTS_GROUPES } from "@/lib/groupes";
import { lireParametre } from "@/lib/parametres";
import ParcoursClient from "./ParcoursClient";

export const dynamic = "force-dynamic";

export default async function ParcoursPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const [parcours, groupes, capaciteDefaut, { data: cands }] = await Promise.all([
    chargerParcours(true),
    chargerGroupes(true),
    lireParametre("places_par_groupe"),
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
      capaciteDefaut={capaciteDefaut}
      elevesParParcours={elevesParParcours}
      elevesParGroupe={elevesParGroupe}
      selectionInitiale={sp.p ?? null}
    />
  );
}