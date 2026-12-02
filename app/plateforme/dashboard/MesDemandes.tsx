// "use client";
// app/plateforme/dashboard/MesDemandes.tsx
// Accueil du compte élève (02/12/2026) : une carte par demande d'inscription
// (un élève × un parcours), avec la barre de progression et ce qu'il reste à
// faire. Remplace l'ancien bloc « Ma candidature », qui n'affichait qu'une
// seule demande et ne connaissait pas le statut « dossier_incomplet ».

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Plus } from "lucide-react";
import { PARCOURS_LABELS, TRANCHES, estTranche } from "@/lib/grille";
import { euros, type RecapPrix } from "@/lib/tarifs";

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";

export interface DemandeResume {
  id: string;
  prenom: string;
  parcours: string;
  statut: string;
  tranche: string | null;
  pack: boolean;
  sectionsFaites: number;
  sectionsTotal: number;
  sectionsManquantes: string[];
  placeExpireAt: string | null;
  recap: RecapPrix | null;          // prix, remises, acompte (02/12)
  acomptePaye: number | null;       // montant payé, si déjà payé
}

// ── Les étapes du suivi (décidées le 10/11) ────────────────────────────────────
const ETAPES = [
  "Demande envoyée",
  "Dossier complet",
  "Acceptée",
  "Place réservée",
  "Groupe confirmé",
  "Inscrit·e",
];

// Dernière étape franchie pour chaque statut
const ETAPE_FRANCHIE: Record<string, number> = {
  dossier_incomplet: 0,
  en_attente: 1,
  info_complementaire: 1,
  validee: 2,
  liste_attente: 2,
  place_proposee: 2,
  place_reservee: 3,
  groupe_confirme: 4,
  inscrit: 5,
};

function dateCourte(iso: string) {
  return new Date(iso).toLocaleDateString("fr-BE", { day: "numeric", month: "long" });
}

function message(d: DemandeResume, paiementEnCours: boolean): { titre: string; texte: string; cta?: { label: string; href: string }; accent: boolean } {
  switch (d.statut) {
    case "dossier_incomplet": {
      const reste = d.sectionsManquantes.map((s) => s.charAt(0).toLowerCase() + s.slice(1)).join(", ");
      return {
        titre: "Dossier à compléter",
        texte:
          d.sectionsFaites === 0
            ? "La demande est bien reçue. Il reste le dossier à remplir : la direction n'examine que les dossiers complets. Chaque partie s'enregistre séparément, tu peux t'arrêter et revenir plus tard."
            : `${d.sectionsFaites} partie${d.sectionsFaites > 1 ? "s" : ""} sur ${d.sectionsTotal} remplie${d.sectionsFaites > 1 ? "s" : ""}. Il reste : ${reste}.`,
        cta: { label: d.sectionsFaites === 0 ? "Compléter le dossier" : "Continuer le dossier", href: `/candidature/dossier/${d.id}` },
        accent: true,
      };
    }
    case "en_attente":
      return {
        titre: "Dossier en cours d'examen",
        texte: "Le dossier est complet et entre les mains de la direction. Tu reçois une réponse par mail dans la semaine.",
        accent: false,
      };
    case "info_complementaire":
      return {
        titre: "Information demandée",
        texte: "La direction t'a écrit par mail pour un détail en plus. Réponds directement à ce mail.",
        accent: true,
      };
    case "validee":
      return paiementEnCours
        ? {
            titre: "Paiement en cours de vérification",
            texte: "Merci ! On attend la confirmation de la banque, ça prend en général quelques secondes. Recharge la page dans un instant.",
            accent: false,
          }
        : {
            titre: "Candidature acceptée !",
            texte: "Prochaine étape : l'acompte, qui réserve la place. Il est déduit du total de l'année.",
            accent: true,
          };
    case "liste_attente":
      return {
        titre: "Sur liste d'attente",
        texte: "Le dossier est retenu, mais le groupe est complet pour l'instant. On te prévient par mail dès qu'une place se libère.",
        accent: false,
      };
    case "place_proposee":
      return {
        titre: "Une place t'est proposée",
        texte: d.placeExpireAt
          ? `Réponds au mail de la direction avant le ${dateCourte(d.placeExpireAt)} pour la garder.`
          : "Réponds rapidement au mail de la direction pour la garder.",
        accent: true,
      };
    case "place_reservee":
      return {
        titre: "Place réservée",
        texte: `L'acompte${d.acomptePaye ? ` de ${euros(d.acomptePaye)}` : ""} est bien reçu. Le jour définitif est confirmé une fois les groupes composés, puis tu reçois la facture${d.recap ? ` du solde (${euros(d.recap.solde)})` : ""}.`,
        accent: false,
      };
    case "groupe_confirme":
      return {
        titre: "Groupe confirmé",
        texte: "Le groupe et le jour sont confirmés. La facture arrive par mail, avec sa date limite de paiement.",
        accent: true,
      };
    case "inscrit":
      return { titre: "Inscription confirmée", texte: "Bienvenue chez Crea'Star !", accent: false };
    default:
      return { titre: "Demande en cours", texte: "La direction te tient au courant par mail.", accent: false };
  }
}

