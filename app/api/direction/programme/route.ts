// // app/api/direction/programme/route.ts
// // Programme de l'année (03/12/2026) : cours récurrents, salles, intervenants.
// //
// // POST { action: "cours_creer", cours }            → crée le cours et génère ses séances
// // POST { action: "cours_modifier", id, cours }     → modifie le cours ET ses séances à venir
// //      (titre, horaire, salle, intervenants, participants ; pas le jour ni les dates)
// // POST { action: "cours_supprimer", id }           → supprime le cours et ses séances à venir
// //      (les séances passées, avec leurs présences, sont gardées comme séances ponctuelles)
// // POST { action: "salle_enregistrer", salle } / { action: "salle_supprimer", id }
// // POST { action: "intervenant_enregistrer", intervenant } / { action: "intervenant_supprimer", id }

// import { NextResponse } from "next/server";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { chargerAnnee, datesDuCours } from "@/lib/seances-serveur";
// import { cleGroupe, tousLesGroupes, type GroupeRef } from "@/lib/seances";

// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
// const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// const heure = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v.slice(0, 5)) ? v.slice(0, 5) : null);
// const dateOk = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
// const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []);
// const aujourdhui = () => new Date().toISOString().slice(0, 10);

// const GROUPES_VALIDES = new Set(tousLesGroupes().map(cleGroupe));
// const groupes = (v: unknown): GroupeRef[] =>
//   (Array.isArray(v) ? v : [])
//     .filter((g: any) => g && GROUPES_VALIDES.has(`${g.parcours}|${g.jour}|${g.tranche}`))
//     .map((g: any) => ({ parcours: g.parcours, jour: g.jour, tranche: g.tranche }));

// async function checkDirection() {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) return null;
//   const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).single();
//   return profile?.role === "direction" ? user : null;
// }

// /** Champs communs d'un cours, vérifiés */
// function contenuCours(c: any) {
//   const titre = texte(c?.titre, 120);
//   const debut = heure(c?.heure_debut);
//   const fin = heure(c?.heure_fin);
//   if (!titre) return { erreur: "Donne un titre au cours (ex. Chant, Danse, Session collective)" };
//   if (!debut || !fin || fin <= debut) return { erreur: "Horaire invalide : l'heure de fin doit être après l'heure de début" };
//   return {
//     valeurs: {
//       titre, heure_debut: debut, heure_fin: fin,
//       salle_id: texte(c?.salle_id, 60) || null,
//       intervenant_ids: ids(c?.intervenant_ids),
//       groupes: groupes(c?.groupes),
//       eleves: ids(c?.eleves),
//       exclus: ids(c?.exclus),
//     },
//   };
// }

// export async function POST(req: Request) {
//   try {
//     if (!(await checkDirection())) return erreur("Non autorisé", 403);
//     const body = await req.json().catch(() => null);

//     switch (body?.action) {
//       // ── Cours récurrents ───────────────────────────────────────────────────
//       case "cours_creer": {
//         const c = body.cours ?? {};
//         const v = contenuCours(c);
//         if ("erreur" in v) return erreur(v.erreur!);
//         const jour = Number(c.jour);
//         if (!Number.isInteger(jour) || jour < 1 || jour > 7) return erreur("Jour invalide");
//         const frequence = ["hebdo", "semaine_a", "semaine_b"].includes(c.frequence) ? c.frequence : "hebdo";
//         if (!dateOk(c.date_debut) || !dateOk(c.date_fin) || c.date_fin < c.date_debut) return erreur("Dates invalides");

//         const annee = await chargerAnnee();
//         if (!annee) return erreur("Le calendrier de l'année n'est pas complet (début et fin des cours) : complète-le d'abord", 409);
//         const dates = datesDuCours(annee, { jour, frequence, date_debut: c.date_debut, date_fin: c.date_fin });
//         if (dates.length === 0) return erreur("Aucune date de cours dans cette période pour ce jour (congés ? semaine A/B ?)", 409);

//         const { data: cours, error } = await supabaseAdmin
//           .from("cours_recurrents")
//           .insert({ ...v.valeurs, jour, frequence, date_debut: c.date_debut, date_fin: c.date_fin })
//           .select("id").single();
//         if (error || !cours) return erreur(error?.message ?? "Création impossible", 500);

