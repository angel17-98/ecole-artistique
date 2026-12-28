// // lib/seances-serveur.ts
// // Programme de l'année (03/12/2026) : côté serveur uniquement.
// // Lecture des salles, intervenants et élèves, et calcul des dates d'un cours
// // récurrent à partir du calendrier de l'école (congés, semaines A/B).

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { construireAnnee, ajouterJours, jourSemaine, type Annee, type CreneauPlanning, type EvenementCalendrier } from "@/lib/calendrier";
// import { jourEffectif, trancheEffective } from "@/lib/groupes";
// import type { EleveRef, Intervenant, Salle, Seance } from "@/lib/seances";

// export async function chargerAnnee(): Promise<Annee | null> {
//   const [{ data: evenements }, { data: creneaux }] = await Promise.all([
//     supabaseAdmin.from("calendrier_evenements").select("id, titre, type, date_debut, date_fin, description, visible"),
//     supabaseAdmin.from("planning_creneaux").select("jour, frequence, categorie, visible, seances_max, date_debut, date_fin"),
//   ]);
//   return construireAnnee((evenements ?? []) as EvenementCalendrier[], (creneaux ?? []) as any as CreneauPlanning[]);
// }

// /**
//  * Dates d'un cours récurrent : chaque semaine de cours (ou une sur deux, A ou B),
//  * le bon jour, entre ses dates, hors congés et fériés.
//  */
// export function datesDuCours(
//   annee: Annee,
//   c: { jour: number; frequence: string; date_debut: string; date_fin: string },
// ): string[] {
//   const dates: string[] = [];
//   for (const s of annee.semaines) {
//     if (c.frequence === "semaine_a" && s.lettre !== "A") continue;
//     if (c.frequence === "semaine_b" && s.lettre !== "B") continue;
//     const d = ajouterJours(s.lundi, c.jour - 1);
//     if (d < c.date_debut || d > c.date_fin || jourSemaine(d) !== c.jour) continue;
//     const info = annee.infoJour(d);
//     if (info.statut === "hors" || info.statut === "ferme") continue;
//     dates.push(d);
//   }
//   return dates;
// }

// export async function chargerSalles(): Promise<Salle[]> {
//   const { data } = await supabaseAdmin.from("salles").select("id, nom, capacite, ordre, actif").order("ordre").order("nom");
//   return ((data ?? []) as any[]).map((s) => ({ id: s.id, nom: s.nom, capacite: s.capacite ?? null, ordre: s.ordre ?? 0, actif: s.actif !== false }));
// }

// export async function chargerIntervenants(): Promise<Intervenant[]> {
//   const { data } = await supabaseAdmin
//     .from("intervenants")
//     .select("id, libelle, prof_id, actif, ordre, prof:profs(profile:profiles!profs_user_id_fkey(prenom, nom))")
//     .order("ordre").order("libelle");
//   return ((data ?? []) as any[]).map((i) => ({
//     id: i.id, libelle: i.libelle, prof_id: i.prof_id ?? null, actif: i.actif !== false, ordre: i.ordre ?? 0,
//     prof_nom: i.prof?.profile ? `${i.prof.profile.prenom ?? ""} ${i.prof.profile.nom ?? ""}`.trim() || null : null,
//   }));
// }

// /** Les élèves qui peuvent être attendus en cours : groupe confirmé ou inscrits */
// export async function chargerEleves(): Promise<EleveRef[]> {
//   const { data } = await supabaseAdmin
//     .from("candidatures")
//     .select("id, prenom, nom, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee")
//     .in("statut", ["groupe_confirme", "inscrit"]);
//   return ((data ?? []) as any[]).map((c) => ({
//     id: c.id, prenom: c.prenom ?? "", nom: c.nom ?? "", parcours: c.parcours, statut: c.statut,
//     jour: jourEffectif(c), tranche: trancheEffective(c),
//   }));
// }

// export const COLONNES_SEANCE = "id, cours_id, date, heure_debut, heure_fin, titre, salle_id, intervenant_ids, groupes, eleves, exclus, annulee, publiee, note";

// export function versSeance(r: any): Seance {
//   return {
//     id: r.id, cours_id: r.cours_id ?? null, date: String(r.date).slice(0, 10),
//     heure_debut: String(r.heure_debut).slice(0, 5), heure_fin: String(r.heure_fin).slice(0, 5),
//     titre: r.titre, salle_id: r.salle_id ?? null,
//     intervenant_ids: r.intervenant_ids ?? [], groupes: r.groupes ?? [], eleves: r.eleves ?? [], exclus: r.exclus ?? [],
//     annulee: !!r.annulee, publiee: !!r.publiee, note: r.note ?? null,
//   };
// }

