// lib/cours-public.ts
// Ce qu'on dit d'un cours ou d'un atelier en une ligne (01/01/2027) : âges et
// horaires. Utilisé par la liste des cours et par l'accueil, côté navigateur aussi.

import { agesTexte, datesTexte, estPonctuel, horaireGroupe, JOURS } from "@/lib/catalogue";
import type { ParcoursPublic } from "@/lib/parcours-public";

/** Les âges de la fiche, sinon ceux de ses groupes */
export function agesCours(c: Pick<ParcoursPublic, "age_min" | "age_max" | "groupes">): { min: number | null; max: number | null; texte: string } {
  let min = c.age_min, max = c.age_max;
  if (min === null && max === null && c.groupes.length) {
    const bas = c.groupes.map((g) => g.age_min), haut = c.groupes.map((g) => g.age_max);
    min = bas.some((x) => x === null) ? null : Math.min(...(bas as number[]));
    max = haut.some((x) => x === null) ? null : Math.max(...(haut as number[]));
  }
  const t = agesTexte(min, max);
  return { min, max, texte: t.charAt(0).toLowerCase() + t.slice(1) };
}

/** « Le mercredi, 13h – 13h45 » · « Du 5 au 9 juillet 2027, 9h – 16h » · « Le lundi, du 4 octobre au 29 novembre 2027 » */
export function quandCours(c: Pick<ParcoursPublic, "type" | "groupes">): string {
  const g = c.groupes[0];
  if (!g) return "";
  if (estPonctuel(c.type)) {
    const autres = c.groupes.length - 1;
    const plusieursJours = g.date_fin && g.date_fin !== g.date_debut;
    return `${plusieursJours ? "Du" : "Le"} ${datesTexte(g.date_debut!, g.date_fin)}, ${autres ? `et ${autres} autre${autres > 1 ? "s" : ""} date${autres > 1 ? "s" : ""}` : horaireGroupe(g)}`;
  }
  const jours = [...new Set(c.groupes.map((x) => x.jour))].sort().map((j) => JOURS[j - 1].toLowerCase());
  const suite = c.groupes.length > 1 ? `${c.groupes.length} groupes` : c.type === "module" && g.date_debut ? `du ${datesTexte(g.date_debut, g.date_fin)}` : horaireGroupe(g);
  return `Le ${jours.join(" ou le ")}, ${suite}`;
}