// lib/tarifs.ts
// Prix des parcours et calcul de l'acompte (02/12/2026).
// Un seul endroit pour les prix : la carte du compte élève, le mail
// d'acceptation et le paiement Mollie lisent tous ce fichier.
//
// Règle de calcul (décision d'Angélie, 02/12) :
//   prix de l'année (+ Pack Studio & Artistes s'il est choisi)
//   − les remises de la table `remises` (% calculés sur le prix de départ, puis montants en €)
//   = total à payer pour l'année
//   acompte = 10 % de ce total, déduit du total.
//
// ⚠️ Le cumul des remises n'est pas encore tranché (journal du 18/11 : non
// cumulable ou plafonné ?). Pour l'instant, elles s'additionnent toutes.

export const PRIX_PARCOURS: Record<string, number> = {
  "full-artist": 1650,
  "comedie-musicale": 1450,
  "stage-dancer": 450,
};

export const PRIX_PACK_STUDIO_ARTISTES = 200;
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

export function calculerPrix(parcours: string, pack: boolean, remises: Remise[]): RecapPrix | null {
  const base = PRIX_PARCOURS[parcours];
  if (!base) return null;

  const lignes: LignePrix[] = [{ libelle: "Prix de l'année", montant: base }];
  let depart = base;
  if (pack && parcours === "comedie-musicale") {
    lignes.push({ libelle: "Pack Studio & Artistes", montant: PRIX_PACK_STUDIO_ARTISTES });
    depart += PRIX_PACK_STUDIO_ARTISTES;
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
  const acompte = arrondi((total * ACOMPTE_POURCENTAGE) / 100);
  return { lignes, total, acompte, solde: arrondi(total - acompte) };
}

export function euros(n: number): string {
  return n.toLocaleString("fr-BE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 === 0 ? 0 : 2 });
}