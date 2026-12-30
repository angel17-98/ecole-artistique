// app/api/intervenant/submit/route.ts
import { NextRequest, NextResponse } from "next/server";
import { citation, envoyerMail, esc, essayerMail, fort, mailDirection, p } from "@/lib/mails";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const prenom     = formData.get("prenom")     as string;
    const nom        = formData.get("nom")        as string;
    const email      = formData.get("email")      as string;
    const telephone  = formData.get("telephone")  as string | null;
    const ville      = formData.get("ville")      as string;
    const discipline = formData.get("discipline") as string;
    const experience = formData.get("experience") as string;
    const motivation = formData.get("motivation") as string;
    const cvFile     = formData.get("cv")         as File | null;

    if (!prenom || !nom || !email || !discipline || !experience || !motivation) {
      return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
    }

    // ── Préparer la pièce jointe CV ──────────────────────────────────────────
    const attachments: { filename: string; content: Buffer }[] = [];
    if (cvFile && cvFile.size > 0) {
      const arrayBuffer = await cvFile.arrayBuffer();
      attachments.push({
        filename: cvFile.name,
        content: Buffer.from(arrayBuffer),
      });
    }

    // ── Mail à la direction (« Répondre » écrit directement à la personne) ───
    await envoyerMail({
      a: mailDirection(),
      repondreA: email,
      sujet: `[Intervenant] ${prenom} ${nom} — ${discipline}`,
      pieces: attachments,
      interne: true,
      surtitre: "Nouvelle demande intervenant",
      titre: `${prenom} ${nom}, ${discipline}`,
      corps: citation("Parcours dans la discipline", experience) + citation("Motivation", motivation),
      infos: [
        { libelle: "Mail", valeur: esc(email) },
        { libelle: "Téléphone", valeur: esc(telephone || "—") },
        { libelle: "Ville", valeur: esc(ville || "—") },
        { libelle: "Discipline", valeur: esc(discipline) },
        { libelle: "CV", valeur: cvFile && cvFile.size > 0 ? `${esc(cvFile.name)} (en pièce jointe)` : "Aucun CV joint" },
      ],
      bouton: { label: `Répondre à ${prenom}`, href: `mailto:${email}?subject=${encodeURIComponent("Re: Ta demande intervenant Crea'Star")}` },
    });

    // ── Confirmation à la personne (non bloquante : la demande est arrivée) ──
    await essayerMail({
      a: email,
      sujet: "Demande reçue — Crea'Star",
      titre: `Merci ${prenom} !`,
      apercu: "On te répond sous 48 h.",
      corps: p(`On a bien reçu ta demande pour rejoindre les intervenants Crea'Star en ${fort(esc(discipline))}.`)
        + p("On lit chaque demande avec attention et tu reçois notre réponse sous <strong>48 h</strong>. Si ton profil correspond à ce qu'on cherche, on t'invite à en discuter."),
      note: "Tu veux ajouter une information ? Réponds à ce mail.",
    });

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error("Intervenant submit error:", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}