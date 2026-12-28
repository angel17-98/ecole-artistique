// // app/api/candidature/acompte/[id]/route.ts
// // Paiement de l'acompte d'une candidature acceptée (02/12/2026).
// //
// // POST (famille connectée) → crée le paiement Mollie et renvoie { checkoutUrl }.
// // Le montant est TOUJOURS recalculé ici (prix + remises de la direction),
// // jamais pris dans le navigateur. La place n'est réservée qu'à la
// // confirmation du paiement, par le webhook /api/webhooks/mollie.

// import { NextResponse } from "next/server";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { getMollieClient } from "@/lib/mollie";
// import { recapCandidature } from "@/lib/acompte";
// import { PARCOURS_LABELS } from "@/lib/grille";

// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

// export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) return erreur("Connecte-toi pour payer l'acompte", 401);

//   const { id } = await params;
//   const { data: c } = await supabaseAdmin
//     .from("candidatures")
//     .select("id, user_id, prenom, parcours, statut, pack_studio_artistes, acompte_paye_at")
//     .eq("id", id)
//     .maybeSingle();

//   if (!c || c.user_id !== user.id) return erreur("Candidature introuvable", 404);
//   if (c.acompte_paye_at || c.statut === "place_reservee") return erreur("L'acompte est déjà payé", 409);
//   if (c.statut !== "validee") return erreur("L'acompte se paie une fois la candidature acceptée", 409);

//   const recap = await recapCandidature(c);
//   if (!recap) return erreur("Prix introuvable pour ce parcours", 500);
//   if (recap.acompte <= 0) return erreur("Aucun acompte à payer : contacte la direction", 409);

//   // Retour après paiement : sur le site d'où la famille a cliqué (localhost en
//   // test, le vrai site en ligne). Le webhook, lui, doit toujours viser le site
//   // en ligne : Mollie ne peut pas joindre un ordinateur local.
//   const retour = new URL(req.url).origin;
//   const site = process.env.NEXT_PUBLIC_SITE_URL;
//   try {
//     const payment = await getMollieClient().payments.create({
//       amount: { currency: "EUR", value: recap.acompte.toFixed(2) },
//       description: `Acompte ${PARCOURS_LABELS[c.parcours] ?? c.parcours} — ${c.prenom}`,
//       redirectUrl: `${retour}/plateforme/dashboard?paiement=acompte`,
//       webhookUrl: `${site}/api/webhooks/mollie`,
//       method: "bancontact",
//       metadata: {
//         type: "acompte",
//         candidatureId: c.id,
//         montant: recap.acompte,
//         userId: user.id,
//       },
//     } as any);

//     const checkoutUrl = (payment as any)?._links?.checkout?.href;
//     if (!checkoutUrl) throw new Error("Mollie n'a pas renvoyé d'adresse de paiement");
//     return NextResponse.json({ checkoutUrl });
//   } catch (e) {
//     console.error("Création paiement acompte error:", e);
//     return erreur("Impossible de lancer le paiement pour l'instant. Réessaie dans un instant.", 502);
//   }
// }

// app/api/candidature/acompte/[id]/route.ts
// Paiement de l'acompte d'une candidature acceptée (02/12/2026).
//
// POST (famille connectée) → crée le paiement Mollie et renvoie { checkoutUrl }.
// Le montant est TOUJOURS recalculé ici (prix + remises de la direction),
// jamais pris dans le navigateur. La place n'est réservée qu'à la
// confirmation du paiement, par le webhook /api/webhooks/mollie.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { getMollieClient } from "@/lib/mollie";
import { recapCandidature } from "@/lib/acompte";
import { nomDuParcours } from "@/lib/catalogue-serveur";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return erreur("Connecte-toi pour payer l'acompte", 401);

  const { id } = await params;
  const { data: c } = await supabaseAdmin
    .from("candidatures")
    .select("id, user_id, prenom, parcours, statut, pack_studio_artistes, options, acompte_paye_at")
    .eq("id", id)
    .maybeSingle();

  if (!c || c.user_id !== user.id) return erreur("Candidature introuvable", 404);
  if (c.acompte_paye_at || c.statut === "place_reservee") return erreur("L'acompte est déjà payé", 409);
  if (c.statut !== "validee") return erreur("L'acompte se paie une fois la candidature acceptée", 409);

  const recap = await recapCandidature(c);
  if (!recap) return erreur("Prix introuvable pour ce parcours", 500);
  if (recap.acompte <= 0) return erreur("Aucun acompte à payer : contacte la direction", 409);

  // Retour après paiement : sur le site d'où la famille a cliqué (localhost en
  // test, le vrai site en ligne). Le webhook, lui, doit toujours viser le site
  // en ligne : Mollie ne peut pas joindre un ordinateur local.
  const retour = new URL(req.url).origin;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    const payment = await getMollieClient().payments.create({
      amount: { currency: "EUR", value: recap.acompte.toFixed(2) },
      description: `Acompte ${await nomDuParcours(c.parcours)} — ${c.prenom}`,
      redirectUrl: `${retour}/plateforme/dashboard?paiement=acompte`,
      webhookUrl: `${site}/api/webhooks/mollie`,
      method: "bancontact",
      metadata: {
        type: "acompte",
        candidatureId: c.id,
        montant: recap.acompte,
        userId: user.id,
      },
    } as any);

    const checkoutUrl = (payment as any)?._links?.checkout?.href;
    if (!checkoutUrl) throw new Error("Mollie n'a pas renvoyé d'adresse de paiement");
    return NextResponse.json({ checkoutUrl });
  } catch (e) {
    console.error("Création paiement acompte error:", e);
    return erreur("Impossible de lancer le paiement pour l'instant. Réessaie dans un instant.", 502);
  }
}