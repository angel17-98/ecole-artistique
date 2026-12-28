// // app/api/direction/paiements/route.ts
// // Écran Direction → Paiements (03/12/2026).
// //
// // POST { action: "envoyer_demandes" }
// //      → mail « demande de paiement » à chaque élève au groupe confirmé qui n'a
// //        pas encore choisi sa formule ni reçu la demande
// // POST { action: "envoyer_rappels" }
// //      → rappel pour chaque montant à payer dans les 15 jours (ou en retard),
// //        au plus un rappel par semaine et par montant
// // POST { action: "marquer_paye", paiementId }
// //      → paiement reçu autrement (espèces, virement direct) : enregistré à la main

// import { NextResponse } from "next/server";
// import { createClient } from "@/lib/plateforme/supabase/server";
// import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
// import { PARCOURS_LABELS } from "@/lib/grille";
// import { euros } from "@/lib/tarifs";
// import {
//   formulesCandidature, lignesPaiement, confirmerPaiement, emailCandidature, envoyerMail, gabaritMail, aujourdhui,
// } from "@/lib/paiements";

// const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
// const esc = (s: unknown) =>
//   String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
// const dateFr = (iso: string) =>
//   new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });
// const decaler = (iso: string, jours: number) => {
//   const d = new Date(`${iso}T00:00:00Z`);
//   d.setUTCDate(d.getUTCDate() + jours);
//   return d.toISOString().slice(0, 10);
// };

// async function checkDirection() {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) return null;
//   const { data: profile } = await supabaseAdmin.from("profiles").select("role, prenom, nom").eq("id", user.id).single();
//   if (profile?.role !== "direction") return null;
//   return { id: user.id, qui: `${profile.prenom ?? ""} ${profile.nom ?? ""}`.trim() || "la direction" };
// }

// export async function POST(req: Request) {
//   try {
//     const direction = await checkDirection();
//     if (!direction) return erreur("Non autorisé", 403);
//     const body = await req.json().catch(() => null);
//     const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
//     const espace = { label: "Choisir et payer", href: `${site}/plateforme/dashboard` };

//     // ── Demandes de paiement ────────────────────────────────────────────────
//     if (body?.action === "envoyer_demandes") {
//       const { data: lignes } = await supabaseAdmin
//         .from("candidatures")
//         .select("id, user_id, email, prenom, parcours, statut, pack_studio_artistes, acompte_montant, demande_paiement_at")
//         .eq("statut", "groupe_confirme")
//         .is("demande_paiement_at", null);
//       const candidats = (lignes ?? []) as any[];
//       const dejaPlan = new Set((await lignesPaiement(candidats.map((c) => c.id))).map((p) => p.candidature_id));

//       let envoyes = 0;
//       let sansCalendrier = 0;
//       for (const c of candidats.filter((x) => !dejaPlan.has(x.id))) {
//         const f = await formulesCandidature(c);
//         if (!f) { sansCalendrier++; continue; }
//         const to = await emailCandidature(c);
//         if (!to) continue;
//         try {
//           await envoyerMail(to, `Crea'Star — demande de paiement pour ${c.prenom}`, gabaritMail(
//             "Demande de paiement",
//             `<p style="margin:0 0 12px;">Le groupe de <strong>${esc(c.prenom)}</strong> (parcours
//              <strong style="color:rgb(22,92,71);">${esc(PARCOURS_LABELS[c.parcours] ?? c.parcours)}</strong>) est confirmé.
//              Il reste le solde de l'année, à régler au choix :</p>
//              <ul style="margin:0 0 12px;padding-left:20px;">
//                <li><strong>en une fois : ${euros(f.unique.montant)}</strong> (−${f.reductionUnique} %, tu économises ${euros(f.economie)}),
//                    avant le ${dateFr(f.unique.echeance)} ;</li>
//                <li><strong>en 4 fois : 4 × ${euros(f.quatre[0].montant)}</strong>, avant le ${f.quatre.map((e) => dateFr(e.echeance)).join(", ")}.</li>
//              </ul>
//              <p style="margin:0;">Choisis ta formule et paie depuis ton espace (Bancontact ou virement).
//              Chaque montant doit être payé avant sa date : sans paiement, pas d'accès aux cours de la période.</p>`,
//             espace,
//           ));
//           await supabaseAdmin.from("candidatures").update({ demande_paiement_at: new Date().toISOString() }).eq("id", c.id);
//           await supabaseAdmin.from("notes_direction").insert({
//             candidature_id: c.id, auteur_id: direction.id, type: "action",
//             contenu: `📨 Demande de paiement du solde envoyée par ${direction.qui}`,
//           });
//           envoyes++;
//         } catch (e) {
//           console.error("Mail demande de paiement error:", e);
//         }
//       }
//       return NextResponse.json({ success: true, envoyes, sansCalendrier });
//     }