//         const { error: e2 } = await supabaseAdmin
//           .from("seances")
//           .insert(dates.map((date) => ({ cours_id: cours.id, date, ...v.valeurs })));
//         if (e2) {
//           await supabaseAdmin.from("cours_recurrents").delete().eq("id", cours.id);
//           return erreur(e2.message, 500);
//         }
//         return NextResponse.json({ success: true, seances: dates.length });
//       }

//       case "cours_modifier": {
//         if (!body.id) return erreur("Cours manquant");
//         const v = contenuCours(body.cours);
//         if ("erreur" in v) return erreur(v.erreur!);
//         const { error } = await supabaseAdmin.from("cours_recurrents").update(v.valeurs).eq("id", body.id);
//         if (error) return erreur(error.message, 500);
//         const { data: maj, error: e2 } = await supabaseAdmin
//           .from("seances")
//           .update({ ...v.valeurs, updated_at: new Date().toISOString() })
//           .eq("cours_id", body.id).gte("date", aujourdhui())
//           .select("id");
//         if (e2) return erreur(e2.message, 500);
//         return NextResponse.json({ success: true, seances: (maj ?? []).length });
//       }

//       case "cours_supprimer": {
//         if (!body.id) return erreur("Cours manquant");
//         // Les séances passées restent (avec leurs présences), détachées du cours
//         await supabaseAdmin.from("seances").update({ cours_id: null }).eq("cours_id", body.id).lt("date", aujourdhui());
//         const { error } = await supabaseAdmin.from("cours_recurrents").delete().eq("id", body.id);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }

//       // ── Salles ─────────────────────────────────────────────────────────────
//       case "salle_enregistrer": {
//         const s = body.salle ?? {};
//         const nom = texte(s.nom, 80);
//         if (!nom) return erreur("Donne un nom à la salle");
//         const ligne = {
//           nom,
//           capacite: Number.isFinite(Number(s.capacite)) && Number(s.capacite) > 0 ? Math.round(Number(s.capacite)) : null,
//           ordre: Number.isFinite(Number(s.ordre)) ? Math.round(Number(s.ordre)) : 0,
//           actif: s.actif !== false,
//         };
//         const { error } = s.id
//           ? await supabaseAdmin.from("salles").update(ligne).eq("id", s.id)
//           : await supabaseAdmin.from("salles").insert(ligne);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }
//       case "salle_supprimer": {
//         // Une salle déjà utilisée est seulement désactivée, pour ne rien casser
//         const [{ count: n1 }, { count: n2 }] = await Promise.all([
//           supabaseAdmin.from("seances").select("id", { count: "exact", head: true }).eq("salle_id", body.id),
//           supabaseAdmin.from("creneaux").select("id", { count: "exact", head: true }).eq("salle_id", body.id),
//         ]);
//         if ((n1 ?? 0) + (n2 ?? 0) > 0) {
//           const { error } = await supabaseAdmin.from("salles").update({ actif: false }).eq("id", body.id);
//           if (error) return erreur(error.message, 500);
//           return NextResponse.json({ success: true, desactivee: true });
//         }
//         const { error } = await supabaseAdmin.from("salles").delete().eq("id", body.id);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }

//       // ── Intervenants ───────────────────────────────────────────────────────
//       case "intervenant_enregistrer": {
//         const i = body.intervenant ?? {};
//         const libelle = texte(i.libelle, 80);
//         if (!libelle) return erreur("Donne une fonction (ex. Prof de chant)");
//         const ligne = {
//           libelle,
//           prof_id: texte(i.prof_id, 60) || null,
//           ordre: Number.isFinite(Number(i.ordre)) ? Math.round(Number(i.ordre)) : 0,
//           actif: i.actif !== false,
//         };
//         const { error } = i.id
//           ? await supabaseAdmin.from("intervenants").update(ligne).eq("id", i.id)
//           : await supabaseAdmin.from("intervenants").insert(ligne);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }
//       case "intervenant_supprimer": {
//         // Retiré des séances à venir ; gardé (désactivé) s'il apparaît dans des séances passées
//         const { count } = await supabaseAdmin
//           .from("seances").select("id", { count: "exact", head: true }).contains("intervenant_ids", [body.id]);
//         if ((count ?? 0) > 0) {
//           const { error } = await supabaseAdmin.from("intervenants").update({ actif: false }).eq("id", body.id);
//           if (error) return erreur(error.message, 500);
//           return NextResponse.json({ success: true, desactive: true });
//         }
//         const { error } = await supabaseAdmin.from("intervenants").delete().eq("id", body.id);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }

