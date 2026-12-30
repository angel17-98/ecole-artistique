// app/api/plateforme/link-candidature/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { nomDuParcours } from "@/lib/catalogue-serveur";
import { LIBELLE_STATUT } from "@/lib/groupes";
import { esc, essayerMail, mailDirection, p, siteUrl } from "@/lib/mails";

export async function POST(req: NextRequest) {
  try {
    const { userId, email } = await req.json();
    if (!userId || !email)
      return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });

    // ── 1. Lier toutes les candidatures sans user_id ayant cet email ──────────
    const { data: candidaturesLiees, error } = await supabaseAdmin
      .from("candidatures")
      .update({ user_id: userId })
      .eq("email", email)
      .is("user_id", null)
      .select("id, prenom, nom, parcours, statut");

    if (error) {
      console.error("Link candidature error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // ── 2. Si au moins une candidature a été liée → notifier la direction ─────
    if (candidaturesLiees && candidaturesLiees.length > 0) {
      const candidature = candidaturesLiees[0];
      const parcours = await nomDuParcours(candidature.parcours);

      // Non bloquant : on ne fait pas échouer l'inscription si le mail rate
      await essayerMail({
        a: mailDirection(),
        repondreA: email,
        sujet: `Compte créé — ${candidature.prenom} ${candidature.nom} (candidature liée)`,
        interne: true,
        surtitre: "Compte créé",
        titre: `${candidature.prenom} ${candidature.nom}`,
        corps: p("Le compte a été relié à sa candidature : la famille peut maintenant la suivre depuis son espace."),
        infos: [
          { libelle: "Mail", valeur: esc(email) },
          { libelle: "Parcours", valeur: esc(parcours) },
          { libelle: "Statut", valeur: esc(LIBELLE_STATUT[candidature.statut] ?? candidature.statut) },
          ...(candidaturesLiees.length > 1 ? [{ libelle: "Candidatures reliées", valeur: String(candidaturesLiees.length) }] : []),
        ],
        bouton: { label: "Voir la candidature", href: `${siteUrl()}/plateforme/direction/candidatures/${candidature.id}` },
      });
    }

    return NextResponse.json({ success: true, linked: candidaturesLiees?.length ?? 0 });

  } catch (err) {
    console.error("Link candidature error:", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}