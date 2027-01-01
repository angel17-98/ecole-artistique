// lib/catalogue-serveur.ts
// Catalogue des parcours et groupes (03/12/2026) : lecture côté serveur.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { CRITERES_BASE, type Critere, type GroupeCatalogue, type ParcoursCatalogue } from "@/lib/catalogue";

export const COLONNES_PARCOURS =
  "id, slug, nom, abreviation, type, accroche, description, prix, options, acompte, age_min, age_max, age_sur_niveau, evaluations, video_requise, video_consigne, visible_site, inscriptions, inscriptions_debut, inscriptions_fin, couleur, ordre, archive";
export const COLONNES_GROUPE = "id, parcours_id, nom, jour, heure_debut, heure_fin, age_min, age_max, tranche, capacite, ouvert, archive, ordre, ponctuel, date_debut, date_fin, seances, minimum, decision_le";

/** Tous les critères d'auto-évaluation, archivés compris (un parcours peut encore en utiliser un) */
export async function chargerCriteres(): Promise<Critere[]> {
  const { data, error } = await supabaseAdmin
    .from("catalogue_evaluations").select("cle, label, niveaux, archive").order("ordre").order("created_at");
  if (error) console.error("Lecture des critères d'auto-évaluation error:", error);
  return data?.length ? (data as Critere[]) : CRITERES_BASE;
}

export function versParcours(r: any, criteres: Critere[]): ParcoursCatalogue {
  return {
    ...r,
    prix: Number(r.prix ?? 0),
    options: Array.isArray(r.options) ? r.options.map((o: any) => ({ cle: String(o.cle), libelle: String(o.libelle), prix: Number(o.prix ?? 0) })) : [],
    evaluations: r.evaluations ?? [],
    criteres: criteres.filter((c) => (r.evaluations ?? []).includes(c.cle)),
    inscriptions_debut: r.inscriptions_debut ? String(r.inscriptions_debut).slice(0, 10) : null,
    inscriptions_fin: r.inscriptions_fin ? String(r.inscriptions_fin).slice(0, 10) : null,
  };
}

export function versGroupe(r: any): GroupeCatalogue {
  const date = (d: unknown) => (d ? String(d).slice(0, 10) : null);
  return {
    ...r, heure_debut: String(r.heure_debut).slice(0, 5), heure_fin: String(r.heure_fin).slice(0, 5),
    date_debut: date(r.date_debut), date_fin: date(r.date_fin), decision_le: date(r.decision_le),
  };
}

/** Tous les parcours (archives comprises si demandé), triés */
export async function chargerParcours(avecArchives = false): Promise<ParcoursCatalogue[]> {
  let q = supabaseAdmin.from("catalogue_parcours").select(COLONNES_PARCOURS).order("ordre").order("nom");
  if (!avecArchives) q = q.eq("archive", false);
  const [{ data }, criteres] = await Promise.all([q, chargerCriteres()]);
  return ((data ?? []) as any[]).map((r) => versParcours(r, criteres));
}

export async function chargerGroupes(avecArchives = false): Promise<GroupeCatalogue[]> {
  let q = supabaseAdmin.from("catalogue_groupes").select(COLONNES_GROUPE).order("jour").order("heure_debut").order("ordre");
  if (!avecArchives) q = q.eq("archive", false);
  const { data, error } = await q;
  if (error) console.error("Lecture des groupes error (migration-cours-ateliers lancée ?):", error);
  // Les stages et workshops par date, le reste par jour de la semaine
  return ((data ?? []) as any[]).map(versGroupe)
    .sort((a, b) => (a.ponctuel && b.ponctuel ? (a.date_debut ?? "").localeCompare(b.date_debut ?? "") : 0));
}

/** Un parcours par son slug (celui stocké dans candidatures.parcours) */
export async function parcoursParSlug(slug: string): Promise<ParcoursCatalogue | null> {
  const [{ data }, criteres] = await Promise.all([
    supabaseAdmin.from("catalogue_parcours").select(COLONNES_PARCOURS).eq("slug", slug).maybeSingle(),
    chargerCriteres(),
  ]);
  return data ? versParcours(data, criteres) : null;
}

export interface Catalogue {
  parcours: ParcoursCatalogue[];
  groupes: GroupeCatalogue[];
  parSlug: Record<string, ParcoursCatalogue>;
  parId: Record<string, ParcoursCatalogue>;
  groupeParId: Record<string, GroupeCatalogue>;
}

/** Tout le catalogue d'un coup (archives comprises : un élève peut être dans un groupe archivé) */
export async function chargerCatalogue(): Promise<Catalogue> {
  const [parcours, groupes] = await Promise.all([chargerParcours(true), chargerGroupes(true)]);
  return {
    parcours, groupes,
    parSlug: Object.fromEntries(parcours.map((p) => [p.slug, p])),
    parId: Object.fromEntries(parcours.map((p) => [p.id, p])),
    groupeParId: Object.fromEntries(groupes.map((g) => [g.id, g])),
  };
}

/** Nom affiché d'un parcours à partir du slug stocké dans la candidature */
export async function nomDuParcours(slug: string): Promise<string> {
  const { data } = await supabaseAdmin.from("catalogue_parcours").select("nom").eq("slug", slug).maybeSingle();
  return (data as any)?.nom ?? slug;
}