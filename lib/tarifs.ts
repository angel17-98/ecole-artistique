// // lib/tarifs.ts
// // Prix des parcours et calcul de l'acompte (02/12/2026).
// // Un seul endroit pour les prix : la carte du compte élève, le mail
// // d'acceptation et le paiement Mollie lisent tous ce fichier.
// //
// // Règle de calcul (décision d'Angélie, 02/12) :
// //   prix de l'année (+ Pack Studio & Artistes s'il est choisi)
// //   − les remises de la table `remises` (% calculés sur le prix de départ, puis montants en €)
// //   = total à payer pour l'année
// //   acompte = 10 % de ce total, déduit du total.
// //
// // ⚠️ Le cumul des remises n'est pas encore tranché (journal du 18/11 : non
// // cumulable ou plafonné ?). Pour l'instant, elles s'additionnent toutes.

// export const PRIX_PARCOURS: Record<string, number> = {
//   "full-artist": 1650,
//   "comedie-musicale": 1450,
//   "stage-dancer": 450,
// };

// export const PRIX_PACK_STUDIO_ARTISTES = 200;
// /** Valeur par défaut : la valeur réelle se règle dans Direction → Réglages */
// export const ACOMPTE_POURCENTAGE = 10;

// export interface Remise {
//   type: string;                       // "menage" | "geste_commercial" | "autre"
//   mode: "pourcentage" | "montant";
//   valeur: number;
//   motif?: string | null;
// }

// export interface LignePrix {
//   libelle: string;
//   montant: number;                    // négatif pour une remise
// }

// export interface RecapPrix {
//   lignes: LignePrix[];
//   total: number;
//   acompte: number;
//   solde: number;
// }

// const LIBELLE_REMISE: Record<string, string> = {
//   menage: "Réduction membres du ménage",
//   geste_commercial: "Geste commercial",
//   autre: "Remise",
// };

// const arrondi = (n: number) => Math.round(n * 100) / 100;

// /** acomptePct : réglage « Acompte » (Direction → Réglages), 10 % par défaut */
// export function calculerPrix(parcours: string, pack: boolean, remises: Remise[], acomptePct: number = ACOMPTE_POURCENTAGE): RecapPrix | null {
//   const base = PRIX_PARCOURS[parcours];
//   if (!base) return null;

//   const lignes: LignePrix[] = [{ libelle: "Prix de l'année", montant: base }];
//   let depart = base;
//   if (pack && parcours === "comedie-musicale") {
//     lignes.push({ libelle: "Pack Studio & Artistes", montant: PRIX_PACK_STUDIO_ARTISTES });
//     depart += PRIX_PACK_STUDIO_ARTISTES;
//   }

//   let total = depart;
//   const ordonnees = [...remises.filter((r) => r.mode === "pourcentage"), ...remises.filter((r) => r.mode !== "pourcentage")];
//   for (const r of ordonnees) {
//     const v = Number(r.valeur);
//     if (!Number.isFinite(v) || v <= 0) continue;
//     const montant = r.mode === "pourcentage" ? arrondi((depart * v) / 100) : arrondi(v);
//     const libelle = `${LIBELLE_REMISE[r.type] ?? "Remise"}${r.mode === "pourcentage" ? ` (−${v} %)` : ""}`;
//     lignes.push({ libelle, montant: -montant });
//     total -= montant;
//   }

//   total = Math.max(0, arrondi(total));
//   const acompte = arrondi((total * acomptePct) / 100);
//   return { lignes, total, acompte, solde: arrondi(total - acompte) };
// }

// /** Solde réel : total de l'année moins l'acompte vraiment payé (s'il l'est) */
// export function soldeApresAcompte(recap: RecapPrix, acomptePaye: number | string | null | undefined): number {
//   const paye = acomptePaye != null ? Number(acomptePaye) : recap.acompte;
//   return Math.max(0, arrondi(recap.total - paye));
// }

// // ─── SOLDE : EN UNE FOIS OU EN 4 FOIS (03/12/2026) ───────────────────────────
// // Décisions d'Angélie :
// //   • en une fois : 10 % de réduction sur le solde (paramètre reduction_paiement_unique)
// //   • en 4 fois : une échéance par période de cours (périodes 1 à 4 du calendrier ;
// //     la 5e est la finalisation des projets, non facturée), à payer au plus tard
// //     15 jours avant le début de la période. Sans paiement, pas d'accès au cours.
// //   • une échéance dont la date est déjà passée au moment du choix est à payer
// //     dans les 7 jours.

// export const JOURS_AVANT_PERIODE = 15;
// export const DELAI_MINIMUM_JOURS = 7;

// export interface LigneEcheancier {
//   type: "unique" | "echeance";
//   numero: number;
//   libelle: string;
//   montant: number;
//   echeance: string;               // "AAAA-MM-JJ"
// }

