// app/candidature/dossier/[id]/page.tsx
// Inscription en deux temps — TEMPS 2 (18/11/2026) : compléter le dossier.
// Réservé au compte qui a fait la demande. Sans connexion → page /connexion,
// qui renvoie ici une fois connecté·e.

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { COLONNES_DOSSIER } from "@/lib/dossier";
import { chargerGroupes, parcoursParSlug } from "@/lib/catalogue-serveur";
import { groupesDemandes } from "@/lib/groupes";
import { optionsChoisies } from "@/lib/tarifs";
import DossierCandidatureClient from "./DossierCandidatureClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Compléter le dossier — Crea'Star",
};

export default async function DossierCandidaturePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(`/candidature/dossier/${id}`)}`);

  const { data: c } = await supabaseAdmin
    .from("candidatures")
    .select(`id, user_id, statut, prenom, nom, telephone, tranche, jours_possibles, groupes_souhaites, options, pack_studio_artistes, ${COLONNES_DOSSIER}`)
    .eq("id", id)
    .maybeSingle();

  if (!c || c.user_id !== user.id) notFound();

  // Ce que demande la fiche du parcours (Direction → Parcours & groupes)
  const [fiche, groupes] = await Promise.all([parcoursParSlug(c.parcours), chargerGroupes(true)]);
  const choisies = optionsChoisies(c as any, fiche);

  return (
    <DossierCandidatureClient
      candidature={{
        id: c.id,
        statut: c.statut,
        prenom: c.prenom,
        nom: c.nom,
        email: user.email ?? "",
        telephone: c.telephone ?? "",
        parcoursNom: fiche?.nom ?? c.parcours,
        groupes: groupesDemandes(c as any, groupes.filter((g) => g.parcours_id === fiche?.id)),
        options: (fiche?.options ?? []).filter((o) => choisies.includes(o.cle)).map((o) => o.libelle),
        regles: fiche ? { criteres: fiche.criteres, video_requise: fiche.video_requise } : null,
        videoConsigne: fiche?.video_consigne ?? null,
        dossier: {
          parcours: c.parcours,
          pourquoi: c.pourquoi, projet: c.projet, esprit_creastar: c.esprit_creastar,
          eval_chant: c.eval_chant, eval_danse: c.eval_danse, eval_theatre: c.eval_theatre,
          eval_ecriture: c.eval_ecriture, eval_scenique: c.eval_scenique, eval_studio: c.eval_studio,
          evals: c.evals,
          video_url: c.video_url, video_link: c.video_link,
          droit_image: c.droit_image, infos_sante: c.infos_sante,
          reduction_menage_demandee: c.reduction_menage_demandee,
          justificatif_menage_path: c.justificatif_menage_path,
        },
      }}
    />
  );
}