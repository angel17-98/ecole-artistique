// lib/lien-connexion.ts
// Connexion sans mot de passe (18/11/2026), utilisée par l'inscription en deux
// temps et par la page /connexion.
//
// On fabrique nous-mêmes le lien (au lieu de passer par les modèles de mail de
// Supabase) : il mène à /plateforme/auth/confirm, qui ouvre la session puis
// redirige vers la page demandée (paramètre « next »). Le mail part avec
// Resend, comme tous les autres mails du site.
//
// À utiliser UNIQUEMENT côté serveur (routes API).

import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { createClient } from "@/lib/plateforme/supabase/server";
import { envoyerMail, p, siteUrl } from "@/lib/mails";

/** N'accepte que des adresses internes au site (« /… »), jamais « //autre-site » */
export function cheminSur(next: unknown, defaut = "/plateforme/dashboard"): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : defaut;
}

/** Jeton de connexion à usage unique pour un compte existant (null si le compte n'existe pas) */
async function jetonConnexion(email: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) {
    console.error("generateLink error:", error.message);
    return null;
  }
  return data?.properties?.hashed_token ?? null;
}

/** Lien de connexion complet, qui redirige vers « next » une fois connecté */
export async function lienConnexion(email: string, next: string): Promise<string | null> {
  const jeton = await jetonConnexion(email);
  if (!jeton) return null;
  const params = new URLSearchParams({ token_hash: jeton, type: "magiclink", next: cheminSur(next) });
  return `${siteUrl()}/plateforme/auth/confirm?${params.toString()}`;
}

/**
 * Ouvre directement la session dans le navigateur qui a fait la demande
 * (cookies posés sur la réponse de la route API). Sert juste après la
 * création du compte, pour que la famille enchaîne sans aller dans ses mails.
 */
export async function ouvrirSession(email: string): Promise<boolean> {
  const jeton = await jetonConnexion(email);
  if (!jeton) return false;
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: jeton, type: "magiclink" });
  if (error) console.error("verifyOtp error:", error.message);
  return !error;
}

/** Envoie un mail avec un bouton de connexion. Ne lève jamais d'erreur. */
export async function envoyerLienConnexion(opts: {
  email: string;
  next: string;
  sujet: string;
  titre: string;
  texte: string;      // HTML simple autorisé (déjà échappé par l'appelant)
  bouton: string;
}): Promise<boolean> {
  try {
    const lien = await lienConnexion(opts.email, opts.next);
    if (!lien) return false;
    await envoyerMail({
      a: opts.email,
      sujet: opts.sujet,
      titre: opts.titre,
      corps: p(opts.texte),
      bouton: { label: opts.bouton, href: lien },
      note: `Ce bouton te connecte sans mot de passe. Il ne fonctionne qu'une fois et pendant une durée limitée.
        S'il a expiré, <a href="${siteUrl()}/connexion" style="color:#165c47;">demande un nouveau lien</a>.`,
    });
    return true;
  } catch (e) {
    console.error("Envoi lien de connexion error:", e);
    return false;
  }
}