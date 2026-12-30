// lib/mails.ts
// Tous les mails automatiques du site (30/12/2026) : un seul modèle, un seul
// endroit à modifier pour changer leur style. À utiliser UNIQUEMENT côté serveur.
//
//   await envoyerMail({ a, sujet, titre, corps: p("Bonjour…"), infos, bouton })
//
// envoyerMail lève une erreur si le mail n'est pas parti : l'appelant décide
// si c'est bloquant (essayerMail, lui, note l'erreur et continue).
//
// Mise en page en tableaux et styles dans chaque balise : c'est vieux, mais
// c'est ce que Gmail et Outlook savent afficher correctement.

import { Resend } from "resend";

// Créé à la première utilisation (sinon le build échoue sans la variable)
let _resend: Resend | null = null;
const resend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be").replace(/\/$/, "");
/** Adresse qui reçoit les mails destinés à la direction */
export const mailDirection = () => process.env.RESEND_TO_EMAIL!;

/** À appliquer à tout texte saisi par quelqu'un (nom, message…) avant de le mettre dans un mail */
export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// ─── STYLE ───────────────────────────────────────────────────────────────────

const VERT = "#165c47";
const NUIT = "#0b1d16";
const OR_CLAIR = "#e3c98f";
const ENCRE = "#17211c";
const GRIS = "#66716b";
const FOND = "#eff4ef";
const FILET = "#e6ebe7";
const POLICE = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Paragraphe */
export const p = (html: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:${ENCRE};">${html}</p>`;
/** Mot important, en vert */
export const fort = (html: string) => `<strong style="color:${VERT};font-weight:600;">${html}</strong>`;
/** Texte saisi par quelqu'un (message, motivation…), avec son intitulé */
export const citation = (titre: string, texte: unknown) =>
  `<p style="margin:0 0 8px;font-size:13px;font-weight:600;color:${GRIS};">${esc(titre)}</p>
   <div style="margin:0 0 20px;padding:2px 0 2px 16px;border-left:3px solid ${OR_CLAIR};font-size:15px;line-height:1.65;color:${ENCRE};white-space:pre-wrap;">${esc(texte)}</div>`;

export interface LigneInfo {
  libelle: string;
  /** HTML : passer les textes saisis par esc() */
  valeur: string;
  /** Ligne mise en avant (un total, un horaire) */
  fort?: boolean;
}

export interface ContenuMail {
  /** Petite ligne dorée au-dessus du titre, ex. « Full Artist » */
  surtitre?: string;
  titre: string;
  /** HTML : utiliser p(), fort(), citation() */
  corps: string;
  infos?: LigneInfo[];
  /** Encadré : ce qu'il faut retenir ou faire attention */
  encadre?: string;
  /** Texte après les infos, avant le bouton */
  suite?: string;
  bouton?: { label: string; href: string };
  /** Petit texte sous le bouton */
  note?: string;
  /** Texte affiché dans la boîte de réception, à côté de l'objet */
  apercu?: string;
  /** Mail pour la direction : en-tête plus court, pas de signature */
  interne?: boolean;
}

const tableau = (lignes: LigneInfo[]) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;border:1px solid ${FILET};border-radius:16px;border-collapse:separate;">
    ${lignes.map((l, i) => `
    <tr>
      <td style="padding:13px 8px 13px 18px;${i ? `border-top:1px solid ${FILET};` : ""}font-size:14px;line-height:1.45;color:${l.fort ? ENCRE : GRIS};${l.fort ? "font-weight:600;" : ""}vertical-align:top;">${esc(l.libelle)}</td>
      <td align="right" style="padding:13px 18px 13px 8px;${i ? `border-top:1px solid ${FILET};` : ""}font-size:${l.fort ? 16 : 14}px;line-height:1.45;color:${l.fort ? VERT : ENCRE};font-weight:${l.fort ? 700 : 500};vertical-align:top;">${l.valeur}</td>
    </tr>`).join("")}
  </table>`;

export function mailHtml(m: ContenuMail): string {
  const site = siteUrl();
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${esc(m.titre)}</title>
  <style>
    @media (max-width:480px) {
      .page { padding:0 !important; }
      .carte { border-radius:0 !important; }
      .bloc { padding-left:24px !important; padding-right:24px !important; }
      .titre { font-size:26px !important; }
      .bouton { display:block !important; text-align:center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${FOND};font-family:${POLICE};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(m.apercu ?? "")}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${FOND};">
    <tr><td align="center" class="page" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="carte" style="max-width:580px;background:#ffffff;border-radius:24px;overflow:hidden;">
        <tr><td class="bloc" bgcolor="${NUIT}" style="background:${NUIT};padding:${m.interne ? "24px 40px 26px" : "30px 40px 40px"};">
          <img src="${site}/mail/logo.png" width="${m.interne ? 84 : 120}" alt="Crea'Star" style="display:block;border:0;color:#ffffff;font-size:18px;font-weight:700;">
          ${m.surtitre ? `<p style="margin:${m.interne ? 18 : 34}px 0 0;font-size:14px;font-weight:600;color:${OR_CLAIR};">${esc(m.surtitre)}</p>` : ""}
          <h1 class="titre" style="margin:${m.surtitre ? 8 : m.interne ? 18 : 34}px 0 0;font-size:${m.interne ? 22 : 32}px;line-height:1.2;letter-spacing:-0.02em;font-weight:600;color:#ffffff;">${esc(m.titre)}</h1>
        </td></tr>
        <tr><td class="bloc" style="padding:34px 40px 36px;">
          ${m.corps}
          ${m.infos?.length ? tableau(m.infos) : ""}
          ${m.encadre ? `<div style="margin:0 0 22px;padding:16px 18px;background:#faf6ed;border-radius:16px;font-size:14px;line-height:1.6;color:#5c4618;">${m.encadre}</div>` : ""}
          ${m.suite ?? ""}
          ${m.bouton ? `<div style="padding:8px 0 4px;"><a class="bouton" href="${esc(m.bouton.href)}" style="display:inline-block;background:${VERT};color:#ffffff;padding:16px 30px;border-radius:100px;text-decoration:none;font-size:15px;font-weight:600;">${esc(m.bouton.label)}</a></div>` : ""}
          ${m.note ? `<p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:${GRIS};">${m.note}</p>` : ""}
          ${m.interne ? "" : `<p style="margin:30px 0 0;font-size:15px;line-height:1.6;color:${ENCRE};">À très vite,<br><strong style="font-weight:600;">L'équipe Crea'Star</strong></p>`}
        </td></tr>
      </table>
      <p style="margin:22px 16px 0;font-size:12px;line-height:1.7;color:${GRIS};">
        ${m.interne
          ? "Mail automatique du site, envoyé à la direction."
          : `Une question ? Réponds simplement à ce mail.<br>Crea'Star · Grand'Route 550, 1428 Braine-l'Alleud · <a href="tel:+32471016181" style="color:${GRIS};text-decoration:none;">+32 471 01 61 81</a>`}
      </p>
    </td></tr>
  </table>
</body>
</html>`;
}

// ─── ENVOI ───────────────────────────────────────────────────────────────────

export interface Mail extends ContenuMail {
  a: string;
  sujet: string;
  /** Par défaut : la direction, pour que les familles puissent répondre */
  repondreA?: string;
  pieces?: { filename: string; content: Buffer }[];
}

/** Envoie un mail. Lève une erreur s'il n'est pas parti. */
export async function envoyerMail(m: Mail): Promise<void> {
  const { error } = await resend().emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: m.a,
    replyTo: m.repondreA ?? mailDirection(),
    subject: m.sujet,
    html: mailHtml(m),
    ...(m.pieces?.length ? { attachments: m.pieces } : {}),
  });
  if (error) throw new Error(`Mail non envoyé (${m.sujet}) : ${error.message}`);
}

/** Envoie un mail sans jamais bloquer la suite. Renvoie false s'il n'est pas parti. */
export async function essayerMail(m: Mail): Promise<boolean> {
  try {
    await envoyerMail(m);
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}