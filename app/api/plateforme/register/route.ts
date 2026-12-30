// app/api/plateforme/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { esc, essayerMail, mailDirection, siteUrl } from "@/lib/mails";

export async function POST(req: NextRequest) {
  try {
    const { userId, telephone, nomFamille, ville, prenomEleve, nomEleve, dateNaissance } =
      await req.json();

    if (!userId || !nomFamille || !prenomEleve || !nomEleve) {
      return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
    }

    // ── 1. Mettre à jour le profil ────────────────────────────────────────────
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({ telephone: telephone || null })
      .eq("id", userId);

    if (profileError) {
      return NextResponse.json({ error: "Erreur profil : " + profileError.message }, { status: 500 });
    }

    // ── 2. Créer le foyer ─────────────────────────────────────────────────────
    const { data: foyerData, error: foyerError } = await supabaseAdmin
      .from("foyers")
      .insert({
        user_id: userId,
        nom_famille: nomFamille,
        telephone: telephone || null,
        ville: ville || null,
      })
      .select("id")
      .single();

    if (foyerError || !foyerData) {
      return NextResponse.json({ error: "Erreur foyer : " + foyerError?.message }, { status: 500 });
    }

    // ── 2bis. Initialiser la carte fidélité à 0 ──────────────────────────────
    const { error: fideliteError } = await supabaseAdmin
      .from("fidelite")
      .insert({ foyer_id: foyerData.id, type_carte: "cours_individuel", compteur: 0, total_offerts: 0 });

    if (fideliteError) {
      // Non bloquant pour l'inscription — le fallback côté page couvre ce cas
      console.error("Erreur création carte fidélité:", fideliteError);
    }

    // ── 3. Créer le premier élève ─────────────────────────────────────────────
    const { error: eleveError } = await supabaseAdmin
      .from("eleves")
      .insert({
        foyer_id: foyerData.id,
        prenom: prenomEleve,
        nom: nomEleve,
        date_naissance: dateNaissance || null,
      });

    if (eleveError) {
      return NextResponse.json({ error: "Erreur élève : " + eleveError.message }, { status: 500 });
    }

    // ── 4. Récupérer l'email depuis auth.users pour la notification ───────────
    const { data: { user: authUser } } = await supabaseAdmin.auth.admin.getUserById(userId);
    const email = authUser?.email ?? "";

    // ── 5. Vérifier si une candidature existe pour cet email ──────────────────
    // Si oui → link-candidature s'en occupera via le register client
    // Si non → notifier la direction qu'un nouveau compte existe sans candidature
    const { data: candidatureExistante } = await supabaseAdmin
      .from("candidatures")
      .select("id")
      .eq("email", email)
      .limit(1)
      .maybeSingle();

    if (!candidatureExistante && email) {
      // Nouveau compte sans candidature → la direction doit le savoir
      await essayerMail({
        a: mailDirection(),
        repondreA: email,
        sujet: `Nouveau compte — ${prenomEleve} ${nomEleve} (sans candidature)`,
        interne: true,
        surtitre: "Nouveau compte",
        titre: `Famille ${nomFamille}`,
        corps: "",
        infos: [
          { libelle: "Élève", valeur: esc(`${prenomEleve} ${nomEleve}`) },
          { libelle: "Mail", valeur: esc(email) },
          ...(ville ? [{ libelle: "Ville", valeur: esc(ville) }] : []),
        ],
        encadre: "Ce compte n'est relié à aucune candidature. Il peut s'agir d'une personne intéressée par les cours individuels ou la location, ou d'une candidature déposée avec une autre adresse.",
        bouton: { label: "Ouvrir l'espace direction", href: `${siteUrl()}/plateforme/direction` },
      });
    }

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}