//     // ── Rappels ─────────────────────────────────────────────────────────────
//     if (body?.action === "envoyer_rappels") {
//       const auj = aujourdhui();
//       const { data: dues } = await supabaseAdmin
//         .from("paiements")
//         .select("id, candidature_id, libelle, montant, echeance, rappel_at")
//         .eq("statut", "a_payer")
//         .lte("echeance", decaler(auj, 15));
//       const aRappeler = ((dues ?? []) as any[]).filter((p) => !p.rappel_at || p.rappel_at.slice(0, 10) <= decaler(auj, -7));

//       let envoyes = 0;
//       for (const p of aRappeler) {
//         const { data: c } = await supabaseAdmin
//           .from("candidatures").select("id, user_id, email, prenom, parcours").eq("id", p.candidature_id).maybeSingle();
//         if (!c) continue;
//         const to = await emailCandidature(c);
//         if (!to) continue;
//         const retard = p.echeance < auj;
//         try {
//           await envoyerMail(to, `Crea'Star — ${retard ? "paiement en retard" : "rappel de paiement"} pour ${c.prenom}`, gabaritMail(
//             retard ? "Paiement en retard" : "Rappel de paiement",
//             `<p style="margin:0 0 12px;">${esc(p.libelle)} pour <strong>${esc(c.prenom)}</strong> :
//              <strong>${euros(Number(p.montant))}</strong>, ${retard ? "qui était à payer le" : "à payer avant le"} <strong>${dateFr(p.echeance)}</strong>.</p>
//              <p style="margin:0;">${retard
//                ? "Sans paiement, l'accès aux cours de la période n'est pas possible. Si tu as déjà payé par virement, il est peut-être en route : ne tiens pas compte de ce mail."
//                : "Sans paiement à cette date, l'accès aux cours de la période n'est pas possible."}</p>`,
//             { label: "Payer maintenant", href: `${site}/plateforme/dashboard` },
//           ));
//           await supabaseAdmin.from("paiements").update({ rappel_at: new Date().toISOString() }).eq("id", p.id);
//           envoyes++;
//         } catch (e) {
//           console.error("Mail rappel error:", e);
//         }
//       }
//       return NextResponse.json({ success: true, envoyes });
//     }

//     // ── Paiement reçu autrement ─────────────────────────────────────────────
//     if (body?.action === "marquer_paye") {
//       if (!body.paiementId) return erreur("Paiement manquant");
//       await confirmerPaiement(body.paiementId, { auteurId: direction.id, parQui: direction.qui });
//       return NextResponse.json({ success: true });
//     }

//     return erreur("Action inconnue");
//   } catch (e) {
//     console.error("Paiements direction error:", e);
//     return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
//   }
// }

// app/api/direction/paiements/route.ts
// Écran Direction → Paiements (03/12/2026).
//
// POST { action: "envoyer_demandes" }
//      → mail « demande de paiement » à chaque élève au groupe confirmé qui n'a
//        pas encore choisi sa formule ni reçu la demande
// POST { action: "envoyer_rappels" }
//      → rappel pour chaque montant à payer dans les 15 jours (ou en retard),
//        au plus un rappel par semaine et par montant
// POST { action: "marquer_paye", paiementId }
//      → paiement reçu autrement (espèces, virement direct) : enregistré à la main

import { NextResponse } from "next/server";
import { createClient } from "@/lib/plateforme/supabase/server";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { nomDuParcours } from "@/lib/catalogue-serveur";
import { euros } from "@/lib/tarifs";
import {
  formulesCandidature, lignesPaiement, confirmerPaiement, emailCandidature, envoyerMail, gabaritMail, aujourdhui,
} from "@/lib/paiements";

const erreur = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const dateFr = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });
const decaler = (iso: string, jours: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
};

async function checkDirection() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin.from("profiles").select("role, prenom, nom").eq("id", user.id).single();
  if (profile?.role !== "direction") return null;
  return { id: user.id, qui: `${profile.prenom ?? ""} ${profile.nom ?? ""}`.trim() || "la direction" };
}

