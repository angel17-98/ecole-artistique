// // lib/paiements.ts
// // Côté serveur uniquement (03/12/2026) : échéancier du solde, création des
// // paiements Mollie et confirmation d'un paiement reçu.

// import { Resend } from "resend";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { getMollieClient } from "@/lib/mollie";
// import { construireAnnee, type CreneauPlanning, type EvenementCalendrier } from "@/lib/calendrier";
// import { calculerFormules, soldeApresAcompte, euros, type Formules, type LigneEcheancier } from "@/lib/tarifs";
// import { recapCandidature } from "@/lib/acompte";
// import { PARCOURS_LABELS } from "@/lib/grille";
// import { lireParametre } from "@/lib/parametres";

// let _resend: Resend | null = null;
// const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));
// const esc = (s: unknown) =>
//   String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// export const aujourdhui = () => new Date().toISOString().slice(0, 10);

// export interface LignePaiement {
//   id: string;
//   candidature_id: string;
//   type: "unique" | "echeance";
//   numero: number;
//   libelle: string;
//   montant: number;
//   echeance: string;
//   statut: "a_payer" | "paye" | "annule";
//   paye_at: string | null;
//   rappel_at: string | null;
//   mollie_statut: string | null;   // état du dernier paiement Mollie lancé (03/12)
//   methode: string | null;
// }

// /** Paiement commencé chez Mollie mais pas encore reçu (ex. virement en route) */
// export const enAttenteMollie = (p: Pick<LignePaiement, "statut" | "mollie_statut">) =>
//   p.statut === "a_payer" && (p.mollie_statut === "open" || p.mollie_statut === "pending");

// /** Premier jour de cours des périodes 1 à 4, lu dans le calendrier de l'école */
// export async function debutsPeriodes(): Promise<string[]> {
//   const [{ data: evenements }, { data: creneaux }] = await Promise.all([
//     supabaseAdmin.from("calendrier_evenements").select("id, titre, type, date_debut, date_fin, description, visible"),
//     supabaseAdmin.from("planning_creneaux").select("jour, frequence, categorie, visible, seances_max, date_debut, date_fin"),
//   ]);
//   const annee = construireAnnee((evenements ?? []) as EvenementCalendrier[], (creneaux ?? []) as any as CreneauPlanning[]);
//   return (annee?.periodes ?? []).slice(0, 4).map((p) => p.debut);
// }

// export async function reductionUnique(): Promise<number> {
//   return lireParametre("reduction_paiement_unique");
// }

// /** Les deux formules proposées pour une candidature (null si le calendrier est incomplet) */
// export async function formulesCandidature(
//   c: { id: string; parcours: string; pack_studio_artistes?: boolean | null; acompte_montant?: number | string | null },
// ): Promise<Formules | null> {
//   const recap = await recapCandidature(c);
//   if (!recap) return null;
//   return calculerFormules(soldeApresAcompte(recap, c.acompte_montant), await debutsPeriodes(), await reductionUnique(), aujourdhui());
// }

// export async function lignesPaiement(candidatureIds: string[]): Promise<LignePaiement[]> {
//   if (candidatureIds.length === 0) return [];
//   const { data, error } = await supabaseAdmin
//     .from("paiements")
//     .select("id, candidature_id, type, numero, libelle, montant, echeance, statut, paye_at, rappel_at, mollie_statut, methode")
//     .in("candidature_id", candidatureIds)
//     .neq("statut", "annule")
//     .order("echeance", { ascending: true });
//   if (error) console.error("Lecture paiements error:", error);
//   return ((data ?? []) as any[]).map((p) => ({ ...p, montant: Number(p.montant) }));
// }

// export async function creerPlan(candidatureId: string, lignes: LigneEcheancier[]): Promise<LignePaiement[]> {
//   const { data, error } = await supabaseAdmin
//     .from("paiements")
//     .insert(lignes.map((l) => ({ candidature_id: candidatureId, ...l })))
//     .select("id, candidature_id, type, numero, libelle, montant, echeance, statut, paye_at, rappel_at, mollie_statut, methode");
//   if (error || !data) throw new Error(error?.message ?? "Création de l'échéancier impossible");
//   return ((data ?? []) as any[]).map((p) => ({ ...p, montant: Number(p.montant) }));
// }

