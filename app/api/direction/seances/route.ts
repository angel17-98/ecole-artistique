// // app/api/direction/seances/route.ts
// // Séances (03/12/2026).
// //
// // POST { action: "modifier", id, champs, portee: "seule" | "suivantes" }
// //      → modifie la séance, ou elle et toutes les suivantes du même cours.
// //        champs : titre, heure_debut, heure_fin, salle_id, intervenant_ids,
// //        groupes, eleves, exclus, annulee, note (date : « seule » uniquement)
// // POST { action: "ajouter", seance }       → séance ponctuelle (hors programme)
// // POST { action: "supprimer", id }         → séance ponctuelle uniquement
// // POST { action: "publier", jusquau }      → publie toutes les séances jusqu'à cette date
// // POST { action: "presence", seance_id, candidature_id, statut }  → present | absent | excuse | null

// import { NextResponse } from "next/server";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { cleGroupe, tousLesGroupes, type GroupeRef } from "@/lib/seances";

// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
// const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// const heure = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v.slice(0, 5)) ? v.slice(0, 5) : null);
// const dateOk = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
// const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []);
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

// /** Ne garde que les champs fournis, vérifiés */
// function champsValides(c: any): { valeurs: Record<string, unknown> } | { erreur: string } {
//   const v: Record<string, unknown> = {};
//   if ("titre" in c) { const t = texte(c.titre, 120); if (!t) return { erreur: "Le titre est obligatoire" }; v.titre = t; }
//   if ("heure_debut" in c) { const h = heure(c.heure_debut); if (!h) return { erreur: "Heure de début invalide" }; v.heure_debut = h; }
//   if ("heure_fin" in c) { const h = heure(c.heure_fin); if (!h) return { erreur: "Heure de fin invalide" }; v.heure_fin = h; }
//   if (v.heure_debut && v.heure_fin && (v.heure_fin as string) <= (v.heure_debut as string)) return { erreur: "L'heure de fin doit être après l'heure de début" };
//   if ("salle_id" in c) v.salle_id = texte(c.salle_id, 60) || null;
//   if ("intervenant_ids" in c) v.intervenant_ids = ids(c.intervenant_ids);
//   if ("groupes" in c) v.groupes = groupes(c.groupes);
//   if ("eleves" in c) v.eleves = ids(c.eleves);
//   if ("exclus" in c) v.exclus = ids(c.exclus);
//   if ("annulee" in c) v.annulee = c.annulee === true;
//   if ("note" in c) v.note = texte(c.note, 1000) || null;
//   return { valeurs: v };
// }

// export async function POST(req: Request) {
//   try {
//     const user = await checkDirection();
//     if (!user) return erreur("Non autorisé", 403);
//     const body = await req.json().catch(() => null);

//     switch (body?.action) {
//       case "modifier": {
//         const { data: s } = await supabaseAdmin.from("seances").select("id, cours_id, date").eq("id", body.id).maybeSingle();
//         if (!s) return erreur("Séance introuvable", 404);
//         const r = champsValides(body.champs ?? {});
//         if ("erreur" in r) return erreur(r.erreur);
//         const valeurs = { ...r.valeurs, updated_at: new Date().toISOString() };

//         if (body.portee === "suivantes" && s.cours_id) {
//           // L'annulation et la note ne concernent qu'une date : jamais recopiées
//           delete (valeurs as any).annulee;
//           delete (valeurs as any).note;
//           const { data, error } = await supabaseAdmin
//             .from("seances").update(valeurs).eq("cours_id", s.cours_id).gte("date", s.date).select("id");
//           if (error) return erreur(error.message, 500);
//           // Le cours récurrent garde la dernière version (pour les prochaines modifications)
//           const pourCours = { ...r.valeurs };
//           delete (pourCours as any).annulee;
//           delete (pourCours as any).note;
//           if (Object.keys(pourCours).length) await supabaseAdmin.from("cours_recurrents").update(pourCours).eq("id", s.cours_id);
//           return NextResponse.json({ success: true, seances: (data ?? []).length });
//         }

//         if (body.champs && "date" in body.champs) {
//           if (!dateOk(body.champs.date)) return erreur("Date invalide");
//           (valeurs as any).date = body.champs.date;
//         }
//         const { error } = await supabaseAdmin.from("seances").update(valeurs).eq("id", s.id);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true, seances: 1 });
//       }

