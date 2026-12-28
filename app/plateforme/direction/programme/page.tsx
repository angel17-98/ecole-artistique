// // app/plateforme/direction/programme/page.tsx
// // Direction → Programme de l'année (03/12/2026) : cours récurrents, salles, intervenants.
// // Un cours récurrent génère ses séances (une par date, hors congés) ; chaque
// // séance reste ensuite modifiable dans Planning.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { chargerAnnee, chargerEleves, chargerIntervenants, chargerSalles } from "@/lib/seances-serveur";
// import ProgrammeClient, { type CoursRecurrent } from "./ProgrammeClient";

// export const dynamic = "force-dynamic";

// export default async function ProgrammePage() {
//   const [annee, salles, intervenants, eleves, { data: cours }, { data: comptes }] = await Promise.all([
//     chargerAnnee(),
//     chargerSalles(),
//     chargerIntervenants(),
//     chargerEleves(),
//     supabaseAdmin.from("cours_recurrents")
//       .select("id, titre, jour, heure_debut, heure_fin, frequence, date_debut, date_fin, salle_id, intervenant_ids, groupes, eleves, exclus")
//       .order("jour").order("heure_debut"),
//     supabaseAdmin.from("seances").select("cours_id").not("cours_id", "is", null),
//   ]);

//   const nbSeances: Record<string, number> = {};
//   for (const s of (comptes ?? []) as any[]) nbSeances[s.cours_id] = (nbSeances[s.cours_id] ?? 0) + 1;

//   const semaines = annee?.semaines ?? [];
//   const debutAnnee = semaines[0]?.lundi ?? null;
//   const finAnnee = semaines.length ? semaines[semaines.length - 1].lundi : null;

//   return (
//     <ProgrammeClient
//       cours={((cours ?? []) as any[]).map((c) => ({
//         ...c,
//         heure_debut: String(c.heure_debut).slice(0, 5), heure_fin: String(c.heure_fin).slice(0, 5),
//         intervenant_ids: c.intervenant_ids ?? [], groupes: c.groupes ?? [], eleves: c.eleves ?? [], exclus: c.exclus ?? [],
//         nb_seances: nbSeances[c.id] ?? 0,
//       })) as CoursRecurrent[]}
//       salles={salles}
//       intervenants={intervenants}
//       eleves={eleves}
//       anneePrete={!!annee}
//       debutAnnee={debutAnnee}
//       finAnnee={finAnnee}
//     />
//   );
// }

// app/plateforme/direction/programme/page.tsx
// Direction → Programme de l'année (03/12/2026) : cours récurrents, salles, intervenants.
// Un cours récurrent génère ses séances (une par date, hors congés) ; chaque
// séance reste ensuite modifiable dans Planning.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { chargerAnnee, chargerEleves, chargerIntervenants, chargerSalles } from "@/lib/seances-serveur";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import ProgrammeClient, { type CoursRecurrent } from "./ProgrammeClient";

export const dynamic = "force-dynamic";

export default async function ProgrammePage() {
  const [annee, salles, intervenants, eleves, { data: cours }, { data: comptes }, cat] = await Promise.all([
    chargerAnnee(),
    chargerSalles(),
    chargerIntervenants(),
    chargerEleves(),
    supabaseAdmin.from("cours_recurrents")
      .select("id, titre, jour, heure_debut, heure_fin, frequence, date_debut, date_fin, salle_id, intervenant_ids, groupe_ids, eleves, exclus")
      .order("jour").order("heure_debut"),
    supabaseAdmin.from("seances").select("cours_id").not("cours_id", "is", null),
    chargerCatalogue(),
  ]);

  const nbSeances: Record<string, number> = {};
  for (const s of (comptes ?? []) as any[]) nbSeances[s.cours_id] = (nbSeances[s.cours_id] ?? 0) + 1;

  const semaines = annee?.semaines ?? [];
  const debutAnnee = semaines[0]?.lundi ?? null;
  const finAnnee = semaines.length ? semaines[semaines.length - 1].lundi : null;

  return (
    <ProgrammeClient
      cours={((cours ?? []) as any[]).map((c) => ({
        ...c,
        heure_debut: String(c.heure_debut).slice(0, 5), heure_fin: String(c.heure_fin).slice(0, 5),
        intervenant_ids: c.intervenant_ids ?? [], groupe_ids: c.groupe_ids ?? [], eleves: c.eleves ?? [], exclus: c.exclus ?? [],
        nb_seances: nbSeances[c.id] ?? 0,
      })) as CoursRecurrent[]}
      salles={salles}
      intervenants={intervenants}
      eleves={eleves}
      anneePrete={!!annee}
      debutAnnee={debutAnnee}
      finAnnee={finAnnee}
      catalogue={{ parcours: cat.parcours, groupes: cat.groupes }}
    />
  );
}