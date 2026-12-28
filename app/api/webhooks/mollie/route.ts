// // app/api/webhooks/mollie/route.ts
// // Point d'entrée unique de tous les paiements Mollie.
// //   metadata.type = "cours_individuel" → réservation d'un cours individuel (21/08/2026)
// //   metadata.type = "acompte"          → acompte d'un parcours, réserve la place (02/12/2026)
// //   metadata.type = "paiement"         → solde de l'année, en une fois ou par échéance (03/12/2026)
// // Le statut est toujours revérifié auprès de Mollie (jamais confiance au corps
// // de la requête), et chaque traitement est idempotent : Mollie peut appeler
// // plusieurs fois pour le même paiement.
// import { NextResponse } from "next/server";
// import { Resend } from "resend";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { getMollieClient } from "@/lib/mollie";
// import { confirmerReservationCoursIndividuel } from "@/lib/reservation-cours-individuel";
// import { recapCandidature } from "@/lib/acompte";
// import { suivrePaiementMollie } from "@/lib/paiements";
// import { euros } from "@/lib/tarifs";
// import { PARCOURS_LABELS } from "@/lib/grille";

// // Créé à la première utilisation (sinon le build échoue sans la variable)
// let _resend: Resend | null = null;
// const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));
// const esc = (s: unknown) =>
//   String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// export async function POST(req: Request) {
//   const bodyText = await req.text();
//   const params = new URLSearchParams(bodyText);
//   const paymentId = params.get("id");

//   if (!paymentId) {
//     return NextResponse.json({ error: "id manquant" }, { status: 400 });
//   }

//   let payment;
//   try {
//     payment = await getMollieClient().payments.get(paymentId);
//   } catch (err) {
//     console.error("Webhook Mollie : impossible de récupérer le paiement", paymentId, err);
//     // Erreur potentiellement transitoire (réseau, Mollie down) → 500 pour que
//     // Mollie réessaie plus tard, plutôt que d'abandonner silencieusement.
//     return NextResponse.json({ error: "Erreur lors de la récupération du paiement" }, { status: 500 });
//   }

//   const metadata = (payment.metadata ?? {}) as Record<string, any>;

//   if (metadata.type === "cours_individuel") {
//     await handleCoursIndividuel(payment, metadata);
//   } else if (metadata.type === "acompte") {
//     await handleAcompte(payment, metadata);
//   } else if (metadata.type === "paiement") {
//     // Solde de l'année : paiement unique ou échéance (03/12/2026).
//     // Virement SEPA : le statut reste « open » jusqu'à réception, Mollie
//     // rappelle ce webhook quand l'argent arrive.
//     if (metadata.paiementId) await suivrePaiementMollie(metadata.paiementId, payment);
//   } else {
//     console.warn("Webhook Mollie : metadata.type inconnu ou absent pour le paiement", paymentId, metadata);
//   }

//   return NextResponse.json({ received: true });
// }

// async function handleCoursIndividuel(payment: any, metadata: Record<string, any>) {
//   const creneauId = metadata.creneauId as string | undefined;
//   if (!creneauId) {
//     console.error("Webhook Mollie (cours individuel) : creneauId manquant dans les métadonnées", metadata);
//     return;
//   }

//   if (payment.status === "paid") {
//     // Idempotence : Mollie peut appeler ce webhook plusieurs fois pour le
//     // même paiement. Si une réservation "confirmee" existe déjà pour ce
//     // créneau, elle a déjà été créée par un appel précédent — on ne rejoue
//     // jamais la confirmation (email en double, fidélité comptée deux fois...).
//     const { data: dejaConfirmee } = await supabaseAdmin
//       .from("reservations_indiv")
//       .select("id")
//       .eq("creneau_id", creneauId)
//       .eq("statut", "confirmee")
//       .maybeSingle();

//     if (dejaConfirmee) return;

