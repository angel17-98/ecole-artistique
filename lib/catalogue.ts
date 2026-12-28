// // lib/catalogue.ts
// // Catalogue des parcours et groupes (03/12/2026) : types et libellés communs
// // au navigateur et au serveur. Les données vivent dans catalogue_parcours et
// // catalogue_groupes, gérées dans Direction → Parcours & groupes.

// export type TypeParcours = "annuel_candidature" | "annuel_direct" | "stage" | "atelier";
// export type EtatInscriptions = "fermees" | "bientot" | "ouvertes";

// export interface OptionParcours { cle: string; libelle: string; prix: number }

// export interface ParcoursCatalogue {
//   id: string;
//   slug: string;
//   nom: string;
//   abreviation: string;
//   type: TypeParcours;
//   accroche: string | null;
//   description: string | null;
//   prix: number;
//   options: OptionParcours[];
//   acompte: boolean;
//   age_min: number | null;
//   age_max: number | null;
//   age_sur_niveau: boolean;
//   evaluations: string[];
//   video_requise: boolean;
//   video_consigne: string | null;
//   visible_site: boolean;
//   inscriptions: EtatInscriptions;
//   inscriptions_debut: string | null;
//   inscriptions_fin: string | null;
//   couleur: string;
//   ordre: number;
//   archive: boolean;
// }

// export interface GroupeCatalogue {
//   id: string;
//   parcours_id: string;
//   nom: string | null;
//   jour: number;           // 1 = lundi
//   heure_debut: string;    // "HH:MM"
//   heure_fin: string;
//   age_min: number | null;
//   age_max: number | null;
//   tranche: string | null;
//   capacite: number | null;
//   ouvert: boolean;
//   archive: boolean;
//   ordre: number;
// }

// export const TYPES_PARCOURS: Record<TypeParcours, { label: string; aide: string }> = {
//   annuel_candidature: { label: "Annuel sur candidature", aide: "Dossier complet, puis acceptation par la direction" },
//   annuel_direct:      { label: "Annuel, inscription directe", aide: "Pas de sélection : la place est prise à l'inscription" },
//   stage:              { label: "Stage", aide: "Quelques jours, dates fixes" },
//   atelier:            { label: "Atelier", aide: "Format court ou ponctuel" },
// };

// export const ETATS_INSCRIPTIONS: Record<EtatInscriptions, { label: string; couleur: string; fond: string }> = {
//   fermees:  { label: "Fermées",  couleur: "rgba(0,0,0,0.5)", fond: "rgba(0,0,0,0.05)" },
//   bientot:  { label: "Bientôt",  couleur: "rgb(140,105,40)", fond: "rgba(185,151,83,0.14)" },
//   ouvertes: { label: "Ouvertes", couleur: "rgb(22,92,71)",   fond: "rgb(239,244,239)" },
// };

// /** Les auto-évaluations possibles du dossier (colonnes eval_* de candidatures) */
// export const EVALUATIONS: { cle: string; label: string }[] = [
//   { cle: "eval_chant", label: "Chant" },
//   { cle: "eval_danse", label: "Danse" },
//   { cle: "eval_theatre", label: "Théâtre & impro" },
//   { cle: "eval_ecriture", label: "Écriture & composition" },
//   { cle: "eval_scenique", label: "Expression scénique" },
//   { cle: "eval_studio", label: "Studio d'enregistrement" },
// ];

// export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// export const hh = (h: string) => h.slice(0, 5);
// export const heureTexte = (h: string) => { const [a, b] = h.split(":"); return b === "00" ? `${Number(a)}h` : `${Number(a)}h${b}`; };

// export function agesTexte(min: number | null, max: number | null, surNiveau = false): string {
//   const base = min !== null && max !== null ? `${min} à ${max} ans`
//     : min !== null ? `${min} ans et plus`
//     : max !== null ? `jusqu'à ${max} ans`
//     : "Tous âges";
//   return surNiveau && min !== null ? `${base} (plus jeune sur niveau)` : base;
// }

// /** « Mardi · 12 à 15 ans » ou le nom donné au groupe */
// export function nomGroupe(g: Pick<GroupeCatalogue, "nom" | "jour" | "age_min" | "age_max">): string {
//   return g.nom?.trim() || `${JOURS[g.jour - 1]} · ${agesTexte(g.age_min, g.age_max)}`;
// }

// export const horaireGroupe = (g: Pick<GroupeCatalogue, "heure_debut" | "heure_fin">) => `${heureTexte(g.heure_debut)} – ${heureTexte(g.heure_fin)}`;

// export const euros = (n: number) => n.toLocaleString("fr-BE", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";

// /** Identifiant technique à partir d'un nom : « Stage Dancer » → « stage-dancer » */
// export function slugDe(nom: string): string {
//   return nom.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
// }

// lib/catalogue.ts
// Catalogue des parcours et groupes (03/12/2026) : types et libellés communs
// au navigateur et au serveur. Les données vivent dans catalogue_parcours et
// catalogue_groupes, gérées dans Direction → Parcours & groupes.

