// // app/api/candidature/paiement/[id]/route.ts
// // Paiement du solde de l'année par la famille (03/12/2026). [id] = candidature.
// //
// // POST { action: "choisir", formule: "unique" | "quatre" }
// //      → crée l'échéancier et ouvre le paiement de la première ligne
// // POST { action: "payer", paiementId }
// //      → ouvre le paiement d'une ligne encore à payer
// // POST { action: "verifier" }
// //      → demande à Mollie l'état des paiements lancés (au retour de la famille)
// // POST { action: "changer_formule" }
// //      → annule l'échéancier pour choisir à nouveau, si rien du solde n'est payé
// // Réponse : { checkoutUrl }. Les montants sont TOUJOURS recalculés ici.

// import { NextResponse } from "next/server";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { formulesCandidature, lignesPaiement, creerPlan, lancerPaiementMollie, verifierPaiementsMollie } from "@/lib/paiements";

// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

// export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
//   try {
//     const supabase = await createClient();
//     const { data: { user } } = await supabase.auth.getUser();
//     if (!user) return erreur("Connecte-toi pour payer", 401);

//     const { id } = await params;
//     const body = await req.json().catch(() => null);

//     const { data: c } = await supabaseAdmin
//       .from("candidatures")
//       .select("id, user_id, prenom, parcours, statut, pack_studio_artistes, formule_paiement, acompte_montant")
//       .eq("id", id).maybeSingle();
//     if (!c || c.user_id !== user.id) return erreur("Inscription introuvable", 404);
//     if (!["groupe_confirme", "inscrit"].includes(c.statut)) return erreur("Le paiement du solde s'ouvre une fois le groupe confirmé", 409);

//     const retour = new URL(req.url).origin;
//     const existantes = await lignesPaiement([c.id]);

//     if (body?.action === "choisir") {
//       if (existantes.length > 0) return erreur("La formule de paiement est déjà choisie", 409);
//       if (!["unique", "quatre"].includes(body.formule)) return erreur("Formule inconnue");
//       const formules = await formulesCandidature(c);
//       if (!formules) return erreur("Le calendrier de l'année n'est pas encore complet : contacte la direction", 409);

//       const plan = await creerPlan(c.id, body.formule === "unique" ? [formules.unique] : formules.quatre);
//       await supabaseAdmin.from("candidatures").update({ formule_paiement: body.formule }).eq("id", c.id);
//       const checkoutUrl = await lancerPaiementMollie(plan[0], c, retour);
//       return NextResponse.json({ checkoutUrl });
//     }

//     // Retour de Mollie : on demande nous-mêmes l'état du paiement (03/12/2026),
//     // sans dépendre uniquement du webhook
//     if (body?.action === "verifier") {
//       return NextResponse.json(await verifierPaiementsMollie(c.id));
//     }

//     // Revenir sur le choix (une fois ↔ 4 fois) tant que rien du solde n'est payé (03/12/2026)
//     if (body?.action === "changer_formule") {
//       if (existantes.some((p) => p.statut === "paye")) {
//         return erreur("Un paiement du solde a déjà été reçu : contacte la direction pour changer de formule", 409);
//       }
//       const { error } = await supabaseAdmin
//         .from("paiements").update({ statut: "annule" }).eq("candidature_id", c.id).eq("statut", "a_payer");
//       if (error) return erreur(error.message, 500);
//       await supabaseAdmin.from("candidatures").update({ formule_paiement: null }).eq("id", c.id);
//       return NextResponse.json({ success: true });
//     }

//     if (body?.action === "payer") {
//       const p = existantes.find((x) => x.id === body.paiementId);
//       if (!p) return erreur("Paiement introuvable", 404);
//       if (p.statut !== "a_payer") return erreur("Ce montant est déjà payé", 409);
//       const checkoutUrl = await lancerPaiementMollie(p, c, retour);
//       return NextResponse.json({ checkoutUrl });
//     }

