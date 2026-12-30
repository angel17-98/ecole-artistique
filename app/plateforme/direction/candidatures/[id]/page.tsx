// app/plateforme/direction/candidatures/[id]/page.tsx
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { redirect, notFound } from "next/navigation";
import { chargerCatalogue, chargerCriteres } from "@/lib/catalogue-serveur";
import { libelleGroupeComplet } from "@/lib/catalogue";
import { STATUTS_GROUPES, groupesDemandes } from "@/lib/groupes";
import { lireParametre } from "@/lib/parametres";
import { optionsChoisies } from "@/lib/tarifs";
import { valeurEval } from "@/lib/dossier";
import CandidatureDetailClient, { type GroupeFiche } from "./CandidatureDetailClient";

export default async function CandidatureDetailPage(props: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const params = await Promise.resolve(props.params);
  const { id } = params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/plateforme/login");

  const { data: profile } = await supabase
    .from("profiles").select("role, prenom, nom").eq("id", user.id).single();
  if (profile?.role !== "direction") redirect("/plateforme");

  const { data: candidature } = await supabase
    .from("candidatures").select("*").eq("id", id).single();
  if (!candidature) notFound();

  // ── hasAccount via user_id (UUID propre) ──────────────────────────────────
  let hasAccount = false;
  if (candidature.user_id) {
    const { data: profileExists } = await supabaseAdmin
      .from("profiles").select("id").eq("id", candidature.user_id).maybeSingle();
    hasAccount = !!profileExists;
  } else {
    const { data: { users } } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const matchedUser = users.find(u => u.email === candidature.email);
    hasAccount = !!matchedUser;
    if (matchedUser) {
      await supabaseAdmin.from("candidatures")
        .update({ user_id: matchedUser.id }).eq("id", id);
    }
  }

  // ── Parcours, groupes et auto-évaluation : tout vient du catalogue ────────
  const [cat, criteres, capaciteDefaut] = await Promise.all([
    chargerCatalogue(), chargerCriteres(), lireParametre("places_par_groupe"),
  ]);
  const fiche = cat.parSlug[candidature.parcours] ?? null;
  const g = candidature.groupe_id ? cat.groupeParId[candidature.groupe_id] : null;

  let groupe: GroupeFiche | null = null;
  if (g) {
    const { count } = await supabaseAdmin
      .from("candidatures")
      .select("id", { count: "exact", head: true })
      .eq("groupe_id", g.id)
      .in("statut", [...STATUTS_GROUPES]);
    groupe = { nom: libelleGroupeComplet(g), places: g.capacite ?? capaciteDefaut, occupees: count ?? 0 };
  }
  const demandes = groupesDemandes(candidature, fiche ? cat.groupes.filter((x) => x.parcours_id === fiche.id) : []);
  const choisies = optionsChoisies(candidature, fiche);
  const options = (fiche?.options ?? []).filter((o) => choisies.includes(o.cle)).map((o) => o.libelle);

  // Toutes les réponses données, même si la fiche du parcours a changé depuis
  const evaluations = criteres.flatMap((c) => {
    const valeur = valeurEval(candidature, c.cle);
    return valeur === null ? [] : [{ cle: c.cle, label: c.label, valeur, niveau: c.niveaux[valeur - 1] ?? "" }];
  });

  // ── Notes direction ───────────────────────────────────────────────────────
  const { data: notesDiriData } = await supabase
    .from("notes_direction")
    .select("id, contenu, type, created_at, auteur:profiles!auteur_id(prenom, nom)")
    .eq("candidature_id", id)
    .order("created_at", { ascending: true });

  const notesDiri = (notesDiriData ?? []).map((n: any) => ({
    id: n.id,
    contenu: n.contenu,
    type: n.type ?? "note",
    created_at: n.created_at,
    auteur_prenom: n.auteur?.prenom ?? "Direction",
    auteur_nom: n.auteur?.nom ?? "",
  }));

  // ── Rang dans le parcours ─────────────────────────────────────────────────
  const { data: allSameParcours } = await supabase
    .from("candidatures")
    .select("id, created_at")
    .eq("parcours", candidature.parcours)
    .order("created_at", { ascending: true });

  const rang = (allSameParcours ?? []).findIndex(c => c.id === candidature.id) + 1;

  return (
    <CandidatureDetailClient
      candidature={candidature}
      hasAccount={hasAccount}
      rang={rang}
      totalParcours={(allSameParcours ?? []).length}
      notesDiri={notesDiri}
      parcoursNom={fiche?.nom ?? candidature.parcours}
      groupe={groupe}
      groupesDemandes={demandes}
      options={options}
      evaluations={evaluations}
      currentUserPrenom={profile?.prenom ?? "Direction"}
      currentUserNom={profile?.nom ?? ""}
    />
  );
}