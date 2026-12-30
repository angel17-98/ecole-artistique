// lib/reservation-cours-individuel.ts
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { esc, essayerMail, p, siteUrl } from "@/lib/mails";
import { euros } from "@/lib/tarifs";

// Un cours dure réellement 45 minutes — cf. commentaire historique dans
// l'ancien route.ts (fin_blocage = marge technique de 60min pour le prof,
// jamais l'heure de fin réelle du cours affichée à la famille).
const DUREE_COURS_MIN = 45;

async function sendNotification(
  userId: string, type: string, titre: string, contenu: string, lien?: string
) {
  try {
    await supabaseAdmin.from("notifications").insert({
      user_id: userId, type, titre, contenu, lu: false, lien,
    });
  } catch (err) {
    console.error("sendNotification exception (réservation cours individuel):", err);
  }
}

function formatDateFr(iso: string) {
  return new Date(iso).toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" });
}
function formatHeureFr(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" });
}

export interface ConfirmerReservationParams {
  creneauId: string;
  eleveId: string;
  eleve: { prenom: string };
  participants: number;
  mode: "seance" | "annuel";
  tarifFinal: number;
  origineTarif: "decouverte" | "fidelite" | null;
  note: string | null;
  userId: string;
  userEmail: string | null;
}

export async function confirmerReservationCoursIndividuel(
  params: ConfirmerReservationParams
): Promise<{ success: true } | { error: string }> {
  const {
    creneauId, eleveId, eleve, participants, mode,
    tarifFinal, origineTarif, note, userId, userEmail,
  } = params;

  const { data: creneau } = await supabaseAdmin
    .from("creneaux")
    .select("id, prof_id, discipline, debut")
    .eq("id", creneauId)
    .maybeSingle();

  if (!creneau) {
    console.error("confirmerReservationCoursIndividuel: créneau introuvable", creneauId);
    return { error: "Créneau introuvable" };
  }

  // La colonne "type" a sa propre contrainte en base (reservations_indiv_type_check) :
  // elle n'accepte que 'ponctuel' ou 'abonnement', jamais "seance"/"annuel" brut.
  const typeReservation = mode === "annuel" ? "abonnement" : "ponctuel";

  const { error: resErr } = await supabaseAdmin
    .from("reservations_indiv")
    .insert({
      creneau_id: creneauId,
      eleve_id: eleveId,
      type: typeReservation,
      statut: "confirmee",
      participants,
      mode_reservation: mode,
      tarif_final: tarifFinal,
      origine_tarif: origineTarif,
      note_eleve: note ?? null,
    });

  if (resErr) {
    // Rollback : libérer le créneau si la réservation n'a pas pu être créée.
    await supabaseAdmin.from("creneaux").update({ statut: "disponible" }).eq("id", creneauId);
    console.error("confirmerReservationCoursIndividuel: insert reservation a échoué", resErr);
    return { error: resErr.message };
  }

  // ── Fidélité ────────────────────────────────────────────────────────────
  // Incrément du compteur uniquement pour un cours payant "classique" (ni
  // découverte -50%, ni déjà gratuit via fidélité — ce dernier cas ne passe
  // de toute façon jamais par ici, il est résolu avant l'appel à Mollie).
  // Même règle que l'ancien code synchrone.
  if (mode === "seance" && origineTarif !== "decouverte" && origineTarif !== "fidelite") {
    const { data: eleveRow } = await supabaseAdmin
      .from("eleves")
      .select("foyer_id")
      .eq("id", eleveId)
      .maybeSingle();

    if (eleveRow?.foyer_id) {
      const { data: carte } = await supabaseAdmin
        .from("fidelite")
        .select("id, compteur")
        .eq("foyer_id", eleveRow.foyer_id)
        .eq("type_carte", "cours_individuel")
        .maybeSingle();

      if (carte) {
        await supabaseAdmin.from("fidelite").update({ compteur: carte.compteur + 1 }).eq("id", carte.id);
      } else {
        await supabaseAdmin.from("fidelite").insert({
          foyer_id: eleveRow.foyer_id, type_carte: "cours_individuel", compteur: 1, total_offerts: 0,
        });
      }
    } else {
      console.error("confirmerReservationCoursIndividuel: eleve sans foyer_id, fidélité non mise à jour", eleveId);
    }
  }

  // ── Email + notification de confirmation — non bloquant ───────────────────
  if (userEmail) {
    const { data: profData } = await supabaseAdmin
      .from("profs")
      .select("profile:profiles!profs_user_id_fkey(prenom, nom)")
      .eq("id", creneau.prof_id)
      .maybeSingle();

    const profNomComplet = profData?.profile
      ? `${(profData.profile as any).prenom ?? ""} ${(profData.profile as any).nom ?? ""}`.trim()
      : null;

    const finCours = new Date(new Date(creneau.debut).getTime() + DUREE_COURS_MIN * 60000).toISOString();
    const dateLabel = formatDateFr(creneau.debut);
    const heureLabel = `${formatHeureFr(creneau.debut)} – ${formatHeureFr(finCours)}`;
    const modeLabel = mode === "annuel" ? "Abonnement annuel" : "À la séance";

    await essayerMail({
      a: userEmail,
      sujet: `Réservation confirmée — ${creneau.discipline} le ${dateLabel}`,
      surtitre: "Cours individuel",
      titre: "Réservation confirmée !",
      apercu: `${creneau.discipline}, ${dateLabel}, ${heureLabel}.`,
      corps: p(`Le cours de <strong>${esc(eleve.prenom)}</strong> est réservé. Voici les détails :`),
      infos: [
        { libelle: "Date", valeur: esc(dateLabel), fort: true },
        { libelle: "Horaire", valeur: esc(heureLabel), fort: true },
        { libelle: "Discipline", valeur: esc(creneau.discipline) },
        ...(profNomComplet ? [{ libelle: "Avec", valeur: esc(profNomComplet) }] : []),
        { libelle: "Formule", valeur: modeLabel },
        { libelle: "Tarif", valeur: tarifFinal === 0 ? "Offert (carte fidélité)" : euros(Number(tarifFinal)) },
      ],
      bouton: { label: "Voir dans mon planning", href: `${siteUrl()}/plateforme/planning` },
    });

    await sendNotification(
      userId,
      "systeme",
      "Réservation confirmée",
      `${creneau.discipline} le ${dateLabel} à ${formatHeureFr(creneau.debut)} pour ${eleve.prenom}.`,
      "/plateforme/planning"
    );
  }

  return { success: true };
}