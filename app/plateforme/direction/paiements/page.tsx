// // app/plateforme/direction/paiements/page.tsx
// // Espace direction → Paiements (03/12/2026) : qui a payé quoi, quand, et ce
// // qui reste à payer sur l'année. L'accès est réservé à la direction par
// // app/plateforme/direction/layout.tsx.

// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { remisesParCandidature } from "@/lib/acompte";
// import { calculerPrix, soldeApresAcompte } from "@/lib/tarifs";
// import { lignesPaiement, aujourdhui, enAttenteMollie } from "@/lib/paiements";
// import { jourEffectif, trancheEffective, libelleGroupe } from "@/lib/groupes";
// import { lireParametre } from "@/lib/parametres";
// import PaiementsClient, { type LigneEleve } from "./PaiementsClient";

// export const dynamic = "force-dynamic";

// // ?filtre=retard | a_demander | acompte : ouvre l'écran déjà filtré (liens de l'accueil)
// export default async function PaiementsPage({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
//   const { filtre } = await searchParams;
//   const { data } = await supabaseAdmin
//     .from("candidatures")
//     .select("id, prenom, nom, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, pack_studio_artistes, acompte_montant, acompte_paye_at, formule_paiement, demande_paiement_at")
//     .in("statut", ["validee", "place_reservee", "groupe_confirme", "inscrit"])
//     .order("created_at", { ascending: true });

//   const lignes = (data ?? []) as any[];
//   const ids = lignes.map((c) => c.id);
//   const [remises, paiements, acomptePct] = await Promise.all([
//     remisesParCandidature(ids), lignesPaiement(ids), lireParametre("acompte_pourcentage"),
//   ]);
//   const auj = aujourdhui();

//   const eleves: LigneEleve[] = lignes.map((c) => {
//     const recap = calculerPrix(c.parcours, !!c.pack_studio_artistes, remises[c.id] ?? [], acomptePct);
//     const plan = paiements.filter((p) => p.candidature_id === c.id);
//     const acompte = c.acompte_montant != null ? Number(c.acompte_montant) : null;
//     const payePlan = plan.filter((p) => p.statut === "paye").reduce((s, p) => s + p.montant, 0);
//     const restePlan = plan.filter((p) => p.statut === "a_payer").reduce((s, p) => s + p.montant, 0);
//     const prochaine = plan.find((p) => p.statut === "a_payer") ?? null;
//     const jour = jourEffectif(c);
//     const tranche = trancheEffective(c);

//     // Total dû : avec un échéancier, acompte + lignes (la réduction « une fois » est
//     // déjà dans le montant) ; sans échéancier, le total de l'année après remises.
//     const totalDu = plan.length > 0 ? (acompte ?? 0) + payePlan + restePlan : recap?.total ?? 0;
//     const paye = (acompte ?? 0) + payePlan;
//     const reste = plan.length > 0 ? restePlan : recap ? (acompte != null ? soldeApresAcompte(recap, acompte) : recap.total) : 0;

//     return {
//       id: c.id,
//       eleve: `${c.prenom ?? ""} ${c.nom ?? ""}`.trim(),
//       parcours: c.parcours,
//       statut: c.statut,
//       groupe: jour && tranche ? libelleGroupe(c.parcours, jour, tranche) : null,
//       remises: (recap?.lignes ?? []).filter((l) => l.montant < 0).map((l) => l.libelle),
//       totalDu: Math.round(totalDu * 100) / 100,
//       paye: Math.round(paye * 100) / 100,
//       reste: Math.round(reste * 100) / 100,
//       acompte: acompte != null ? { montant: acompte, le: c.acompte_paye_at } : null,
//       acompteAttendu: acompte == null && recap ? recap.acompte : null,
//       formule: c.formule_paiement ?? null,
//       demandeEnvoyee: c.demande_paiement_at ?? null,
//       prochaine: prochaine
//         ? { montant: prochaine.montant, echeance: prochaine.echeance, retard: prochaine.echeance < auj && !enAttenteMollie(prochaine), enAttente: enAttenteMollie(prochaine), methode: prochaine.methode }
//         : null,
//       lignes: plan.map((p) => ({
//         id: p.id, libelle: p.libelle, montant: p.montant, echeance: p.echeance, statut: p.statut, paye_at: p.paye_at, rappel_at: p.rappel_at,
//         enAttente: enAttenteMollie(p), methode: p.methode,
//       })),
//     };
//   });

//   const filtreInitial = (["retard", "a_demander", "acompte"] as const).find((f) => f === filtre) ?? "tous";
//   return <PaiementsClient eleves={eleves} aujourdhui={auj} filtreInitial={filtreInitial} />;
// }

