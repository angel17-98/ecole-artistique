// lib/parcours-public.ts
// Côté serveur (30/12/2026) : les parcours annuels tels que le site public les
// montre. Les infos pratiques viennent de Direction → Parcours & groupes, les
// textes de son onglet « Page publique » (table catalogue_pages).
// Un parcours apparaît s'il est « affiché sur le site ». Les cours et ateliers
// (01/01/2027) auront leur propre liste sur le site à la prochaine livraison.

import { accepteCandidatures, estCours, etatInscriptions, type GroupeCatalogue, type OptionParcours, type ParcoursCatalogue } from "@/lib/catalogue";
import { chargerGroupes, chargerParcours } from "@/lib/catalogue-serveur";
import { normaliserPage, type PageParcours } from "@/lib/page-parcours";
import { pageDeDepart } from "@/lib/page-parcours-depart";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";

export interface GroupePublic {
  id: string; nom: string | null; jour: number; heure_debut: string; heure_fin: string;
  age_min: number | null; age_max: number | null;
  ponctuel: boolean; date_debut: string | null; date_fin: string | null; seances: number | null;
  minimum: number | null; decision_le: string | null;
}

export interface ParcoursPublic
  extends Pick<ParcoursCatalogue, "slug" | "nom" | "type" | "couleur" | "prix" | "age_min" | "age_max" | "age_sur_niveau"> {
  options: OptionParcours[];
  /** ouvert : on peut s'inscrire · bientot : on peut demander à être prévenu·e · ferme */
  etat: "ouvert" | "bientot" | "ferme";
  /** Date d'ouverture si elle est connue, « AAAA-MM-JJ » */
  ouvertureLe: string | null;
  groupes: GroupePublic[];
  page: PageParcours;
}

interface LignePage { parcours_id: string; brouillon: unknown; publie: unknown; publie_at: string | null }

async function chargerPages(): Promise<Record<string, LignePage>> {
  const { data, error } = await supabaseAdmin.from("catalogue_pages").select("parcours_id, brouillon, publie, publie_at");
  if (error) console.error("Lecture des pages de parcours error:", error); // le site garde les contenus de départ
  return Object.fromEntries(((data ?? []) as LignePage[]).map((r) => [r.parcours_id, r]));
}

function versPublic(p: ParcoursCatalogue, groupes: GroupeCatalogue[], page: PageParcours): ParcoursPublic {
  const etat = etatInscriptions(p);
  return {
    slug: p.slug, nom: p.nom, type: p.type, couleur: p.couleur, prix: p.prix, options: p.options,
    age_min: p.age_min, age_max: p.age_max, age_sur_niveau: p.age_sur_niveau,
    etat: accepteCandidatures(p) || (estCours(p.type) && etat === "ouvertes") ? "ouvert" : etat === "fermees" ? "ferme" : "bientot",
    ouvertureLe: etat === "bientot" ? p.inscriptions_debut : null,
    groupes: groupes
      .filter((g) => g.parcours_id === p.id && g.ouvert)
      .map((g) => ({ id: g.id, nom: g.nom, jour: g.jour, heure_debut: g.heure_debut, heure_fin: g.heure_fin, age_min: g.age_min, age_max: g.age_max,
        ponctuel: g.ponctuel, date_debut: g.date_debut, date_fin: g.date_fin, seances: g.seances, minimum: g.minimum, decision_le: g.decision_le })),
    page,
  };
}

export async function parcoursPublics(): Promise<ParcoursPublic[]> {
  const [parcours, groupes, pages] = await Promise.all([chargerParcours(), chargerGroupes(), chargerPages()]);
  return parcours
    .filter((p) => p.visible_site && p.type === "annuel_candidature")
    .map((p) => versPublic(p, groupes, pages[p.id]?.publie ? normaliserPage(pages[p.id].publie) : pageDeDepart(p)));
}

/** Pour la direction : le brouillon d'un parcours, même s'il est masqué sur le site */
export async function brouillonParcours(slug: string): Promise<{
  id: string; visible: boolean; publieLe: string | null; aPublier: boolean; parcours: ParcoursPublic;
} | null> {
  const [parcours, groupes, pages] = await Promise.all([chargerParcours(true), chargerGroupes(), chargerPages()]);
  const p = parcours.find((x) => x.slug === slug);
  if (!p) return null;
  const l = pages[p.id];
  const publie = l?.publie ? normaliserPage(l.publie) : null;
  const page = l?.brouillon ? normaliserPage(l.brouillon) : publie ?? pageDeDepart(p);
  return {
    id: p.id, visible: p.visible_site && !p.archive, publieLe: l?.publie_at ?? null,
    aPublier: JSON.stringify(page) !== JSON.stringify(publie),
    parcours: versPublic(p, groupes, page),
  };
}