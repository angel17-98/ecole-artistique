// app/plateforme/direction/candidatures/page.tsx
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { redirect } from "next/navigation";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import { groupesDemandes } from "@/lib/groupes";
import { libelleGroupeComplet } from "@/lib/catalogue";
import CandidaturesListClient from "./CandidaturesListClient";

export default async function CandidaturesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/plateforme/login");

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "direction") redirect("/plateforme");

  // ── Années scolaires ──────────────────────────────────────────────────────
  const { data: annees } = await supabaseAdmin
    .from("annees_scolaires")
    .select("id, libelle, active")
    .order("date_debut", { ascending: false });

  const anneeActive = (annees ?? []).find(a => a.active) ?? annees?.[0] ?? null;

  // ── Candidatures — toutes les années par défaut, filtre côté client ───────
  // On envoie toutes les candidatures au client avec annee_id pour qu'il puisse filtrer
  const { data: candidatures } = await supabaseAdmin
    .from("candidatures")
    .select("*")
    .order("created_at", { ascending: true });

  // Nom du parcours, et groupe attribué (ou, à défaut, groupes demandés)
  const cat = await chargerCatalogue();
  const lignes = (candidatures ?? []).map((c: any) => {
    const g = c.groupe_id ? cat.groupeParId[c.groupe_id] : null;
    const p = cat.parSlug[c.parcours];
    return {
      ...c,
      parcoursNom: p?.nom ?? c.parcours,
      groupeTexte: g ? libelleGroupeComplet(g) : groupesDemandes(c, p ? cat.groupes.filter((x) => x.parcours_id === p.id) : []).join(" ou "),
    };
  });
  const presents = new Set(lignes.map((c) => c.parcours));
  const parcours = [
    ...cat.parcours.filter((p) => !p.archive || presents.has(p.slug)).map((p) => ({ slug: p.slug, nom: p.nom })),
    ...[...presents].filter((s) => !cat.parSlug[s]).map((s) => ({ slug: s, nom: s })),
  ];

  return (
    <CandidaturesListClient
      candidatures={lignes}
      parcours={parcours}
      annees={annees ?? []}
      anneeActiveId={anneeActive?.id ?? ""}
    />
  );
}