// /** Crée le paiement Mollie d'une ligne et renvoie l'adresse de paiement */
// export async function lancerPaiementMollie(p: LignePaiement, c: { id: string; prenom: string; parcours: string }, origineRetour: string): Promise<string> {
//   const payment = await getMollieClient().payments.create({
//     amount: { currency: "EUR", value: p.montant.toFixed(2) },
//     description: `${PARCOURS_LABELS[c.parcours] ?? c.parcours} — ${c.prenom} — ${p.libelle}`,
//     redirectUrl: `${origineRetour}/plateforme/dashboard?paiement=solde`,
//     webhookUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/mollie`,
//     // Bancontact (immédiat) ou virement SEPA (Mollie donne la référence et
//     // rapproche le virement tout seul, en 1 à 3 jours ouvrés)
//     method: ["bancontact", "banktransfer"],
//     metadata: { type: "paiement", paiementId: p.id, candidatureId: c.id },
//   } as any);
//   const url = (payment as any)?._links?.checkout?.href;
//   if (!url) throw new Error("Mollie n'a pas renvoyé d'adresse de paiement");
//   await supabaseAdmin.from("paiements").update({ mollie_id: (payment as any).id, mollie_statut: null, methode: null }).eq("id", p.id);
//   return url;
// }

// /**
//  * Enregistre l'état d'un paiement Mollie sur sa ligne, et le confirme s'il est
//  * payé. Appelé par le webhook ET au retour de la famille sur le site : le
//  * paiement est donc enregistré même si le webhook n'arrive pas (test en local,
//  * version en ligne pas à jour…).
//  */
// export async function suivrePaiementMollie(paiementId: string, payment: any) {
//   // On n'enregistre que les états utiles : « open » sans méthode = page Mollie
//   // ouverte puis abandonnée, rien à afficher.
//   const statut: string = payment.status;
//   const methode: string | null = payment.method ?? null;
//   const utile = statut === "paid" || statut === "pending" || (statut === "open" && !!methode) || ["expired", "failed", "canceled"].includes(statut);
//   if (utile) {
//     await supabaseAdmin.from("paiements").update({ mollie_statut: statut, methode }).eq("id", paiementId).neq("statut", "paye");
//   }
//   if (statut === "paid") await confirmerPaiement(paiementId, { mollieId: payment.id });
// }

// /** Interroge Mollie pour chaque paiement lancé et pas encore reçu d'une candidature */
// export async function verifierPaiementsMollie(candidatureId: string): Promise<{ payes: number; enAttente: number }> {
//   const { data } = await supabaseAdmin
//     .from("paiements").select("id, mollie_id").eq("candidature_id", candidatureId).eq("statut", "a_payer").not("mollie_id", "is", null);
//   let payes = 0;
//   let enAttente = 0;
//   for (const p of (data ?? []) as any[]) {
//     try {
//       const payment: any = await getMollieClient().payments.get(p.mollie_id);
//       await suivrePaiementMollie(p.id, payment);
//       if (payment.status === "paid") payes++;
//       else if (payment.status === "pending" || (payment.status === "open" && payment.method)) enAttente++;
//     } catch (e) {
//       console.error("Vérification Mollie error:", p.mollie_id, e);
//     }
//   }
//   return { payes, enAttente };
// }

// export async function emailCandidature(c: { email?: string | null; user_id?: string | null }): Promise<string | null> {
//   if (c.email) return c.email;
//   if (!c.user_id) return null;
//   return (await supabaseAdmin.auth.admin.getUserById(c.user_id)).data?.user?.email ?? null;
// }

// export function gabaritMail(titre: string, corps: string, bouton?: { label: string; href: string }) {
//   return `
//     <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
//       <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
//         <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
//         <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">${esc(titre)}</h1>
//       </div>
//       <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
//         <div style="font-size:15px;line-height:1.7;margin:0 0 20px;">${corps}</div>
//         ${bouton ? `<a href="${bouton.href}" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">${esc(bouton.label)}</a>` : ""}
//         <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
//       </div>
//     </div>`;
// }

// export async function envoyerMail(to: string, sujet: string, html: string) {
//   await resend().emails.send({ from: process.env.RESEND_FROM_EMAIL!, to, replyTo: process.env.RESEND_TO_EMAIL, subject: sujet, html });
// }