//     const result = await confirmerReservationCoursIndividuel({
//       creneauId,
//       eleveId: metadata.eleveId,
//       eleve: { prenom: metadata.elevePrenom ?? "" },
//       participants: metadata.participants,
//       mode: metadata.mode,
//       tarifFinal: metadata.tarifFinal,
//       origineTarif: metadata.origineTarif ?? null,
//       note: metadata.note ?? null,
//       userId: metadata.userId,
//       userEmail: metadata.userEmail ?? null,
//     });

//     if ("error" in result) {
//       console.error("Webhook Mollie (cours individuel) : confirmation a échoué", result.error);
//     }
//     return;
//   }

//   if (["expired", "canceled", "failed"].includes(payment.status)) {
//     // Paiement non abouti → on relibère le créneau pour qu'une autre famille
//     // puisse le réserver. Garde-fou : on ne touche que s'il est toujours au
//     // statut "reserve" posé à la création du paiement (on ne doit jamais
//     // écraser une réservation confirmée par ailleurs).
//     await supabaseAdmin
//       .from("creneaux")
//       .update({ statut: "disponible" })
//       .eq("id", creneauId)
//       .eq("statut", "reserve");
//     return;
//   }

//   // Statuts intermédiaires ("open", "pending", "authorized"...) → rien à
//   // faire pour l'instant, on attend le prochain appel webhook de Mollie.
// }

// // ─── ACOMPTE D'UN PARCOURS (02/12/2026) ──────────────────────────────────────
// // Paiement réussi → candidature « place_reservee » + montant et date de
// // l'acompte enregistrés + note dans la fiche + mails famille et direction.
// // Paiement échoué ou abandonné → rien à faire : la famille peut réessayer
// // depuis son espace (le bouton reste affiché tant que le statut est « validee »).
// async function handleAcompte(payment: any, metadata: Record<string, any>) {
//   const candidatureId = metadata.candidatureId as string | undefined;
//   if (!candidatureId || payment.status !== "paid") return;

//   const { data: c } = await supabaseAdmin
//     .from("candidatures")
//     .select("id, user_id, email, prenom, nom, parcours, statut, pack_studio_artistes, acompte_paye_at")
//     .eq("id", candidatureId)
//     .maybeSingle();
//   if (!c) {
//     console.error("Webhook Mollie (acompte) : candidature introuvable", candidatureId);
//     return;
//   }
//   if (c.acompte_paye_at) return; // déjà traité (idempotence)

//   const montant = Number(payment.amount?.value ?? metadata.montant ?? 0);
//   // On ne repasse à « place réservée » que depuis « acceptée » : si la
//   // direction a changé le statut entre-temps, on enregistre quand même le
//   // paiement (il est réel) et la direction est prévenue.
//   const { error } = await supabaseAdmin
//     .from("candidatures")
//     .update({
//       acompte_montant: montant,
//       acompte_paye_at: new Date().toISOString(),
//       acompte_mollie_id: payment.id,
//       ...(c.statut === "validee" ? { statut: "place_reservee" } : {}),
//     })
//     .eq("id", c.id)
//     .is("acompte_paye_at", null);
//   if (error) {
//     console.error("Webhook Mollie (acompte) : mise à jour impossible", error);
//     return;
//   }

//   if (c.user_id) {
//     const { error: eNote } = await supabaseAdmin.from("notes_direction").insert({
//       candidature_id: c.id,
//       auteur_id: c.user_id,
//       contenu: `💳 Acompte payé en ligne : ${euros(montant)} (Mollie ${payment.id})${c.statut !== "validee" ? ` — ⚠️ statut au moment du paiement : ${c.statut}` : ""}`,
//       type: "action",
//     });
//     if (eNote) console.error("Webhook Mollie (acompte) : note impossible", eNote);
//   }

//   // ── Mails (non bloquants) ──
//   const parcours = PARCOURS_LABELS[c.parcours] ?? c.parcours;
//   const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
//   let to: string | null = c.email ?? null;
//   if (!to && c.user_id) {
//     const { data } = await supabaseAdmin.auth.admin.getUserById(c.user_id);
//     to = data?.user?.email ?? null;
//   }
//   const recap = await recapCandidature(c);