// lib/seances-serveur.ts
// Programme de l'année (03/12/2026) : côté serveur uniquement.
// Lecture des salles, intervenants et élèves, et calcul des dates d'un cours
// récurrent à partir du calendrier de l'école (congés, semaines A/B).

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { construireAnnee, ajouterJours, jourSemaine, type Annee, type CreneauPlanning, type EvenementCalendrier } from "@/lib/calendrier";
import type { EleveRef, Intervenant, Salle, Seance } from "@/lib/seances";

export async function chargerAnnee(): Promise<Annee | null> {
  const [{ data: evenements }, { data: creneaux }] = await Promise.all([
    supabaseAdmin.from("calendrier_evenements").select("id, titre, type, date_debut, date_fin, description, visible"),
    supabaseAdmin.from("planning_creneaux").select("jour, frequence, categorie, visible, seances_max, date_debut, date_fin"),
  ]);
  return construireAnnee((evenements ?? []) as EvenementCalendrier[], (creneaux ?? []) as any as CreneauPlanning[]);
}

/**
 * Dates d'un cours récurrent : chaque semaine de cours (ou une sur deux, A ou B),
 * le bon jour, entre ses dates, hors congés et fériés.
 */
export function datesDuCours(
  annee: Annee,
  c: { jour: number; frequence: string; date_debut: string; date_fin: string },
): string[] {
  const dates: string[] = [];
  for (const s of annee.semaines) {
    if (c.frequence === "semaine_a" && s.lettre !== "A") continue;
    if (c.frequence === "semaine_b" && s.lettre !== "B") continue;
    const d = ajouterJours(s.lundi, c.jour - 1);
    if (d < c.date_debut || d > c.date_fin || jourSemaine(d) !== c.jour) continue;
    const info = annee.infoJour(d);
    if (info.statut === "hors" || info.statut === "ferme") continue;
    dates.push(d);
  }
  return dates;
}

export async function chargerSalles(): Promise<Salle[]> {
  const { data } = await supabaseAdmin.from("salles").select("id, nom, capacite, ordre, actif").order("ordre").order("nom");
  return ((data ?? []) as any[]).map((s) => ({ id: s.id, nom: s.nom, capacite: s.capacite ?? null, ordre: s.ordre ?? 0, actif: s.actif !== false }));
}

export async function chargerIntervenants(): Promise<Intervenant[]> {
  const { data } = await supabaseAdmin
    .from("intervenants")
    .select("id, libelle, prof_id, actif, ordre, prof:profs(profile:profiles!profs_user_id_fkey(prenom, nom))")
    .order("ordre").order("libelle");
  return ((data ?? []) as any[]).map((i) => ({
    id: i.id, libelle: i.libelle, prof_id: i.prof_id ?? null, actif: i.actif !== false, ordre: i.ordre ?? 0,
    prof_nom: i.prof?.profile ? `${i.prof.profile.prenom ?? ""} ${i.prof.profile.nom ?? ""}`.trim() || null : null,
  }));
}

/** Les élèves qui peuvent être attendus en cours : groupe confirmé ou inscrits */
export async function chargerEleves(): Promise<EleveRef[]> {
  const { data } = await supabaseAdmin
    .from("candidatures")
    .select("id, prenom, nom, parcours, statut, groupe_id")
    .in("statut", ["groupe_confirme", "inscrit"]);
  return ((data ?? []) as any[]).map((c) => ({
    id: c.id, prenom: c.prenom ?? "", nom: c.nom ?? "", parcours: c.parcours, statut: c.statut,
    groupe_id: c.groupe_id ?? null,
  }));
}

export const COLONNES_SEANCE = "id, cours_id, date, heure_debut, heure_fin, titre, salle_id, intervenant_ids, groupe_ids, eleves, exclus, annulee, publiee, note";

export function versSeance(r: any): Seance {
  return {
    id: r.id, cours_id: r.cours_id ?? null, date: String(r.date).slice(0, 10),
    heure_debut: String(r.heure_debut).slice(0, 5), heure_fin: String(r.heure_fin).slice(0, 5),
    titre: r.titre, salle_id: r.salle_id ?? null,
    intervenant_ids: r.intervenant_ids ?? [], groupe_ids: r.groupe_ids ?? [], eleves: r.eleves ?? [], exclus: r.exclus ?? [],
    annulee: !!r.annulee, publiee: !!r.publiee, note: r.note ?? null,
  };
}