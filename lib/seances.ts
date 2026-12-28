// // lib/seances.ts
// // Programme de l'année (03/12/2026) : logique commune navigateur / serveur.
// // Une SÉANCE porte tout ce qu'il faut savoir : date, horaire, contenu, salle,
// // intervenants et participants (groupes dynamiques + élèves choisis).

// import { PARCOURS_LABELS, TRANCHES } from "@/lib/grille";
// import { joursDuParcours } from "@/lib/groupes";

// export interface GroupeRef {
//   parcours: string;   // "full-artist" | "comedie-musicale"
//   jour: string;       // "mardi"…
//   tranche: string;    // "12-15"…
// }

// export interface Seance {
//   id: string;
//   cours_id: string | null;
//   date: string;          // "AAAA-MM-JJ"
//   heure_debut: string;   // "HH:MM"
//   heure_fin: string;
//   titre: string;
//   salle_id: string | null;
//   intervenant_ids: string[];
//   groupes: GroupeRef[];
//   eleves: string[];      // ids de candidatures ajoutées en plus
//   exclus: string[];      // ids de candidatures retirées alors que leur groupe est attendu
//   annulee: boolean;
//   publiee: boolean;
//   note: string | null;
// }

// export interface Salle { id: string; nom: string; capacite: number | null; ordre: number; actif: boolean }
// export interface Intervenant { id: string; libelle: string; prof_id: string | null; prof_nom: string | null; actif: boolean; ordre: number }

// /** Un élève tel que le planning le connaît : une candidature au groupe confirmé ou inscrite */
// export interface EleveRef {
//   id: string;            // candidature
//   prenom: string;
//   nom: string;
//   parcours: string;
//   statut: string;
//   jour: string | null;   // jour effectif de son groupe
//   tranche: string | null;
// }

// export const JOURS_SEMAINE = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
// export const JOURS_LABELS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// export const hhmm = (h: string) => h.slice(0, 5);
// export const enMin = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };

// /** Tous les groupes possibles (parcours × jour × tranche), pour les choisir dans un formulaire */
// export function tousLesGroupes(): GroupeRef[] {
//   return ["full-artist", "comedie-musicale"].flatMap((parcours) =>
//     joursDuParcours(parcours).flatMap((j) => TRANCHES.map((t) => ({ parcours, jour: j.id, tranche: t.id }))));
// }

// export const cleGroupe = (g: GroupeRef) => `${g.parcours}|${g.jour}|${g.tranche}`;

// export function libelleGroupeRef(g: GroupeRef): string {
//   const p = g.parcours === "full-artist" ? "FA" : g.parcours === "comedie-musicale" ? "CM" : (PARCOURS_LABELS[g.parcours] ?? g.parcours);
//   const j = g.jour.charAt(0).toUpperCase() + g.jour.slice(1);
//   const t = TRANCHES.find((x) => x.id === g.tranche)?.label ?? g.tranche;
//   return `${p} ${j} · ${t}`;
// }

// /** Les élèves attendus à une séance : ceux de ses groupes + ceux ajoutés un par un, moins ceux retirés */
// export function participantsDe(s: Pick<Seance, "groupes" | "eleves"> & { exclus?: string[] }, eleves: EleveRef[]): EleveRef[] {
//   const choisis = new Set(s.eleves);
//   const exclus = new Set(s.exclus ?? []);
//   const cles = new Set(s.groupes.map(cleGroupe));
//   return eleves
//     .filter((e) => choisis.has(e.id) || (!exclus.has(e.id) && e.jour && e.tranche && cles.has(`${e.parcours}|${e.jour}|${e.tranche}`)))
//     .sort((a, b) => a.prenom.localeCompare(b.prenom));
// }

// const seChevauchent = (a: Seance, b: Seance) =>
//   a.date === b.date && enMin(a.heure_debut) < enMin(b.heure_fin) && enMin(b.heure_debut) < enMin(a.heure_fin);

// /**
//  * Conflits entre séances (non annulées) : même salle, même intervenant ou même
//  * élève au même moment. Renvoie, par id de séance, la liste des problèmes.
//  */
// export function conflits(seances: Seance[], eleves: EleveRef[], salles: Salle[], intervenants: Intervenant[]): Record<string, string[]> {
//   const res: Record<string, string[]> = {};
//   const ajouter = (id: string, m: string) => { (res[id] ??= []).includes(m) || res[id].push(m); };
//   const actives = seances.filter((s) => !s.annulee);
//   const participants = new Map(actives.map((s) => [s.id, new Set(participantsDe(s, eleves).map((e) => e.id))]));
//   for (let i = 0; i < actives.length; i++) {
//     for (let j = i + 1; j < actives.length; j++) {
//       const a = actives[i], b = actives[j];
//       if (!seChevauchent(a, b)) continue;
//       if (a.salle_id && a.salle_id === b.salle_id) {
//         const nom = salles.find((x) => x.id === a.salle_id)?.nom ?? "salle";
//         ajouter(a.id, `${nom} déjà prise par « ${b.titre} »`);
//         ajouter(b.id, `${nom} déjà prise par « ${a.titre} »`);
//       }
//       for (const iid of a.intervenant_ids.filter((x) => b.intervenant_ids.includes(x))) {
//         const nom = intervenants.find((x) => x.id === iid)?.libelle ?? "intervenant";
//         ajouter(a.id, `${nom} aussi en « ${b.titre} »`);
//         ajouter(b.id, `${nom} aussi en « ${a.titre} »`);
//       }
//       const pa = participants.get(a.id)!, pb = participants.get(b.id)!;
//       const communs = [...pa].filter((x) => pb.has(x)).length;
//       if (communs > 0) {
//         ajouter(a.id, `${communs} élève${communs > 1 ? "s" : ""} aussi en « ${b.titre} »`);
//         ajouter(b.id, `${communs} élève${communs > 1 ? "s" : ""} aussi en « ${a.titre} »`);
//       }
//     }
//   }
//   return res;
// }

