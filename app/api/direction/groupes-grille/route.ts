// app/api/direction/groupes-grille/route.ts
// Écran Groupes (03/12/2026, catalogue étape 2) : les vrais groupes de
// Direction → Parcours & groupes.
//
// POST { action: "placer", candidatureId, groupeId }   (groupeId null = remettre « à placer »)
//      → relie l'élève au groupe. Le statut ne change pas : un élève déjà confirmé
//        ou inscrit garde ses paiements, et sa famille reçoit un mail du changement.
// POST { action: "confirmer", groupeId }
//      → chaque élève du groupe dont l'acompte est payé passe à « groupe_confirme »
//        et reçoit un mail (jour, horaire, suite). Les autres ne sont pas touchés.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { COLONNES_GROUPE, versGroupe } from "@/lib/catalogue-serveur";
import { agesTexte, horaireGroupe, JOURS, JOURS_ID, libelleGroupeComplet, type GroupeCatalogue } from "@/lib/catalogue";
import { recapCandidature } from "@/lib/acompte";
import { euros } from "@/lib/tarifs";
import { envoyerMail, esc, p, siteUrl, type LigneInfo } from "@/lib/mails";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

async function checkDirection() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin
    .from("profiles").select("role, prenom, nom").eq("id", user.id).single();
  if (profile?.role !== "direction") return null;
  return { id: user.id, qui: `${profile.prenom ?? ""} ${profile.nom ?? ""}`.trim() || "la direction" };
}

async function noter(candidatureId: string, auteurId: string, contenu: string) {
  const { error } = await supabaseAdmin
    .from("notes_direction").insert({ candidature_id: candidatureId, auteur_id: auteurId, contenu, type: "action" });
  if (error) console.error("Note direction (groupes) error:", error);
}

async function lireGroupe(id: string): Promise<(GroupeCatalogue & { parcours: { slug: string; nom: string; abreviation: string } }) | null> {
  const { data } = await supabaseAdmin
    .from("catalogue_groupes").select(`${COLONNES_GROUPE}, parcours:catalogue_parcours(slug, nom, abreviation)`).eq("id", id).maybeSingle();
  return data ? ({ ...versGroupe(data), parcours: (data as any).parcours }) : null;
}

async function emailDe(c: { email?: string | null; user_id?: string | null }) {
  if (c.email) return c.email;
  if (!c.user_id) return null;
  return (await supabaseAdmin.auth.admin.getUserById(c.user_id)).data?.user?.email ?? null;
}

/** Le groupe, pour le tableau des mails */
const infosGroupe = (g: GroupeCatalogue): LigneInfo[] => [
  { libelle: "Jour", valeur: JOURS[g.jour - 1], fort: true },
  { libelle: "Horaire", valeur: esc(horaireGroupe(g)), fort: true },
  { libelle: "Groupe", valeur: esc(g.nom?.trim() || agesTexte(g.age_min, g.age_max)) },
];