// export interface Formules {
//   unique: LigneEcheancier;
//   quatre: LigneEcheancier[];
//   reductionUnique: number;        // en %
//   economie: number;               // € économisés en payant en une fois
// }

// const decaler = (iso: string, jours: number) => {
//   const d = new Date(`${iso}T00:00:00Z`);
//   d.setUTCDate(d.getUTCDate() + jours);
//   return d.toISOString().slice(0, 10);
// };

// /**
//  * @param solde          reste à payer après l'acompte
//  * @param debutsPeriodes premier jour de cours des périodes 1 à 4 ("AAAA-MM-JJ")
//  * @param aujourdhui     "AAAA-MM-JJ"
//  */
// export function calculerFormules(solde: number, debutsPeriodes: string[], reductionUnique: number, aujourdhui: string): Formules | null {
//   if (debutsPeriodes.length < 4 || solde <= 0) return null;
//   const auPlusTot = decaler(aujourdhui, DELAI_MINIMUM_JOURS);
//   const dateLimite = (debutPeriode: string) => {
//     const d = decaler(debutPeriode, -JOURS_AVANT_PERIODE);
//     return d < auPlusTot ? auPlusTot : d;
//   };

//   const montantUnique = arrondi(solde * (1 - reductionUnique / 100));
//   const unique: LigneEcheancier = {
//     type: "unique", numero: 1,
//     libelle: `Solde de l'année en une fois (−${reductionUnique} %)`,
//     montant: montantUnique,
//     echeance: dateLimite(debutsPeriodes[0]),
//   };

//   // 4 montants égaux, la dernière échéance absorbe l'arrondi
//   const part = Math.floor((solde / 4) * 100) / 100;
//   const quatre: LigneEcheancier[] = [0, 1, 2, 3].map((i) => ({
//     type: "echeance", numero: i + 1,
//     libelle: `Échéance ${i + 1}/4 · période ${i + 1}`,
//     montant: i < 3 ? part : arrondi(solde - part * 3),
//     echeance: dateLimite(debutsPeriodes[i]),
//   }));

//   return { unique, quatre, reductionUnique, economie: arrondi(solde - montantUnique) };
// }

// export function euros(n: number): string {
//   return n.toLocaleString("fr-BE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 === 0 ? 0 : 2 });
// }

// lib/tarifs.ts
// Prix des parcours et calcul de l'acompte (02/12/2026).
// Un seul endroit pour les prix : la carte du compte élève, le mail
// d'acceptation et le paiement Mollie lisent tous ce fichier.
//
// Règle de calcul (décision d'Angélie, 02/12) :
//   prix de l'année (+ options choisies, ex. Pack Studio & Artistes)
//   − les remises de la table `remises` (% calculés sur le prix de départ, puis montants en €)
//   = total à payer pour l'année
//   acompte = 10 % de ce total, déduit du total.
//
// ⚠️ Le cumul des remises n'est pas encore tranché (journal du 18/11 : non
// cumulable ou plafonné ?). Pour l'instant, elles s'additionnent toutes.

// 03/12/2026 : les prix ne sont plus écrits ici. Ils viennent de la fiche du
// parcours (Direction → Parcours & groupes, table catalogue_parcours).
import type { OptionParcours } from "@/lib/catalogue";

/** Ce dont le calcul a besoin d'un parcours du catalogue */
export interface PrixParcours { prix: number; options: OptionParcours[] }

/**
 * Options payantes choisies par une candidature : la colonne options si elle est
 * remplie, sinon l'ancienne case « Pack Studio & Artistes » (option « pack »,
 * ou la première option du parcours).
 */
export function optionsChoisies(c: { options?: string[] | null; pack_studio_artistes?: boolean | null }, p: PrixParcours | null): string[] {
  if (Array.isArray(c.options)) return c.options;
  if (!c.pack_studio_artistes || !p?.options.length) return [];
  return [(p.options.find((o) => o.cle === "pack") ?? p.options[0]).cle];
}

/** Valeur par défaut : la valeur réelle se règle dans Direction → Réglages */
export const ACOMPTE_POURCENTAGE = 10;

export interface Remise {
  type: string;                       // "menage" | "geste_commercial" | "autre"
  mode: "pourcentage" | "montant";
  valeur: number;
  motif?: string | null;
}

export interface LignePrix {
  libelle: string;
  montant: number;                    // négatif pour une remise
}

export interface RecapPrix {
  lignes: LignePrix[];
  total: number;
  acompte: number;
  solde: number;
}

const LIBELLE_REMISE: Record<string, string> = {
  menage: "Réduction membres du ménage",
  geste_commercial: "Geste commercial",
  autre: "Remise",
};

const arrondi = (n: number) => Math.round(n * 100) / 100;

