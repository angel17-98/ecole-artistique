// // app/plateforme/direction/page.tsx
// // Accueil de la direction, réaménagé le 03/12/2026 :
// //   0. la ligne du temps de l'année (jalons modifiables + dates du calendrier) ;
// //   1. « À faire maintenant » : un compteur par chose qui attend une action,
// //      cliquable vers le bon écran ;
// //   2. les inscriptions en cours, en un coup d'œil ;
// //   3. « Tous les modules » : accès direct à chaque écran (le menu latéral
// //      n'en garde que 5).
// // L'ancien DirectionDashboardClient.tsx n'est plus utilisé (laissé en place).

// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { redirect } from "next/navigation";
// import { jourEffectif } from "@/lib/groupes";
// import AccueilDirectionClient, { type Compteurs } from "./AccueilDirectionClient";
// import type { Jalon, Repere } from "./LigneDuTemps";

// export const dynamic = "force-dynamic";

// export default async function DirectionAccueilPage() {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) redirect("/plateforme/login");

//   const { data: profile } = await supabaseAdmin
//     .from("profiles").select("role, prenom").eq("id", user.id).single();
//   if (profile?.role !== "direction") redirect("/plateforme");

//   const aujourdhui = new Date().toISOString().slice(0, 10);

//   const [{ data: candidatures }, { data: retards }, { count: liens }, { data: jalons }, { data: evenements }] = await Promise.all([
//     supabaseAdmin
//       .from("candidatures")
//       .select("id, parcours, statut, jours_possibles, jour_attribue, tranche_attribuee, tranche, formule_paiement, demande_paiement_at"),
//     supabaseAdmin.from("paiements").select("candidature_id").eq("statut", "a_payer").lt("echeance", aujourdhui),
//     supabaseAdmin.from("liens_famille").select("id", { count: "exact", head: true }).eq("statut", "pending"),
//     // Ligne du temps (03/12/2026) : jalons de la direction + dates clés du calendrier de l'école
//     supabaseAdmin.from("jalons").select("id, titre, date, categorie, fait, note").order("date"),
//     supabaseAdmin
//       .from("calendrier_evenements")
//       .select("titre, type, date_debut")
//       .eq("visible", true)
//       .in("type", ["debut_cours", "fin_cours", "spectacle", "inscriptions"])
//       .order("date_debut"),
//   ]);

//   const reperes: Repere[] = ((evenements ?? []) as any[]).map((e) => ({ titre: e.titre, date: String(e.date_debut).slice(0, 10) }));

//   const c = (candidatures ?? []) as any[];
//   const parStatut = (...s: string[]) => c.filter((x) => s.includes(x.statut));

//   const compteurs: Compteurs = {
//     aExaminer: parStatut("en_attente", "info_complementaire").length,
//     dossiersIncomplets: parStatut("dossier_incomplet").length,
//     acomptesAttendus: parStatut("validee").length,
//     jourAChoisir: parStatut("validee", "place_reservee").filter((x) => !jourEffectif(x)).length,
//     groupesAConfirmer: parStatut("place_reservee").filter((x) => jourEffectif(x)).length,
//     demandesPaiement: parStatut("groupe_confirme").filter((x) => !x.formule_paiement && !x.demande_paiement_at).length,
//     paiementsEnRetard: new Set(((retards ?? []) as any[]).map((r) => r.candidature_id)).size,
//     liensFamille: liens ?? 0,
//     // Vue d'ensemble des inscriptions
//     demandes: c.filter((x) => !["refusee", "annulee", "expiree", "sans_reponse"].includes(x.statut)).length,
//     acceptees: parStatut("validee", "place_reservee", "groupe_confirme", "inscrit").length,
//     placesReservees: parStatut("place_reservee", "groupe_confirme", "inscrit").length,
//     inscrits: parStatut("inscrit").length,
//   };

//   return (
//     <AccueilDirectionClient
//       prenom={profile?.prenom ?? ""}
//       compteurs={compteurs}
//       jalons={(jalons ?? []) as Jalon[]}
//       reperes={reperes}
//       aujourdhui={aujourdhui}
//     />
//   );
// }