export async function POST(req: Request) {
  try {
    const direction = await checkDirection();
    if (!direction) return erreur("Non autorisé", 403);
    const body = await req.json().catch(() => null);
    if (!body?.action) return erreur("Action manquante");

    // ── Placer un élève ───────────────────────────────────────────────────────
    if (body.action === "placer") {
      const { data: c } = await supabaseAdmin
        .from("candidatures")
        .select("id, user_id, email, prenom, parcours, statut, groupe_id")
        .eq("id", body.candidatureId).maybeSingle();
      if (!c) return erreur("Candidature introuvable", 404);

      const g = body.groupeId ? await lireGroupe(body.groupeId) : null;
      if (body.groupeId && !g) return erreur("Groupe introuvable", 404);
      if (g && g.parcours?.slug !== c.parcours) return erreur("Ce groupe n'est pas du même parcours");
      if (!g && ["groupe_confirme", "inscrit"].includes(c.statut)) return erreur("Un élève confirmé ne peut pas rester sans groupe : déplace-le dans un autre groupe");
      if ((c.groupe_id ?? null) === (g?.id ?? null)) return NextResponse.json({ success: true, mailEnvoye: false });

      const avant = c.groupe_id ? await lireGroupe(c.groupe_id) : null;
      // jour_attribue / tranche_attribuee : gardés à jour pour les anciens écrans
      const { error } = await supabaseAdmin.from("candidatures").update({
        groupe_id: g?.id ?? null,
        jour_attribue: g ? JOURS_ID[g.jour - 1] : null,
        tranche_attribuee: g?.tranche ?? null,
      }).eq("id", c.id);
      if (error) return erreur(error.message, 500);

      await noter(c.id, direction.id, `👥 Groupe : ${avant ? libelleGroupeComplet(avant, avant.parcours) : "aucun"} → ${g ? libelleGroupeComplet(g, g.parcours) : "à placer"} (par ${direction.qui})`);

      let mailEnvoye = false;
      if (g && ["groupe_confirme", "inscrit"].includes(c.statut)) {
        try {
          const to = await emailDe(c);
          if (to) {
            await envoyerMail({
              a: to,
              sujet: `Crea'Star — changement de groupe pour ${c.prenom} : ${JOURS[g.jour - 1].toLowerCase()} ${horaireGroupe(g)}`,
              surtitre: g.parcours.nom,
              titre: "Changement de groupe",
              apercu: `Nouvel horaire : ${JOURS[g.jour - 1].toLowerCase()} ${horaireGroupe(g)}.`,
              corps: p(`<strong>${esc(c.prenom)}</strong> change de groupe. Voici son nouvel horaire :`),
              infos: infosGroupe(g),
              suite: p("Rien ne change pour les paiements."),
              bouton: { label: "Voir mon espace", href: `${siteUrl()}/plateforme/dashboard` },
            });
            mailEnvoye = true;
          }
        } catch (e) {
          console.error("Mail changement de groupe error:", e);
        }
      }
      return NextResponse.json({ success: true, mailEnvoye });
    }

    // ── Confirmer un groupe ──────────────────────────────────────────────────
    if (body.action === "confirmer") {
      const g = await lireGroupe(body.groupeId);
      if (!g) return erreur("Groupe introuvable", 404);

      const { data: lignes, error } = await supabaseAdmin
        .from("candidatures")
        .select("id, user_id, email, prenom, nom, parcours, statut, pack_studio_artistes, options")
        .eq("groupe_id", g.id)
        .in("statut", ["validee", "place_reservee"]);
      if (error) return erreur(error.message, 500);

      const membres = (lignes ?? []) as any[];
      const aConfirmer = membres.filter((c) => c.statut === "place_reservee");
      if (aConfirmer.length === 0) return erreur("Aucun élève de ce groupe n'a encore payé son acompte");

      const maintenant = new Date().toISOString();
      for (const c of aConfirmer) {
        const { error: e } = await supabaseAdmin
          .from("candidatures")
          .update({ statut: "groupe_confirme", groupe_confirme_at: maintenant })
          .eq("id", c.id).eq("statut", "place_reservee");
        if (e) { console.error("Confirmation groupe error:", e); continue; }
        await noter(c.id, direction.id, `✅ Groupe confirmé : ${libelleGroupeComplet(g, g.parcours)} (par ${direction.qui})`);

        try {
          const to = await emailDe(c);
          if (!to) continue;
          const recap = await recapCandidature(c);
          await envoyerMail({
            a: to,
            sujet: `Crea'Star — le groupe de ${c.prenom} est confirmé : ${JOURS[g.jour - 1].toLowerCase()} ${horaireGroupe(g)}`,
            surtitre: g.parcours.nom,
            titre: "Le groupe est confirmé !",
            apercu: `${JOURS[g.jour - 1]} ${horaireGroupe(g)}.`,
            corps: p(`C'est officiel : <strong>${esc(c.prenom)}</strong> a son groupe.`),
            infos: infosGroupe(g),
            suite: p(`Prochaine étape : le solde de l'année${recap ? ` (<strong>${euros(recap.solde)}</strong>)` : ""}, à régler en une fois avec réduction ou en 4 fois. Tu reçois la demande de paiement par mail.`),
            bouton: { label: "Suivre l'inscription", href: `${siteUrl()}/plateforme/dashboard` },
          });
        } catch (e) {
          console.error("Mail groupe confirmé error:", e);
        }
      }

      return NextResponse.json({
        success: true,
        confirmes: aConfirmer.length,
        ignores: membres.filter((c) => c.statut === "validee").length,
      });
    }

    return erreur("Action inconnue");
  } catch (e) {
    console.error("Groupes error:", e);
    return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
  }
}