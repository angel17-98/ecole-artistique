// lib/statuts.ts
// Statuts d'une candidature côté direction (30/12/2026) : libellé, couleurs et
// filtres, communs à la liste et à la fiche.

import { LIBELLE_STATUT } from "@/lib/groupes";

const VERT = { fond: "rgba(22,92,71,0.10)", couleur: "rgb(22,92,71)" };
const OR = { fond: "rgba(185,151,83,0.16)", couleur: "rgb(133,98,34)" };
const BLEU = { fond: "rgba(52,88,130,0.10)", couleur: "rgb(52,88,130)" };
const VIOLET = { fond: "rgba(132,104,168,0.14)", couleur: "rgb(105,76,145)" };
const ROUGE = { fond: "rgba(200,40,40,0.08)", couleur: "rgb(190,38,38)" };
const GRIS = { fond: "rgba(0,0,0,0.05)", couleur: "rgba(0,0,0,0.55)" };

const COULEURS: Record<string, { fond: string; couleur: string }> = {
  dossier_incomplet: GRIS,
  en_attente: OR,
  info_complementaire: VIOLET,
  validee: VERT,
  liste_attente: BLEU,
  place_proposee: OR,
  place_reservee: VERT,
  groupe_confirme: VERT,
  inscrit: { fond: "rgb(22,92,71)", couleur: "white" },
  refusee: ROUGE,
};

export function styleStatut(statut: string) {
  return { label: LIBELLE_STATUT[statut] ?? statut, ...(COULEURS[statut] ?? GRIS) };
}

export const FILTRES_STATUT: { id: string; label: string; statuts: string[] | null }[] = [
  { id: "a_traiter", label: "À traiter", statuts: ["en_attente", "info_complementaire"] },
  { id: "incomplets", label: "Dossiers incomplets", statuts: ["dossier_incomplet"] },
  { id: "acceptees", label: "Acceptées", statuts: ["validee", "place_proposee", "place_reservee", "groupe_confirme"] },
  { id: "inscrits", label: "Inscrit·es", statuts: ["inscrit"] },
  { id: "attente", label: "Liste d'attente", statuts: ["liste_attente"] },
  { id: "closes", label: "Refusées et closes", statuts: ["refusee", "annulee", "expiree", "sans_reponse"] },
  { id: "tous", label: "Toutes", statuts: null },
];