//   const mails: Promise<unknown>[] = [];
//   if (to) {
//     mails.push(resend().emails.send({
//       from: process.env.RESEND_FROM_EMAIL!,
//       to,
//       replyTo: process.env.RESEND_TO_EMAIL,
//       subject: `Crea'Star — la place de ${c.prenom} est réservée`,
//       html: `
//         <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
//           <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
//             <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
//             <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">Place réservée !</h1>
//           </div>
//           <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
//             <p style="font-size:15px;line-height:1.7;margin:0 0 12px;">
//               Merci ! L'acompte de <strong>${euros(montant)}</strong> est bien reçu : la place de <strong>${esc(c.prenom)}</strong>
//               dans le parcours <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong> est réservée.
//             </p>
//             <p style="font-size:15px;line-height:1.7;margin:0 0 20px;">
//               Prochaine étape : on compose les groupes et on confirme le jour. Tu reçois ensuite la facture du solde
//               ${recap ? `(<strong>${euros(recap.solde)}</strong>)` : ""}, payable en 4 fois ou en une fois avec réduction.
//             </p>
//             <a href="${site}/plateforme/dashboard" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">Suivre l'inscription</a>
//             <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
//           </div>
//         </div>`,
//     }));
//   }
//   mails.push(resend().emails.send({
//     from: process.env.RESEND_FROM_EMAIL!,
//     to: process.env.RESEND_TO_EMAIL!,
//     subject: `[Acompte payé] ${c.prenom} ${c.nom ?? ""} — ${parcours} · ${euros(montant)}`,
//     html: `<p style="font-family:sans-serif;font-size:14px;">Acompte de <strong>${euros(montant)}</strong> payé pour
//       <strong>${esc(c.prenom)} ${esc(c.nom ?? "")}</strong> (${esc(parcours)}).
//       ${c.statut !== "validee" ? `<br><strong>⚠️ La candidature n'était pas au statut « acceptée » au moment du paiement (${esc(c.statut)}) : à vérifier.</strong>` : ""}
//       <br><a href="${site}/plateforme/direction/candidatures/${c.id}">Voir la candidature</a></p>`,
//   }));

//   (await Promise.allSettled(mails)).forEach((r, i) => {
//     if (r.status === "rejected") console.error(`Webhook Mollie (acompte) : mail #${i} error:`, r.reason);
//   });
// }

// app/api/webhooks/mollie/route.ts
// Point d'entrée unique de tous les paiements Mollie.
//   metadata.type = "cours_individuel" → réservation d'un cours individuel (21/08/2026)
//   metadata.type = "acompte"          → acompte d'un parcours, réserve la place (02/12/2026)
//   metadata.type = "paiement"         → solde de l'année, en une fois ou par échéance (03/12/2026)
// Le statut est toujours revérifié auprès de Mollie (jamais confiance au corps
// de la requête), et chaque traitement est idempotent : Mollie peut appeler
// plusieurs fois pour le même paiement.
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { getMollieClient } from "@/lib/mollie";
import { confirmerReservationCoursIndividuel } from "@/lib/reservation-cours-individuel";
import { recapCandidature } from "@/lib/acompte";
import { suivrePaiementMollie } from "@/lib/paiements";
import { euros } from "@/lib/tarifs";
import { nomDuParcours } from "@/lib/catalogue-serveur";

