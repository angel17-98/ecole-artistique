// app/api/direction/catalogue/route.ts
// Catalogue des parcours et groupes (03/12/2026). Réservé à la direction.
//
// POST { action: "parcours_enregistrer", parcours }   (avec id = mise à jour)
// POST { action: "parcours_archiver", id, archive }   → masque partout sans rien perdre
// POST { action: "parcours_supprimer", id }           → seulement s'il n'a jamais servi
// POST { action: "evaluation_enregistrer", critere }  (avec cle = mise à jour) → { critere }
// POST { action: "evaluation_archiver", cle, archive } → n'est plus proposé ; les parcours qui l'utilisent le gardent
// POST { action: "groupe_enregistrer", groupe }       (avec id = mise à jour)
// POST { action: "groupe_archiver", id, archive }
// POST { action: "groupe_supprimer", id }             → seulement s'il n'a pas d'élève
// POST { action: "groupes_copier", source_id, cible_id } → recopie les groupes d'un parcours

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { slugDe } from "@/lib/catalogue";
import { chargerCriteres } from "@/lib/catalogue-serveur";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const entier = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
};
const heure = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}/.test(v) ? v.slice(0, 5) : null);
const dateOk = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

async function checkDirection() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).single();
  return profile?.role === "direction" ? user : null;
}

