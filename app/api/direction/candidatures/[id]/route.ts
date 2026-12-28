
// // app/api/direction/candidatures/[id]/route.ts
// // Actions de la direction sur une candidature (réécrit le 02/12/2026 : ce
// // fichier contenait par erreur une ancienne copie de la route de réservation
// // des cours individuels, d'où l'erreur 405 sur « Accepter »).
// //
// // PATCH { action: "accepter" }                         → validee + mail
// // PATCH { action: "liste_attente" }                    → liste_attente (+ libère la place) + mail
// // PATCH { action: "refuser" }                          → refusee + mail
// // PATCH { action: "info_complementaire", emailObjet, emailContenu } → mail libre + info_complementaire
// // PATCH { action: "notes_internes", notes }            → note interne
// // PATCH { action: "supprimer_note", noteId }           → supprime une note
// // PATCH { action: "assigner_groupe", groupeId }        → place l'élève dans un groupe
// // PATCH { action: "retirer_groupe" }                   → le retire du groupe
// // PATCH { action: "proposer_place", delaiJours }       → place_proposee + date limite + mail
// //
// // Appelé par la fiche candidature (CandidatureDetailClient) et l'écran Groupes
// // (GroupesClient). Chaque action est tracée dans l'historique de la fiche
// // (table notes_direction). Les mails ne font jamais échouer l'action.

// import { NextRequest, NextResponse } from "next/server";
// import { Resend } from "resend";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { PARCOURS_LABELS } from "@/lib/grille";

// // Créé à la première utilisation (sinon le build échoue sans la variable)
// let _resend: Resend | null = null;
// const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));

// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
// const esc = (s: unknown) =>
//   String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
// const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";

// async function checkDirection() {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) return null;
//   const { data: profile } = await supabaseAdmin
//     .from("profiles").select("role, prenom, nom").eq("id", user.id).single();
//   if (profile?.role !== "direction") return null;
//   return { id: user.id, prenom: profile.prenom ?? "", nom: profile.nom ?? "" };
// }

// async function noter(candidatureId: string, auteurId: string, contenu: string, type: "action" | "email" | "note" = "action") {
//   const { error } = await supabaseAdmin
//     .from("notes_direction")
//     .insert({ candidature_id: candidatureId, auteur_id: auteurId, contenu, type });
//   if (error) console.error("Note direction error:", error);
// }

// // Adresse de la famille : celle de la candidature, sinon celle du compte
// async function emailFamille(c: any): Promise<string | null> {
//   if (c.email) return c.email;
//   if (!c.user_id) return null;
//   const { data } = await supabaseAdmin.auth.admin.getUserById(c.user_id);
//   return data?.user?.email ?? null;
// }

// async function envoyerMail(c: any, sujet: string, titre: string, corpsHtml: string, bouton?: { label: string; href: string }) {
//   try {
//     const to = await emailFamille(c);
//     if (!to) return;
//     await resend().emails.send({
//       from: process.env.RESEND_FROM_EMAIL!,
//       to,
//       replyTo: process.env.RESEND_TO_EMAIL,
//       subject: sujet,
//       html: `
//         <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
//           <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
//             <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
//             <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">${esc(titre)}</h1>
//           </div>
//           <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
//             <div style="font-size:15px;line-height:1.7;margin:0 0 20px;">${corpsHtml}</div>
//             ${bouton ? `<a href="${bouton.href}" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">${esc(bouton.label)}</a>` : ""}
//             <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
//           </div>
//         </div>`,
//     });
//   } catch (e) {
//     console.error("Mail candidature error:", e);
//   }
// }

// export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
//   try {
//     const direction = await checkDirection();
//     if (!direction) return erreur("Non autorisé", 403);

//     const { id } = await params;
//     const body = await req.json().catch(() => null);
//     if (!body?.action) return erreur("Action manquante");

//     const { data: c } = await supabaseAdmin
//       .from("candidatures")
//       .select("id, user_id, email, prenom, nom, parcours, statut, groupe_inscription_id")
//       .eq("id", id)
//       .maybeSingle();
//     if (!c) return erreur("Candidature introuvable", 404);