//       case "ajouter": {
//         const c = body.seance ?? {};
//         if (!dateOk(c.date)) return erreur("Date invalide");
//         const r = champsValides({ titre: c.titre, heure_debut: c.heure_debut, heure_fin: c.heure_fin, salle_id: c.salle_id,
//           intervenant_ids: c.intervenant_ids, groupes: c.groupes, eleves: c.eleves, exclus: c.exclus, note: c.note });
//         if ("erreur" in r) return erreur(r.erreur);
//         const { data, error } = await supabaseAdmin
//           .from("seances").insert({ ...r.valeurs, date: c.date, cours_id: null, publiee: c.publiee === true }).select("id").single();
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true, id: data?.id });
//       }

//       case "supprimer": {
//         const { data: s } = await supabaseAdmin.from("seances").select("id, cours_id").eq("id", body.id).maybeSingle();
//         if (!s) return erreur("Séance introuvable", 404);
//         if (s.cours_id) return erreur("Une séance du programme s'annule (elle reste visible, barrée) plutôt que de se supprimer", 409);
//         const { error } = await supabaseAdmin.from("seances").delete().eq("id", s.id);
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }

//       case "publier": {
//         if (!dateOk(body.jusquau)) return erreur("Date invalide");
//         const { data, error } = await supabaseAdmin
//           .from("seances").update({ publiee: true }).eq("publiee", false).lte("date", body.jusquau).select("id");
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true, publiees: (data ?? []).length });
//       }

//       case "presence": {
//         if (!body.seance_id || !body.candidature_id) return erreur("Séance ou élève manquant");
//         if (body.statut === null) {
//           const { error } = await supabaseAdmin
//             .from("presences").delete().eq("seance_id", body.seance_id).eq("candidature_id", body.candidature_id);
//           if (error) return erreur(error.message, 500);
//           return NextResponse.json({ success: true });
//         }
//         if (!["present", "absent", "excuse"].includes(body.statut)) return erreur("Statut inconnu");
//         const { error } = await supabaseAdmin.from("presences").upsert(
//           { seance_id: body.seance_id, candidature_id: body.candidature_id, statut: body.statut, saisi_par: user.id, updated_at: new Date().toISOString() },
//           { onConflict: "seance_id,candidature_id" },
//         );
//         if (error) return erreur(error.message, 500);
//         return NextResponse.json({ success: true });
//       }

//       default:
//         return erreur("Action inconnue");
//     }
//   } catch (e) {
//     console.error("Séances error:", e);
//     return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
//   }
// }

// app/api/direction/seances/route.ts
// Séances (03/12/2026).
//
// POST { action: "modifier", id, champs, portee: "seule" | "suivantes" }
//      → modifie la séance, ou elle et toutes les suivantes du même cours.
//        champs : titre, heure_debut, heure_fin, salle_id, intervenant_ids,
//        groupe_ids, eleves, exclus, annulee, note (date : « seule » uniquement)
// POST { action: "ajouter", seance }       → séance ponctuelle (hors programme)
// POST { action: "supprimer", id }         → séance ponctuelle uniquement
// POST { action: "publier", jusquau }      → publie toutes les séances jusqu'à cette date
// POST { action: "presence", seance_id, candidature_id, statut }  → present | absent | excuse | null

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const heure = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v.slice(0, 5)) ? v.slice(0, 5) : null);
const dateOk = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []);


async function checkDirection() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).single();
  return profile?.role === "direction" ? user : null;
}

/** Ne garde que les champs fournis, vérifiés */
function champsValides(c: any): { valeurs: Record<string, unknown> } | { erreur: string } {
  const v: Record<string, unknown> = {};
  if ("titre" in c) { const t = texte(c.titre, 120); if (!t) return { erreur: "Le titre est obligatoire" }; v.titre = t; }
  if ("heure_debut" in c) { const h = heure(c.heure_debut); if (!h) return { erreur: "Heure de début invalide" }; v.heure_debut = h; }
  if ("heure_fin" in c) { const h = heure(c.heure_fin); if (!h) return { erreur: "Heure de fin invalide" }; v.heure_fin = h; }
  if (v.heure_debut && v.heure_fin && (v.heure_fin as string) <= (v.heure_debut as string)) return { erreur: "L'heure de fin doit être après l'heure de début" };
  if ("salle_id" in c) v.salle_id = texte(c.salle_id, 60) || null;
  if ("intervenant_ids" in c) v.intervenant_ids = ids(c.intervenant_ids);
  if ("groupe_ids" in c) v.groupe_ids = ids(c.groupe_ids);
  if ("eleves" in c) v.eleves = ids(c.eleves);
  if ("exclus" in c) v.exclus = ids(c.exclus);
  if ("annulee" in c) v.annulee = c.annulee === true;
  if ("note" in c) v.note = texte(c.note, 1000) || null;
  return { valeurs: v };
}