// app/plateforme/direction/page.tsx
// Accueil de la direction, réaménagé le 03/12/2026 :
//   0. la ligne du temps de l'année (jalons modifiables + dates du calendrier) ;
//   1. « À faire maintenant » : un compteur par chose qui attend une action,
//      cliquable vers le bon écran ;
//   2. les inscriptions en cours, en un coup d'œil ;
//   3. « Tous les modules » : accès direct à chaque écran (le menu latéral
//      n'en garde que 5).
// L'ancien DirectionDashboardClient.tsx n'est plus utilisé (laissé en place).

import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { redirect } from "next/navigation";
import AccueilDirectionClient, { type Compteurs } from "./AccueilDirectionClient";
import type { Jalon, Repere } from "./LigneDuTemps";

export const dynamic = "force-dynamic";

export default async function DirectionAccueilPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/plateforme/login");

  const { data: profile } = await supabaseAdmin
    .from("profiles").select("role, prenom").eq("id", user.id).single();
  if (profile?.role !== "direction") redirect("/plateforme");

  const aujourdhui = new Date().toISOString().slice(0, 10);

  const [{ data: candidatures }, { data: retards }, { count: liens }, { data: jalons }, { data: evenements }] = await Promise.all([
    supabaseAdmin
      .from("candidatures")
      .select("id, parcours, statut, jours_possibles, jour_attribue, tranche_attribuee, tranche, groupe_id, formule_paiement, demande_paiement_at"),
    supabaseAdmin.from("paiements").select("candidature_id").eq("statut", "a_payer").lt("echeance", aujourdhui),
    supabaseAdmin.from("liens_famille").select("id", { count: "exact", head: true }).eq("statut", "pending"),
    // Ligne du temps (03/12/2026) : jalons de la direction + dates clés du calendrier de l'école
    supabaseAdmin.from("jalons").select("id, titre, date, categorie, fait, note").order("date"),
    supabaseAdmin
      .from("calendrier_evenements")
      .select("titre, type, date_debut")
      .eq("visible", true)
      .in("type", ["debut_cours", "fin_cours", "spectacle", "inscriptions"])
      .order("date_debut"),
  ]);

  const reperes: Repere[] = ((evenements ?? []) as any[]).map((e) => ({ titre: e.titre, date: String(e.date_debut).slice(0, 10) }));

  const c = (candidatures ?? []) as any[];
  const parStatut = (...s: string[]) => c.filter((x) => s.includes(x.statut));

  const compteurs: Compteurs = {
    aExaminer: parStatut("en_attente", "info_complementaire").length,
    dossiersIncomplets: parStatut("dossier_incomplet").length,
    acomptesAttendus: parStatut("validee").length,
    // 03/12 : un élève est « placé » quand il est relié à un groupe du catalogue
    jourAChoisir: parStatut("validee", "place_reservee").filter((x) => !x.groupe_id).length,
    groupesAConfirmer: parStatut("place_reservee").filter((x) => x.groupe_id).length,
    demandesPaiement: parStatut("groupe_confirme").filter((x) => !x.formule_paiement && !x.demande_paiement_at).length,
    paiementsEnRetard: new Set(((retards ?? []) as any[]).map((r) => r.candidature_id)).size,
    liensFamille: liens ?? 0,
    // Vue d'ensemble des inscriptions
    demandes: c.filter((x) => !["refusee", "annulee", "expiree", "sans_reponse"].includes(x.statut)).length,
    acceptees: parStatut("validee", "place_reservee", "groupe_confirme", "inscrit").length,
    placesReservees: parStatut("place_reservee", "groupe_confirme", "inscrit").length,
    inscrits: parStatut("inscrit").length,
  };

  return (
    <AccueilDirectionClient
      prenom={profile?.prenom ?? ""}
      compteurs={compteurs}
      jalons={(jalons ?? []) as Jalon[]}
      reperes={reperes}
      aujourdhui={aujourdhui}
    />
  );
}