//     const parcours = PARCOURS_LABELS[c.parcours] ?? c.parcours;
//     const qui = `${direction.prenom} ${direction.nom}`.trim() || "la direction";
//     const espace = { label: "Suivre ma candidature", href: `${siteUrl()}/plateforme/dashboard` };

//     const majStatut = async (maj: Record<string, unknown>) => {
//       const { error } = await supabaseAdmin.from("candidatures").update(maj).eq("id", id);
//       if (error) throw new Error(error.message);
//     };

//     switch (body.action) {
//       // ── Accepter ───────────────────────────────────────────────────────────
//       case "accepter": {
//         await majStatut({ statut: "validee" });
//         await noter(id, direction.id, `✅ Candidature acceptée par ${qui}`);
//         await envoyerMail(
//           c,
//           `Crea'Star — la candidature de ${c.prenom} est acceptée !`,
//           `Bienvenue, ${c.prenom} !`,
//           `<p style="margin:0 0 12px;">Bonne nouvelle : la candidature de <strong>${esc(c.prenom)}</strong> pour le parcours
//            <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong> est acceptée.</p>
//            <p style="margin:0;">Prochaine étape : l'<strong>acompte</strong>, qui réserve la place et est déduit du prix de l'année.
//            Tu reçois le lien de paiement par mail. Tu peux suivre chaque étape depuis ton espace.</p>`,
//           espace,
//         );
//         break;
//       }

//       // ── Liste d'attente (aussi : libérer une place proposée) ───────────────
//       case "liste_attente": {
//         await majStatut({ statut: "liste_attente", groupe_inscription_id: null, place_proposee_at: null, place_expire_at: null });
//         await noter(id, direction.id, `🕐 Mis en liste d'attente par ${qui}`);
//         await envoyerMail(
//           c,
//           `Crea'Star — ${c.prenom} est sur liste d'attente`,
//           "Sur liste d'attente",
//           `<p style="margin:0;">Le dossier de <strong>${esc(c.prenom)}</strong> pour le parcours <strong>${esc(parcours)}</strong>
//            est retenu, mais le groupe est complet pour l'instant. On te prévient par mail dès qu'une place se libère.</p>`,
//           espace,
//         );
//         break;
//       }

//       // ── Refuser ────────────────────────────────────────────────────────────
//       case "refuser": {
//         await majStatut({ statut: "refusee", groupe_inscription_id: null, place_proposee_at: null, place_expire_at: null });
//         await noter(id, direction.id, `❌ Candidature refusée par ${qui}`);
//         await envoyerMail(
//           c,
//           `Crea'Star — ta candidature pour le parcours ${parcours}`,
//           "Merci pour ta candidature",
//           `<p style="margin:0 0 12px;">Merci pour l'intérêt porté au parcours <strong>${esc(parcours)}</strong>.
//            Après lecture attentive du dossier de <strong>${esc(c.prenom)}</strong>, nous ne pouvons pas lui proposer de place cette année.</p>
//            <p style="margin:0;">Nos stages, workshops et cours individuels restent ouverts : on serait ravis de t'y retrouver.</p>`,
//         );
//         break;
//       }

//       // ── Mail libre de la direction (demande d'info) ────────────────────────
//       case "info_complementaire": {
//         const objet = typeof body.emailObjet === "string" ? body.emailObjet.trim().slice(0, 200) : "";
//         const contenu = typeof body.emailContenu === "string" ? body.emailContenu.trim().slice(0, 10000) : "";
//         if (!objet || !contenu) return erreur("L'objet et le message sont obligatoires");
//         const to = await emailFamille(c);
//         if (!to) return erreur("Aucune adresse mail pour cette candidature");
//         try {
//           await resend().emails.send({
//             from: process.env.RESEND_FROM_EMAIL!,
//             to,
//             replyTo: process.env.RESEND_TO_EMAIL,
//             subject: objet,
//             text: contenu,
//           });
//         } catch (e) {
//           console.error("Mail info complémentaire error:", e);
//           return erreur("Le mail n'a pas pu partir, réessaie dans un instant", 502);
//         }
//         // Le statut ne change que pendant l'examen du dossier
//         if (["en_attente", "info_complementaire"].includes(c.statut)) await majStatut({ statut: "info_complementaire" });
//         await noter(id, direction.id, `📧 EMAIL ENVOYÉ\n\nObjet : ${objet}\n\n${contenu}`, "email");
//         await noter(id, direction.id, `📬 Mail envoyé par ${qui}`);
//         break;
//       }

