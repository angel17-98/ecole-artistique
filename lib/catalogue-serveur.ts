// // lib/catalogue-serveur.ts
// // Catalogue des parcours et groupes (03/12/2026) : lecture côté serveur.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import type { GroupeCatalogue, ParcoursCatalogue } from "@/lib/catalogue";

// export const COLONNES_PARCOURS =
//   "id, slug, nom, abreviation, type, accroche, description, prix, options, acompte, age_min, age_max, age_sur_niveau, evaluations, video_requise, video_consigne, visible_site, inscriptions, inscriptions_debut, inscriptions_fin, couleur, ordre, archive";
// export const COLONNES_GROUPE = "id, parcours_id, nom, jour, heure_debut, heure_fin, age_min, age_max, tranche, capacite, ouvert, archive, ordre";

// export function versParcours(r: any): ParcoursCatalogue {
//   return {
//     ...r,
//     prix: Number(r.prix ?? 0),
//     options: Array.isArray(r.options) ? r.options.map((o: any) => ({ cle: String(o.cle), libelle: String(o.libelle), prix: Number(o.prix ?? 0) })) : [],
//     evaluations: r.evaluations ?? [],
//     inscriptions_debut: r.inscriptions_debut ? String(r.inscriptions_debut).slice(0, 10) : null,
//     inscriptions_fin: r.inscriptions_fin ? String(r.inscriptions_fin).slice(0, 10) : null,
//   };
// }

// export function versGroupe(r: any): GroupeCatalogue {
//   return { ...r, heure_debut: String(r.heure_debut).slice(0, 5), heure_fin: String(r.heure_fin).slice(0, 5) };
// }

// /** Tous les parcours (archives comprises si demandé), triés */
// export async function chargerParcours(avecArchives = false): Promise<ParcoursCatalogue[]> {
//   let q = supabaseAdmin.from("catalogue_parcours").select(COLONNES_PARCOURS).order("ordre").order("nom");
//   if (!avecArchives) q = q.eq("archive", false);
//   const { data } = await q;
//   return ((data ?? []) as any[]).map(versParcours);
// }

// export async function chargerGroupes(avecArchives = false): Promise<GroupeCatalogue[]> {
//   let q = supabaseAdmin.from("catalogue_groupes").select(COLONNES_GROUPE).order("jour").order("heure_debut").order("ordre");
//   if (!avecArchives) q = q.eq("archive", false);
//   const { data } = await q;
//   return ((data ?? []) as any[]).map(versGroupe);
// }

// /** Un parcours par son slug (celui stocké dans candidatures.parcours) */
// export async function parcoursParSlug(slug: string): Promise<ParcoursCatalogue | null> {
//   const { data } = await supabaseAdmin.from("catalogue_parcours").select(COLONNES_PARCOURS).eq("slug", slug).maybeSingle();
//   return data ? versParcours(data) : null;
// }

// lib/catalogue-serveur.ts
// Catalogue des parcours et groupes (03/12/2026) : lecture côté serveur.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import type { GroupeCatalogue, ParcoursCatalogue } from "@/lib/catalogue";

export const COLONNES_PARCOURS =
  "id, slug, nom, abreviation, type, accroche, description, prix, options, acompte, age_min, age_max, age_sur_niveau, evaluations, video_requise, video_consigne, visible_site, inscriptions, inscriptions_debut, inscriptions_fin, couleur, ordre, archive";
export const COLONNES_GROUPE = "id, parcours_id, nom, jour, heure_debut, heure_fin, age_min, age_max, tranche, capacite, ouvert, archive, ordre";

export function versParcours(r: any): ParcoursCatalogue {
  return {
    ...r,
    prix: Number(r.prix ?? 0),
    options: Array.isArray(r.options) ? r.options.map((o: any) => ({ cle: String(o.cle), libelle: String(o.libelle), prix: Number(o.prix ?? 0) })) : [],
    evaluations: r.evaluations ?? [],
    inscriptions_debut: r.inscriptions_debut ? String(r.inscriptions_debut).slice(0, 10) : null,
    inscriptions_fin: r.inscriptions_fin ? String(r.inscriptions_fin).slice(0, 10) : null,
  };
}

export function versGroupe(r: any): GroupeCatalogue {
  return { ...r, heure_debut: String(r.heure_debut).slice(0, 5), heure_fin: String(r.heure_fin).slice(0, 5) };
}

/** Tous les parcours (archives comprises si demandé), triés */
export async function chargerParcours(avecArchives = false): Promise<ParcoursCatalogue[]> {
  let q = supabaseAdmin.from("catalogue_parcours").select(COLONNES_PARCOURS).order("ordre").order("nom");
  if (!avecArchives) q = q.eq("archive", false);
  const { data } = await q;
  return ((data ?? []) as any[]).map(versParcours);
}

export async function chargerGroupes(avecArchives = false): Promise<GroupeCatalogue[]> {
  let q = supabaseAdmin.from("catalogue_groupes").select(COLONNES_GROUPE).order("jour").order("heure_debut").order("ordre");
  if (!avecArchives) q = q.eq("archive", false);
  const { data } = await q;
  return ((data ?? []) as any[]).map(versGroupe);
}

/** Un parcours par son slug (celui stocké dans candidatures.parcours) */
export async function parcoursParSlug(slug: string): Promise<ParcoursCatalogue | null> {
  const { data } = await supabaseAdmin.from("catalogue_parcours").select(COLONNES_PARCOURS).eq("slug", slug).maybeSingle();
  return data ? versParcours(data) : null;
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