// app/plateforme/direction/paiements/page.tsx
// Espace direction → Paiements (03/12/2026) : qui a payé quoi, quand, et ce
// qui reste à payer sur l'année. L'accès est réservé à la direction par
// app/plateforme/direction/layout.tsx.

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { remisesParCandidature } from "@/lib/acompte";
import { calculerPrix, optionsChoisies, soldeApresAcompte } from "@/lib/tarifs";
import { lignesPaiement, aujourdhui, enAttenteMollie } from "@/lib/paiements";
import { chargerCatalogue } from "@/lib/catalogue-serveur";
import { libelleGroupeComplet } from "@/lib/catalogue";
import { lireParametre } from "@/lib/parametres";
import PaiementsClient, { type LigneEleve } from "./PaiementsClient";

export const dynamic = "force-dynamic";

// ?filtre=retard | a_demander | acompte : ouvre l'écran déjà filtré (liens de l'accueil)
export default async function PaiementsPage({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  const { filtre } = await searchParams;
  const { data } = await supabaseAdmin
    .from("candidatures")
    .select("id, prenom, nom, parcours, statut, tranche, jours_possibles, jour_attribue, tranche_attribuee, groupe_id, pack_studio_artistes, options, acompte_montant, acompte_paye_at, formule_paiement, demande_paiement_at")
    .in("statut", ["validee", "place_reservee", "groupe_confirme", "inscrit"])
    .order("created_at", { ascending: true });

  const lignes = (data ?? []) as any[];
  const ids = lignes.map((c) => c.id);
  const [remises, paiements, acomptePct, cat] = await Promise.all([
    remisesParCandidature(ids), lignesPaiement(ids), lireParametre("acompte_pourcentage"), chargerCatalogue(),
  ]);
  const auj = aujourdhui();

  const eleves: LigneEleve[] = lignes.map((c) => {
    const p = cat.parSlug[c.parcours] ?? null;
    const recap = calculerPrix(p, optionsChoisies(c, p), remises[c.id] ?? [], acomptePct);
    const plan = paiements.filter((p) => p.candidature_id === c.id);
    const acompte = c.acompte_montant != null ? Number(c.acompte_montant) : null;
    const payePlan = plan.filter((p) => p.statut === "paye").reduce((s, p) => s + p.montant, 0);
    const restePlan = plan.filter((p) => p.statut === "a_payer").reduce((s, p) => s + p.montant, 0);
    const prochaine = plan.find((p) => p.statut === "a_payer") ?? null;

    // Total dû : avec un échéancier, acompte + lignes (la réduction « une fois » est
    // déjà dans le montant) ; sans échéancier, le total de l'année après remises.
    const totalDu = plan.length > 0 ? (acompte ?? 0) + payePlan + restePlan : recap?.total ?? 0;
    const paye = (acompte ?? 0) + payePlan;
    const reste = plan.length > 0 ? restePlan : recap ? (acompte != null ? soldeApresAcompte(recap, acompte) : recap.total) : 0;

    return {
      id: c.id,
      eleve: `${c.prenom ?? ""} ${c.nom ?? ""}`.trim(),
      parcours: c.parcours,
      parcoursNom: p?.nom ?? c.parcours,
      statut: c.statut,
      groupe: c.groupe_id && cat.groupeParId[c.groupe_id] ? libelleGroupeComplet(cat.groupeParId[c.groupe_id]) : null,
      remises: (recap?.lignes ?? []).filter((l) => l.montant < 0).map((l) => l.libelle),
      totalDu: Math.round(totalDu * 100) / 100,
      paye: Math.round(paye * 100) / 100,
      reste: Math.round(reste * 100) / 100,
      acompte: acompte != null ? { montant: acompte, le: c.acompte_paye_at } : null,
      acompteAttendu: acompte == null && recap ? recap.acompte : null,
      formule: c.formule_paiement ?? null,
      demandeEnvoyee: c.demande_paiement_at ?? null,
      prochaine: prochaine
        ? { montant: prochaine.montant, echeance: prochaine.echeance, retard: prochaine.echeance < auj && !enAttenteMollie(prochaine), enAttente: enAttenteMollie(prochaine), methode: prochaine.methode }
        : null,
      lignes: plan.map((p) => ({
        id: p.id, libelle: p.libelle, montant: p.montant, echeance: p.echeance, statut: p.statut, paye_at: p.paye_at, rappel_at: p.rappel_at,
        enAttente: enAttenteMollie(p), methode: p.methode,
      })),
    };
  });

  const filtreInitial = (["retard", "a_demander", "acompte"] as const).find((f) => f === filtre) ?? "tous";
  return <PaiementsClient eleves={eleves} aujourdhui={auj} filtreInitial={filtreInitial} />;
}