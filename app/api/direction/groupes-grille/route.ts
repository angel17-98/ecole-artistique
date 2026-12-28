// // app/api/direction/groupes-grille/route.ts
// // Écran Groupes issu de la grille (03/12/2026).
// //
// // POST { action: "placer", candidatureId, jour, tranche }
// //      → place l'élève dans le groupe parcours + jour + tranche
// // POST { action: "confirmer", parcours, jour, tranche }
// //      → confirme le groupe : chaque élève du groupe dont l'acompte est payé
// //        passe à « groupe_confirme » et reçoit un mail (jour, horaire, suite).
// //        Les élèves dont l'acompte n'est pas encore payé ne sont pas touchés.

// import { NextResponse } from "next/server";
// import { Resend } from "resend";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { PARCOURS_LABELS, TRANCHES } from "@/lib/grille";
// import { groupeValide, jourEffectif, trancheEffective, joursDuParcours, libelleGroupe, STATUTS_GROUPES } from "@/lib/groupes";
// import { recapCandidature } from "@/lib/acompte";
// import { euros } from "@/lib/tarifs";

// let _resend: Resend | null = null;
// const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));
// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
// const esc = (s: unknown) =>
//   String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// async function checkDirection() {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) return null;
//   const { data: profile } = await supabaseAdmin
//     .from("profiles").select("role, prenom, nom").eq("id", user.id).single();
//   if (profile?.role !== "direction") return null;
//   return { id: user.id, qui: `${profile.prenom ?? ""} ${profile.nom ?? ""}`.trim() || "la direction" };
// }

// async function noter(candidatureId: string, auteurId: string, contenu: string) {
//   const { error } = await supabaseAdmin
//     .from("notes_direction").insert({ candidature_id: candidatureId, auteur_id: auteurId, contenu, type: "action" });
//   if (error) console.error("Note direction (groupes) error:", error);
// }

// export async function POST(req: Request) {
//   try {
//     const direction = await checkDirection();
//     if (!direction) return erreur("Non autorisé", 403);
//     const body = await req.json().catch(() => null);
//     if (!body?.action) return erreur("Action manquante");

//     // ── Placer un élève ───────────────────────────────────────────────────────
//     if (body.action === "placer") {
//       const { data: c } = await supabaseAdmin
//         .from("candidatures")
//         .select("id, user_id, email, prenom, parcours, statut, jour_attribue, tranche_attribuee, jours_possibles, tranche")
//         .eq("id", body.candidatureId).maybeSingle();
//       if (!c) return erreur("Candidature introuvable", 404);
//       if (!groupeValide(c.parcours, body.jour, body.tranche)) return erreur("Groupe invalide pour ce parcours");

//       const avant = jourEffectif(c) && trancheEffective(c) ? libelleGroupe(c.parcours, jourEffectif(c)!, trancheEffective(c)!) : "aucun groupe";
//       const changement = jourEffectif(c) !== body.jour || trancheEffective(c) !== body.tranche;

//       // Le statut ne change pas (03/12/2026) : un élève déjà confirmé ou inscrit
//       // garde son statut et ses paiements, il change seulement de groupe.
//       const { error } = await supabaseAdmin
//         .from("candidatures")
//         .update({ jour_attribue: body.jour, tranche_attribuee: body.tranche })
//         .eq("id", c.id);
//       if (error) return erreur(error.message, 500);

//       let mailEnvoye = false;
//       if (changement) {
//         await noter(c.id, direction.id, `👥 Groupe : ${avant} → ${libelleGroupe(c.parcours, body.jour, body.tranche)} (par ${direction.qui})`);