/** acomptePct : réglage « Acompte » (Direction → Réglages), 10 % par défaut */
export function calculerPrix(parcours: PrixParcours | null, options: string[], remises: Remise[], acomptePct: number = ACOMPTE_POURCENTAGE): RecapPrix | null {
  if (!parcours) return null;
  const base = Number(parcours.prix);
  if (!Number.isFinite(base)) return null;

  const lignes: LignePrix[] = [{ libelle: "Prix de l'année", montant: base }];
  let depart = base;
  for (const o of parcours.options.filter((x) => options.includes(x.cle))) {
    lignes.push({ libelle: o.libelle, montant: o.prix });
    depart += o.prix;
  }

  let total = depart;
  const ordonnees = [...remises.filter((r) => r.mode === "pourcentage"), ...remises.filter((r) => r.mode !== "pourcentage")];
  for (const r of ordonnees) {
    const v = Number(r.valeur);
    if (!Number.isFinite(v) || v <= 0) continue;
    const montant = r.mode === "pourcentage" ? arrondi((depart * v) / 100) : arrondi(v);
    const libelle = `${LIBELLE_REMISE[r.type] ?? "Remise"}${r.mode === "pourcentage" ? ` (−${v} %)` : ""}`;
    lignes.push({ libelle, montant: -montant });
    total -= montant;
  }

  total = Math.max(0, arrondi(total));
  const acompte = arrondi((total * acomptePct) / 100);
  return { lignes, total, acompte, solde: arrondi(total - acompte) };
}

/** Solde réel : total de l'année moins l'acompte vraiment payé (s'il l'est) */
export function soldeApresAcompte(recap: RecapPrix, acomptePaye: number | string | null | undefined): number {
  const paye = acomptePaye != null ? Number(acomptePaye) : recap.acompte;
  return Math.max(0, arrondi(recap.total - paye));
}

// ─── SOLDE : EN UNE FOIS OU EN 4 FOIS (03/12/2026) ───────────────────────────
// Décisions d'Angélie :
//   • en une fois : 10 % de réduction sur le solde (paramètre reduction_paiement_unique)
//   • en 4 fois : une échéance par période de cours (périodes 1 à 4 du calendrier ;
//     la 5e est la finalisation des projets, non facturée), à payer au plus tard
//     15 jours avant le début de la période. Sans paiement, pas d'accès au cours.
//   • une échéance dont la date est déjà passée au moment du choix est à payer
//     dans les 7 jours.

export const JOURS_AVANT_PERIODE = 15;
export const DELAI_MINIMUM_JOURS = 7;

export interface LigneEcheancier {
  type: "unique" | "echeance";
  numero: number;
  libelle: string;
  montant: number;
  echeance: string;               // "AAAA-MM-JJ"
}

export interface Formules {
  unique: LigneEcheancier;
  quatre: LigneEcheancier[];
  reductionUnique: number;        // en %
  economie: number;               // € économisés en payant en une fois
}

const decaler = (iso: string, jours: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
};

/**
 * @param solde          reste à payer après l'acompte
 * @param debutsPeriodes premier jour de cours des périodes 1 à 4 ("AAAA-MM-JJ")
 * @param aujourdhui     "AAAA-MM-JJ"
 */
export function calculerFormules(solde: number, debutsPeriodes: string[], reductionUnique: number, aujourdhui: string): Formules | null {
  if (debutsPeriodes.length < 4 || solde <= 0) return null;
  const auPlusTot = decaler(aujourdhui, DELAI_MINIMUM_JOURS);
  const dateLimite = (debutPeriode: string) => {
    const d = decaler(debutPeriode, -JOURS_AVANT_PERIODE);
    return d < auPlusTot ? auPlusTot : d;
  };

  const montantUnique = arrondi(solde * (1 - reductionUnique / 100));
  const unique: LigneEcheancier = {
    type: "unique", numero: 1,
    libelle: `Solde de l'année en une fois (−${reductionUnique} %)`,
    montant: montantUnique,
    echeance: dateLimite(debutsPeriodes[0]),
  };

  // 4 montants égaux, la dernière échéance absorbe l'arrondi
  const part = Math.floor((solde / 4) * 100) / 100;
  const quatre: LigneEcheancier[] = [0, 1, 2, 3].map((i) => ({
    type: "echeance", numero: i + 1,
    libelle: `Échéance ${i + 1}/4 · période ${i + 1}`,
    montant: i < 3 ? part : arrondi(solde - part * 3),
    echeance: dateLimite(debutsPeriodes[i]),
  }));

  return { unique, quatre, reductionUnique, economie: arrondi(solde - montantUnique) };
}

export function euros(n: number): string {
  return n.toLocaleString("fr-BE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 === 0 ? 0 : 2 });
}