//     return erreur("Action inconnue");
//   } catch (e) {
//     console.error("Paiement solde error:", e);
//     return erreur("Impossible de lancer le paiement pour l'instant. Réessaie dans un instant.", 502);
//   }
// }

// app/api/candidature/paiement/[id]/route.ts
// Paiement du solde de l'année par la famille (03/12/2026). [id] = candidature.
//
// POST { action: "choisir", formule: "unique" | "quatre" }
//      → crée l'échéancier et ouvre le paiement de la première ligne
// POST { action: "payer", paiementId }
//      → ouvre le paiement d'une ligne encore à payer
// POST { action: "verifier" }
//      → demande à Mollie l'état des paiements lancés (au retour de la famille)
// POST { action: "changer_formule" }
//      → annule l'échéancier pour choisir à nouveau, si rien du solde n'est payé
// Réponse : { checkoutUrl }. Les montants sont TOUJOURS recalculés ici.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { formulesCandidature, lignesPaiement, creerPlan, lancerPaiementMollie, verifierPaiementsMollie } from "@/lib/paiements";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return erreur("Connecte-toi pour payer", 401);

    const { id } = await params;
    const body = await req.json().catch(() => null);

    const { data: c } = await supabaseAdmin
      .from("candidatures")
      .select("id, user_id, prenom, parcours, statut, pack_studio_artistes, options, formule_paiement, acompte_montant")
      .eq("id", id).maybeSingle();
    if (!c || c.user_id !== user.id) return erreur("Inscription introuvable", 404);
    if (!["groupe_confirme", "inscrit"].includes(c.statut)) return erreur("Le paiement du solde s'ouvre une fois le groupe confirmé", 409);

    const retour = new URL(req.url).origin;
    const existantes = await lignesPaiement([c.id]);

    if (body?.action === "choisir") {
      if (existantes.length > 0) return erreur("La formule de paiement est déjà choisie", 409);
      if (!["unique", "quatre"].includes(body.formule)) return erreur("Formule inconnue");
      const formules = await formulesCandidature(c);
      if (!formules) return erreur("Le calendrier de l'année n'est pas encore complet : contacte la direction", 409);

      const plan = await creerPlan(c.id, body.formule === "unique" ? [formules.unique] : formules.quatre);
      await supabaseAdmin.from("candidatures").update({ formule_paiement: body.formule }).eq("id", c.id);
      const checkoutUrl = await lancerPaiementMollie(plan[0], c, retour);
      return NextResponse.json({ checkoutUrl });
    }

    // Retour de Mollie : on demande nous-mêmes l'état du paiement (03/12/2026),
    // sans dépendre uniquement du webhook
    if (body?.action === "verifier") {
      return NextResponse.json(await verifierPaiementsMollie(c.id));
    }

    // Revenir sur le choix (une fois ↔ 4 fois) tant que rien du solde n'est payé (03/12/2026)
    if (body?.action === "changer_formule") {
      if (existantes.some((p) => p.statut === "paye")) {
        return erreur("Un paiement du solde a déjà été reçu : contacte la direction pour changer de formule", 409);
      }
      const { error } = await supabaseAdmin
        .from("paiements").update({ statut: "annule" }).eq("candidature_id", c.id).eq("statut", "a_payer");
      if (error) return erreur(error.message, 500);
      await supabaseAdmin.from("candidatures").update({ formule_paiement: null }).eq("id", c.id);
      return NextResponse.json({ success: true });
    }

    if (body?.action === "payer") {
      const p = existantes.find((x) => x.id === body.paiementId);
      if (!p) return erreur("Paiement introuvable", 404);
      if (p.statut !== "a_payer") return erreur("Ce montant est déjà payé", 409);
      const checkoutUrl = await lancerPaiementMollie(p, c, retour);
      return NextResponse.json({ checkoutUrl });
    }

    return erreur("Action inconnue");
  } catch (e) {
    console.error("Paiement solde error:", e);
    return erreur("Impossible de lancer le paiement pour l'instant. Réessaie dans un instant.", 502);
  }
}