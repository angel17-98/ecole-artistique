// // lib/acompte.ts
// // Côté serveur uniquement (02/12/2026) : lit les remises d'une ou plusieurs
// // candidatures et calcule leur récapitulatif de prix avec lib/tarifs.ts.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { calculerPrix, type Remise, type RecapPrix } from "@/lib/tarifs";
// import { lireParametre } from "@/lib/parametres";

// export async function remisesParCandidature(ids: string[]): Promise<Record<string, Remise[]>> {
//   const out: Record<string, Remise[]> = {};
//   if (ids.length === 0) return out;
//   const { data, error } = await supabaseAdmin
//     .from("remises")
//     .select("candidature_id, type, mode, valeur, motif")
//     .in("candidature_id", ids);
//   if (error) console.error("Lecture remises error:", error);
//   for (const r of (data ?? []) as any[]) {
//     (out[r.candidature_id] ??= []).push({ type: r.type, mode: r.mode, valeur: Number(r.valeur), motif: r.motif });
//   }
//   return out;
// }

// export async function recapCandidature(c: { id: string; parcours: string; pack_studio_artistes?: boolean | null }): Promise<RecapPrix | null> {
//   const [remises, acomptePct] = await Promise.all([remisesParCandidature([c.id]), lireParametre("acompte_pourcentage")]);
//   return calculerPrix(c.parcours, !!c.pack_studio_artistes, remises[c.id] ?? [], acomptePct);
// }

// /** Tableau HTML du récapitulatif, pour les mails */
// export function recapHtml(recap: RecapPrix, eurosFn: (n: number) => string): string {
//   const ligne = (libelle: string, montant: string, gras = false, couleur = "#111") =>
//     `<tr><td style="padding:5px 0;color:rgba(0,0,0,0.6);${gras ? "font-weight:600;color:#111;" : ""}">${libelle}</td>
//      <td style="padding:5px 0;text-align:right;color:${couleur};${gras ? "font-weight:700;" : ""}">${montant}</td></tr>`;
//   return `
//     <table style="width:100%;font-size:14px;border-collapse:collapse;margin:4px 0 16px;background:white;border-radius:12px;padding:8px 14px;">
//       ${recap.lignes.map((l) => ligne(l.libelle, (l.montant < 0 ? "−" : "") + eurosFn(Math.abs(l.montant)), false, l.montant < 0 ? "rgb(22,92,71)" : "#111")).join("")}
//       <tr><td colspan="2" style="border-top:1px solid rgba(0,0,0,0.08);padding:0;"></td></tr>
//       ${ligne("Total pour l'année", eurosFn(recap.total), true)}
//       ${ligne("Acompte à payer maintenant", eurosFn(recap.acompte), true, "rgb(22,92,71)")}
//       ${ligne("Reste après l'acompte", eurosFn(recap.solde))}
//     </table>`;
// }

// lib/acompte.ts
// Côté serveur uniquement (02/12/2026) : lit les remises d'une ou plusieurs
// candidatures et calcule leur récapitulatif de prix avec lib/tarifs.ts.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { calculerPrix, optionsChoisies, type Remise, type RecapPrix } from "@/lib/tarifs";
import { parcoursParSlug } from "@/lib/catalogue-serveur";
import { lireParametre } from "@/lib/parametres";

export async function remisesParCandidature(ids: string[]): Promise<Record<string, Remise[]>> {
  const out: Record<string, Remise[]> = {};
  if (ids.length === 0) return out;
  const { data, error } = await supabaseAdmin
    .from("remises")
    .select("candidature_id, type, mode, valeur, motif")
    .in("candidature_id", ids);
  if (error) console.error("Lecture remises error:", error);
  for (const r of (data ?? []) as any[]) {
    (out[r.candidature_id] ??= []).push({ type: r.type, mode: r.mode, valeur: Number(r.valeur), motif: r.motif });
  }
  return out;
}

/** Prix d'une candidature : fiche du parcours (catalogue) + options choisies − remises */
export async function recapCandidature(c: { id: string; parcours: string; pack_studio_artistes?: boolean | null; options?: string[] | null }): Promise<RecapPrix | null> {
  const [remises, acomptePct, p] = await Promise.all([remisesParCandidature([c.id]), lireParametre("acompte_pourcentage"), parcoursParSlug(c.parcours)]);
  return calculerPrix(p, optionsChoisies(c, p), remises[c.id] ?? [], acomptePct);
}

/** Tableau HTML du récapitulatif, pour les mails */
export function recapHtml(recap: RecapPrix, eurosFn: (n: number) => string): string {
  const ligne = (libelle: string, montant: string, gras = false, couleur = "#111") =>
    `<tr><td style="padding:5px 0;color:rgba(0,0,0,0.6);${gras ? "font-weight:600;color:#111;" : ""}">${libelle}</td>
     <td style="padding:5px 0;text-align:right;color:${couleur};${gras ? "font-weight:700;" : ""}">${montant}</td></tr>`;
  return `
    <table style="width:100%;font-size:14px;border-collapse:collapse;margin:4px 0 16px;background:white;border-radius:12px;padding:8px 14px;">
      ${recap.lignes.map((l) => ligne(l.libelle, (l.montant < 0 ? "−" : "") + eurosFn(Math.abs(l.montant)), false, l.montant < 0 ? "rgb(22,92,71)" : "#111")).join("")}
      <tr><td colspan="2" style="border-top:1px solid rgba(0,0,0,0.08);padding:0;"></td></tr>
      ${ligne("Total pour l'année", eurosFn(recap.total), true)}
      ${ligne("Acompte à payer maintenant", eurosFn(recap.acompte), true, "rgb(22,92,71)")}
      ${ligne("Reste après l'acompte", eurosFn(recap.solde))}
    </table>`;
}