// app/api/direction/create-prof/route.ts
import { esc, essayerMail, p } from "@/lib/mails";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  // ── 1. Vérifier que c'est bien la direction ───────────────────────────────
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "direction") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  // ── 2. Données du formulaire ──────────────────────────────────────────────
  const {
    prenom, nom, email, telephone, typeContrat, disciplines,
    salaireFixe, tarifCoursIndiv, avantages, heuresMinPeriode, periodeEngagement, dateDebut,
  } = await req.json();

  if (!prenom || !nom || !email || !typeContrat || !disciplines?.length) {
    return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
  }

  // Un prof n'existe jamais sans contrat actif : on valide les champs du contrat
  // dès la création plutôt que de laisser un compte "orphelin" en attente.
  if (typeContrat === "salarie" && !salaireFixe) {
    return NextResponse.json({ error: "Le salaire fixe est obligatoire pour un contrat salarié." }, { status: 400 });
  }
  if (typeContrat === "independant" && !tarifCoursIndiv) {
    return NextResponse.json({ error: "Le tarif par cours est obligatoire pour un contrat indépendant." }, { status: 400 });
  }

  const role = typeContrat === "independant" ? "prof_independant" : "prof_salarie";

  // ── 3. Vérifier si l'email existe déjà ───────────────────────────────────
  const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
  const existingAuthUser = existingUsers?.users?.find(u => u.email === email);

  if (existingAuthUser) {
    const { data: existingProfile } = await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq("id", existingAuthUser.id)
      .maybeSingle();

    if (existingProfile && existingProfile.role !== "eleve") {
      return NextResponse.json(
        { error: `Un compte existe déjà pour ${email} (rôle : ${existingProfile.role})` },
        { status: 409 }
      );
    }
  }

  // ── 4. Créer le compte Auth ───────────────────────────────────────────────
  // Le trigger handle_new_user va automatiquement créer profiles(id, role='eleve')
  // On fera ensuite un UPDATE pour corriger le rôle et ajouter les infos
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { prenom, nom },
  });

  if (authError || !authData.user) {
    console.error("Erreur création Auth:", authError);
    return NextResponse.json(
      { error: authError?.message || "Erreur création compte" },
      { status: 500 }
    );
  }

  const newUserId = authData.user.id;

  // ── 5. UPDATE profiles (le trigger a déjà fait l'INSERT avec role='eleve') ─
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({
      role,
      prenom,
      nom,
      telephone: telephone || null,
      is_active: true,
    })
    .eq("id", newUserId);

  if (profileError) {
    console.error("Erreur profiles update:", profileError);
    await supabaseAdmin.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  // ── 6. Insérer dans profs ─────────────────────────────────────────────────
  const { data: profData, error: profError } = await supabaseAdmin
    .from("profs")
    .insert({
      user_id: newUserId,
      type_contrat: typeContrat,
      disciplines,
      actif: true,
    })
    .select("id")
    .single();

  if (profError || !profData) {
    console.error("Erreur profs:", profError);
    await supabaseAdmin.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: profError?.message ?? "Erreur création du profil professeur" }, { status: 500 });
  }

  // ── 6bis. Insérer le contrat — un prof n'existe jamais sans contrat actif ──
  const { error: contratError } = await supabaseAdmin
    .from("contrats")
    .insert({
      prof_id: profData.id,
      type: typeContrat,
      salaire_fixe: salaireFixe ? parseFloat(salaireFixe) : null,
      tarif_cours_indiv: tarifCoursIndiv ? parseFloat(tarifCoursIndiv) : null,
      avantages: avantages || null,
      heures_min_periode: heuresMinPeriode ? parseInt(heuresMinPeriode) : null,
      periode_engagement: periodeEngagement || null,
      date_debut: dateDebut || new Date().toISOString().split("T")[0],
    });

  if (contratError) {
    console.error("Erreur contrats:", contratError);
    // Rollback complet — un prof créé sans contrat validerait le problème qu'on corrige
    await supabaseAdmin.from("profs").delete().eq("id", profData.id);
    await supabaseAdmin.from("profiles").delete().eq("id", newUserId);
    await supabaseAdmin.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: `Erreur création du contrat : ${contratError.message}` }, { status: 500 });
  }

  // ── 7. Générer lien reset password + envoyer email ────────────────────────
  const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/plateforme/prof`,
    },
  });

  if (linkError || !linkData?.properties?.action_link) {
    console.error("Erreur génération lien:", linkError);
    return NextResponse.json({ success: true, emailEnvoye: false });
  }

  const actionLink = linkData.properties.action_link;

  const emailEnvoye = await essayerMail({
    a: email,
    sujet: "Bienvenue chez Crea'Star — crée ton mot de passe",
    titre: `Bienvenue, ${prenom} !`,
    apercu: "Ton compte professeur est prêt.",
    corps: p("Ton compte professeur Crea'Star vient d'être créé. Choisis ton mot de passe pour accéder à ton espace."),
    infos: [
      { libelle: "Statut", valeur: typeContrat === "independant" ? "Professeur·e indépendant·e" : "Professeur·e salarié·e" },
      { libelle: "Disciplines", valeur: esc(disciplines.join(", ")) },
    ],
    bouton: { label: "Choisir mon mot de passe", href: actionLink },
    note: "Ce lien est valable 24 heures. S'il a expiré, demande-nous-en un nouveau.",
  });

  return NextResponse.json({ success: true, emailEnvoye });
}