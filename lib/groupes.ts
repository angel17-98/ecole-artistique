// lib/groupes.ts
// Groupes issus de la grille (03/12/2026, décision d'Angélie).
// Un groupe = parcours + jour + tranche d'âge. Il n'existe pas en base : il est
// déduit de la candidature.
//   jour    = jour_attribue par la direction, sinon le seul jour coché par la famille
//   tranche = tranche_attribuee par la direction, sinon la tranche demandée
// Un élève qui a coché deux jours reste « jour à choisir » tant que la
// direction n'a pas tranché.

import { JOURS_PARCOURS, TRANCHES, estParcoursAnnuel, estTranche, type ParcoursAnnuel, type Tranche } from "@/lib/grille";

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