// Créé à la première utilisation (sinon le build échoue sans la variable)
let _resend: Resend | null = null;
const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function POST(req: Request) {
  const bodyText = await req.text();
  const params = new URLSearchParams(bodyText);
  const paymentId = params.get("id");

  if (!paymentId) {
    return NextResponse.json({ error: "id manquant" }, { status: 400 });
  }

  let payment;
  try {
    payment = await getMollieClient().payments.get(paymentId);
  } catch (err) {
    console.error("Webhook Mollie : impossible de récupérer le paiement", paymentId, err);
    // Erreur potentiellement transitoire (réseau, Mollie down) → 500 pour que
    // Mollie réessaie plus tard, plutôt que d'abandonner silencieusement.
    return NextResponse.json({ error: "Erreur lors de la récupération du paiement" }, { status: 500 });
  }

  const metadata = (payment.metadata ?? {}) as Record<string, any>;

  if (metadata.type === "cours_individuel") {
    await handleCoursIndividuel(payment, metadata);
  } else if (metadata.type === "acompte") {
    await handleAcompte(payment, metadata);
  } else if (metadata.type === "paiement") {
    // Solde de l'année : paiement unique ou échéance (03/12/2026).
    // Virement SEPA : le statut reste « open » jusqu'à réception, Mollie
    // rappelle ce webhook quand l'argent arrive.
    if (metadata.paiementId) await suivrePaiementMollie(metadata.paiementId, payment);
  } else {
    console.warn("Webhook Mollie : metadata.type inconnu ou absent pour le paiement", paymentId, metadata);
  }

  return NextResponse.json({ received: true });
}

async function handleCoursIndividuel(payment: any, metadata: Record<string, any>) {
  const creneauId = metadata.creneauId as string | undefined;
  if (!creneauId) {
    console.error("Webhook Mollie (cours individuel) : creneauId manquant dans les métadonnées", metadata);
    return;
  }

  if (payment.status === "paid") {
    // Idempotence : Mollie peut appeler ce webhook plusieurs fois pour le
    // même paiement. Si une réservation "confirmee" existe déjà pour ce
    // créneau, elle a déjà été créée par un appel précédent — on ne rejoue
    // jamais la confirmation (email en double, fidélité comptée deux fois...).
    const { data: dejaConfirmee } = await supabaseAdmin
      .from("reservations_indiv")
      .select("id")
      .eq("creneau_id", creneauId)
      .eq("statut", "confirmee")
      .maybeSingle();

    if (dejaConfirmee) return;

    const result = await confirmerReservationCoursIndividuel({
      creneauId,
      eleveId: metadata.eleveId,
      eleve: { prenom: metadata.elevePrenom ?? "" },
      participants: metadata.participants,
      mode: metadata.mode,
      tarifFinal: metadata.tarifFinal,
      origineTarif: metadata.origineTarif ?? null,
      note: metadata.note ?? null,
      userId: metadata.userId,
      userEmail: metadata.userEmail ?? null,
    });

    if ("error" in result) {
      console.error("Webhook Mollie (cours individuel) : confirmation a échoué", result.error);
    }
    return;
  }

  if (["expired", "canceled", "failed"].includes(payment.status)) {
    // Paiement non abouti → on relibère le créneau pour qu'une autre famille
    // puisse le réserver. Garde-fou : on ne touche que s'il est toujours au
    // statut "reserve" posé à la création du paiement (on ne doit jamais
    // écraser une réservation confirmée par ailleurs).
    await supabaseAdmin
      .from("creneaux")
      .update({ statut: "disponible" })
      .eq("id", creneauId)
      .eq("statut", "reserve");
    return;
  }

  // Statuts intermédiaires ("open", "pending", "authorized"...) → rien à
  // faire pour l'instant, on attend le prochain appel webhook de Mollie.
}

