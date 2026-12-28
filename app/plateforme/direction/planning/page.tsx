// // app/plateforme/direction/planning/page.tsx
// // Direction → Planning (03/12/2026) : qui est où, quand, avec qui.
// // ?date=AAAA-MM-JJ&vue=jour|semaine
// // Vue Jour : une colonne par salle. Vue Semaine : 7 colonnes.
// // Chaque séance s'ouvre pour noter les présences ou la modifier.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { chargerAnnee, chargerEleves, chargerIntervenants, chargerSalles, COLONNES_SEANCE, versSeance } from "@/lib/seances-serveur";
// import PlanningDirectionClient from "./PlanningDirectionClient";

// export const dynamic = "force-dynamic";

// const iso = (d: Date) => d.toISOString().slice(0, 10);
// function lundiDe(date: string) {
//   const d = new Date(date + "T12:00:00Z");
//   d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
//   return iso(d);
// }
// function plus(date: string, n: number) {
//   const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d);
// }

// export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ date?: string; vue?: string }> }) {
//   const sp = await searchParams;
//   const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
//   const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : aujourdhui;
//   const vue = sp.vue === "semaine" ? "semaine" : "jour";
//   const lundi = lundiDe(date);
//   const dimanche = plus(lundi, 6);

//   const [annee, salles, intervenants, eleves, { data: lignes }, { count: nonPubliees }] = await Promise.all([
//     chargerAnnee(),
//     chargerSalles(),
//     chargerIntervenants(),
//     chargerEleves(),
//     supabaseAdmin.from("seances").select(COLONNES_SEANCE).gte("date", lundi).lte("date", dimanche).order("heure_debut"),
//     supabaseAdmin.from("seances").select("id", { count: "exact", head: true }).eq("publiee", false).eq("annulee", false),
//   ]);
//   const seances = ((lignes ?? []) as any[]).map(versSeance);

//   const { data: pres } = seances.length
//     ? await supabaseAdmin.from("presences").select("seance_id, candidature_id, statut").in("seance_id", seances.map((s) => s.id))
//     : { data: [] as any[] };

//   // Prochaine date proposée pour publier : la fin de la période en cours (sinon dans 4 semaines)
//   const periode = annee?.periodes.find((p) => p.fin >= aujourdhui);
//   const publierJusquau = periode?.fin ?? plus(aujourdhui, 28);

//   return (
//     <PlanningDirectionClient
//       date={date}
//       vue={vue}
//       lundi={lundi}
//       aujourdhui={aujourdhui}
//       seances={seances}
//       presences={(pres ?? []) as { seance_id: string; candidature_id: string; statut: "present" | "absent" | "excuse" }[]}
//       salles={salles}
//       intervenants={intervenants}
//       eleves={eleves}
//       nonPubliees={nonPubliees ?? 0}
//       publierJusquau={publierJusquau}
//       periodeLibelle={periode ? `fin de la période ${periode.numero}` : null}
//     />
//   );
// }

// app/plateforme/direction/planning/page.tsx
// Direction → Planning (03/12/2026) : qui est où, quand, avec qui.
// ?date=AAAA-MM-JJ&vue=jour|semaine
// Vue Jour : une colonne par salle. Vue Semaine : 7 colonnes.
// Chaque séance s'ouvre pour noter les présences ou la modifier.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { chargerAnnee, chargerEleves, chargerIntervenants, chargerSalles, COLONNES_SEANCE, versSeance } from "@/lib/seances-serveur";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import PlanningDirectionClient from "./PlanningDirectionClient";

export const dynamic = "force-dynamic";

const iso = (d: Date) => d.toISOString().slice(0, 10);
function lundiDe(date: string) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return iso(d);
}
function plus(date: string, n: number) {
  const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d);
}

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ date?: string; vue?: string }> }) {
  const sp = await searchParams;
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : aujourdhui;
  const vue = sp.vue === "semaine" ? "semaine" : "jour";
  const lundi = lundiDe(date);
  const dimanche = plus(lundi, 6);

  const [annee, salles, intervenants, eleves, { data: lignes }, { count: nonPubliees }, cat] = await Promise.all([
    chargerAnnee(),
    chargerSalles(),
    chargerIntervenants(),
    chargerEleves(),
    supabaseAdmin.from("seances").select(COLONNES_SEANCE).gte("date", lundi).lte("date", dimanche).order("heure_debut"),
    supabaseAdmin.from("seances").select("id", { count: "exact", head: true }).eq("publiee", false).eq("annulee", false),
    chargerCatalogue(),
  ]);
  const seances = ((lignes ?? []) as any[]).map(versSeance);

  const { data: pres } = seances.length
    ? await supabaseAdmin.from("presences").select("seance_id, candidature_id, statut").in("seance_id", seances.map((s) => s.id))
    : { data: [] as any[] };

  // Prochaine date proposée pour publier : la fin de la période en cours (sinon dans 4 semaines)
  const periode = annee?.periodes.find((p) => p.fin >= aujourdhui);
  const publierJusquau = periode?.fin ?? plus(aujourdhui, 28);

  return (
    <PlanningDirectionClient
      date={date}
      vue={vue}
      lundi={lundi}
      aujourdhui={aujourdhui}
      seances={seances}
      presences={(pres ?? []) as { seance_id: string; candidature_id: string; statut: "present" | "absent" | "excuse" }[]}
      salles={salles}
      intervenants={intervenants}
      eleves={eleves}
      nonPubliees={nonPubliees ?? 0}
      publierJusquau={publierJusquau}
      periodeLibelle={periode ? `fin de la période ${periode.numero}` : null}
      catalogue={{ parcours: cat.parcours, groupes: cat.groupes }}
    />
  );
}