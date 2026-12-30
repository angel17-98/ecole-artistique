// app/candidature/page.tsx
// Inscription aux parcours annuels — TEMPS 1 (18/11/2026) : la demande courte.
// Accessible SANS compte : le compte est créé au moment de l'envoi.
// Connecté·e, le formulaire propose les élèves du foyer.
// Le dossier (motivation, niveau, vidéo, infos) se complète ensuite sur
// /candidature/dossier/[id].
// 30/12/2026 (catalogue, étape 3) : parcours, groupes et options viennent de
// Direction → Parcours & groupes. Un parcours s'affiche s'il est « affiché sur le
// site », et on peut s'y inscrire quand ses inscriptions sont ouvertes.

import Link from "next/link";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { accepteCandidatures, etatInscriptions } from "@/lib/catalogue";
import { chargerGroupes, chargerParcours } from "@/lib/catalogue-serveur";
import CandidatureClient, { type ParcoursFormulaire } from "./CandidatureClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "S'inscrire — Crea'Star",
  description: "Inscription aux parcours annuels de Crea'Star.",
};

// Statuts qui ne bloquent pas une nouvelle demande
const STATUTS_TERMINES = ["refusee", "sans_reponse", "expiree", "annulee"];

async function parcoursDuFormulaire(): Promise<ParcoursFormulaire[]> {
  const [parcours, groupes] = await Promise.all([chargerParcours(), chargerGroupes()]);
  return parcours
    .filter((p) => p.visible_site && (p.type === "annuel_candidature" || p.type === "annuel_direct"))
    .map((p) => ({
      slug: p.slug, nom: p.nom, accroche: p.accroche, options: p.options,
      age_min: p.age_min, age_max: p.age_max, age_sur_niveau: p.age_sur_niveau,
      ouvert: accepteCandidatures(p),
      // L'inscription directe (sans dossier) n'est pas encore construite : « bientôt »
      bientot: !accepteCandidatures(p) && etatInscriptions(p) !== "fermees",
      ouvertureLe: etatInscriptions(p) === "bientot" ? p.inscriptions_debut : null,
      groupes: groupes
        .filter((g) => g.parcours_id === p.id && g.ouvert)
        .map((g) => ({ id: g.id, nom: g.nom, jour: g.jour, heure_debut: g.heure_debut, heure_fin: g.heure_fin, age_min: g.age_min, age_max: g.age_max })),
    }))
    .filter((p) => p.ouvert || p.bientot);
}

export default async function CandidaturePage({
  searchParams,
}: {
  searchParams: Promise<{ parcours?: string }>;
}) {
  const params = await searchParams;
  const parcoursInitial = params?.parcours ?? null;

  const parcours = await parcoursDuFormulaire();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // ── Pas connecté·e : formulaire complet avec coordonnées ───────────────────
  if (!user) {
    return <CandidatureClient connecte={null} parcours={parcours} parcoursInitial={parcoursInitial} />;
  }

  // ── Connecté·e : on reprend le foyer et ses élèves ─────────────────────────
  const { data: foyer } = await supabaseAdmin
    .from("foyers")
    .select("id, nom_famille, telephone, eleves(id, prenom, nom, date_naissance)")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!foyer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[rgb(239,244,239)] px-6">
        <div className="max-w-md rounded-[24px] border border-black/8 bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-black">Aucun foyer lié à ce compte</h1>
          <p className="mt-3 text-sm leading-6 text-black/60">
            Pour inscrire un élève, ton compte doit être un compte famille ou élève.
            Contacte-nous si tu penses que c&apos;est une erreur.
          </p>
          <Link href="/contact" className="mt-6 inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-semibold !text-white">
            Nous contacter
          </Link>
        </div>
      </main>
    );
  }

  const { data: enCours } = await supabaseAdmin
    .from("candidatures")
    .select("id, eleve_id, parcours, statut")
    .eq("user_id", user.id)
    .not("statut", "in", `(${STATUTS_TERMINES.map((s) => `"${s}"`).join(",")})`);

  const eleves = ((foyer as any).eleves ?? []).map((e: any) => ({
    id: e.id as string,
    prenom: e.prenom as string,
    nom: e.nom as string,
    date_naissance: (e.date_naissance as string | null) ?? null,
  }));

  return (
    <CandidatureClient
      connecte={{
        email: user.email ?? "",
        nomFamille: foyer.nom_famille ?? "",
        telephone: foyer.telephone ?? "",
        eleves,
        enCours: (enCours ?? []).map((c: any) => ({ id: c.id, eleve_id: c.eleve_id, parcours: c.parcours, statut: c.statut })),
      }}
      parcours={parcours}
      parcoursInitial={parcoursInitial}
    />
  );
}