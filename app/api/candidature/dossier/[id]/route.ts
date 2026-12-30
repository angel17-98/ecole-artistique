// app/api/candidature/dossier/[id]/route.ts
// Inscription en deux temps — TEMPS 2 (18/11/2026) : compléter le dossier.
//
//   POST { section: "motivation", pourquoi, projet, esprit_creastar }
//   POST { section: "niveau", evals: { cle du critère: 1 à 5 } }
//   POST { section: "video", video_url | video_link }
//   POST { section: "infos", droit_image, infos_sante, reduction_menage, justificatif_path, telephone }
//   POST { action: "envoyer" }   → dossier complet : envoyé à la direction
//
// Chaque section s'enregistre séparément : la famille peut s'arrêter et
// revenir plus tard. Tout est revérifié ici (jamais confiance au navigateur).
// 30/12/2026 (catalogue, étape 3) : disciplines, vidéo, groupes et options
// viennent de la fiche du parcours.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { chargerGroupes, parcoursParSlug } from "@/lib/catalogue-serveur";
import type { ParcoursCatalogue } from "@/lib/catalogue";
import { groupesDemandes } from "@/lib/groupes";
import { optionsChoisies } from "@/lib/tarifs";
import { citation, envoyerMail, esc, mailDirection, p, siteUrl } from "@/lib/mails";
import {
  STATUT_DOSSIER_INCOMPLET, COLONNES_DOSSIER, MIN_POURQUOI, MIN_PROJET, MIN_ESPRIT,
  LIEN_VIDEO_VALIDE, criteresDuDossier, etatDossier, dossierComplet,
  type DonneesDossier,
} from "@/lib/dossier";

const EVALS = ["eval_chant", "eval_danse", "eval_theatre", "eval_ecriture", "eval_scenique", "eval_studio"] as const;

const texte = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

const COLONNES = `id, user_id, statut, prenom, nom, email, telephone, age, tranche, jours_possibles, groupes_souhaites, options, pack_studio_artistes, ${COLONNES_DOSSIER}`;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return erreur("Connexion requise", 401);

    const { id } = await params;
    const { data: c } = await supabaseAdmin.from("candidatures").select(COLONNES).eq("id", id).maybeSingle();
    if (!c || c.user_id !== user.id) return erreur("Dossier introuvable", 404);
    if (c.statut !== STATUT_DOSSIER_INCOMPLET) return erreur("Ce dossier a déjà été envoyé à la direction", 409);

    const body = await req.json().catch(() => ({}));
    const fiche = await parcoursParSlug(c.parcours);

    // ── Envoi final ──────────────────────────────────────────────────────────
    if (body.action === "envoyer") {
      if (!dossierComplet(c as DonneesDossier, fiche)) return erreur("Le dossier n'est pas encore complet");
      const { error } = await supabaseAdmin
        .from("candidatures")
        .update({ statut: "en_attente", dossier_complete_at: new Date().toISOString() })
        .eq("id", id).eq("statut", STATUT_DOSSIER_INCOMPLET);
      if (error) {
        console.error("Envoi dossier error:", error);
        return erreur("Envoi impossible pour l'instant, réessaie dans un instant", 500);
      }
      await envoyerMails(c as any, user.email ?? c.email, fiche);
      return NextResponse.json({ ok: true, envoye: true });
    }

    // ── Enregistrement d'une section ─────────────────────────────────────────
    const maj: Record<string, unknown> = {};

    switch (body.section) {
      case "motivation": {
        const pourquoi = texte(body.pourquoi);
        const projet = texte(body.projet);
        const esprit = texte(body.esprit_creastar);
        if (pourquoi.length < MIN_POURQUOI || projet.length < MIN_PROJET || esprit.length < MIN_ESPRIT) {
          return erreur("Réponds aux trois questions (longueur minimale indiquée sous chaque champ)");
        }
        Object.assign(maj, { pourquoi, projet, esprit_creastar: esprit });
        break;
      }
      case "niveau": {
        const reponses = (body.evals ?? {}) as Record<string, unknown>;
        const evals: Record<string, number> = {};
        for (const critere of criteresDuDossier(c.parcours, fiche)) {
          const v = Number(reponses[critere.cle]);
          if (!Number.isInteger(v) || v < 1 || v > 5) return erreur("Choisis un niveau pour chaque discipline");
          evals[critere.cle] = v;
        }
        maj.evals = evals;
        // Anciennes colonnes, encore lues par le dossier de l'élève
        for (const k of EVALS) maj[k] = evals[k] ?? null;
        break;
      }
      case "video": {
        const videoUrl = texte(body.video_url, 2000) || null;
        const videoLink = texte(body.video_link, 500) || null;
        if (!videoUrl && !videoLink) return erreur("Ajoute une vidéo ou un lien");
        if (videoLink && !LIEN_VIDEO_VALIDE.test(videoLink)) return erreur("Lien vidéo invalide");
        Object.assign(maj, { video_url: videoUrl, video_link: videoLink });
        break;
      }
      case "infos": {
        if (typeof body.droit_image !== "boolean") return erreur("Réponds à la question du droit à l'image");
        const reduction = body.reduction_menage === true;
        let justificatif = texte(body.justificatif_path, 300) || null;
        if (reduction) {
          // Nouveau fichier déposé par CE compte, ou fichier déjà enregistré
          justificatif = justificatif ?? c.justificatif_menage_path;
          if (!justificatif || !justificatif.startsWith(`${user.id}/`)) {
            return erreur("Joins la composition de ménage pour demander la réduction");
          }
        }
        const tel = texte(body.telephone, 40);
        Object.assign(maj, {
          droit_image: body.droit_image,
          infos_sante: texte(body.infos_sante, 2000) || null,
          reduction_menage_demandee: reduction,
          justificatif_menage_path: reduction ? justificatif : null,
          reduction_menage_statut: reduction ? "en_attente" : null,
          ...(tel ? { telephone: tel } : {}),
        });
        break;
      }
      default:
        return erreur("Section inconnue");
    }

    const { data: apres, error } = await supabaseAdmin
      .from("candidatures").update(maj).eq("id", id).select(COLONNES).single();
    if (error || !apres) {
      console.error("Section dossier error:", error);
      return erreur("Enregistrement impossible, réessaie dans un instant", 500);
    }

    return NextResponse.json({
      ok: true,
      etat: etatDossier(apres as DonneesDossier, fiche),
      complet: dossierComplet(apres as DonneesDossier, fiche),
    });
  } catch (err) {
    console.error("Dossier route error:", err);
    return erreur("Erreur serveur", 500);
  }
}

