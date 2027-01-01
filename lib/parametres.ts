// lib/parametres.ts
// Réglages de l'école modifiables par la direction (03/12/2026), stockés dans
// la table `parametres` (cle / valeur). Chaque réglage a une valeur par défaut,
// utilisée tant qu'il n'est pas enregistré en base.
// Côté serveur uniquement pour la lecture (lireParametres).

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";

export interface DefinitionParametre {
  cle: string;
  label: string;
  aide: string;
  unite: "%" | "élèves" | "jours";
  min: number;
  max: number;
  defaut: number;
}

export const PARAMETRES: DefinitionParametre[] = [
  {
    cle: "places_par_groupe", label: "Capacité d'un groupe", unite: "élèves", min: 1, max: 40, defaut: 15,
    aide: "Nombre d'élèves maximum par groupe dans l'écran Groupes.",
  },
  {
    cle: "acompte_pourcentage", label: "Acompte", unite: "%", min: 0, max: 50, defaut: 10,
    aide: "Pourcentage du prix de l'année (après remises) payé à l'acceptation. Ne change pas les acomptes déjà payés.",
  },
  {
    cle: "reduction_paiement_unique", label: "Réduction si le solde est payé en une fois", unite: "%", min: 0, max: 50, defaut: 10,
    aide: "Appliquée sur le solde (après l'acompte). Ne change pas les échéanciers déjà choisis par les familles.",
  },
  {
    cle: "reduction_menage_pourcentage", label: "Réduction membres du ménage", unite: "%", min: 0, max: 50, defaut: 10,
    aide: "Appliquée quand tu valides un justificatif de composition de ménage dans une fiche candidature. Parcours seulement.",
  },
  {
    cle: "reduction_premium_cours", label: "Réduction Premium sur les cours et ateliers", unite: "%", min: 0, max: 50, defaut: 15,
    aide: "Pour les élèves inscrits dans un parcours, sur les cours à l'année, modules, stages et workshops. 0 = pas de réduction.",
  },
];

export const PARAMETRE_PAR_CLE = Object.fromEntries(PARAMETRES.map((p) => [p.cle, p])) as Record<string, DefinitionParametre>;

/** Valeurs actuelles (valeur par défaut si absente ou invalide) */
export async function lireParametres(): Promise<Record<string, number>> {
  const { data } = await supabaseAdmin.from("parametres").select("cle, valeur").in("cle", PARAMETRES.map((p) => p.cle));
  const enBase = Object.fromEntries(((data ?? []) as any[]).map((r) => [r.cle, Number(r.valeur)]));
  return Object.fromEntries(PARAMETRES.map((p) => {
    const v = enBase[p.cle];
    return [p.cle, Number.isFinite(v) && v >= p.min && v <= p.max ? v : p.defaut];
  }));
}

export async function lireParametre(cle: string): Promise<number> {
  return (await lireParametres())[cle] ?? PARAMETRE_PAR_CLE[cle]?.defaut ?? 0;
}