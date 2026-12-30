// app/api/direction/page-parcours/route.ts
// Page publique d'un parcours (30/12/2026). Réservé à la direction.
//
// POST { action: "enregistrer", parcours_id, page } → brouillon, invisible du public
// POST { action: "publier", parcours_id, page }     → le site affiche cette version

import { NextResponse } from "next/server";
import { estDirection } from "@/lib/direction";
import { lecteurVideo, normaliserPage } from "@/lib/page-parcours";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  try {
    if (!(await estDirection())) return erreur("Non autorisé", 403);
    const body = await req.json().catch(() => null);
    if (body?.action !== "enregistrer" && body?.action !== "publier") return erreur("Action inconnue");
    if (!body.page || typeof body.page !== "object") return erreur("Contenu manquant");

    const { data: parcours } = await supabaseAdmin.from("catalogue_parcours").select("id").eq("id", body.parcours_id).maybeSingle();
    if (!parcours) return erreur("Parcours introuvable", 404);

    const page = normaliserPage(body.page);
    const maintenant = new Date().toISOString();
    const publier = body.action === "publier";
    if (publier && page.video.trim() && !lecteurVideo(page.video)) return erreur("Le lien de la vidéo n'est pas reconnu : colle un lien YouTube ou Vimeo");

    const { error } = await supabaseAdmin.from("catalogue_pages").upsert(
      { parcours_id: parcours.id, brouillon: page, updated_at: maintenant, ...(publier ? { publie: page, publie_at: maintenant } : {}) },
      { onConflict: "parcours_id" },
    );
    if (error) {
      console.error("Page de parcours error:", error);
      return erreur("La page n'a pas pu être enregistrée", 500);
    }

    if (publier) {
      // Le formulaire d'inscription et les listes lisent ces deux textes dans la fiche
      const { error: e2 } = await supabaseAdmin.from("catalogue_parcours")
        .update({ accroche: page.accroche.trim() || null, description: page.presentation.trim() || null }).eq("id", parcours.id);
      if (e2) console.error("Accroche du parcours error:", e2);
    }
    return NextResponse.json({ success: true, publie_at: publier ? maintenant : undefined });
  } catch (e) {
    console.error("Page de parcours error:", e);
    return erreur("Erreur serveur", 500);
  }
}