// ─── MAILS À L'ENVOI DU DOSSIER (non bloquants) ──────────────────────────────

async function envoyerMails(c: any, emailFamille: string, fiche: ParcoursCatalogue | null) {
  const parcoursLabel = fiche?.nom ?? c.parcours;
  const groupes = groupesDemandes(c, fiche ? (await chargerGroupes(true)).filter((g) => g.parcours_id === fiche.id) : []);
  const choisies = optionsChoisies(c, fiche);
  const options = (fiche?.options ?? []).filter((o) => choisies.includes(o.cle)).map((o) => o.libelle);

  const piecesJointes: { filename: string; content: Buffer }[] = [];
  if (c.reduction_menage_demandee && c.justificatif_menage_path) {
    try {
      const { data: fichier } = await supabaseAdmin.storage.from("justificatifs").download(c.justificatif_menage_path);
      if (fichier) {
        const ext = c.justificatif_menage_path.split(".").pop() ?? "pdf";
        piecesJointes.push({
          filename: `composition-menage-${c.nom}-${c.prenom}.${ext}`.replace(/[^a-zA-Z0-9._-]/g, "_"),
          content: Buffer.from(await fichier.arrayBuffer()),
        });
      }
    } catch (e) {
      console.error("Pièce jointe justificatif error:", e);
    }
  }

  const mails = [
    envoyerMail({
      a: emailFamille,
      sujet: `Dossier reçu — ${c.prenom} · ${parcoursLabel}`,
      surtitre: parcoursLabel,
      titre: "Dossier bien reçu !",
      apercu: "On le lit avec attention, réponse dans la semaine.",
      corps: p(`Merci ! Le dossier de <strong>${esc(c.prenom)}</strong> est complet et bien arrivé. On lit chaque dossier avec attention : tu reçois notre réponse <strong>dans la semaine</strong>.`),
      infos: [
        ...groupes.map((g, i) => ({ libelle: groupes.length > 1 ? `Groupe possible ${i + 1}` : "Groupe demandé", valeur: esc(g) })),
        ...options.map((o) => ({ libelle: "Option", valeur: esc(o) })),
      ],
      bouton: { label: "Suivre ma candidature", href: `${siteUrl()}/plateforme/dashboard` },
    }),
    envoyerMail({
      a: mailDirection(),
      repondreA: emailFamille,
      sujet: `[Candidature] ${c.prenom} ${c.nom} — ${parcoursLabel}`,
      pieces: piecesJointes,
      interne: true,
      surtitre: `Nouveau dossier complet · ${parcoursLabel}`,
      titre: `${c.prenom} ${c.nom}`,
      corps: citation("Pourquoi ce parcours", c.pourquoi),
      infos: [
        { libelle: "Âge à la rentrée", valeur: `${esc(c.age ?? "—")} ans` },
        { libelle: "Groupes possibles", valeur: groupes.length ? groupes.map(esc).join("<br>") : "—" },
        ...(fiche?.options.length ? [{ libelle: "Options", valeur: options.length ? esc(options.join(", ")) : "Aucune" }] : []),
        { libelle: "Mail", valeur: esc(emailFamille) },
        { libelle: "Téléphone", valeur: esc(c.telephone ?? "—") },
        { libelle: "Droit à l'image", valeur: c.droit_image ? "Accepté" : "<strong>Refusé</strong>" },
        { libelle: "Santé", valeur: esc(c.infos_sante || "—") },
        ...(c.video_link ? [{ libelle: "Vidéo", valeur: `<a href="${esc(c.video_link)}" style="color:#165c47;">Ouvrir le lien</a>` }] : []),
      ],
      encadre: c.reduction_menage_demandee
        ? "<strong>Réduction ménage demandée.</strong> Le justificatif est en pièce jointe, à valider dans la fiche candidature."
        : undefined,
      bouton: { label: "Voir la candidature", href: `${siteUrl()}/plateforme/direction/candidatures/${c.id}` },
    }),
  ];

  (await Promise.allSettled(mails)).forEach((r, i) => {
    if (r.status === "rejected") console.error(`Mail dossier #${i} error:`, r.reason);
  });
}