// app/api/direction/reglages/route.ts
// Direction → Réglages (03/12/2026). POST { cle, valeur } enregistre un réglage
// de la table `parametres` (uniquement ceux listés dans lib/parametres.ts).

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { PARAMETRE_PAR_CLE } from "@/lib/parametres";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return erreur("Non autorisé", 403);
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "direction") return erreur("Non autorisé", 403);

  const body = await req.json().catch(() => null);
  const def = PARAMETRE_PAR_CLE[body?.cle];
  if (!def) return erreur("Réglage inconnu");
  const valeur = Number(String(body.valeur).replace(",", "."));
  if (!Number.isFinite(valeur) || valeur < def.min || valeur > def.max) {
    return erreur(`${def.label} : entre ${def.min} et ${def.max} ${def.unite}`);
  }

  // Mise à jour, ou création si le réglage n'existe pas encore en base
  const { data: existant } = await supabaseAdmin.from("parametres").select("cle").eq("cle", def.cle).maybeSingle();
  const { error } = existant
    ? await supabaseAdmin.from("parametres").update({ valeur: String(valeur) }).eq("cle", def.cle)
    : await supabaseAdmin.from("parametres").insert({ cle: def.cle, valeur: String(valeur) });
  if (error) return erreur(error.message, 500);

  return NextResponse.json({ success: true, valeur });
}