export type TypeParcours = "annuel_candidature" | "annuel_direct" | "stage" | "atelier";
export type EtatInscriptions = "fermees" | "bientot" | "ouvertes";

export interface OptionParcours { cle: string; libelle: string; prix: number }

export interface ParcoursCatalogue {
  id: string;
  slug: string;
  nom: string;
  abreviation: string;
  type: TypeParcours;
  accroche: string | null;
  description: string | null;
  prix: number;
  options: OptionParcours[];
  acompte: boolean;
  age_min: number | null;
  age_max: number | null;
  age_sur_niveau: boolean;
  evaluations: string[];
  video_requise: boolean;
  video_consigne: string | null;
  visible_site: boolean;
  inscriptions: EtatInscriptions;
  inscriptions_debut: string | null;
  inscriptions_fin: string | null;
  couleur: string;
  ordre: number;
  archive: boolean;
}

export interface GroupeCatalogue {
  id: string;
  parcours_id: string;
  nom: string | null;
  jour: number;           // 1 = lundi
  heure_debut: string;    // "HH:MM"
  heure_fin: string;
  age_min: number | null;
  age_max: number | null;
  tranche: string | null;
  capacite: number | null;
  ouvert: boolean;
  archive: boolean;
  ordre: number;
}

export const TYPES_PARCOURS: Record<TypeParcours, { label: string; aide: string }> = {
  annuel_candidature: { label: "Annuel sur candidature", aide: "Dossier complet, puis acceptation par la direction" },
  annuel_direct:      { label: "Annuel, inscription directe", aide: "Pas de sélection : la place est prise à l'inscription" },
  stage:              { label: "Stage", aide: "Quelques jours, dates fixes" },
  atelier:            { label: "Atelier", aide: "Format court ou ponctuel" },
};

export const ETATS_INSCRIPTIONS: Record<EtatInscriptions, { label: string; couleur: string; fond: string }> = {
  fermees:  { label: "Fermées",  couleur: "rgba(0,0,0,0.5)", fond: "rgba(0,0,0,0.05)" },
  bientot:  { label: "Bientôt",  couleur: "rgb(140,105,40)", fond: "rgba(185,151,83,0.14)" },
  ouvertes: { label: "Ouvertes", couleur: "rgb(22,92,71)",   fond: "rgb(239,244,239)" },
};

/** Les auto-évaluations possibles du dossier (colonnes eval_* de candidatures) */
export const EVALUATIONS: { cle: string; label: string }[] = [
  { cle: "eval_chant", label: "Chant" },
  { cle: "eval_danse", label: "Danse" },
  { cle: "eval_theatre", label: "Théâtre & impro" },
  { cle: "eval_ecriture", label: "Écriture & composition" },
  { cle: "eval_scenique", label: "Expression scénique" },
  { cle: "eval_studio", label: "Studio d'enregistrement" },
];

export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export const hh = (h: string) => h.slice(0, 5);
export const heureTexte = (h: string) => { const [a, b] = h.split(":"); return b === "00" ? `${Number(a)}h` : `${Number(a)}h${b}`; };

export function agesTexte(min: number | null, max: number | null, surNiveau = false): string {
  const base = min !== null && max !== null ? `${min} à ${max} ans`
    : min !== null ? `${min} ans et plus`
    : max !== null ? `jusqu'à ${max} ans`
    : "Tous âges";
  return surNiveau && min !== null ? `${base} (plus jeune sur niveau)` : base;
}

/** « Mardi · 12 à 15 ans » ou le nom donné au groupe */
export function nomGroupe(g: Pick<GroupeCatalogue, "nom" | "jour" | "age_min" | "age_max">): string {
  return g.nom?.trim() || `${JOURS[g.jour - 1]} · ${agesTexte(g.age_min, g.age_max)}`;
}

export const horaireGroupe = (g: Pick<GroupeCatalogue, "heure_debut" | "heure_fin">) => `${heureTexte(g.heure_debut)} – ${heureTexte(g.heure_fin)}`;

export const euros = (n: number) => n.toLocaleString("fr-BE", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";

/** Identifiant technique à partir d'un nom : « Stage Dancer » → « stage-dancer » */
export function slugDe(nom: string): string {
  return nom.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

/** Jours en minuscules, comme dans candidatures.jours_possibles (index 0 = lundi) */
export const JOURS_ID = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

/** « FA · Mardi 17h – 19h · 12 à 15 ans » (ou le nom donné au groupe) */
export function libelleGroupeComplet(g: GroupeCatalogue, p?: Pick<ParcoursCatalogue, "abreviation" | "nom"> | null): string {
  const quoi = g.nom?.trim() || agesTexte(g.age_min, g.age_max);
  return `${p ? `${p.abreviation || p.nom} · ` : ""}${JOURS[g.jour - 1]} ${horaireGroupe(g)} · ${quoi}`;
}

/** L'âge entre-t-il dans les bornes (bornes vides = pas de limite) ? */
export const ageDansGroupe = (age: number | null, g: Pick<GroupeCatalogue, "age_min" | "age_max">) =>
  age === null || ((g.age_min === null || age >= g.age_min) && (g.age_max === null || age <= g.age_max));