//         // Groupe déjà annoncé à la famille → on la prévient du changement (non bloquant)
//         if (["groupe_confirme", "inscrit"].includes(c.statut)) {
//           try {
//             let to: string | null = c.email ?? null;
//             if (!to && c.user_id) to = (await supabaseAdmin.auth.admin.getUserById(c.user_id)).data?.user?.email ?? null;
//             if (to) {
//               const jourLabel = joursDuParcours(c.parcours).find((j) => j.id === body.jour)?.label ?? body.jour;
//               const t = TRANCHES.find((x) => x.id === body.tranche);
//               const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
//               await resend().emails.send({
//                 from: process.env.RESEND_FROM_EMAIL!,
//                 to,
//                 replyTo: process.env.RESEND_TO_EMAIL,
//                 subject: `Crea'Star — changement de groupe pour ${c.prenom} : ${jourLabel.toLowerCase()} ${t?.horaire ?? ""}`,
//                 html: `
//                   <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
//                     <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
//                       <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
//                       <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">Changement de groupe</h1>
//                     </div>
//                     <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
//                       <p style="font-size:15px;line-height:1.7;margin:0 0 14px;">
//                         <strong>${esc(c.prenom)}</strong> suivra désormais le parcours <strong style="color:rgb(22,92,71);">${esc(PARCOURS_LABELS[c.parcours] ?? c.parcours)}</strong>
//                         le <strong>${esc(jourLabel.toLowerCase())}</strong> de <strong>${esc(t?.horaire ?? "")}</strong> (groupe ${esc(t?.label ?? body.tranche)}).
//                       </p>
//                       <p style="font-size:15px;line-height:1.7;margin:0 0 20px;">Rien ne change pour les paiements. Une question ? Réponds simplement à ce mail.</p>
//                       <a href="${site}/plateforme/dashboard" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">Voir mon espace</a>
//                       <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
//                     </div>
//                   </div>`,
//               });
//               mailEnvoye = true;
//             }
//           } catch (e) {
//             console.error("Mail changement de groupe error:", e);
//           }
//         }
//       }
//       return NextResponse.json({ success: true, mailEnvoye });
//     }

//     // ── Confirmer un groupe ──────────────────────────────────────────────────
//     if (body.action === "confirmer") {
//       const { parcours, jour, tranche } = body;
//       if (!groupeValide(parcours, jour, tranche)) return erreur("Groupe invalide");

//       const { data: lignes, error } = await supabaseAdmin
//         .from("candidatures")
//         .select("id, user_id, email, prenom, nom, parcours, statut, pack_studio_artistes, jour_attribue, tranche_attribuee, jours_possibles, tranche")
//         .eq("parcours", parcours)
//         .in("statut", [...STATUTS_GROUPES]);
//       if (error) return erreur(error.message, 500);

//       const membres = ((lignes ?? []) as any[]).filter((c) => jourEffectif(c) === jour && trancheEffective(c) === tranche);
//       const aConfirmer = membres.filter((c) => c.statut === "place_reservee");
//       if (aConfirmer.length === 0) return erreur("Aucun élève de ce groupe n'a encore payé son acompte");

//       const libelle = libelleGroupe(parcours, jour, tranche);
//       const nomParcours = PARCOURS_LABELS[parcours] ?? parcours;
//       const jourLabel = joursDuParcours(parcours).find((j) => j.id === jour)?.label ?? jour;
//       const t = TRANCHES.find((x) => x.id === tranche);
//       const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
//       const maintenant = new Date().toISOString();

//       for (const c of aConfirmer) {
//         const { error: e } = await supabaseAdmin
//           .from("candidatures")
//           .update({ statut: "groupe_confirme", groupe_confirme_at: maintenant, jour_attribue: jour, tranche_attribuee: tranche })
//           .eq("id", c.id)
//           .eq("statut", "place_reservee");
//         if (e) { console.error("Confirmation groupe error:", e); continue; }
//         await noter(c.id, direction.id, `✅ Groupe confirmé : ${nomParcours} · ${libelle} (par ${direction.qui})`);