export async function POST(req: Request) {
  try {
    const direction = await checkDirection();
    if (!direction) return erreur("Non autorisé", 403);
    const body = await req.json().catch(() => null);
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://creastar.be";
    const espace = { label: "Choisir et payer", href: `${site}/plateforme/dashboard` };

    // ── Demandes de paiement ────────────────────────────────────────────────
    if (body?.action === "envoyer_demandes") {
      const { data: lignes } = await supabaseAdmin
        .from("candidatures")
        .select("id, user_id, email, prenom, parcours, statut, pack_studio_artistes, options, acompte_montant, demande_paiement_at")
        .eq("statut", "groupe_confirme")
        .is("demande_paiement_at", null);
      const candidats = (lignes ?? []) as any[];
      const dejaPlan = new Set((await lignesPaiement(candidats.map((c) => c.id))).map((p) => p.candidature_id));

      let envoyes = 0;
      let sansCalendrier = 0;
      for (const c of candidats.filter((x) => !dejaPlan.has(x.id))) {
        const f = await formulesCandidature(c);
        if (!f) { sansCalendrier++; continue; }
        const to = await emailCandidature(c);
        if (!to) continue;
        try {
          await envoyerMail(to, `Crea'Star — demande de paiement pour ${c.prenom}`, gabaritMail(
            "Demande de paiement",
            `<p style="margin:0 0 12px;">Le groupe de <strong>${esc(c.prenom)}</strong> (parcours
             <strong style="color:rgb(22,92,71);">${esc(await nomDuParcours(c.parcours))}</strong>) est confirmé.
             Il reste le solde de l'année, à régler au choix :</p>
             <ul style="margin:0 0 12px;padding-left:20px;">
               <li><strong>en une fois : ${euros(f.unique.montant)}</strong> (−${f.reductionUnique} %, tu économises ${euros(f.economie)}),
                   avant le ${dateFr(f.unique.echeance)} ;</li>
               <li><strong>en 4 fois : 4 × ${euros(f.quatre[0].montant)}</strong>, avant le ${f.quatre.map((e) => dateFr(e.echeance)).join(", ")}.</li>
             </ul>
             <p style="margin:0;">Choisis ta formule et paie depuis ton espace (Bancontact ou virement).
             Chaque montant doit être payé avant sa date : sans paiement, pas d'accès aux cours de la période.</p>`,
            espace,
          ));
          await supabaseAdmin.from("candidatures").update({ demande_paiement_at: new Date().toISOString() }).eq("id", c.id);
          await supabaseAdmin.from("notes_direction").insert({
            candidature_id: c.id, auteur_id: direction.id, type: "action",
            contenu: `📨 Demande de paiement du solde envoyée par ${direction.qui}`,
          });
          envoyes++;
        } catch (e) {
          console.error("Mail demande de paiement error:", e);
        }
      }
      return NextResponse.json({ success: true, envoyes, sansCalendrier });
    }

    // ── Rappels ─────────────────────────────────────────────────────────────
    if (body?.action === "envoyer_rappels") {
      const auj = aujourdhui();
      const { data: dues } = await supabaseAdmin
        .from("paiements")
        .select("id, candidature_id, libelle, montant, echeance, rappel_at")
        .eq("statut", "a_payer")
        .lte("echeance", decaler(auj, 15));
      const aRappeler = ((dues ?? []) as any[]).filter((p) => !p.rappel_at || p.rappel_at.slice(0, 10) <= decaler(auj, -7));

      let envoyes = 0;
      for (const p of aRappeler) {
        const { data: c } = await supabaseAdmin
          .from("candidatures").select("id, user_id, email, prenom, parcours").eq("id", p.candidature_id).maybeSingle();
        if (!c) continue;
        const to = await emailCandidature(c);
        if (!to) continue;
        const retard = p.echeance < auj;
        try {
          await envoyerMail(to, `Crea'Star — ${retard ? "paiement en retard" : "rappel de paiement"} pour ${c.prenom}`, gabaritMail(
            retard ? "Paiement en retard" : "Rappel de paiement",
            `<p style="margin:0 0 12px;">${esc(p.libelle)} pour <strong>${esc(c.prenom)}</strong> :
             <strong>${euros(Number(p.montant))}</strong>, ${retard ? "qui était à payer le" : "à payer avant le"} <strong>${dateFr(p.echeance)}</strong>.</p>
             <p style="margin:0;">${retard
               ? "Sans paiement, l'accès aux cours de la période n'est pas possible. Si tu as déjà payé par virement, il est peut-être en route : ne tiens pas compte de ce mail."
               : "Sans paiement à cette date, l'accès aux cours de la période n'est pas possible."}</p>`,
            { label: "Payer maintenant", href: `${site}/plateforme/dashboard` },
          ));
          await supabaseAdmin.from("paiements").update({ rappel_at: new Date().toISOString() }).eq("id", p.id);
          envoyes++;
        } catch (e) {
          console.error("Mail rappel error:", e);
        }
      }
      return NextResponse.json({ success: true, envoyes });
    }

    // ── Paiement reçu autrement ─────────────────────────────────────────────
    if (body?.action === "marquer_paye") {
      if (!body.paiementId) return erreur("Paiement manquant");
      await confirmerPaiement(body.paiementId, { auteurId: direction.id, parQui: direction.qui });
      return NextResponse.json({ success: true });
    }

    return erreur("Action inconnue");
  } catch (e) {
    console.error("Paiements direction error:", e);
    return erreur(e instanceof Error ? e.message : "Erreur serveur", 500);
  }
}