// ── Barre de progression ──────────────────────────────────────────────────────
function Progression({ statut }: { statut: string }) {
  const franchie = ETAPE_FRANCHIE[statut] ?? 0;
  const enCours = Math.min(franchie + 1, ETAPES.length - 1);
  const termine = franchie === ETAPES.length - 1;

  return (
    <div>
      <div className="flex items-center gap-1.5" aria-hidden>
        {ETAPES.map((e, i) => (
          <div
            key={e}
            className="h-1.5 flex-1 rounded-full"
            style={{
              background: i <= franchie ? VERT : i === enCours && !termine ? OR : "rgba(0,0,0,0.08)",
            }}
          />
        ))}
      </div>
      {/* Libellés sur ordinateur */}
      <div className="mt-2 hidden grid-cols-6 gap-1.5 sm:grid">
        {ETAPES.map((e, i) => (
          <span
            key={e}
            className="flex items-center gap-1 text-[10px] leading-4"
            style={{
              color: i <= franchie ? VERT : i === enCours && !termine ? OR : "rgba(0,0,0,0.3)",
              fontWeight: i === enCours && !termine ? 700 : 500,
            }}
          >
            {i <= franchie && <Check size={10} strokeWidth={3} />}
            {e}
          </span>
        ))}
      </div>
      {/* Une seule ligne sur téléphone */}
      <p className="mt-2 text-[11px] sm:hidden" style={{ color: "rgba(0,0,0,0.45)" }}>
        {termine ? (
          "Toutes les étapes sont franchies"
        ) : (
          <>
            Étape {enCours + 1} sur {ETAPES.length} : <strong style={{ color: OR }}>{ETAPES[enCours]}</strong>
          </>
        )}
      </p>
    </div>
  );
}