// /**
//  * Paiement reçu (appelé par le webhook Mollie, ou par la direction pour un
//  * paiement reçu autrement). Idempotent. Au premier paiement du solde, l'élève
//  * passe à « inscrit » et en Premium.
//  */
// export async function confirmerPaiement(paiementId: string, opts: { mollieId?: string; auteurId?: string; parQui?: string }) {
//   const { data: p } = await supabaseAdmin
//     .from("paiements").select("id, candidature_id, libelle, montant, statut").eq("id", paiementId).maybeSingle();
//   if (!p || p.statut === "paye") return;

//   // Ligne annulée (la famille a changé de formule) mais l'argent est bien arrivé :
//   // on l'enregistre quand même et on prévient la direction pour qu'elle régularise.
//   const ligneAnnulee = p.statut === "annule";

//   const { error } = await supabaseAdmin
//     .from("paiements")
//     .update({ statut: "paye", paye_at: new Date().toISOString(), ...(opts.mollieId ? { mollie_id: opts.mollieId } : {}) })
//     .eq("id", p.id).neq("statut", "paye");
//   if (error) { console.error("Confirmation paiement error:", error); return; }

//   const { data: c } = await supabaseAdmin
//     .from("candidatures")
//     .select("id, user_id, email, prenom, nom, parcours, statut, eleve_id")
//     .eq("id", p.candidature_id).maybeSingle();
//   if (!c) return;

//   const devientInscrit = c.statut === "groupe_confirme";
//   if (devientInscrit) {
//     await supabaseAdmin.from("candidatures").update({ statut: "inscrit" }).eq("id", c.id);
//     if (c.eleve_id) await supabaseAdmin.from("eleves").update({ statut_premium: true }).eq("id", c.eleve_id);
//   }

//   const montant = euros(Number(p.montant));
//   const auteur = opts.auteurId ?? c.user_id;
//   if (auteur) {
//     await supabaseAdmin.from("notes_direction").insert({
//       candidature_id: c.id, auteur_id: auteur, type: "action",
//       contenu: `💳 ${p.libelle} payé : ${montant}${opts.parQui ? ` (enregistré à la main par ${opts.parQui})` : opts.mollieId ? ` (Mollie ${opts.mollieId})` : ""}${devientInscrit ? " · élève inscrit·e" : ""}${ligneAnnulee ? " · ⚠️ paiement reçu sur une formule abandonnée par la famille : vérifier l'échéancier (doublon possible) et rembourser ou ajuster à la main" : ""}`,
//     });
//   }

//   // Mails (non bloquants)
//   const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
//   const parcours = PARCOURS_LABELS[c.parcours] ?? c.parcours;
//   const mails: Promise<unknown>[] = [];
//   const to = await emailCandidature(c);
//   if (to) {
//     mails.push(envoyerMail(to, `Crea'Star — paiement reçu pour ${c.prenom}`, gabaritMail(
//       devientInscrit ? "Inscription confirmée !" : "Paiement reçu",
//       `<p style="margin:0 0 12px;">Merci ! Nous avons bien reçu <strong>${montant}</strong> (${esc(p.libelle)}) pour
//        <strong>${esc(c.prenom)}</strong>, parcours <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong>.</p>
//        ${devientInscrit ? `<p style="margin:0;">L'inscription est confirmée : bienvenue chez Crea'Star !</p>` : ""}`,
//       { label: "Voir mon espace", href: `${site}/plateforme/dashboard` },
//     )));
//   }
//   mails.push(envoyerMail(process.env.RESEND_TO_EMAIL!, `[${ligneAnnulee ? "⚠️ À vérifier · " : ""}Paiement reçu] ${c.prenom} ${c.nom ?? ""} — ${p.libelle} · ${montant}`,
//     `<p style="font-family:sans-serif;font-size:14px;">${esc(c.prenom)} ${esc(c.nom ?? "")} (${esc(parcours)}) : ${esc(p.libelle)}, <strong>${montant}</strong>.
//      ${ligneAnnulee ? "<br><strong>⚠️ Ce paiement concerne une formule que la famille avait abandonnée (changement une fois ↔ 4 fois). Vérifie l'échéancier dans l'écran Paiements : il peut y avoir un doublon à rembourser ou à ajuster.</strong>" : ""}
//      ${devientInscrit ? "<br>L'élève est maintenant <strong>inscrit·e</strong>." : ""}
//      <br><a href="${site}/plateforme/direction/paiements">Voir les paiements</a></p>`));
//   (await Promise.allSettled(mails)).forEach((r, i) => {
//     if (r.status === "rejected") console.error(`Mail paiement #${i} error:`, r.reason);
//   });
// }

