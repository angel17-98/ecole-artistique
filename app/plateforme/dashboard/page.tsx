// // app/plateforme/dashboard/page.tsx
// // 02/12/2026 : charge toutes les demandes d'inscription du compte (et plus une
// // seule), avec l'avancement du dossier, le prix après remises et l'acompte,
// // pour le bloc « Mes inscriptions ».
// // Corrige aussi le guillemet manquant dans le filtre des statuts ("annulee").
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { redirect } from "next/navigation";
// import { COLONNES_DOSSIER, SECTIONS, etatDossier, type DonneesDossier } from "@/lib/dossier";
// import { remisesParCandidature } from "@/lib/acompte";
// import { calculerPrix, calculerFormules, soldeApresAcompte } from "@/lib/tarifs";
// import { lignesPaiement, debutsPeriodes, reductionUnique, aujourdhui } from "@/lib/paiements";
// import { jourEffectif, trancheEffective, libelleGroupe } from "@/lib/groupes";
// import { lireParametre } from "@/lib/parametres";
// import DashboardClient from "./DashboardClient";
// import type { DemandeResume } from "./MesDemandes";

// export default async function DashboardPage() {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) redirect("/plateforme/login");

//   const { data: profile } = await supabase
//     .from("profiles")
//     .select("id, prenom, nom, role, telephone, photo_url")
//     .eq("id", user.id)
//     .single();

//   const { data: foyer } = await supabase
//     .from("foyers")
//     .select("id, eleves(id, prenom, nom, statut_premium)")
//     .eq("user_id", user.id)
//     .single();

//   const eleves = foyer?.eleves ?? [];
//   const nbPremium = eleves.filter((e: any) => e.statut_premium).length;

//   // ── Demandes d'inscription du compte (toutes, pas seulement la dernière) ──
//   // Les demandes refusées, annulées ou expirées ne s'affichent pas.
//   const { data: demandesBrutes } = await supabaseAdmin
//     .from("candidatures")
//     .select(`id, prenom, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, pack_studio_artistes, place_expire_at, acompte_montant, created_at, ${COLONNES_DOSSIER}`)
//     .eq("user_id", user.id)
//     .not("statut", "in", '("refusee","sans_reponse","expiree","annulee")')
//     .order("created_at", { ascending: false });

//   const lignes = (demandesBrutes ?? []) as any[];

//   // Prix, remises et acompte (02/12/2026) ; groupe et paiement du solde (03/12/2026)
//   const ids = lignes.map((c) => c.id);
//   const aPayerSolde = lignes.some((c) => ["groupe_confirme", "inscrit"].includes(c.statut));
//   const [remises, paiements, debuts, reduction, acomptePct] = await Promise.all([
//     remisesParCandidature(ids),
//     lignesPaiement(ids),
//     aPayerSolde ? debutsPeriodes() : Promise.resolve([] as string[]),
//     aPayerSolde ? reductionUnique() : Promise.resolve(10),
//     lireParametre("acompte_pourcentage"),
//   ]);

//   const demandes: DemandeResume[] = lignes.map((c) => {
//     const etat = etatDossier(c as DonneesDossier);
//     const recap = calculerPrix(c.parcours, !!c.pack_studio_artistes, remises[c.id] ?? [], acomptePct);
//     const lignesSolde = paiements.filter((p) => p.candidature_id === c.id);
//     const jour = jourEffectif(c);
//     const tranche = trancheEffective(c);
//     return {
//       recap,
//       acomptePaye: c.acompte_montant != null ? Number(c.acompte_montant) : null,
//       groupe: ["groupe_confirme", "inscrit"].includes(c.statut) && jour && tranche ? libelleGroupe(c.parcours, jour, tranche) : null,
//       formules: ["groupe_confirme", "inscrit"].includes(c.statut) && lignesSolde.length === 0 && recap
//         ? calculerFormules(soldeApresAcompte(recap, c.acompte_montant), debuts, reduction, aujourdhui())
//         : null,
//       paiements: lignesSolde.map((p) => ({
//         id: p.id, libelle: p.libelle, montant: p.montant, echeance: p.echeance, statut: p.statut, paye_at: p.paye_at,
//         mollie_statut: p.mollie_statut, methode: p.methode,
//       })),
//       id: c.id,
//       prenom: c.prenom ?? "",
//       parcours: c.parcours,
//       statut: c.statut,
//       tranche: c.tranche ?? null,
//       pack: !!c.pack_studio_artistes,
//       sectionsFaites: SECTIONS.filter((s) => etat[s.id]).length,
//       sectionsTotal: SECTIONS.length,
//       sectionsManquantes: SECTIONS.filter((s) => !etat[s.id]).map((s) => s.titre),
//       placeExpireAt: c.place_expire_at ?? null,
//     };
//   });