//       // ── Notes internes ─────────────────────────────────────────────────────
//       case "notes_internes": {
//         const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 5000) : "";
//         if (!notes) return erreur("Note vide");
//         const { error } = await supabaseAdmin
//           .from("notes_direction")
//           .insert({ candidature_id: id, auteur_id: direction.id, contenu: notes, type: "note" });
//         if (error) return erreur(error.message, 500);
//         break;
//       }

//       case "supprimer_note": {
//         if (!body.noteId) return erreur("Note manquante");
//         const { error } = await supabaseAdmin
//           .from("notes_direction").delete().eq("id", body.noteId).eq("candidature_id", id);
//         if (error) return erreur(error.message, 500);
//         break;
//       }

//       // ── Groupes ────────────────────────────────────────────────────────────
//       case "assigner_groupe": {
//         if (!body.groupeId) return erreur("Groupe manquant");
//         const { data: groupe } = await supabaseAdmin
//           .from("groupes_inscription").select("id, nom, places_max").eq("id", body.groupeId).maybeSingle();
//         if (!groupe) return erreur("Groupe introuvable", 404);
//         if (c.groupe_inscription_id !== groupe.id) {
//           const { count } = await supabaseAdmin
//             .from("candidatures")
//             .select("id", { count: "exact", head: true })
//             .eq("groupe_inscription_id", groupe.id)
//             .in("statut", ["validee", "place_proposee", "place_reservee", "groupe_confirme", "inscrit"]);
//           if ((count ?? 0) >= groupe.places_max) return erreur(`Le groupe ${groupe.nom} est complet`, 409);
//         }
//         await majStatut({ groupe_inscription_id: groupe.id });
//         await noter(id, direction.id, `👥 Placé·e dans le groupe ${groupe.nom} par ${qui}`);
//         break;
//       }

//       case "retirer_groupe": {
//         await majStatut({
//           groupe_inscription_id: null,
//           place_proposee_at: null,
//           place_expire_at: null,
//           ...(c.statut === "place_proposee" ? { statut: "validee" } : {}),
//         });
//         await noter(id, direction.id, `↩️ Retiré·e de son groupe par ${qui}`);
//         break;
//       }

//       case "proposer_place": {
//         if (!c.groupe_inscription_id) return erreur("Place d'abord l'élève dans un groupe");
//         const jours = Math.min(Math.max(parseInt(body.delaiJours) || 5, 1), 60);
//         const maintenant = new Date();
//         const limite = new Date(maintenant.getTime() + jours * 24 * 60 * 60 * 1000);
//         await majStatut({ statut: "place_proposee", place_proposee_at: maintenant.toISOString(), place_expire_at: limite.toISOString() });
//         await noter(id, direction.id, `🎟️ Place proposée par ${qui} · réponse attendue avant le ${limite.toLocaleDateString("fr-BE")}`);
//         await envoyerMail(
//           c,
//           `Crea'Star — une place pour ${c.prenom} dans le parcours ${parcours}`,
//           "Une place t'attend !",
//           `<p style="margin:0 0 12px;">Une place est disponible pour <strong>${esc(c.prenom)}</strong> dans le parcours
//            <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong>.</p>
//            <p style="margin:0;">Réponds à ce mail avant le <strong>${limite.toLocaleDateString("fr-BE", { day: "numeric", month: "long" })}</strong>
//            pour la garder. Passé ce délai, elle sera proposée à la personne suivante.</p>`,
//           espace,
//         );
//         break;
//       }

