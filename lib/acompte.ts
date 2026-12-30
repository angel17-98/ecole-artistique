// lib/acompte.ts
// Côté serveur uniquement (02/12/2026) : lit les remises d'une ou plusieurs
// candidatures et calcule leur récapitulatif de prix avec lib/tarifs.ts.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { calculerPrix, euros, optionsChoisies, type Remise, type RecapPrix } from "@/lib/tarifs";
import { parcoursParSlug } from "@/lib/catalogue-serveur";
import type { LigneInfo } from "@/lib/mails";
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

/** Récapitulatif du prix, pour le tableau des mails */
export function recapInfos(recap: RecapPrix): LigneInfo[] {
  return [
    ...recap.lignes.map((l) => ({ libelle: l.libelle, valeur: (l.montant < 0 ? "−" : "") + euros(Math.abs(l.montant)) })),
    { libelle: "Total pour l'année", valeur: euros(recap.total) },
    { libelle: "Acompte à payer maintenant", valeur: euros(recap.acompte), fort: true },
    { libelle: "Reste après l'acompte", valeur: euros(recap.solde) },
  ];
}