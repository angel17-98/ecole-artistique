// // lib/groupes.ts
// // Groupes issus de la grille (03/12/2026, décision d'Angélie).
// // Un groupe = parcours + jour + tranche d'âge. Il n'existe pas en base : il est
// // déduit de la candidature.
// //   jour    = jour_attribue par la direction, sinon le seul jour coché par la famille
// //   tranche = tranche_attribuee par la direction, sinon la tranche demandée
// // Un élève qui a coché deux jours reste « jour à choisir » tant que la
// // direction n'a pas tranché.

// import { JOURS_PARCOURS, TRANCHES, estParcoursAnnuel, estTranche, type ParcoursAnnuel, type Tranche } from "@/lib/grille";

// /** Statuts des élèves qui apparaissent dans l'écran Groupes */
// export const STATUTS_GROUPES = ["validee", "place_reservee", "groupe_confirme", "inscrit"] as const;

// export const LIBELLE_STATUT: Record<string, string> = {
//   dossier_incomplet: "Dossier incomplet",
//   en_attente: "En attente",
//   info_complementaire: "Info demandée",
//   validee: "Acceptée · acompte attendu",
//   liste_attente: "Liste d'attente",
//   place_proposee: "Place proposée",
//   place_reservee: "Acompte payé",
//   groupe_confirme: "Groupe confirmé",
//   inscrit: "Inscrit·e",
//   refusee: "Refusée",
//   annulee: "Annulée",
//   expiree: "Expirée",
//   sans_reponse: "Sans réponse",
// };

// export interface CandidatureGroupe {
//   jour_attribue?: string | null;
//   tranche_attribuee?: string | null;
//   jours_possibles?: string[] | null;
//   tranche?: string | null;
//   parcours: string;
// }

// export function jourEffectif(c: CandidatureGroupe): string | null {
//   if (c.jour_attribue) return c.jour_attribue;
//   const jours = c.jours_possibles ?? [];
//   return jours.length === 1 ? jours[0] : null;
// }

// export function trancheEffective(c: CandidatureGroupe): Tranche | null {
//   const t = c.tranche_attribuee ?? c.tranche;
//   return estTranche(t) ? t : null;
// }

// export function joursDuParcours(parcours: string): { id: string; label: string }[] {
//   return estParcoursAnnuel(parcours) ? JOURS_PARCOURS[parcours as ParcoursAnnuel] : [];
// }

// export function libelleGroupe(parcours: string, jour: string, tranche: string): string {
//   const j = joursDuParcours(parcours).find((x) => x.id === jour)?.label ?? jour;
//   const t = TRANCHES.find((x) => x.id === tranche);
//   return `${j} ${t ? `${t.horaire} · ${t.label}` : tranche}`;
// }

// /** Le jour et la tranche demandés sont-ils valides pour ce parcours ? */
// export function groupeValide(parcours: string, jour: string, tranche: string): boolean {
//   return joursDuParcours(parcours).some((j) => j.id === jour) && estTranche(tranche);
// }

// lib/groupes.ts
// Groupes des élèves.
// Depuis le 03/12/2026 (catalogue, étape 2) : un élève est relié à un vrai groupe
// (candidatures.groupe_id → catalogue_groupes), créé dans Direction → Parcours & groupes.
// Le jour coché et la tranche demandée par la famille ne servent plus qu'à
// PROPOSER un groupe (groupesProposes). Les anciennes fonctions de la grille
// (jourEffectif, libelleGroupe…) restent pour le formulaire actuel.

import { JOURS_PARCOURS, TRANCHES, estParcoursAnnuel, estTranche, type ParcoursAnnuel, type Tranche } from "@/lib/grille";
import { ageDansGroupe, JOURS_ID, type GroupeCatalogue } from "@/lib/catalogue";

/** Statuts des élèves qui apparaissent dans l'écran Groupes */
export const STATUTS_GROUPES = ["validee", "place_reservee", "groupe_confirme", "inscrit"] as const;

export const LIBELLE_STATUT: Record<string, string> = {
  dossier_incomplet: "Dossier incomplet",
  en_attente: "En attente",
  info_complementaire: "Info demandée",
  validee: "Acceptée · acompte attendu",
  liste_attente: "Liste d'attente",
  place_proposee: "Place proposée",
  place_reservee: "Acompte payé",
  groupe_confirme: "Groupe confirmé",
  inscrit: "Inscrit·e",
  refusee: "Refusée",
  annulee: "Annulée",
  expiree: "Expirée",
  sans_reponse: "Sans réponse",
};

export interface CandidatureGroupe {
  jour_attribue?: string | null;
  tranche_attribuee?: string | null;
  jours_possibles?: string[] | null;
  tranche?: string | null;
  parcours: string;
}

export function jourEffectif(c: CandidatureGroupe): string | null {
  if (c.jour_attribue) return c.jour_attribue;
  const jours = c.jours_possibles ?? [];
  return jours.length === 1 ? jours[0] : null;
}

export function trancheEffective(c: CandidatureGroupe): Tranche | null {
  const t = c.tranche_attribuee ?? c.tranche;
  return estTranche(t) ? t : null;
}

export function joursDuParcours(parcours: string): { id: string; label: string }[] {
  return estParcoursAnnuel(parcours) ? JOURS_PARCOURS[parcours as ParcoursAnnuel] : [];
}

export function libelleGroupe(parcours: string, jour: string, tranche: string): string {
  const j = joursDuParcours(parcours).find((x) => x.id === jour)?.label ?? jour;
  const t = TRANCHES.find((x) => x.id === tranche);
  return `${j} ${t ? `${t.horaire} · ${t.label}` : tranche}`;
}

/** Le jour et la tranche demandés sont-ils valides pour ce parcours ? */
export function groupeValide(parcours: string, jour: string, tranche: string): boolean {
  return joursDuParcours(parcours).some((j) => j.id === jour) && estTranche(tranche);
}

/**
 * Groupes à proposer pour une candidature, parmi les groupes de son parcours :
 * un des jours qu'elle a cochés (ou le jour attribué), et sa tranche d'âge
 * (ou, si le groupe n'a pas de tranche, son âge dans les bornes du groupe).
 */
export function groupesProposes(
  c: CandidatureGroupe & { age?: number | null },
  groupesDuParcours: GroupeCatalogue[],
): GroupeCatalogue[] {
  const jours = c.jour_attribue ? [c.jour_attribue] : (c.jours_possibles ?? []);
  const tranche = trancheEffective(c);
  return groupesDuParcours.filter((g) =>
    !g.archive
    && (jours.length === 0 || jours.includes(JOURS_ID[g.jour - 1]))
    && (tranche && g.tranche ? g.tranche === tranche : ageDansGroupe(c.age ?? null, g)));
}