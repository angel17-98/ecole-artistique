// app/api/interet/route.ts
// Formulaire public « Je suis intéressé·e » de la page Stages & Workshops
// (13/11/2026). Pas de compte nécessaire. Enregistre la demande dans la table
// interets, prévient la direction et envoie une confirmation à la personne.

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { citation, envoyerMail, esc, fort, mailDirection, p, siteUrl } from "@/lib/mails";
import { TYPES_DEMANDE, type TypeDemande } from "@/lib/offres";

const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return erreur("Requête invalide");

    // Champ piège invisible : un robot le remplit, un humain non.
    if (texte(body.site_web)) return NextResponse.json({ ok: true });

    const prenom = texte(body.prenom, 80);
    const nom = texte(body.nom, 80);
    const email = texte(body.email, 160).toLowerCase();
    const telephone = texte(body.telephone, 40) || null;
    const age = texte(body.age, 40) || null;
    const message = texte(body.message, 2000) || null;
    const typeDemande: TypeDemande = ["interet", "inscription", "attente"].includes(body.typeDemande) ? body.typeDemande : "interet";

    if (!prenom || !nom) return erreur("Indique ton prénom et ton nom");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erreur("Adresse mail invalide");

    // Offre visée (facultative : intérêt général pour les modules, par exemple)
    let offreTitre: string | null = null;
    let offreId: string | null = null;
    if (body.offreId) {
      const { data: offre } = await supabaseAdmin
        .from("offres").select("id, titre, visible").eq("id", body.offreId).maybeSingle();
      if (!offre || !offre.visible) return erreur("Cette offre n'est plus disponible", 404);
      offreId = offre.id;
      offreTitre = offre.titre;
    } else {
      offreTitre = texte(body.sujet, 160) || "Ateliers et stages (intérêt général)";
    }

    const { error } = await supabaseAdmin.from("interets").insert({
      offre_id: offreId, offre_titre: offreTitre, type_demande: typeDemande,
      prenom, nom, email, telephone, age, message,
    });
    if (error) {
      console.error("Insert interet error:", error);
      return erreur("Enregistrement impossible, réessaie dans un instant", 500);
    }

    // ── Mails (non bloquants) ────────────────────────────────────────────
    const libelle = TYPES_DEMANDE[typeDemande].label;
    const mails = [
      envoyerMail({
        a: mailDirection(),
        repondreA: email,
        sujet: `[${libelle}] ${offreTitre} — ${prenom} ${nom}`,
        interne: true,
        surtitre: libelle,
        titre: offreTitre ?? "",
        corps: message ? citation("Message", message) : "",
        infos: [
          { libelle: "Nom", valeur: esc(`${prenom} ${nom}`) },
          { libelle: "Mail", valeur: esc(email) },
          { libelle: "Téléphone", valeur: esc(telephone ?? "—") },
          { libelle: "Âge", valeur: esc(age ?? "—") },
        ],
        bouton: { label: "Voir les demandes", href: `${siteUrl()}/plateforme/direction/offres?onglet=demandes` },
      }),
      envoyerMail({
        a: email,
        sujet: "Crea'Star — on a bien reçu ta demande",
        titre: `Merci ${prenom} !`,
        apercu: `Ta demande pour ${offreTitre} est bien notée.`,
        corps: p(`On a bien noté ton intérêt pour ${fort(esc(offreTitre))}. ${
          typeDemande === "interet" ? "Tu seras parmi les premiers prévenus à l'ouverture des inscriptions."
          : typeDemande === "attente" ? "Tu es sur la liste d'attente : on te contacte dès qu'une place se libère."
          : "On revient vers toi très vite pour finaliser ton inscription."}`),
        bouton: { label: "Voir les ateliers et stages", href: `${siteUrl()}/cours/ateliers` },
      }),
    ];
    (await Promise.allSettled(mails)).forEach((r, i) => {
      if (r.status === "rejected") console.error(`Mail interet #${i} error:`, r.reason);
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Interet route error:", err);
    return erreur("Erreur serveur", 500);
  }
}