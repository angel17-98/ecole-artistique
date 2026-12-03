// app/api/direction/jalons/route.ts
// Ligne du temps de l'accueil direction (03/12/2026).
//
// POST { action: "enregistrer", id?, titre, date, categorie, note?, fait? }  → crée ou modifie
// POST { action: "basculer", id }                                            → fait / pas fait
// POST { action: "supprimer", id }

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";

const CATEGORIES = ["site", "inscriptions", "ecole", "admin"];
const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const texte = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return erreur("Non autorisé", 403);
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "direction") return erreur("Non autorisé", 403);

  const body = await req.json().catch(() => null);

  switch (body?.action) {
    case "enregistrer": {
      const titre = texte(body.titre, 160);
      const date = texte(body.date, 10);
      if (!titre) return erreur("Donne un titre au jalon");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return erreur("Date invalide");
      const ligne = {
        titre, date,
        categorie: CATEGORIES.includes(body.categorie) ? body.categorie : "ecole",
        note: texte(body.note, 500) || null,
        fait: body.fait === true,
      };
      const requete = body.id
        ? supabaseAdmin.from("jalons").update(ligne).eq("id", body.id).select().single()
        : supabaseAdmin.from("jalons").insert(ligne).select().single();
      const { data, error } = await requete;
      if (error) return erreur(error.message, 500);
      return NextResponse.json({ jalon: data });
    }
    case "basculer": {
      const { data: j } = await supabaseAdmin.from("jalons").select("fait").eq("id", body.id).maybeSingle();
      if (!j) return erreur("Jalon introuvable", 404);
      const { error } = await supabaseAdmin.from("jalons").update({ fait: !j.fait }).eq("id", body.id);
      if (error) return erreur(error.message, 500);
      return NextResponse.json({ fait: !j.fait });
    }
    case "supprimer": {
      const { error } = await supabaseAdmin.from("jalons").delete().eq("id", body.id);
      if (error) return erreur(error.message, 500);
      return NextResponse.json({ success: true });
    }
    default:
      return erreur("Action inconnue");
  }
}