//         // Mail à la famille (non bloquant)
//         try {
//           let to: string | null = c.email ?? null;
//           if (!to && c.user_id) to = (await supabaseAdmin.auth.admin.getUserById(c.user_id)).data?.user?.email ?? null;
//           if (!to) continue;
//           const recap = await recapCandidature(c);
//           await resend().emails.send({
//             from: process.env.RESEND_FROM_EMAIL!,
//             to,
//             replyTo: process.env.RESEND_TO_EMAIL,
//             subject: `Crea'Star — le groupe de ${c.prenom} est confirmé : ${jourLabel.toLowerCase()} ${t?.horaire ?? ""}`,
//             html: `
//               <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
//                 <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
//                   <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
//                   <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">Le groupe est confirmé !</h1>
//                 </div>
//                 <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
//                   <p style="font-size:15px;line-height:1.7;margin:0 0 14px;">
//                     <strong>${esc(c.prenom)}</strong> suivra le parcours <strong style="color:rgb(22,92,71);">${esc(nomParcours)}</strong>
//                     le <strong>${esc(jourLabel.toLowerCase())}</strong> de <strong>${esc(t?.horaire ?? "")}</strong>
//                     (groupe ${esc(t?.label ?? tranche)}).
//                   </p>
//                   <p style="font-size:15px;line-height:1.7;margin:0 0 20px;">
//                     Prochaine étape : la demande de paiement du solde${recap ? ` (<strong>${euros(recap.solde)}</strong>)` : ""},
//                     à régler en une fois avec réduction ou en 4 fois. Elle arrive par mail.
//                   </p>
//                   <a href="${site}/plateforme/dashboard" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">Suivre l'inscription</a>
//                   <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
//                 </div>
//               </div>`,
//           });
//         } catch (e) {
//           console.error("Mail groupe confirmé error:", e);
//         }
//       }

//       return NextResponse.json({
//         success: true,
//         confirmes: aConfirmer.length,
//         ignores: membres.filter((c) => c.statut === "validee").length,
//       });
//     }

//     return erreur("Action inconnue");
//   } catch (e) {
//     console.error("Groupes grille error:", e);
//     return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
//   }
// }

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
import { Resend } from "resend";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { COLONNES_GROUPE, versGroupe } from "@/lib/catalogue-serveur";
import { agesTexte, horaireGroupe, JOURS, JOURS_ID, libelleGroupeComplet, type GroupeCatalogue } from "@/lib/catalogue";
import { recapCandidature } from "@/lib/acompte";
import { euros } from "@/lib/tarifs";

let _resend: Resend | null = null;
const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));
const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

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

function gabarit(titre: string, corps: string, bouton: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
      <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
        <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
        <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">${titre}</h1>
      </div>
      <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
        ${corps}
        <a href="${site}/plateforme/dashboard" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">${bouton}</a>
        <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
      </div>
    </div>`;
}

/** « le mardi de 17h à 19h (groupe 12 à 15 ans) » */
const quandTexte = (g: GroupeCatalogue) =>
  `le <strong>${JOURS[g.jour - 1].toLowerCase()}</strong> de <strong>${esc(horaireGroupe(g).replace(" – ", " à "))}</strong> (groupe ${esc(g.nom?.trim() || agesTexte(g.age_min, g.age_max))})`;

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
            await resend().emails.send({
              from: process.env.RESEND_FROM_EMAIL!, to, replyTo: process.env.RESEND_TO_EMAIL,
              subject: `Crea'Star — changement de groupe pour ${c.prenom} : ${JOURS[g.jour - 1].toLowerCase()} ${horaireGroupe(g)}`,
              html: gabarit("Changement de groupe", `
                <p style="font-size:15px;line-height:1.7;margin:0 0 14px;">
                  <strong>${esc(c.prenom)}</strong> suivra désormais le parcours <strong style="color:rgb(22,92,71);">${esc(g.parcours.nom)}</strong> ${quandTexte(g)}.
                </p>
                <p style="font-size:15px;line-height:1.7;margin:0 0 20px;">Rien ne change pour les paiements. Une question ? Réponds simplement à ce mail.</p>`,
                "Voir mon espace"),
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
          await resend().emails.send({
            from: process.env.RESEND_FROM_EMAIL!, to, replyTo: process.env.RESEND_TO_EMAIL,
            subject: `Crea'Star — le groupe de ${c.prenom} est confirmé : ${JOURS[g.jour - 1].toLowerCase()} ${horaireGroupe(g)}`,
            html: gabarit("Le groupe est confirmé !", `
              <p style="font-size:15px;line-height:1.7;margin:0 0 14px;">
                <strong>${esc(c.prenom)}</strong> suivra le parcours <strong style="color:rgb(22,92,71);">${esc(g.parcours.nom)}</strong> ${quandTexte(g)}.
              </p>
              <p style="font-size:15px;line-height:1.7;margin:0 0 20px;">
                Prochaine étape : la demande de paiement du solde${recap ? ` (<strong>${euros(recap.solde)}</strong>)` : ""},
                à régler en une fois avec réduction ou en 4 fois. Elle arrive par mail.
              </p>`,
              "Suivre l'inscription"),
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