// ── Récapitulatif du prix + paiement de l'acompte (02/12) ────────────────────
function BlocAcompte({ d }: { d: DemandeResume & { recap: RecapPrix } }) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const { recap } = d;

  const payer = async () => {
    setEnCours(true);
    setErreur(null);
    try {
      const r = await fetch(`/api/candidature/acompte/${d.id}`, { method: "POST" });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.checkoutUrl) throw new Error(data.error ?? "Paiement impossible pour l'instant");
      window.location.href = data.checkoutUrl;
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Paiement impossible pour l'instant");
      setEnCours(false);
    }
  };

  return (
    <div className="mt-4 rounded-[16px] p-4" style={{ background: "rgb(249,250,249)", border: "1px solid rgba(0,0,0,0.05)" }}>
      <div className="space-y-1.5 text-sm">
        {recap.lignes.map((l) => (
          <div key={l.libelle} className="flex justify-between gap-4">
            <span className="text-black/60">{l.libelle}</span>
            <span style={{ color: l.montant < 0 ? VERT : "black" }}>
              {l.montant < 0 ? "−" : ""}{euros(Math.abs(l.montant))}
            </span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-black/8 pt-1.5 font-semibold text-black">
          <span>Total pour l'année</span>
          <span>{euros(recap.total)}</span>
        </div>
        <div className="flex justify-between gap-4 font-bold" style={{ color: VERT }}>
          <span>Acompte à payer maintenant</span>
          <span>{euros(recap.acompte)}</span>
        </div>
        <div className="flex justify-between gap-4 text-xs text-black/45">
          <span>Reste ensuite (facture une fois le groupe confirmé)</span>
          <span>{euros(recap.solde)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={payer}
        disabled={enCours}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
        style={{ background: VERT }}
      >
        {enCours ? "Ouverture du paiement…" : `Payer l'acompte · ${euros(recap.acompte)}`}
        {!enCours && <ArrowRight size={14} />}
      </button>
      <p className="mt-2 text-[11px] text-black/40">Paiement sécurisé par Bancontact, via Mollie.</p>
      {erreur && <p className="mt-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
    </div>
  );
}

// ── Une demande ───────────────────────────────────────────────────────────────
function CarteDemande({ d, paiementEnCours }: { d: DemandeResume; paiementEnCours: boolean }) {
  const m = message(d, paiementEnCours);
  const montrerAcompte = d.statut === "validee" && !paiementEnCours && d.recap && d.recap.acompte > 0;
  const parcours = PARCOURS_LABELS[d.parcours] ?? d.parcours;
  const tranche = estTranche(d.tranche) ? TRANCHES.find((t) => t.id === d.tranche)?.label : null;

  return (
    <div
      className="rounded-[20px] bg-white p-5"
      style={{
        border: m.accent ? `1.5px solid ${OR}55` : "1px solid rgba(0,0,0,0.06)",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-base font-semibold text-black">
          {d.prenom} <span className="font-normal text-black/40">·</span>{" "}
          <span style={{ color: VERT }}>{parcours}</span>
        </p>
        <p className="text-xs text-black/40">
          {tranche ? `Groupe d'âge indicatif : ${tranche}` : ""}
          {tranche && d.pack ? " · " : ""}
          {d.pack ? "Pack Studio & Artistes" : ""}
        </p>
      </div>

      <div className="mt-4">
        <Progression statut={d.statut} />
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-bold text-black">{m.titre}</p>
          <p className="mt-1 text-xs leading-5 text-black/55">{m.texte}</p>
        </div>
        {m.cta && (
          <Link
            href={m.cta.href}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold !text-white transition hover:opacity-90"
            style={{ background: VERT }}
          >
            {m.cta.label} <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {montrerAcompte && <BlocAcompte d={d as DemandeResume & { recap: RecapPrix }} />}
    </div>
  );
}

// ── Bloc complet ──────────────────────────────────────────────────────────────
export default function MesDemandes({
  demandes, candidaturesArrondies, paiementEnCours = false,
}: {
  demandes: DemandeResume[];
  candidaturesArrondies: number;
  paiementEnCours?: boolean;        // retour de Mollie (?paiement=acompte)
}) {
  // Retour de Mollie : l'adresse contient ?paiement=acompte. Le webhook met
  // quelques secondes à confirmer ; en attendant on affiche « en vérification »
  // et on recharge la page une fois, 4 secondes plus tard.
  const [retourMollie, setRetourMollie] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("paiement") !== "acompte") return;
    setRetourMollie(true);
    const t = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("paiement");
      window.location.replace(url.toString());
    }, 4000);
    return () => clearTimeout(t);
  }, []);
  paiementEnCours = paiementEnCours || retourMollie;

  if (demandes.length === 0) {
    return (
      <Link
        href="/candidature"
        className="group flex items-center gap-5 rounded-[20px] border border-[rgb(22,92,71)]/15 bg-[rgb(239,244,239)] p-5 transition-all hover:border-[rgb(22,92,71)]/30 hover:bg-[rgb(229,240,234)]"
      >
        <div className="min-w-[56px] shrink-0 text-center">
          {candidaturesArrondies > 0 ? (
            <>
              <p className="text-2xl font-bold" style={{ color: VERT }}>+{candidaturesArrondies}</p>
              <p className="text-[9px] uppercase tracking-[0.1em] text-black/35">demandes</p>
            </>
          ) : (
            <span className="text-3xl">🎓</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-snug text-black">S'inscrire à un parcours</p>
          <p className="mt-1 text-xs text-black/50">Comédie musicale ou Full Artist · 2 minutes pour faire la demande.</p>
        </div>
        <ArrowRight size={16} className="shrink-0 text-black/25 transition-all group-hover:translate-x-0.5 group-hover:text-[rgb(22,92,71)]" />
      </Link>
    );
  }

  return (
    <div className="space-y-3">
      {demandes.map((d) => (
        <CarteDemande key={d.id} d={d} paiementEnCours={paiementEnCours} />
      ))}
      <Link
        href="/candidature"
        className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold transition hover:opacity-80"
        style={{ color: VERT }}
      >
        <Plus size={13} /> Inscrire un autre élève
      </Link>
    </div>
  );
}