// lib/paiements.ts
// Côté serveur uniquement (03/12/2026) : échéancier du solde, création des
// paiements Mollie et confirmation d'un paiement reçu.

import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { getMollieClient } from "@/lib/mollie";
import { construireAnnee, type CreneauPlanning, type EvenementCalendrier } from "@/lib/calendrier";
import { calculerFormules, soldeApresAcompte, euros, type Formules, type LigneEcheancier } from "@/lib/tarifs";
import { recapCandidature } from "@/lib/acompte";
import { nomDuParcours } from "@/lib/catalogue-serveur";
import { lireParametre } from "@/lib/parametres";

let _resend: Resend | null = null;
const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export const aujourdhui = () => new Date().toISOString().slice(0, 10);

export interface LignePaiement {
  id: string;
  candidature_id: string;
  type: "unique" | "echeance";
  numero: number;
  libelle: string;
  montant: number;
  echeance: string;
  statut: "a_payer" | "paye" | "annule";
  paye_at: string | null;
  rappel_at: string | null;
  mollie_statut: string | null;   // état du dernier paiement Mollie lancé (03/12)
  methode: string | null;
}

/** Paiement commencé chez Mollie mais pas encore reçu (ex. virement en route) */
export const enAttenteMollie = (p: Pick<LignePaiement, "statut" | "mollie_statut">) =>
  p.statut === "a_payer" && (p.mollie_statut === "open" || p.mollie_statut === "pending");

/** Premier jour de cours des périodes 1 à 4, lu dans le calendrier de l'école */
export async function debutsPeriodes(): Promise<string[]> {
  const [{ data: evenements }, { data: creneaux }] = await Promise.all([
    supabaseAdmin.from("calendrier_evenements").select("id, titre, type, date_debut, date_fin, description, visible"),
    supabaseAdmin.from("planning_creneaux").select("jour, frequence, categorie, visible, seances_max, date_debut, date_fin"),
  ]);
  const annee = construireAnnee((evenements ?? []) as EvenementCalendrier[], (creneaux ?? []) as any as CreneauPlanning[]);
  return (annee?.periodes ?? []).slice(0, 4).map((p) => p.debut);
}

export async function reductionUnique(): Promise<number> {
  return lireParametre("reduction_paiement_unique");
}

/** Les deux formules proposées pour une candidature (null si le calendrier est incomplet) */
export async function formulesCandidature(
  c: { id: string; parcours: string; pack_studio_artistes?: boolean | null; options?: string[] | null; acompte_montant?: number | string | null },
): Promise<Formules | null> {
  const recap = await recapCandidature(c);
  if (!recap) return null;
  return calculerFormules(soldeApresAcompte(recap, c.acompte_montant), await debutsPeriodes(), await reductionUnique(), aujourdhui());
}