// ─── ACOMPTE D'UN PARCOURS (02/12/2026) ──────────────────────────────────────
// Paiement réussi → candidature « place_reservee » + montant et date de
// l'acompte enregistrés + note dans la fiche + mails famille et direction.
// Paiement échoué ou abandonné → rien à faire : la famille peut réessayer
// depuis son espace (le bouton reste affiché tant que le statut est « validee »).
async function handleAcompte(payment: any, metadata: Record<string, any>) {
  const candidatureId = metadata.candidatureId as string | undefined;
  if (!candidatureId || payment.status !== "paid") return;

  const { data: c } = await supabaseAdmin
    .from("candidatures")
    .select("id, user_id, email, prenom, nom, parcours, statut, pack_studio_artistes, options, acompte_paye_at")
    .eq("id", candidatureId)
    .maybeSingle();
  if (!c) {
    console.error("Webhook Mollie (acompte) : candidature introuvable", candidatureId);
    return;
  }
  if (c.acompte_paye_at) return; // déjà traité (idempotence)

  const montant = Number(payment.amount?.value ?? metadata.montant ?? 0);
  // On ne repasse à « place réservée » que depuis « acceptée » : si la
  // direction a changé le statut entre-temps, on enregistre quand même le
  // paiement (il est réel) et la direction est prévenue.
  const { error } = await supabaseAdmin
    .from("candidatures")
    .update({
      acompte_montant: montant,
      acompte_paye_at: new Date().toISOString(),
      acompte_mollie_id: payment.id,
      ...(c.statut === "validee" ? { statut: "place_reservee" } : {}),
    })
    .eq("id", c.id)
    .is("acompte_paye_at", null);
  if (error) {
    console.error("Webhook Mollie (acompte) : mise à jour impossible", error);
    return;
  }

  if (c.user_id) {
    const { error: eNote } = await supabaseAdmin.from("notes_direction").insert({
      candidature_id: c.id,
      auteur_id: c.user_id,
      contenu: `💳 Acompte payé en ligne : ${euros(montant)} (Mollie ${payment.id})${c.statut !== "validee" ? ` — ⚠️ statut au moment du paiement : ${c.statut}` : ""}`,
      type: "action",
    });
    if (eNote) console.error("Webhook Mollie (acompte) : note impossible", eNote);
  }

  // ── Mails (non bloquants) ──
  const parcours = await nomDuParcours(c.parcours);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
  let to: string | null = c.email ?? null;
  if (!to && c.user_id) {
    const { data } = await supabaseAdmin.auth.admin.getUserById(c.user_id);
    to = data?.user?.email ?? null;
  }
  const recap = await recapCandidature(c);

  const mails: Promise<unknown>[] = [];
  if (to) {
    mails.push(resend().emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to,
      replyTo: process.env.RESEND_TO_EMAIL,
      subject: `Crea'Star — la place de ${c.prenom} est réservée`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
          <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
            <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
            <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">Place réservée !</h1>
          </div>
          <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
            <p style="font-size:15px;line-height:1.7;margin:0 0 12px;">
              Merci ! L'acompte de <strong>${euros(montant)}</strong> est bien reçu : la place de <strong>${esc(c.prenom)}</strong>
              dans le parcours <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong> est réservée.
            </p>
            <p style="font-size:15px;line-height:1.7;margin:0 0 20px;">
              Prochaine étape : on compose les groupes et on confirme le jour. Tu reçois ensuite la facture du solde
              ${recap ? `(<strong>${euros(recap.solde)}</strong>)` : ""}, payable en 4 fois ou en une fois avec réduction.
            </p>
            <a href="${site}/plateforme/dashboard" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">Suivre l'inscription</a>
            <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
          </div>
        </div>`,
    }));
  }
  mails.push(resend().emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: process.env.RESEND_TO_EMAIL!,
    subject: `[Acompte payé] ${c.prenom} ${c.nom ?? ""} — ${parcours} · ${euros(montant)}`,
    html: `<p style="font-family:sans-serif;font-size:14px;">Acompte de <strong>${euros(montant)}</strong> payé pour
      <strong>${esc(c.prenom)} ${esc(c.nom ?? "")}</strong> (${esc(parcours)}).
      ${c.statut !== "validee" ? `<br><strong>⚠️ La candidature n'était pas au statut « acceptée » au moment du paiement (${esc(c.statut)}) : à vérifier.</strong>` : ""}
      <br><a href="${site}/plateforme/direction/candidatures/${c.id}">Voir la candidature</a></p>`,
  }));

  (await Promise.allSettled(mails)).forEach((r, i) => {
    if (r.status === "rejected") console.error(`Webhook Mollie (acompte) : mail #${i} error:`, r.reason);
  });
}