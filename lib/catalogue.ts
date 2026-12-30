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
  /** Les critères de « evaluations », avec leur nom et leurs niveaux */
  criteres: Critere[];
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

/**
 * Un critère d'auto-évaluation du dossier (30/12/2026) : un nom et 5 niveaux, du
 * débutant à l'expérimenté. Les critères vivent dans catalogue_evaluations et se
 * gèrent dans la fiche d'un parcours ; ils sont communs à tous les parcours.
 */
export interface Critere {
  cle: string;
  label: string;
  niveaux: string[];
  archive?: boolean;
}

/** Les six critères de départ (colonnes eval_* de candidatures) */
export const CRITERES_BASE: Critere[] = [
  { cle: "eval_chant",    label: "Chant",                   niveaux: ["Dans ma douche", "J'apprends seul·e", "Cours depuis peu", "Scène associative", "Concerts & projets"] },
  { cle: "eval_danse",    label: "Danse",                   niveaux: ["Jamais pratiqué", "J'explore", "Cours réguliers", "Spectacles", "Formations pro"] },
  { cle: "eval_theatre",  label: "Théâtre & Impro",         niveaux: ["Jamais monté", "Timide sur scène", "Impro & ateliers", "Pièces & rôles", "Formations & planches"] },
  { cle: "eval_ecriture", label: "Écriture & Composition",  niveaux: ["Je n'écris pas", "Quelques textes", "Compositions perso", "Projets aboutis", "Publications & scènes"] },
  { cle: "eval_scenique", label: "Expression scénique",     niveaux: ["Inconnu pour moi", "Je découvre", "Je travaille ça", "À l'aise sur scène", "Présence affirmée"] },
  { cle: "eval_studio",   label: "Studio d'enregistrement", niveaux: ["Jamais enregistré", "Enregistrements maison", "Sessions studio", "Productions perso", "Projets professionnels"] },
];

/** Proposés pour un nouveau critère, à adapter */
export const NIVEAUX_PAR_DEFAUT = ["Jamais pratiqué", "Je découvre", "Je pratique un peu", "Pratique régulière", "Très à l'aise"];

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

// ─── INSCRIPTIONS (30/12/2026, catalogue étape 3) ────────────────────────────

/** Date du jour en Belgique, « AAAA-MM-JJ » (le serveur, lui, est à l'heure UTC) */
export const jourBelge = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });

/**
 * État réel des inscriptions d'un parcours, dates comprises :
 *   « Ouvertes » avec une date d'ouverture à venir → bientôt (ouvre tout seul le jour venu)
 *   « Ouvertes » avec une date de clôture passée   → fermées
 *   « Bientôt » et « Fermées » restent tels quels.
 */
export function etatInscriptions(
  p: Pick<ParcoursCatalogue, "inscriptions" | "inscriptions_debut" | "inscriptions_fin" | "archive">,
  jour: string = jourBelge(),
): EtatInscriptions {
  if (p.archive) return "fermees";
  if (p.inscriptions !== "ouvertes") return p.inscriptions;
  if (p.inscriptions_fin && jour > p.inscriptions_fin) return "fermees";
  if (p.inscriptions_debut && jour < p.inscriptions_debut) return "bientot";
  return "ouvertes";
}

/** Peut-on envoyer une demande avec dossier pour ce parcours, aujourd'hui ? */
export const accepteCandidatures = (p: ParcoursCatalogue, jour?: string) =>
  p.type === "annuel_candidature" && p.visible_site && etatInscriptions(p, jour) === "ouvertes";