//       default:
//         return erreur("Action inconnue");
//     }
//   } catch (e) {
//     console.error("Programme error:", e);
//     return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
//   }
// }

// app/api/direction/programme/route.ts
// Programme de l'année (03/12/2026) : cours récurrents, salles, intervenants.
//
// POST { action: "cours_creer", cours }            → crée le cours et génère ses séances
// POST { action: "cours_modifier", id, cours }     → modifie le cours ET ses séances à venir
//      (titre, horaire, salle, intervenants, participants ; pas le jour ni les dates)
// POST { action: "cours_supprimer", id }           → supprime le cours et ses séances à venir
//      (les séances passées, avec leurs présences, sont gardées comme séances ponctuelles)
// POST { action: "salle_enregistrer", salle } / { action: "salle_supprimer", id }
// POST { action: "intervenant_enregistrer", intervenant } / { action: "intervenant_supprimer", id }

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { chargerAnnee, datesDuCours } from "@/lib/seances-serveur";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const heure = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v.slice(0, 5)) ? v.slice(0, 5) : null);
const dateOk = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []);
const aujourdhui = () => new Date().toISOString().slice(0, 10);


async function checkDirection() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).single();
  return profile?.role === "direction" ? user : null;
}

/** Champs communs d'un cours, vérifiés */
function contenuCours(c: any) {
  const titre = texte(c?.titre, 120);
  const debut = heure(c?.heure_debut);
  const fin = heure(c?.heure_fin);
  if (!titre) return { erreur: "Donne un titre au cours (ex. Chant, Danse, Session collective)" };
  if (!debut || !fin || fin <= debut) return { erreur: "Horaire invalide : l'heure de fin doit être après l'heure de début" };
  return {
    valeurs: {
      titre, heure_debut: debut, heure_fin: fin,
      salle_id: texte(c?.salle_id, 60) || null,
      intervenant_ids: ids(c?.intervenant_ids),
      groupe_ids: ids(c?.groupe_ids),
      eleves: ids(c?.eleves),
      exclus: ids(c?.exclus),
    },
  };
}