//   // Ancienne donnée, gardée pour compatibilité (la plus récente des demandes)
//   const candidature = lignes[0]
//     ? { id: lignes[0].id, parcours: lignes[0].parcours, statut: lignes[0].statut, place_expire_at: lignes[0].place_expire_at ?? null }
//     : null;

//   const { count: totalCandidatures } = await supabase
//     .from("candidatures")
//     .select("id", { count: "exact", head: true });

//   const candidaturesArrondies = totalCandidatures
//     ? Math.floor(totalCandidatures / 10) * 10
//     : 0;

//   // ── Mini-widget Planning (remplace la tuile "Planning" du dashboard) ──────
//   // Chantier du 13/09/2026 : au lieu d'une simple tuile de lien, le dashboard
//   // montre maintenant un aperçu réel de la semaine (mêmes couleurs de statut
//   // que la page Planning) + le prochain cours en détail, avec un bouton vers
//   // le Planning complet.
//   //
//   // Limite connue : ne couvre que les cours individuels (reservations_indiv).
//   // Les cours de parcours annuel (élèves premium) ne sont pas encore inclus
//   // dans cet aperçu — à ajouter si besoin, sur le même modèle que
//   // app/plateforme/planning/page.tsx.
//   type CoursMini = {
//     id: string;
//     discipline: string;
//     date_heure_debut: string;
//     date_heure_fin: string;
//     statut: "planifie" | "annule" | "effectue";
//   };

//   const STATUT_RESERVATION_VERS_COURS: Record<string, CoursMini["statut"]> = {
//     confirmee: "planifie",
//     effectuee: "effectue",
//     annulee_eleve: "annule",
//     annulee_prof: "annule",
//   };

//   const DUREE_COURS_MIN = 45;

//   const eleveIds = eleves.map((e: any) => e.id);
//   let coursSemaine: CoursMini[] = [];
//   let prochainCours: { discipline: string; date_heure_debut: string; prof_prenom?: string; prof_nom?: string } | null = null;

//   if (eleveIds.length > 0) {
//     const { data: reservations } = await supabaseAdmin
//       .from("reservations_indiv")
//       .select(`
//         id, statut,
//         creneau:creneaux(discipline, debut, prof:profs(profile:profiles!profs_user_id_fkey(prenom, nom)))
//       `)
//       .in("eleve_id", eleveIds);

//     const toutes = (reservations ?? [])
//       .filter((r: any) => r.creneau)
//       .map((r: any) => ({
//         id: r.id,
//         discipline: r.creneau.discipline,
//         date_heure_debut: r.creneau.debut,
//         date_heure_fin: new Date(new Date(r.creneau.debut).getTime() + DUREE_COURS_MIN * 60000).toISOString(),
//         statut: STATUT_RESERVATION_VERS_COURS[r.statut] ?? "planifie",
//         prof_prenom: r.creneau.prof?.profile?.prenom,
//         prof_nom: r.creneau.prof?.profile?.nom,
//       }));

//     // 7 prochains jours à partir d'aujourd'hui (pas la semaine civile
//     // lundi-dimanche — un dimanche, ça ne montrerait que le jour même).
//     // Décision d'Angélie le 13/09/2026.
//     const debutFenetre = new Date();
//     debutFenetre.setHours(0, 0, 0, 0);
//     const finFenetre = new Date(debutFenetre);
//     finFenetre.setDate(debutFenetre.getDate() + 6);
//     finFenetre.setHours(23, 59, 59, 999);

//     coursSemaine = toutes
//       .filter((c) => {
//         const d = new Date(c.date_heure_debut);
//         return d >= debutFenetre && d <= finFenetre;
//       })
//       .map(({ id, discipline, date_heure_debut, date_heure_fin, statut }) => ({ id, discipline, date_heure_debut, date_heure_fin, statut }));

//     const prochaines = toutes
//       .filter((c) => c.statut !== "annule" && new Date(c.date_heure_debut).getTime() > Date.now())
//       .sort((a, b) => new Date(a.date_heure_debut).getTime() - new Date(b.date_heure_debut).getTime());

//     prochainCours = prochaines[0]
//       ? {
//           discipline: prochaines[0].discipline,
//           date_heure_debut: prochaines[0].date_heure_debut,
//           prof_prenom: prochaines[0].prof_prenom,
//           prof_nom: prochaines[0].prof_nom,
//         }
//       : null;
//   }