export async function lignesPaiement(candidatureIds: string[]): Promise<LignePaiement[]> {
  if (candidatureIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from("paiements")
    .select("id, candidature_id, type, numero, libelle, montant, echeance, statut, paye_at, rappel_at, mollie_statut, methode")
    .in("candidature_id", candidatureIds)
    .neq("statut", "annule")
    .order("echeance", { ascending: true });
  if (error) console.error("Lecture paiements error:", error);
  return ((data ?? []) as any[]).map((p) => ({ ...p, montant: Number(p.montant) }));
}

export async function creerPlan(candidatureId: string, lignes: LigneEcheancier[]): Promise<LignePaiement[]> {
  const { data, error } = await supabaseAdmin
    .from("paiements")
    .insert(lignes.map((l) => ({ candidature_id: candidatureId, ...l })))
    .select("id, candidature_id, type, numero, libelle, montant, echeance, statut, paye_at, rappel_at, mollie_statut, methode");
  if (error || !data) throw new Error(error?.message ?? "Création de l'échéancier impossible");
  return ((data ?? []) as any[]).map((p) => ({ ...p, montant: Number(p.montant) }));
}

/** Crée le paiement Mollie d'une ligne et renvoie l'adresse de paiement */
export async function lancerPaiementMollie(p: LignePaiement, c: { id: string; prenom: string; parcours: string }, origineRetour: string): Promise<string> {
  const payment = await getMollieClient().payments.create({
    amount: { currency: "EUR", value: p.montant.toFixed(2) },
    description: `${await nomDuParcours(c.parcours)} — ${c.prenom} — ${p.libelle}`,
    redirectUrl: `${origineRetour}/plateforme/dashboard?paiement=solde`,
    webhookUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/mollie`,
    // Bancontact (immédiat) ou virement SEPA (Mollie donne la référence et
    // rapproche le virement tout seul, en 1 à 3 jours ouvrés)
    method: ["bancontact", "banktransfer"],
    metadata: { type: "paiement", paiementId: p.id, candidatureId: c.id },
  } as any);
  const url = (payment as any)?._links?.checkout?.href;
  if (!url) throw new Error("Mollie n'a pas renvoyé d'adresse de paiement");
  await supabaseAdmin.from("paiements").update({ mollie_id: (payment as any).id, mollie_statut: null, methode: null }).eq("id", p.id);
  return url;
}

/**
 * Enregistre l'état d'un paiement Mollie sur sa ligne, et le confirme s'il est
 * payé. Appelé par le webhook ET au retour de la famille sur le site : le
 * paiement est donc enregistré même si le webhook n'arrive pas (test en local,
 * version en ligne pas à jour…).
 */
export async function suivrePaiementMollie(paiementId: string, payment: any) {
  // On n'enregistre que les états utiles : « open » sans méthode = page Mollie
  // ouverte puis abandonnée, rien à afficher.
  const statut: string = payment.status;
  const methode: string | null = payment.method ?? null;
  const utile = statut === "paid" || statut === "pending" || (statut === "open" && !!methode) || ["expired", "failed", "canceled"].includes(statut);
  if (utile) {
    await supabaseAdmin.from("paiements").update({ mollie_statut: statut, methode }).eq("id", paiementId).neq("statut", "paye");
  }
  if (statut === "paid") await confirmerPaiement(paiementId, { mollieId: payment.id });
}

/** Interroge Mollie pour chaque paiement lancé et pas encore reçu d'une candidature */
export async function verifierPaiementsMollie(candidatureId: string): Promise<{ payes: number; enAttente: number }> {
  const { data } = await supabaseAdmin
    .from("paiements").select("id, mollie_id").eq("candidature_id", candidatureId).eq("statut", "a_payer").not("mollie_id", "is", null);
  let payes = 0;
  let enAttente = 0;
  for (const p of (data ?? []) as any[]) {
    try {
      const payment: any = await getMollieClient().payments.get(p.mollie_id);
      await suivrePaiementMollie(p.id, payment);
      if (payment.status === "paid") payes++;
      else if (payment.status === "pending" || (payment.status === "open" && payment.method)) enAttente++;
    } catch (e) {
      console.error("Vérification Mollie error:", p.mollie_id, e);
    }
  }
  return { payes, enAttente };
}

export async function emailCandidature(c: { email?: string | null; user_id?: string | null }): Promise<string | null> {
  if (c.email) return c.email;
  if (!c.user_id) return null;
  return (await supabaseAdmin.auth.admin.getUserById(c.user_id)).data?.user?.email ?? null;
}

export function gabaritMail(titre: string, corps: string, bouton?: { label: string; href: string }) {
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111;">
      <div style="background:rgb(22,92,71);padding:26px 30px;border-radius:16px 16px 0 0;">
        <p style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Crea'Star</p>
        <h1 style="color:white;font-size:21px;margin:0;font-weight:600;">${esc(titre)}</h1>
      </div>
      <div style="background:#f9f8f5;padding:26px 30px;border-radius:0 0 16px 16px;border:1px solid rgba(0,0,0,0.06);">
        <div style="font-size:15px;line-height:1.7;margin:0 0 20px;">${corps}</div>
        ${bouton ? `<a href="${bouton.href}" style="display:inline-block;background:rgb(22,92,71);color:white;padding:11px 22px;border-radius:100px;text-decoration:none;font-size:13px;font-weight:600;">${esc(bouton.label)}</a>` : ""}
        <p style="font-size:13px;color:rgba(0,0,0,0.45);margin:24px 0 0;">L'équipe Crea'Star</p>
      </div>
    </div>`;
}

export async function envoyerMail(to: string, sujet: string, html: string) {
  await resend().emails.send({ from: process.env.RESEND_FROM_EMAIL!, to, replyTo: process.env.RESEND_TO_EMAIL, subject: sujet, html });
}

/**
 * Paiement reçu (appelé par le webhook Mollie, ou par la direction pour un
 * paiement reçu autrement). Idempotent. Au premier paiement du solde, l'élève
 * passe à « inscrit » et en Premium.
 */
export async function confirmerPaiement(paiementId: string, opts: { mollieId?: string; auteurId?: string; parQui?: string }) {
  const { data: p } = await supabaseAdmin
    .from("paiements").select("id, candidature_id, libelle, montant, statut").eq("id", paiementId).maybeSingle();
  if (!p || p.statut === "paye") return;

  // Ligne annulée (la famille a changé de formule) mais l'argent est bien arrivé :
  // on l'enregistre quand même et on prévient la direction pour qu'elle régularise.
  const ligneAnnulee = p.statut === "annule";

  const { error } = await supabaseAdmin
    .from("paiements")
    .update({ statut: "paye", paye_at: new Date().toISOString(), ...(opts.mollieId ? { mollie_id: opts.mollieId } : {}) })
    .eq("id", p.id).neq("statut", "paye");
  if (error) { console.error("Confirmation paiement error:", error); return; }

  const { data: c } = await supabaseAdmin
    .from("candidatures")
    .select("id, user_id, email, prenom, nom, parcours, statut, eleve_id")
    .eq("id", p.candidature_id).maybeSingle();
  if (!c) return;

  const devientInscrit = c.statut === "groupe_confirme";
  if (devientInscrit) {
    await supabaseAdmin.from("candidatures").update({ statut: "inscrit" }).eq("id", c.id);
    if (c.eleve_id) await supabaseAdmin.from("eleves").update({ statut_premium: true }).eq("id", c.eleve_id);
  }

  const montant = euros(Number(p.montant));
  const auteur = opts.auteurId ?? c.user_id;
  if (auteur) {
    await supabaseAdmin.from("notes_direction").insert({
      candidature_id: c.id, auteur_id: auteur, type: "action",
      contenu: `💳 ${p.libelle} payé : ${montant}${opts.parQui ? ` (enregistré à la main par ${opts.parQui})` : opts.mollieId ? ` (Mollie ${opts.mollieId})` : ""}${devientInscrit ? " · élève inscrit·e" : ""}${ligneAnnulee ? " · ⚠️ paiement reçu sur une formule abandonnée par la famille : vérifier l'échéancier (doublon possible) et rembourser ou ajuster à la main" : ""}`,
    });
  }

  // Mails (non bloquants)
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
  const parcours = await nomDuParcours(c.parcours);
  const mails: Promise<unknown>[] = [];
  const to = await emailCandidature(c);
  if (to) {
    mails.push(envoyerMail(to, `Crea'Star — paiement reçu pour ${c.prenom}`, gabaritMail(
      devientInscrit ? "Inscription confirmée !" : "Paiement reçu",
      `<p style="margin:0 0 12px;">Merci ! Nous avons bien reçu <strong>${montant}</strong> (${esc(p.libelle)}) pour
       <strong>${esc(c.prenom)}</strong>, parcours <strong style="color:rgb(22,92,71);">${esc(parcours)}</strong>.</p>
       ${devientInscrit ? `<p style="margin:0;">L'inscription est confirmée : bienvenue chez Crea'Star !</p>` : ""}`,
      { label: "Voir mon espace", href: `${site}/plateforme/dashboard` },
    )));
  }
  mails.push(envoyerMail(process.env.RESEND_TO_EMAIL!, `[${ligneAnnulee ? "⚠️ À vérifier · " : ""}Paiement reçu] ${c.prenom} ${c.nom ?? ""} — ${p.libelle} · ${montant}`,
    `<p style="font-family:sans-serif;font-size:14px;">${esc(c.prenom)} ${esc(c.nom ?? "")} (${esc(parcours)}) : ${esc(p.libelle)}, <strong>${montant}</strong>.
     ${ligneAnnulee ? "<br><strong>⚠️ Ce paiement concerne une formule que la famille avait abandonnée (changement une fois ↔ 4 fois). Vérifie l'échéancier dans l'écran Paiements : il peut y avoir un doublon à rembourser ou à ajuster.</strong>" : ""}
     ${devientInscrit ? "<br>L'élève est maintenant <strong>inscrit·e</strong>." : ""}
     <br><a href="${site}/plateforme/direction/paiements">Voir les paiements</a></p>`));
  (await Promise.allSettled(mails)).forEach((r, i) => {
    if (r.status === "rejected") console.error(`Mail paiement #${i} error:`, r.reason);
  });
}