export async function POST(req: Request) {
  try {
    if (!(await checkDirection())) return erreur("Non autorisé", 403);
    const body = await req.json().catch(() => null);

    switch (body?.action) {
      // ── Cours récurrents ───────────────────────────────────────────────────
      case "cours_creer": {
        const c = body.cours ?? {};
        const v = contenuCours(c);
        if ("erreur" in v) return erreur(v.erreur!);
        const jour = Number(c.jour);
        if (!Number.isInteger(jour) || jour < 1 || jour > 7) return erreur("Jour invalide");
        const frequence = ["hebdo", "semaine_a", "semaine_b"].includes(c.frequence) ? c.frequence : "hebdo";
        if (!dateOk(c.date_debut) || !dateOk(c.date_fin) || c.date_fin < c.date_debut) return erreur("Dates invalides");

        const annee = await chargerAnnee();
        if (!annee) return erreur("Le calendrier de l'année n'est pas complet (début et fin des cours) : complète-le d'abord", 409);
        const dates = datesDuCours(annee, { jour, frequence, date_debut: c.date_debut, date_fin: c.date_fin });
        if (dates.length === 0) return erreur("Aucune date de cours dans cette période pour ce jour (congés ? semaine A/B ?)", 409);

        const { data: cours, error } = await supabaseAdmin
          .from("cours_recurrents")
          .insert({ ...v.valeurs, jour, frequence, date_debut: c.date_debut, date_fin: c.date_fin })
          .select("id").single();
        if (error || !cours) return erreur(error?.message ?? "Création impossible", 500);

        const { error: e2 } = await supabaseAdmin
          .from("seances")
          .insert(dates.map((date) => ({ cours_id: cours.id, date, ...v.valeurs })));
        if (e2) {
          await supabaseAdmin.from("cours_recurrents").delete().eq("id", cours.id);
          return erreur(e2.message, 500);
        }
        return NextResponse.json({ success: true, seances: dates.length });
      }

      case "cours_modifier": {
        if (!body.id) return erreur("Cours manquant");
        const v = contenuCours(body.cours);
        if ("erreur" in v) return erreur(v.erreur!);
        const { error } = await supabaseAdmin.from("cours_recurrents").update(v.valeurs).eq("id", body.id);
        if (error) return erreur(error.message, 500);
        const { data: maj, error: e2 } = await supabaseAdmin
          .from("seances")
          .update({ ...v.valeurs, updated_at: new Date().toISOString() })
          .eq("cours_id", body.id).gte("date", aujourdhui())
          .select("id");
        if (e2) return erreur(e2.message, 500);
        return NextResponse.json({ success: true, seances: (maj ?? []).length });
      }

      case "cours_supprimer": {
        if (!body.id) return erreur("Cours manquant");
        // Les séances passées restent (avec leurs présences), détachées du cours
        await supabaseAdmin.from("seances").update({ cours_id: null }).eq("cours_id", body.id).lt("date", aujourdhui());
        const { error } = await supabaseAdmin.from("cours_recurrents").delete().eq("id", body.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      // ── Salles ─────────────────────────────────────────────────────────────
      case "salle_enregistrer": {
        const s = body.salle ?? {};
        const nom = texte(s.nom, 80);
        if (!nom) return erreur("Donne un nom à la salle");
        const ligne = {
          nom,
          capacite: Number.isFinite(Number(s.capacite)) && Number(s.capacite) > 0 ? Math.round(Number(s.capacite)) : null,
          ordre: Number.isFinite(Number(s.ordre)) ? Math.round(Number(s.ordre)) : 0,
          actif: s.actif !== false,
        };
        const { error } = s.id
          ? await supabaseAdmin.from("salles").update(ligne).eq("id", s.id)
          : await supabaseAdmin.from("salles").insert(ligne);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }
      case "salle_supprimer": {
        // Une salle déjà utilisée est seulement désactivée, pour ne rien casser
        const [{ count: n1 }, { count: n2 }] = await Promise.all([
          supabaseAdmin.from("seances").select("id", { count: "exact", head: true }).eq("salle_id", body.id),
          supabaseAdmin.from("creneaux").select("id", { count: "exact", head: true }).eq("salle_id", body.id),
        ]);
        if ((n1 ?? 0) + (n2 ?? 0) > 0) {
          const { error } = await supabaseAdmin.from("salles").update({ actif: false }).eq("id", body.id);
          if (error) return erreur(error.message, 500);
          return NextResponse.json({ success: true, desactivee: true });
        }
        const { error } = await supabaseAdmin.from("salles").delete().eq("id", body.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      // ── Intervenants ───────────────────────────────────────────────────────
      case "intervenant_enregistrer": {
        const i = body.intervenant ?? {};
        const libelle = texte(i.libelle, 80);
        if (!libelle) return erreur("Donne une fonction (ex. Prof de chant)");
        const ligne = {
          libelle,
          prof_id: texte(i.prof_id, 60) || null,
          ordre: Number.isFinite(Number(i.ordre)) ? Math.round(Number(i.ordre)) : 0,
          actif: i.actif !== false,
        };
        const { error } = i.id
          ? await supabaseAdmin.from("intervenants").update(ligne).eq("id", i.id)
          : await supabaseAdmin.from("intervenants").insert(ligne);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }
      case "intervenant_supprimer": {
        // Retiré des séances à venir ; gardé (désactivé) s'il apparaît dans des séances passées
        const { count } = await supabaseAdmin
          .from("seances").select("id", { count: "exact", head: true }).contains("intervenant_ids", [body.id]);
        if ((count ?? 0) > 0) {
          const { error } = await supabaseAdmin.from("intervenants").update({ actif: false }).eq("id", body.id);
          if (error) return erreur(error.message, 500);
          return NextResponse.json({ success: true, desactive: true });
        }
        const { error } = await supabaseAdmin.from("intervenants").delete().eq("id", body.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      default:
        return erreur("Action inconnue");
    }
  } catch (e) {
    console.error("Programme error:", e);
    return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
  }
}