// /** Nom affiché d'un intervenant : la fonction, et le prof lié s'il y en a un */
// export const nomIntervenant = (i: Intervenant) => (i.prof_nom ? `${i.prof_nom} (${i.libelle})` : i.libelle);

// lib/seances.ts
// Programme de l'année (03/12/2026) : logique commune navigateur / serveur.
// Une SÉANCE porte tout ce qu'il faut savoir : date, horaire, contenu, salle,
// intervenants et participants (groupes dynamiques + élèves choisis).

import { libelleGroupeComplet, type GroupeCatalogue, type ParcoursCatalogue } from "@/lib/catalogue";

/** Ce que le planning connaît du catalogue (Direction → Parcours & groupes) */
export interface CatalogueClient { parcours: ParcoursCatalogue[]; groupes: GroupeCatalogue[] }

export interface Seance {
  id: string;
  cours_id: string | null;
  date: string;          // "AAAA-MM-JJ"
  heure_debut: string;   // "HH:MM"
  heure_fin: string;
  titre: string;
  salle_id: string | null;
  intervenant_ids: string[];
  groupe_ids: string[];  // groupes du catalogue attendus (03/12 : remplace parcours + jour + tranche)
  eleves: string[];      // ids de candidatures ajoutées en plus
  exclus: string[];      // ids de candidatures retirées alors que leur groupe est attendu
  annulee: boolean;
  publiee: boolean;
  note: string | null;
}

export interface Salle { id: string; nom: string; capacite: number | null; ordre: number; actif: boolean }
export interface Intervenant { id: string; libelle: string; prof_id: string | null; prof_nom: string | null; actif: boolean; ordre: number }

/** Un élève tel que le planning le connaît : une candidature au groupe confirmé ou inscrite */
export interface EleveRef {
  id: string;              // candidature
  prenom: string;
  nom: string;
  parcours: string;
  statut: string;
  groupe_id: string | null;
}

export const JOURS_SEMAINE = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
export const JOURS_LABELS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export const hhmm = (h: string) => h.slice(0, 5);
export const enMin = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };

/** « FA · Mardi 17h – 19h · 12 à 15 ans » à partir de l'identifiant du groupe */
export function libelleGroupeId(id: string, cat: CatalogueClient): string {
  const g = cat.groupes.find((x) => x.id === id);
  if (!g) return "Groupe supprimé";
  return libelleGroupeComplet(g, cat.parcours.find((p) => p.id === g.parcours_id));
}

/** Les élèves attendus à une séance : ceux de ses groupes + ceux ajoutés un par un, moins ceux retirés */
export function participantsDe(s: Pick<Seance, "groupe_ids" | "eleves"> & { exclus?: string[] }, eleves: EleveRef[]): EleveRef[] {
  const choisis = new Set(s.eleves);
  const exclus = new Set(s.exclus ?? []);
  const groupes = new Set(s.groupe_ids);
  return eleves
    .filter((e) => choisis.has(e.id) || (!exclus.has(e.id) && !!e.groupe_id && groupes.has(e.groupe_id)))
    .sort((a, b) => a.prenom.localeCompare(b.prenom));
}

const seChevauchent = (a: Seance, b: Seance) =>
  a.date === b.date && enMin(a.heure_debut) < enMin(b.heure_fin) && enMin(b.heure_debut) < enMin(a.heure_fin);

/**
 * Conflits entre séances (non annulées) : même salle, même intervenant ou même
 * élève au même moment. Renvoie, par id de séance, la liste des problèmes.
 */
export function conflits(seances: Seance[], eleves: EleveRef[], salles: Salle[], intervenants: Intervenant[]): Record<string, string[]> {
  const res: Record<string, string[]> = {};
  const ajouter = (id: string, m: string) => { (res[id] ??= []).includes(m) || res[id].push(m); };
  const actives = seances.filter((s) => !s.annulee);
  const participants = new Map(actives.map((s) => [s.id, new Set(participantsDe(s, eleves).map((e) => e.id))]));
  for (let i = 0; i < actives.length; i++) {
    for (let j = i + 1; j < actives.length; j++) {
      const a = actives[i], b = actives[j];
      if (!seChevauchent(a, b)) continue;
      if (a.salle_id && a.salle_id === b.salle_id) {
        const nom = salles.find((x) => x.id === a.salle_id)?.nom ?? "salle";
        ajouter(a.id, `${nom} déjà prise par « ${b.titre} »`);
        ajouter(b.id, `${nom} déjà prise par « ${a.titre} »`);
      }
      for (const iid of a.intervenant_ids.filter((x) => b.intervenant_ids.includes(x))) {
        const nom = intervenants.find((x) => x.id === iid)?.libelle ?? "intervenant";
        ajouter(a.id, `${nom} aussi en « ${b.titre} »`);
        ajouter(b.id, `${nom} aussi en « ${a.titre} »`);
      }
      const pa = participants.get(a.id)!, pb = participants.get(b.id)!;
      const communs = [...pa].filter((x) => pb.has(x)).length;
      if (communs > 0) {
        ajouter(a.id, `${communs} élève${communs > 1 ? "s" : ""} aussi en « ${b.titre} »`);
        ajouter(b.id, `${communs} élève${communs > 1 ? "s" : ""} aussi en « ${a.titre} »`);
      }
    }
  }
  return res;
}

/** Nom affiché d'un intervenant : la fonction, et le prof lié s'il y en a un */
export const nomIntervenant = (i: Intervenant) => (i.prof_nom ? `${i.prof_nom} (${i.libelle})` : i.libelle);