//       default:
//         return erreur("Action inconnue");
//     }

//     return NextResponse.json({ success: true });
//   } catch (e) {
//     console.error("Action candidature error:", e);
//     return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
//   }
// }

// app/api/direction/candidatures/[id]/route.ts
// Actions de la direction sur une candidature (réécrit le 02/12/2026 : ce
// fichier contenait par erreur une ancienne copie de la route de réservation
// des cours individuels, d'où l'erreur 405 sur « Accepter »).
//
// PATCH { action: "accepter" }                         → validee + mail
// PATCH { action: "liste_attente" }                    → liste_attente (+ libère la place) + mail
// PATCH { action: "refuser" }                          → refusee + mail
// PATCH { action: "info_complementaire", emailObjet, emailContenu } → mail libre + info_complementaire
// PATCH { action: "notes_internes", notes }            → note interne
// PATCH { action: "supprimer_note", noteId }           → supprime une note
// PATCH { action: "assigner_groupe", groupeId }        → place l'élève dans un groupe
// PATCH { action: "retirer_groupe" }                   → le retire du groupe
// PATCH { action: "proposer_place", delaiJours }       → place_proposee + date limite + mail
//
// Appelé par la fiche candidature (CandidatureDetailClient) et l'écran Groupes
// (GroupesClient). Chaque action est tracée dans l'historique de la fiche
// (table notes_direction). Les mails ne font jamais échouer l'action.

import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { nomDuParcours } from "@/lib/catalogue-serveur";
import { recapCandidature, recapHtml } from "@/lib/acompte";
import { euros } from "@/lib/tarifs";

// Créé à la première utilisation (sinon le build échoue sans la variable)
let _resend: Resend | null = null;
const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";

async function checkDirection() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin
    .from("profiles").select("role, prenom, nom").eq("id", user.id).single();
  if (profile?.role !== "direction") return null;
  return { id: user.id, prenom: profile.prenom ?? "", nom: profile.nom ?? "" };
}

async function noter(candidatureId: string, auteurId: string, contenu: string, type: "action" | "email" | "note" = "action") {
  const { error } = await supabaseAdmin
    .from("notes_direction")
    .insert({ candidature_id: candidatureId, auteur_id: auteurId, contenu, type });
  if (error) console.error("Note direction error:", error);
}

// Adresse de la famille : celle de la candidature, sinon celle du compte
async function emailFamille(c: any): Promise<string | null> {
  if (c.email) return c.email;
  if (!c.user_id) return null;
  const { data } = await supabaseAdmin.auth.admin.getUserById(c.user_id);
  return data?.user?.email ?? null;
}