export async function POST(req: Request) {
  try {
    if (!(await checkDirection())) return erreur("Non autorisé", 403);
    const body = await req.json().catch(() => null);

    switch (body?.action) {
      // ── Parcours ───────────────────────────────────────────────────────────
      case "parcours_enregistrer": {
        const p = body.parcours ?? {};
        const clesEval = new Set((await chargerCriteres()).map((c) => c.cle));
        const nom = texte(p.nom, 80);
        if (!nom) return erreur("Donne un nom au parcours");
        const prix = Number(p.prix);
        if (!Number.isFinite(prix) || prix < 0) return erreur("Prix invalide");
        const ageMin = entier(p.age_min), ageMax = entier(p.age_max);
        if (Number.isNaN(ageMin) || Number.isNaN(ageMax)) return erreur("Âge invalide");
        if (ageMin !== null && ageMax !== null && ageMax < ageMin) return erreur("L'âge maximum doit être au-dessus de l'âge minimum");
        const debut = dateOk(p.inscriptions_debut), fin = dateOk(p.inscriptions_fin);
        if (debut && fin && fin < debut) return erreur("La fin des inscriptions doit être après le début");

        const options = (Array.isArray(p.options) ? p.options : [])
          .map((o: any) => ({ cle: slugDe(texte(o.cle) || texte(o.libelle)) || "option", libelle: texte(o.libelle, 80), prix: Number(o.prix) }))
          .filter((o: any) => o.libelle && Number.isFinite(o.prix) && o.prix >= 0)
          .slice(0, 10);

        const ligne = {
          nom,
          abreviation: texte(p.abreviation, 6).toUpperCase() || nom.split(/\s+/).map((m) => m[0]).join("").slice(0, 3).toUpperCase(),
          type: ["annuel_candidature", "annuel_direct", "stage", "atelier"].includes(p.type) ? p.type : "annuel_candidature",
          accroche: texte(p.accroche, 300) || null,
          description: texte(p.description, 5000) || null,
          prix: Math.round(prix * 100) / 100,
          options,
          acompte: p.acompte !== false,
          age_min: ageMin, age_max: ageMax,
          age_sur_niveau: p.age_sur_niveau === true,
          evaluations: (Array.isArray(p.evaluations) ? p.evaluations : []).filter((e: string) => clesEval.has(e)),
          video_requise: p.video_requise === true,
          video_consigne: texte(p.video_consigne, 1000) || null,
          visible_site: p.visible_site === true,
          inscriptions: ["fermees", "bientot", "ouvertes"].includes(p.inscriptions) ? p.inscriptions : "fermees",
          inscriptions_debut: debut, inscriptions_fin: fin,
          couleur: /^rgb\(\d{1,3},\s?\d{1,3},\s?\d{1,3}\)$/.test(p.couleur ?? "") ? p.couleur : "rgb(22,92,71)",
          ordre: Number.isFinite(Number(p.ordre)) ? Math.round(Number(p.ordre)) : 0,
          updated_at: new Date().toISOString(),
        };

        if (p.id) {
          // Le slug ne change jamais : les candidatures y sont reliées
          const { error } = await supabaseAdmin.from("catalogue_parcours").update(ligne).eq("id", p.id);
          if (error) return erreur(error.message, 500);
          return NextResponse.json({ success: true, id: p.id });
        }
        let slug = slugDe(nom) || "parcours";
        const { data: existe } = await supabaseAdmin.from("catalogue_parcours").select("slug").like("slug", `${slug}%`);
        const pris = new Set(((existe ?? []) as any[]).map((r) => r.slug));
        for (let i = 2; pris.has(slug); i++) slug = `${slugDe(nom)}-${i}`;
        const { data, error } = await supabaseAdmin.from("catalogue_parcours").insert({ ...ligne, slug }).select("id").single();
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true, id: data?.id });
      }

      case "parcours_archiver": {
        const { error } = await supabaseAdmin.from("catalogue_parcours")
          .update({ archive: body.archive === true, ...(body.archive ? { visible_site: false, inscriptions: "fermees" } : {}) })
          .eq("id", body.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      case "parcours_supprimer": {
        const { data: p } = await supabaseAdmin.from("catalogue_parcours").select("id, slug").eq("id", body.id).maybeSingle();
        if (!p) return erreur("Parcours introuvable", 404);
        const { count } = await supabaseAdmin.from("candidatures").select("id", { count: "exact", head: true }).eq("parcours", p.slug);
        if ((count ?? 0) > 0) return erreur("Ce parcours a déjà des candidatures : archive-le plutôt (il disparaît du site sans rien perdre)", 409);
        await supabaseAdmin.from("catalogue_groupes").delete().eq("parcours_id", p.id);
        const { error } = await supabaseAdmin.from("catalogue_parcours").delete().eq("id", p.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      // ── Critères d'auto-évaluation ─────────────────────────────────────────
      case "evaluation_enregistrer": {
        const label = texte(body.critere?.label, 60);
        const niveaux = (Array.isArray(body.critere?.niveaux) ? body.critere.niveaux : []).map((n: unknown) => texte(n, 40));
        if (!label) return erreur("Donne un nom au critère");
        if (niveaux.length !== 5 || niveaux.some((n: string) => !n)) return erreur("Remplis les 5 niveaux");

        const existants = await chargerCriteres();
        const cleActuelle = texte(body.critere?.cle, 80);
        if (existants.some((c) => c.cle !== cleActuelle && !c.archive && c.label.toLowerCase() === label.toLowerCase())) {
          return erreur(`Le critère « ${label} » existe déjà`, 409);
        }
        if (cleActuelle) {
          const { error } = await supabaseAdmin.from("catalogue_evaluations").update({ label, niveaux }).eq("cle", cleActuelle);
          if (error) return erreur(error.message, 500);
          return NextResponse.json({ success: true, critere: { cle: cleActuelle, label, niveaux, archive: false } });
        }
        const pris = new Set(existants.map((c) => c.cle));
        const base = `perso-${slugDe(label) || "critere"}`;
        let cle = base;
        for (let i = 2; pris.has(cle); i++) cle = `${base}-${i}`;
        const { error } = await supabaseAdmin.from("catalogue_evaluations").insert({ cle, label, niveaux });
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true, critere: { cle, label, niveaux, archive: false } });
      }

      case "evaluation_archiver": {
        const { error } = await supabaseAdmin.from("catalogue_evaluations").update({ archive: body.archive === true }).eq("cle", body.cle);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      // ── Groupes ────────────────────────────────────────────────────────────
      case "groupe_enregistrer": {
        const g = body.groupe ?? {};
        if (!g.parcours_id) return erreur("Parcours manquant");
        const jour = Number(g.jour);
        if (!Number.isInteger(jour) || jour < 1 || jour > 7) return erreur("Jour invalide");
        const debut = heure(g.heure_debut), fin = heure(g.heure_fin);
        if (!debut || !fin || fin <= debut) return erreur("Horaire invalide : la fin doit être après le début");
        const ageMin = entier(g.age_min), ageMax = entier(g.age_max), capacite = entier(g.capacite);
        if (Number.isNaN(ageMin) || Number.isNaN(ageMax)) return erreur("Âge invalide");
        if (ageMin !== null && ageMax !== null && ageMax < ageMin) return erreur("L'âge maximum doit être au-dessus de l'âge minimum");
        if (Number.isNaN(capacite) || capacite === 0) return erreur("Capacité invalide");
        const ligne = {
          parcours_id: g.parcours_id,
          nom: texte(g.nom, 80) || null,
          jour, heure_debut: debut, heure_fin: fin,
          age_min: ageMin, age_max: ageMax,
          tranche: texte(g.tranche, 10) || null,
          capacite,
          ouvert: g.ouvert !== false,
          ordre: Number.isFinite(Number(g.ordre)) ? Math.round(Number(g.ordre)) : jour * 10,
        };
        const { error } = g.id
          ? await supabaseAdmin.from("catalogue_groupes").update(ligne).eq("id", g.id)
          : await supabaseAdmin.from("catalogue_groupes").insert(ligne);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      case "groupe_archiver": {
        const { error } = await supabaseAdmin.from("catalogue_groupes").update({ archive: body.archive === true }).eq("id", body.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      case "groupe_supprimer": {
        // Les élèves seront reliés aux groupes à l'étape 2 (colonne candidatures.groupe_id).
        // D'ici là, la suppression est libre ; ensuite, un groupe avec élèves s'archive.
        const { count, error: e1 } = await supabaseAdmin
          .from("candidatures").select("id", { count: "exact", head: true }).eq("groupe_id", body.id);
        if (!e1 && (count ?? 0) > 0) return erreur("Ce groupe a des élèves : déplace-les ou archive le groupe", 409);
        const { error } = await supabaseAdmin.from("catalogue_groupes").delete().eq("id", body.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      case "groupes_copier": {
        const { data: source } = await supabaseAdmin.from("catalogue_groupes")
          .select("jour, heure_debut, heure_fin, age_min, age_max, tranche, capacite, ordre, nom")
          .eq("parcours_id", body.source_id).eq("archive", false);
        if (!source?.length) return erreur("Ce parcours n'a pas de groupe à copier");
        const { error } = await supabaseAdmin.from("catalogue_groupes")
          .insert((source as any[]).map((g) => ({ ...g, parcours_id: body.cible_id, ouvert: true })));
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true, groupes: source.length });
      }

      default:
        return erreur("Action inconnue");
    }
  } catch (e) {
    console.error("Catalogue error:", e);
    return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
  }
}