export async function POST(req: Request) {
  try {
    const user = await checkDirection();
    if (!user) return erreur("Non autorisé", 403);
    const body = await req.json().catch(() => null);

    switch (body?.action) {
      case "modifier": {
        const { data: s } = await supabaseAdmin.from("seances").select("id, cours_id, date").eq("id", body.id).maybeSingle();
        if (!s) return erreur("Séance introuvable", 404);
        const r = champsValides(body.champs ?? {});
        if ("erreur" in r) return erreur(r.erreur);
        const valeurs = { ...r.valeurs, updated_at: new Date().toISOString() };

        if (body.portee === "suivantes" && s.cours_id) {
          // L'annulation et la note ne concernent qu'une date : jamais recopiées
          delete (valeurs as any).annulee;
          delete (valeurs as any).note;
          const { data, error } = await supabaseAdmin
            .from("seances").update(valeurs).eq("cours_id", s.cours_id).gte("date", s.date).select("id");
          if (error) return erreur(error.message, 500);
          // Le cours récurrent garde la dernière version (pour les prochaines modifications)
          const pourCours = { ...r.valeurs };
          delete (pourCours as any).annulee;
          delete (pourCours as any).note;
          if (Object.keys(pourCours).length) await supabaseAdmin.from("cours_recurrents").update(pourCours).eq("id", s.cours_id);
          return NextResponse.json({ success: true, seances: (data ?? []).length });
        }

        if (body.champs && "date" in body.champs) {
          if (!dateOk(body.champs.date)) return erreur("Date invalide");
          (valeurs as any).date = body.champs.date;
        }
        const { error } = await supabaseAdmin.from("seances").update(valeurs).eq("id", s.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true, seances: 1 });
      }

      case "ajouter": {
        const c = body.seance ?? {};
        if (!dateOk(c.date)) return erreur("Date invalide");
        const r = champsValides({ titre: c.titre, heure_debut: c.heure_debut, heure_fin: c.heure_fin, salle_id: c.salle_id,
          intervenant_ids: c.intervenant_ids, groupe_ids: c.groupe_ids, eleves: c.eleves, exclus: c.exclus, note: c.note });
        if ("erreur" in r) return erreur(r.erreur);
        const { data, error } = await supabaseAdmin
          .from("seances").insert({ ...r.valeurs, date: c.date, cours_id: null, publiee: c.publiee === true }).select("id").single();
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true, id: data?.id });
      }

      case "supprimer": {
        const { data: s } = await supabaseAdmin.from("seances").select("id, cours_id").eq("id", body.id).maybeSingle();
        if (!s) return erreur("Séance introuvable", 404);
        if (s.cours_id) return erreur("Une séance du programme s'annule (elle reste visible, barrée) plutôt que de se supprimer", 409);
        const { error } = await supabaseAdmin.from("seances").delete().eq("id", s.id);
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      case "publier": {
        if (!dateOk(body.jusquau)) return erreur("Date invalide");
        const { data, error } = await supabaseAdmin
          .from("seances").update({ publiee: true }).eq("publiee", false).lte("date", body.jusquau).select("id");
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true, publiees: (data ?? []).length });
      }

      case "presence": {
        if (!body.seance_id || !body.candidature_id) return erreur("Séance ou élève manquant");
        if (body.statut === null) {
          const { error } = await supabaseAdmin
            .from("presences").delete().eq("seance_id", body.seance_id).eq("candidature_id", body.candidature_id);
          if (error) return erreur(error.message, 500);
          return NextResponse.json({ success: true });
        }
        if (!["present", "absent", "excuse"].includes(body.statut)) return erreur("Statut inconnu");
        const { error } = await supabaseAdmin.from("presences").upsert(
          { seance_id: body.seance_id, candidature_id: body.candidature_id, statut: body.statut, saisi_par: user.id, updated_at: new Date().toISOString() },
          { onConflict: "seance_id,candidature_id" },
        );
        if (error) return erreur(error.message, 500);
        return NextResponse.json({ success: true });
      }

      default:
        return erreur("Action inconnue");
    }
  } catch (e) {
    console.error("Séances error:", e);
    return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
  }
}