async function envoyerMail(c: any, sujet: string, titre: string, corpsHtml: string, bouton?: { label: string; href: string }) {
  try {
    const to = await emailFamille(c);
    if (!to) return;
    await resend().emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to,
      replyTo: process.env.RESEND_TO_EMAIL,
      subject: sujet,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
          <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
            <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
            <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">${esc(titre)}</h1>
          </div>
          <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
            <div style="font-size:15px;line-height:1.7;margin:0 0 20px;">${corpsHtml}</div>
            ${bouton ? `<a href="${bouton.href}" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">${esc(bouton.label)}</a>` : ""}
            <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
          </div>
        </div>`,
    });
  } catch (e) {
    console.error("Mail candidature error:", e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const direction = await checkDirection();
    if (!direction) return erreur("Non autorisé", 403);

    const { id } = await params;
    const body = await req.json().catch(() => null);
    if (!body?.action) return erreur("Action manquante");

    const { data: c } = await supabaseAdmin
      .from("candidatures")
      .select("id, user_id, email, prenom, nom, parcours, statut, groupe_inscription_id, pack_studio_artistes, options")
      .eq("id", id)
      .maybeSingle();
    if (!c) return erreur("Candidature introuvable", 404);

    const parcours = await nomDuParcours(c.parcours);
    const qui = `${direction.prenom} ${direction.nom}`.trim() || "la direction";
    const espace = { label: "Suivre ma candidature", href: `${siteUrl()}/plateforme/dashboard` };

    const majStatut = async (maj: Record<string, unknown>) => {
      const { error } = await supabaseAdmin.from("candidatures").update(maj).eq("id", id);
      if (error) throw new Error(error.message);
    };

    switch (body.action) {
      // ── Accepter ───────────────────────────────────────────────────────────
      case "accepter": {
        await majStatut({ statut: "validee" });
        await noter(id, direction.id, `✅ Candidature acceptée par ${qui}`);
        // Le prix est calculé avec les remises déjà saisies dans la fiche :
        // ajoute les remises AVANT d'accepter pour qu'elles figurent dans le mail
        // (la carte du compte élève, elle, est toujours à jour).
        const recap = await recapCandidature(c);
        await envoyerMail(
          c,
          `Crea'Star — la candidature de ${c.prenom} est acceptée !`,
          `Bienvenue, ${c.prenom} !`,
          `<p style="margin:0 0 12px;">Bonne nouvelle : la candidature de <strong>${esc(c.prenom)}</strong> pour le parcours
           <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong> est acceptée.</p>
           <p style="margin:0 0 12px;">Prochaine étape : l'<strong>acompte</strong>${recap ? ` de <strong>${euros(recap.acompte)}</strong>` : ""},
           qui réserve la place. Il est déduit du total de l'année.</p>
           ${recap ? recapHtml(recap, euros) : ""}
           <p style="margin:0;">Tu le paies en ligne (Bancontact) depuis ton espace, en un clic.</p>`,
          { label: "Payer l'acompte", href: `${siteUrl()}/plateforme/dashboard` },
        );
        break;
      }

      // ── Liste d'attente (aussi : libérer une place proposée) ───────────────
      case "liste_attente": {
        await majStatut({ statut: "liste_attente", groupe_inscription_id: null, place_proposee_at: null, place_expire_at: null });
        await noter(id, direction.id, `🕐 Mis en liste d'attente par ${qui}`);
        await envoyerMail(
          c,
          `Crea'Star — ${c.prenom} est sur liste d'attente`,
          "Sur liste d'attente",
          `<p style="margin:0;">Le dossier de <strong>${esc(c.prenom)}</strong> pour le parcours <strong>${esc(parcours)}</strong>
           est retenu, mais le groupe est complet pour l'instant. On te prévient par mail dès qu'une place se libère.</p>`,
          espace,
        );
        break;
      }

      // ── Refuser ────────────────────────────────────────────────────────────
      case "refuser": {
        await majStatut({ statut: "refusee", groupe_inscription_id: null, place_proposee_at: null, place_expire_at: null });
        await noter(id, direction.id, `❌ Candidature refusée par ${qui}`);
        await envoyerMail(
          c,
          `Crea'Star — ta candidature pour le parcours ${parcours}`,
          "Merci pour ta candidature",
          `<p style="margin:0 0 12px;">Merci pour l'intérêt porté au parcours <strong>${esc(parcours)}</strong>.
           Après lecture attentive du dossier de <strong>${esc(c.prenom)}</strong>, nous ne pouvons pas lui proposer de place cette année.</p>
           <p style="margin:0;">Nos stages, workshops et cours individuels restent ouverts : on serait ravis de t'y retrouver.</p>`,
        );
        break;
      }

      // ── Mail libre de la direction (demande d'info) ────────────────────────
      case "info_complementaire": {
        const objet = typeof body.emailObjet === "string" ? body.emailObjet.trim().slice(0, 200) : "";
        const contenu = typeof body.emailContenu === "string" ? body.emailContenu.trim().slice(0, 10000) : "";
        if (!objet || !contenu) return erreur("L'objet et le message sont obligatoires");
        const to = await emailFamille(c);
        if (!to) return erreur("Aucune adresse mail pour cette candidature");
        try {
          await resend().emails.send({
            from: process.env.RESEND_FROM_EMAIL!,
            to,
            replyTo: process.env.RESEND_TO_EMAIL,
            subject: objet,
            text: contenu,
          });
        } catch (e) {
          console.error("Mail info complémentaire error:", e);
          return erreur("Le mail n'a pas pu partir, réessaie dans un instant", 502);
        }
        // Le statut ne change que pendant l'examen du dossier
        if (["en_attente", "info_complementaire"].includes(c.statut)) await majStatut({ statut: "info_complementaire" });
        await noter(id, direction.id, `📧 EMAIL ENVOYÉ\n\nObjet : ${objet}\n\n${contenu}`, "email");
        await noter(id, direction.id, `📬 Mail envoyé par ${qui}`);
        break;
      }

      // ── Notes internes ─────────────────────────────────────────────────────
      case "notes_internes": {
        const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 5000) : "";
        if (!notes) return erreur("Note vide");
        const { error } = await supabaseAdmin
          .from("notes_direction")
          .insert({ candidature_id: id, auteur_id: direction.id, contenu: notes, type: "note" });
        if (error) return erreur(error.message, 500);
        break;
      }

      case "supprimer_note": {
        if (!body.noteId) return erreur("Note manquante");
        const { error } = await supabaseAdmin
          .from("notes_direction").delete().eq("id", body.noteId).eq("candidature_id", id);
        if (error) return erreur(error.message, 500);
        break;
      }

      // ── Groupes ────────────────────────────────────────────────────────────
      case "assigner_groupe": {
        if (!body.groupeId) return erreur("Groupe manquant");
        const { data: groupe } = await supabaseAdmin
          .from("groupes_inscription").select("id, nom, places_max").eq("id", body.groupeId).maybeSingle();
        if (!groupe) return erreur("Groupe introuvable", 404);
        if (c.groupe_inscription_id !== groupe.id) {
          const { count } = await supabaseAdmin
            .from("candidatures")
            .select("id", { count: "exact", head: true })
            .eq("groupe_inscription_id", groupe.id)
            .in("statut", ["validee", "place_proposee", "place_reservee", "groupe_confirme", "inscrit"]);
          if ((count ?? 0) >= groupe.places_max) return erreur(`Le groupe ${groupe.nom} est complet`, 409);
        }
        await majStatut({ groupe_inscription_id: groupe.id });
        await noter(id, direction.id, `👥 Placé·e dans le groupe ${groupe.nom} par ${qui}`);
        break;
      }

      case "retirer_groupe": {
        await majStatut({
          groupe_inscription_id: null,
          place_proposee_at: null,
          place_expire_at: null,
          ...(c.statut === "place_proposee" ? { statut: "validee" } : {}),
        });
        await noter(id, direction.id, `↩️ Retiré·e de son groupe par ${qui}`);
        break;
      }

      case "proposer_place": {
        if (!c.groupe_inscription_id) return erreur("Place d'abord l'élève dans un groupe");
        const jours = Math.min(Math.max(parseInt(body.delaiJours) || 5, 1), 60);
        const maintenant = new Date();
        const limite = new Date(maintenant.getTime() + jours * 24 * 60 * 60 * 1000);
        await majStatut({ statut: "place_proposee", place_proposee_at: maintenant.toISOString(), place_expire_at: limite.toISOString() });
        await noter(id, direction.id, `🎟️ Place proposée par ${qui} · réponse attendue avant le ${limite.toLocaleDateString("fr-BE")}`);
        await envoyerMail(
          c,
          `Crea'Star — une place pour ${c.prenom} dans le parcours ${parcours}`,
          "Une place t'attend !",
          `<p style="margin:0 0 12px;">Une place est disponible pour <strong>${esc(c.prenom)}</strong> dans le parcours
           <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong>.</p>
           <p style="margin:0;">Réponds à ce mail avant le <strong>${limite.toLocaleDateString("fr-BE", { day: "numeric", month: "long" })}</strong>
           pour la garder. Passé ce délai, elle sera proposée à la personne suivante.</p>`,
          espace,
        );
        break;
      }

      default:
        return erreur("Action inconnue");
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Action candidature error:", e);
    return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
  }
}