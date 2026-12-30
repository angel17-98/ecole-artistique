// app/api/contact/route.ts
import { NextRequest, NextResponse } from "next/server";
import { citation, envoyerMail, esc, essayerMail, fort, mailDirection, p } from "@/lib/mails";

export async function POST(req: NextRequest) {
  try {
    const { nom, email, sujet, message } = await req.json();

    if (!nom || !email || !sujet || !message) {
      return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
    }

    // Mail à la direction (« Répondre » écrit directement à la personne)
    await envoyerMail({
      a: mailDirection(),
      repondreA: email,
      sujet: `[Contact] ${sujet} — ${nom}`,
      interne: true,
      surtitre: "Nouveau message",
      titre: String(sujet),
      corps: citation("Message", message),
      infos: [
        { libelle: "Nom", valeur: esc(nom) },
        { libelle: "Mail", valeur: esc(email) },
      ],
      bouton: { label: `Répondre à ${nom}`, href: `mailto:${email}?subject=${encodeURIComponent(`Re: ${sujet}`)}` },
    });

    // Confirmation à la personne : le message est déjà arrivé, un échec ici ne bloque pas
    await essayerMail({
      a: email,
      sujet: "Message reçu — Crea'Star",
      titre: `Merci ${String(nom).split(" ")[0]} !`,
      apercu: "On te répond généralement sous 48 heures en semaine.",
      corps: p(`On a bien reçu ton message à propos de ${fort(esc(sujet))}.`)
        + p("On te répond généralement sous <strong>48 heures</strong> en semaine. Si c'est urgent, appelle-nous au <strong>+32 471 01 61 81</strong>."),
      note: "Tu veux compléter ta demande ? Réponds à ce mail.",
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contact error:", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}