//   return (
//     <DashboardClient
//       profile={profile}
//       nbEleves={eleves.length}
//       nbPremium={nbPremium}
//       candidature={candidature}
//       demandes={demandes}
//       candidaturesArrondies={candidaturesArrondies}
//       coursSemaine={coursSemaine}
//       prochainCours={prochainCours}
//     />
//   );
// }

// app/plateforme/dashboard/page.tsx
// 02/12/2026 : charge toutes les demandes d'inscription du compte (et plus une
// seule), avec l'avancement du dossier, le prix après remises et l'acompte,
// pour le bloc « Mes inscriptions ».
// Corrige aussi le guillemet manquant dans le filtre des statuts ("annulee").
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { redirect } from "next/navigation";
import { COLONNES_DOSSIER, SECTIONS, etatDossier, type DonneesDossier } from "@/lib/dossier";
import { remisesParCandidature } from "@/lib/acompte";
import { calculerPrix, calculerFormules, optionsChoisies, soldeApresAcompte } from "@/lib/tarifs";
import { lignesPaiement, debutsPeriodes, reductionUnique, aujourdhui } from "@/lib/paiements";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import { libelleGroupeComplet } from "@/lib/catalogue";
import { lireParametre } from "@/lib/parametres";
import DashboardClient from "./DashboardClient";
import type { DemandeResume } from "./MesDemandes";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/plateforme/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, prenom, nom, role, telephone, photo_url")
    .eq("id", user.id)
    .single();

  const { data: foyer } = await supabase
    .from("foyers")
    .select("id, eleves(id, prenom, nom, statut_premium)")
    .eq("user_id", user.id)
    .single();

  const eleves = foyer?.eleves ?? [];
  const nbPremium = eleves.filter((e: any) => e.statut_premium).length;

  // ── Demandes d'inscription du compte (toutes, pas seulement la dernière) ──
  // Les demandes refusées, annulées ou expirées ne s'affichent pas.
  const { data: demandesBrutes } = await supabaseAdmin
    .from("candidatures")
    .select(`id, prenom, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, groupe_id, pack_studio_artistes, options, place_expire_at, acompte_montant, created_at, ${COLONNES_DOSSIER}`)
    .eq("user_id", user.id)
    .not("statut", "in", '("refusee","sans_reponse","expiree","annulee")')
    .order("created_at", { ascending: false });

  const lignes = (demandesBrutes ?? []) as any[];

  // Prix, remises et acompte (02/12/2026) ; groupe et paiement du solde (03/12/2026)
  const ids = lignes.map((c) => c.id);
  const aPayerSolde = lignes.some((c) => ["groupe_confirme", "inscrit"].includes(c.statut));
  const [remises, paiements, debuts, reduction, acomptePct, cat] = await Promise.all([
    remisesParCandidature(ids),
    lignesPaiement(ids),
    aPayerSolde ? debutsPeriodes() : Promise.resolve([] as string[]),
    aPayerSolde ? reductionUnique() : Promise.resolve(10),
    lireParametre("acompte_pourcentage"),
    chargerCatalogue(),
  ]);

  const demandes: DemandeResume[] = lignes.map((c) => {
    const etat = etatDossier(c as DonneesDossier);
    const p = cat.parSlug[c.parcours] ?? null;
    const recap = calculerPrix(p, optionsChoisies(c, p), remises[c.id] ?? [], acomptePct);
    const g = c.groupe_id ? cat.groupeParId[c.groupe_id] : null;
    const lignesSolde = paiements.filter((p) => p.candidature_id === c.id);
    return {
      recap,
      acomptePaye: c.acompte_montant != null ? Number(c.acompte_montant) : null,
      groupe: ["groupe_confirme", "inscrit"].includes(c.statut) && g ? libelleGroupeComplet(g) : null,
      parcoursNom: p?.nom ?? c.parcours,
      formules: ["groupe_confirme", "inscrit"].includes(c.statut) && lignesSolde.length === 0 && recap
        ? calculerFormules(soldeApresAcompte(recap, c.acompte_montant), debuts, reduction, aujourdhui())
        : null,
      paiements: lignesSolde.map((p) => ({
        id: p.id, libelle: p.libelle, montant: p.montant, echeance: p.echeance, statut: p.statut, paye_at: p.paye_at,
        mollie_statut: p.mollie_statut, methode: p.methode,
      })),
      id: c.id,
      prenom: c.prenom ?? "",
      parcours: c.parcours,
      statut: c.statut,
      tranche: c.tranche ?? null,
      pack: !!c.pack_studio_artistes,
      sectionsFaites: SECTIONS.filter((s) => etat[s.id]).length,
      sectionsTotal: SECTIONS.length,
      sectionsManquantes: SECTIONS.filter((s) => !etat[s.id]).map((s) => s.titre),
      placeExpireAt: c.place_expire_at ?? null,
    };
  });

  // Ancienne donnée, gardée pour compatibilité (la plus récente des demandes)
  const candidature = lignes[0]
    ? { id: lignes[0].id, parcours: lignes[0].parcours, statut: lignes[0].statut, place_expire_at: lignes[0].place_expire_at ?? null }
    : null;

  const { count: totalCandidatures } = await supabase
    .from("candidatures")
    .select("id", { count: "exact", head: true });

  const candidaturesArrondies = totalCandidatures
    ? Math.floor(totalCandidatures / 10) * 10
    : 0;

  // ── Mini-widget Planning (remplace la tuile "Planning" du dashboard) ──────
  // Chantier du 13/09/2026 : au lieu d'une simple tuile de lien, le dashboard
  // montre maintenant un aperçu réel de la semaine (mêmes couleurs de statut
  // que la page Planning) + le prochain cours en détail, avec un bouton vers
  // le Planning complet.
  //
  // Limite connue : ne couvre que les cours individuels (reservations_indiv).
  // Les cours de parcours annuel (élèves premium) ne sont pas encore inclus
  // dans cet aperçu — à ajouter si besoin, sur le même modèle que
  // app/plateforme/planning/page.tsx.
  type CoursMini = {
    id: string;
    discipline: string;
    date_heure_debut: string;
    date_heure_fin: string;
    statut: "planifie" | "annule" | "effectue";
  };

  const STATUT_RESERVATION_VERS_COURS: Record<string, CoursMini["statut"]> = {
    confirmee: "planifie",
    effectuee: "effectue",
    annulee_eleve: "annule",
    annulee_prof: "annule",
  };

  const DUREE_COURS_MIN = 45;

  const eleveIds = eleves.map((e: any) => e.id);
  let coursSemaine: CoursMini[] = [];
  let prochainCours: { discipline: string; date_heure_debut: string; prof_prenom?: string; prof_nom?: string } | null = null;

  if (eleveIds.length > 0) {
    const { data: reservations } = await supabaseAdmin
      .from("reservations_indiv")
      .select(`
        id, statut,
        creneau:creneaux(discipline, debut, prof:profs(profile:profiles!profs_user_id_fkey(prenom, nom)))
      `)
      .in("eleve_id", eleveIds);

    const toutes = (reservations ?? [])
      .filter((r: any) => r.creneau)
      .map((r: any) => ({
        id: r.id,
        discipline: r.creneau.discipline,
        date_heure_debut: r.creneau.debut,
        date_heure_fin: new Date(new Date(r.creneau.debut).getTime() + DUREE_COURS_MIN * 60000).toISOString(),
        statut: STATUT_RESERVATION_VERS_COURS[r.statut] ?? "planifie",
        prof_prenom: r.creneau.prof?.profile?.prenom,
        prof_nom: r.creneau.prof?.profile?.nom,
      }));

    // 7 prochains jours à partir d'aujourd'hui (pas la semaine civile
    // lundi-dimanche — un dimanche, ça ne montrerait que le jour même).
    // Décision d'Angélie le 13/09/2026.
    const debutFenetre = new Date();
    debutFenetre.setHours(0, 0, 0, 0);
    const finFenetre = new Date(debutFenetre);
    finFenetre.setDate(debutFenetre.getDate() + 6);
    finFenetre.setHours(23, 59, 59, 999);

    coursSemaine = toutes
      .filter((c) => {
        const d = new Date(c.date_heure_debut);
        return d >= debutFenetre && d <= finFenetre;
      })
      .map(({ id, discipline, date_heure_debut, date_heure_fin, statut }) => ({ id, discipline, date_heure_debut, date_heure_fin, statut }));

    const prochaines = toutes
      .filter((c) => c.statut !== "annule" && new Date(c.date_heure_debut).getTime() > Date.now())
      .sort((a, b) => new Date(a.date_heure_debut).getTime() - new Date(b.date_heure_debut).getTime());

    prochainCours = prochaines[0]
      ? {
          discipline: prochaines[0].discipline,
          date_heure_debut: prochaines[0].date_heure_debut,
          prof_prenom: prochaines[0].prof_prenom,
          prof_nom: prochaines[0].prof_nom,
        }
      : null;
  }

  return (
    <DashboardClient
      profile={profile}
      nbEleves={eleves.length}
      nbPremium={nbPremium}
      candidature={candidature}
      demandes={demandes}
      candidaturesArrondies={candidaturesArrondies}
      coursSemaine={coursSemaine}
      prochainCours={prochainCours}
    />
  );
}