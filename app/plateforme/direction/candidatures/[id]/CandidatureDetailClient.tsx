// app/plateforme/direction/candidatures/[id]/CandidatureDetailClient.tsx
"use client";

import DriveTransferButton from "@/app/components/plateforme/direction/DriveTransferButton";
import BlocInscription from "@/app/components/plateforme/direction/BlocInscription";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { styleStatut } from "@/lib/statuts";
import {
  ArrowLeft, CheckCircle2, XCircle, Send, Mail, User, MapPin, Music, Phone, ExternalLink, UserCheck, Calendar, X,
} from "lucide-react";

// ─── TYPES ───────────────────────────────────────────────────────────────────
type NoteType = "action" | "email" | "systeme" | "note";

interface NoteDiri {
  id: string;
  contenu: string;
  type: NoteType;
  created_at: string;
  auteur_prenom: string;
  auteur_nom: string;
}

/** Groupe du catalogue attribué par la direction */
export interface GroupeFiche { nom: string; places: number; occupees: number }

interface Evaluation { cle: string; label: string; valeur: number; niveau: string }

// ─── UTILS ────────────────────────────────────────────────────────────────────
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[20px] bg-white overflow-hidden"
      style={{ border: "1px solid rgba(0,0,0,0.07)", boxShadow: "0 2px 16px rgba(0,0,0,0.04)" }}>
      <div className="px-6 py-4" style={{ borderBottom: "1px solid rgba(0,0,0,0.06)", background: "rgb(248,250,248)" }}>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(0,0,0,0.4)" }}>{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function InfoField({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span style={{ color: "rgba(0,0,0,0.3)", marginTop: 2 }}>{icon}</span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.15em]" style={{ color: "rgba(0,0,0,0.35)" }}>{label}</p>
        <p className="text-sm font-medium text-black mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function TextBlock({ label, content }: { label: string; content: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-2" style={{ color: "rgba(0,0,0,0.35)" }}>{label}</p>
      <div className="rounded-[12px] px-4 py-3" style={{ background: "rgb(248,250,248)", border: "1px solid rgba(0,0,0,0.05)" }}>
        <p className="text-sm leading-7" style={{ color: "rgba(0,0,0,0.75)", whiteSpace: "pre-wrap" }}>{content}</p>
      </div>
    </div>
  );
}

// ── ACTIONS ───────────────────────────────────────────────────────────────────
interface Action { id: string; label: string; style: "primary" | "secondary" | "ghost" | "danger" }

const ECRIRE: Action = { id: "email", label: "Envoyer un mail", style: "ghost" };
const ATTENTE: Action = { id: "liste_attente", label: "Mettre en liste d'attente", style: "secondary" };
const REFUSER: Action = { id: "refuser", label: "Refuser", style: "danger" };

function getActions(statut: string): Action[] {
  switch (statut) {
    case "en_attente":
    case "info_complementaire":
      return [{ id: "accepter", label: "Accepter", style: "primary" }, { ...ECRIRE, label: "Demander une info" }, ATTENTE, REFUSER];
    case "validee":
      return [ECRIRE, ATTENTE, REFUSER];
    case "liste_attente":
      return [{ id: "accepter", label: "Accepter", style: "primary" }, ECRIRE, REFUSER];
    case "place_proposee":
      return [{ ...ECRIRE, label: "Relancer par mail" }, ATTENTE];
    case "expiree":
    case "sans_reponse":
      return [ATTENTE, { ...REFUSER, label: "Clôturer définitivement" }];
    case "refusee":
      return [{ id: "accepter", label: "Reconsidérer et accepter", style: "secondary" }];
    // Dossier pas encore envoyé, ou élève qui a déjà payé : on peut seulement écrire
    case "dossier_incomplet":
    case "place_reservee":
    case "groupe_confirme":
    case "inscrit":
      return [ECRIRE];
    default:
      return [];
  }
}

/** Ces actions envoient tout de suite un mail à la famille : on demande confirmation */
const CONFIRMATIONS: Record<string, (prenom: string) => string> = {
  accepter: (p) => `Accepter la candidature de ${p} ? La famille reçoit un mail avec le prix et l'acompte à payer. Ajoute les réductions avant, pour qu'elles y figurent.`,
  liste_attente: (p) => `Mettre ${p} en liste d'attente ? La famille reçoit un mail.`,
  refuser: (p) => `Refuser la candidature de ${p} ? La famille reçoit un mail.`,
};

// ── MODALE EMAIL ──────────────────────────────────────────────────────────────
function EmailModal({ candidature, parcoursNom, onClose, onSent }: {
  candidature: any; parcoursNom: string; onClose: () => void;
  onSent: (objet: string, contenu: string) => void;
}) {
  const [objet, setObjet]     = useState(`Crea'Star — ta candidature ${parcoursNom}`);
  const [contenu, setContenu] = useState(`Bonjour ${candidature.prenom},\n\n`);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const send = async () => {
    if (!objet.trim() || !contenu.trim()) { setError("L'objet et le contenu sont obligatoires."); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/direction/candidatures/${candidature.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "info_complementaire", emailObjet: objet, emailContenu: contenu }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Erreur envoi");
      onSent(objet, contenu);
      onClose();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}>
      <div className="w-full max-w-2xl rounded-[24px] overflow-hidden shadow-2xl bg-white">
        <div className="px-6 py-5 flex items-center justify-between"
          style={{ borderBottom: "1px solid rgba(0,0,0,0.07)", background: "rgb(248,250,248)" }}>
          <div className="flex items-center gap-3">
            <Mail size={18} style={{ color: "rgb(22,92,71)" }} />
            <div>
              <p className="text-sm font-semibold text-black">Email à {candidature.prenom} {candidature.nom}</p>
              <p className="text-[11px]" style={{ color: "rgba(0,0,0,0.4)" }}>{candidature.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-black/30 hover:text-black/60 text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {error && (
            <div className="px-4 py-3 rounded-[12px] text-sm text-red-600"
              style={{ background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.15)" }}>{error}</div>
          )}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.15em] mb-1.5" style={{ color: "rgba(0,0,0,0.4)" }}>Objet</label>
            <input type="text" value={objet} onChange={e => setObjet(e.target.value)}
              className="w-full px-4 py-3 rounded-[12px] text-sm outline-none"
              style={{ background: "rgb(248,250,248)", border: "1px solid rgba(0,0,0,0.08)", color: "black" }} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.15em] mb-1.5" style={{ color: "rgba(0,0,0,0.4)" }}>Message</label>
            <textarea value={contenu} onChange={e => setContenu(e.target.value)} rows={10}
              className="w-full px-4 py-3 rounded-[12px] text-sm outline-none resize-none"
              style={{ background: "rgb(248,250,248)", border: "1px solid rgba(0,0,0,0.08)", color: "black", fontFamily: "inherit", lineHeight: "1.7" }} />
            <p className="text-[10px] mt-1" style={{ color: "rgba(0,0,0,0.35)" }}>
              La famille peut répondre directement au mail.{["en_attente", "info_complementaire"].includes(candidature.statut) ? " Le statut passera à « Info demandée »." : " Le statut ne change pas."}
            </p>
          </div>
        </div>
        <div className="px-6 py-4 flex items-center justify-between"
          style={{ borderTop: "1px solid rgba(0,0,0,0.07)", background: "rgb(248,250,248)" }}>
          <button onClick={onClose} className="text-sm font-medium px-4 py-2.5 rounded-full hover:bg-black/5" style={{ color: "rgba(0,0,0,0.5)" }}>Annuler</button>
          <button onClick={send} disabled={loading}
            className="flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-full hover:brightness-110 disabled:opacity-50"
            style={{ background: "rgb(22,92,71)", color: "white" }}>
            <Send size={14} />
            {loading ? "Envoi..." : "Envoyer"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Où en est l'élève côté groupe : attribué, demandé, ou à placer */
function BandeauGroupe({ statut, groupe, demandes }: { statut: string; groupe: GroupeFiche | null; demandes: string[] }) {
  if (!groupe && demandes.length === 0) return null;
  const aPlacer = !groupe && ["validee", "place_reservee"].includes(statut);
  const pct = groupe ? Math.min(100, Math.round((groupe.occupees / Math.max(1, groupe.places)) * 100)) : 0;

  return (
    <div className="rounded-[16px] bg-white px-4 py-3.5" style={{ border: "1px solid rgba(0,0,0,0.07)" }}>
      <div className="flex items-center justify-between gap-6">
        <p className="text-xs font-semibold" style={{ color: "rgba(0,0,0,0.45)" }}>
          {groupe ? (["groupe_confirme", "inscrit"].includes(statut) ? "Groupe confirmé" : "Groupe attribué") : demandes.length > 1 ? "Groupes demandés" : "Groupe demandé"}
        </p>
        {(groupe || aPlacer) && (
          <Link href="/plateforme/direction/groupes" className="text-xs font-semibold hover:underline" style={{ color: "rgb(22,92,71)" }}>
            {aPlacer ? "Placer dans un groupe" : "Voir les groupes"}
          </Link>
        )}
      </div>
      {groupe ? (
        <>
          <p className="mt-1 text-sm font-semibold text-black">{groupe.nom}</p>
          <div className="mt-2 flex items-center gap-2.5">
            <div className="h-1.5 w-28 overflow-hidden rounded-full" style={{ background: "rgba(0,0,0,0.07)" }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? "rgb(200,40,40)" : "rgb(22,92,71)" }} />
            </div>
            <span className="text-xs" style={{ color: "rgba(0,0,0,0.5)" }}>{groupe.occupees} sur {groupe.places} places</span>
          </div>
        </>
      ) : (
        <ul className="mt-1 space-y-0.5">
          {demandes.map((d) => <li key={d} className="text-sm font-medium text-black">{d}</li>)}
        </ul>
      )}
    </div>
  );
}

// ── COMPOSANT PRINCIPAL ───────────────────────────────────────────────────────
export default function CandidatureDetailClient({
  candidature, hasAccount, rang, totalParcours, notesDiri, parcoursNom, groupe, groupesDemandes, options, evaluations,
  currentUserPrenom, currentUserNom,
}: {
  candidature: any;
  hasAccount: boolean;
  rang: number;
  totalParcours: number;
  notesDiri: NoteDiri[];
  parcoursNom: string;
  groupe: GroupeFiche | null;
  groupesDemandes: string[];
  options: string[];
  evaluations: Evaluation[];
  currentUserPrenom: string;
  currentUserNom: string;
}) {
  const router = useRouter();
  const [loading, setLoading]               = useState<string | null>(null);
  const [showEmailModal, setShowEmailModal]  = useState(false);
  const [notes, setNotes]                   = useState("");
  const [notesSaved, setNotesSaved]         = useState(false);
  const [currentStatut, setCurrentStatut]   = useState<string>(candidature.statut);
  const [localNotesDiri, setLocalNotesDiri] = useState<NoteDiri[]>(notesDiri);
  const [expandedEmails, setExpandedEmails] = useState<Set<string>>(new Set());
  const [toast, setToast]                   = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const toggleEmail = (id: string) => {
    setExpandedEmails(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const doAction = async (actionId: string) => {
    const question = CONFIRMATIONS[actionId]?.(candidature.prenom);
    if (question && !confirm(question)) return;
    setLoading(actionId);
    try {
      const res = await fetch(`/api/direction/candidatures/${candidature.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionId }),
      });

      // ← Sécurisation du parsing JSON
      let data: any = {};
      try {
        const text = await res.text();
        if (text) data = JSON.parse(text);
      } catch {
        // Réponse vide ou non-JSON — on continue si status OK
      }

      if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`);

      const newStatuts: Record<string, string> = {
        accepter:      "validee",
        liste_attente: "liste_attente",
        refuser:       "refusee",
      };
      if (newStatuts[actionId]) setCurrentStatut(newStatuts[actionId]);

      const actionLabels: Record<string, string> = {
        accepter:      `✅ Candidature acceptée par ${currentUserPrenom} ${currentUserNom}`,
        liste_attente: `🕐 Mis en liste d'attente par ${currentUserPrenom} ${currentUserNom}`,
        refuser:       `❌ Candidature refusée par ${currentUserPrenom} ${currentUserNom}`,
      };
      if (actionLabels[actionId]) {
        setLocalNotesDiri(prev => [...prev, {
          id: crypto.randomUUID(),
          contenu: actionLabels[actionId],
          type: "action" as NoteType,
          created_at: new Date().toISOString(),
          auteur_prenom: currentUserPrenom,
          auteur_nom: currentUserNom,
        }]);
      }

      const msgs: Record<string, string> = {
        accepter:      "Candidature acceptée, mail envoyé",
        liste_attente: "Mis en liste d'attente, mail envoyé",
        refuser:       "Candidature refusée, mail envoyé",
      };
      showToast(msgs[actionId] ?? "Action effectuée");
      router.refresh();
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setLoading(null);
    }
  };

  const saveNotes = async () => {
    if (!notes.trim()) return;
    setLoading("notes");
    try {
      const res = await fetch(`/api/direction/candidatures/${candidature.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "notes_internes", notes }),
      });

      let data: any = {};
      try {
        const text = await res.text();
        if (text) data = JSON.parse(text);
      } catch {}

      if (!res.ok) throw new Error(data.error ?? "Erreur sauvegarde");

      setLocalNotesDiri(prev => [...prev, {
        id: crypto.randomUUID(),
        contenu: notes.trim(),
        type: "note" as NoteType,
        created_at: new Date().toISOString(),
        auteur_prenom: currentUserPrenom,
        auteur_nom: currentUserNom,
      }]);
      setNotes("");
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2500);
    } catch (e: any) { showToast(e.message, "error"); }
    finally { setLoading(null); }
  };

  const st = styleStatut(currentStatut);
  const actions = getActions(currentStatut);
  const dateArrivee = new Date(candidature.created_at);
  const jours = Math.floor((Date.now() - dateArrivee.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="min-h-screen" style={{ background: "rgb(239,244,239)" }}>

      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 px-5 py-3 rounded-[14px] shadow-lg text-sm font-medium"
          style={{ background: toast.type === "success" ? "rgb(22,92,71)" : "rgb(220,38,38)", color: "white" }}>
          {toast.type === "success" ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          {toast.msg}
        </div>
      )}

      {showEmailModal && (
        <EmailModal
          candidature={candidature}
          parcoursNom={parcoursNom}
          onClose={() => setShowEmailModal(false)}
          onSent={(objet, contenu) => {
            // Même règle que le serveur : le statut ne change que pendant l'examen du dossier
            if (["en_attente", "info_complementaire"].includes(currentStatut)) setCurrentStatut("info_complementaire");
            setLocalNotesDiri(prev => [...prev,
              {
                id: crypto.randomUUID(),
                contenu: `📧 EMAIL ENVOYÉ\n\nObjet : ${objet}\n\n${contenu}`,
                type: "email" as NoteType,
                created_at: new Date().toISOString(),
                auteur_prenom: currentUserPrenom,
                auteur_nom: currentUserNom,
              },
              {
                id: crypto.randomUUID(),
                contenu: `📬 Mail envoyé par ${currentUserPrenom} ${currentUserNom}`,
                type: "action" as NoteType,
                created_at: new Date().toISOString(),
                auteur_prenom: currentUserPrenom,
                auteur_nom: currentUserNom,
              }
            ]);
            showToast("Mail envoyé");
            router.refresh();
          }}
        />
      )}

      {/* ── HEADER ── */}
      <div className="px-10 lg:px-14 pb-6" style={{ paddingTop: "calc(88px + 24px)" }}>
        <Link href="/plateforme/direction/candidatures"
          className="inline-flex items-center gap-2 text-sm font-medium mb-6 transition-colors hover:text-black"
          style={{ color: "rgba(0,0,0,0.4)" }}>
          <ArrowLeft size={14} /> Retour aux candidatures
        </Link>

        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <span className="text-[9px] font-bold uppercase tracking-[0.3em]" style={{ color: "rgb(185,151,83)" }}>
                #{String(rang).padStart(2, "0")} sur {totalParcours} · {parcoursNom}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
                style={{ background: st.fond, color: st.couleur }}>
                {st.label}
              </span>
              {hasAccount && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
                  style={{ background: "rgba(22,92,71,0.08)", color: "rgb(22,92,71)" }}>
                  <UserCheck size={11} /> A un compte
                </span>
              )}
            </div>
            <h1 className="text-3xl font-semibold" style={{ color: "rgb(8,20,14)" }}>
              {candidature.prenom} {candidature.nom}
            </h1>
            <div className="flex items-center gap-4 mt-2 flex-wrap">
              <span className="flex items-center gap-1.5 text-sm" style={{ color: "rgba(0,0,0,0.5)" }}>
                <Calendar size={13} />
                {dateArrivee.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                {" à "}
                {dateArrivee.toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" })}
              </span>
              {jours >= 3 && currentStatut === "en_attente" && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(185,151,83,0.15)", color: "rgb(185,151,83)" }}>
                  ⚠ {jours}j sans décision
                </span>
              )}
            </div>
          </div>

          {/* ── BOUTONS CONTEXTUELS ── */}
          <div className="flex flex-col gap-3">
            {actions.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                {actions.map(a => (
                  <button
                    key={a.id}
                    onClick={() => a.id === "email" ? setShowEmailModal(true) : doAction(a.id)}
                    disabled={!!loading}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition disabled:opacity-50"
                    style={{
                      background: a.style === "primary"   ? "rgb(22,92,71)"
                                : a.style === "secondary" ? "white"
                                : a.style === "danger"    ? "rgba(220,38,38,0.08)"
                                : "white",
                      color:      a.style === "primary"   ? "white"
                                : a.style === "secondary" ? "rgba(0,0,0,0.7)"
                                : a.style === "danger"    ? "rgb(220,38,38)"
                                : "rgba(0,0,0,0.6)",
                      border:     a.style === "primary"   ? "none"
                                : a.style === "secondary" ? "1px solid rgba(0,0,0,0.12)"
                                : a.style === "danger"    ? "1px solid rgba(220,38,38,0.2)"
                                : "1px solid rgba(0,0,0,0.1)",
                    }}
                  >
                    {loading === a.id ? "..." : a.label}
                  </button>
                ))}
              </div>
            )}

            <BandeauGroupe statut={currentStatut} groupe={groupe} demandes={groupesDemandes} />

          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="px-10 lg:px-14 pb-10 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">

        {/* ── GAUCHE ── */}
        <div className="space-y-6">

          <Card title="Informations personnelles">
            <div className="grid grid-cols-2 gap-4">
              <InfoField icon={<User size={13} />}  label="Âge"              value={candidature.age ? `${candidature.age} ans` : "—"} />
              <InfoField icon={<Mail size={13} />}  label="Email"            value={candidature.email} />
              {candidature.telephone && <InfoField icon={<Phone size={13} />}  label="Téléphone" value={candidature.telephone} />}
              {candidature.ville     && <InfoField icon={<MapPin size={13} />} label="Ville"     value={candidature.ville} />}
              <InfoField icon={<Music size={13} />} label="Parcours demandé" value={parcoursNom} />
              {options.length > 0 && <InfoField icon={<Music size={13} />} label="Options" value={options.join(", ")} />}
            </div>
          </Card>

          <BlocInscription candidature={candidature} />
          
          {(candidature.pourquoi || candidature.projet || candidature.esprit_creastar) && <Card title="Motivations & projet">
            <div className="space-y-5">
              {candidature.pourquoi        && <TextBlock label="Pourquoi Crea'Star ?"         content={candidature.pourquoi} />}
              {candidature.projet          && <TextBlock label="Projet artistique"             content={candidature.projet} />}
              {candidature.esprit_creastar && <TextBlock label="Ce que Crea'Star représente"  content={candidature.esprit_creastar} />}
            </div>
          </Card>}

          {evaluations.length > 0 && (
            <Card title="Auto-évaluation">
              <p className="text-xs mb-4" style={{ color: "rgba(0,0,0,0.45)" }}>
                Niveau que la personne s&apos;est donné, de 1 à 5.
              </p>
              <ul className="space-y-3.5">
                {evaluations.map((e) => (
                  <li key={e.cle} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[170px_110px_1fr]">
                    <span className="text-sm font-medium text-black">{e.label}</span>
                    <span className="flex gap-1" role="img" aria-label={`${e.valeur} sur 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n} className="h-1.5 flex-1 rounded-full" style={{ background: n <= e.valeur ? "rgb(22,92,71)" : "rgba(0,0,0,0.08)" }} />
                      ))}
                    </span>
                    <span className="text-xs" style={{ color: "rgba(0,0,0,0.55)" }}>{e.niveau}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Vidéo de candidature">
            <div className="space-y-3">
              {/* Lien externe (YouTube, Drive manuel) */}
              {candidature.video_link && (
                
                <a
                  href={candidature.video_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
                  style={{ color: "rgb(22,92,71)" }}
                >
                  <ExternalLink size={13} /> Lien vidéo externe
                </a>
              )}

              {/* Bouton transfert Supabase → Drive */}
              <DriveTransferButton
                candidatureId={candidature.id}
                candidatNom={`${candidature.prenom} ${candidature.nom}`}
                hasVideoOnSupabase={!!candidature.video_url}
                supabaseUrl={candidature.video_url ?? undefined}
                hasVideoOnDrive={!!candidature.drive_video_url}
                driveUrl={candidature.drive_video_url ?? undefined}
              />

              {!candidature.video_url && !candidature.drive_video_url && !candidature.video_link && (
                <p className="text-sm" style={{ color: "rgba(0,0,0,0.4)" }}>
                  Aucune vidéo soumise.
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* ── DROITE — TIMELINE ── */}
        <div className="space-y-6">
          <Card title="Historique & notes">
            <div className="relative">

              {/* Ligne verticale */}
              {localNotesDiri.length > 0 && (
                <div className="absolute left-[15px] top-2 bottom-20 w-px"
                  style={{ background: "rgba(0,0,0,0.06)" }} />
              )}

              <div className="space-y-4 mb-5">
                {localNotesDiri.length === 0 && (
                  <p className="text-sm pl-2" style={{ color: "rgba(0,0,0,0.4)" }}>
                    Aucune action enregistrée.
                  </p>
                )}

                {localNotesDiri.map(n => {
                  const isEmail  = n.type === "email";
                  const isAction = n.type === "action";
                  const isSystem = n.type === "systeme";
                  const isExpanded = expandedEmails.has(n.id);

                  const dotColor = isAction ? "rgb(22,92,71)"
                                 : isEmail  ? "rgb(139,92,246)"
                                 : isSystem ? "rgb(59,130,246)"
                                 : "rgba(0,0,0,0.2)";

                  const labelColor = isAction ? "rgb(22,92,71)"
                                   : isEmail  ? "rgb(139,92,246)"
                                   : isSystem ? "rgb(59,130,246)"
                                   : "rgba(0,0,0,0.4)";

                  return (
                    <div key={n.id} className="flex gap-4 pl-1">
                      {/* Point timeline */}
                      <div className="flex-shrink-0 z-10" style={{ width: 30, paddingTop: 2 }}>
                        <div className="w-[10px] h-[10px] rounded-full"
                          style={{ background: dotColor, border: "2px solid white", boxShadow: `0 0 0 1px ${dotColor}` }} />
                      </div>

                      {/* Contenu */}
                      <div className="flex-1 min-w-0 pb-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-[10px] font-semibold" style={{ color: labelColor }}>
                            {n.auteur_prenom} {n.auteur_nom}
                          </span>
                          <span className="text-[10px]" style={{ color: "rgba(0,0,0,0.3)" }}>
                            {new Date(n.created_at).toLocaleDateString("fr-BE", {
                              day: "numeric", month: "short",
                              hour: "2-digit", minute: "2-digit",
                            })}
                          </span>
                        </div>

                        {isAction || isSystem ? (
                          <p className="text-xs leading-5" style={{ color: "rgba(0,0,0,0.6)" }}>{n.contenu}</p>
                        ) : isEmail ? (
                          <div className="rounded-[10px] p-3"
                            style={{ background: "rgba(139,92,246,0.05)", border: "1px solid rgba(139,92,246,0.12)" }}>
                            <p className="text-[10px] font-bold mb-1" style={{ color: "rgb(139,92,246)" }}>Email envoyé</p>
                            {isExpanded
                              ? <pre className="text-xs whitespace-pre-wrap leading-5"
                                  style={{ color: "rgba(0,0,0,0.6)", fontFamily: "inherit" }}>
                                  {n.contenu.replace("📧 EMAIL ENVOYÉ\n\n", "")}
                                </pre>
                              : <p className="text-xs line-clamp-2" style={{ color: "rgba(0,0,0,0.5)" }}>
                                  {n.contenu.replace("📧 EMAIL ENVOYÉ\n\n", "")}
                                </p>
                            }
                            <button onClick={() => toggleEmail(n.id)}
                              className="text-[10px] font-semibold mt-1.5 hover:underline"
                              style={{ color: "rgb(139,92,246)" }}>
                              {isExpanded ? "Réduire ↑" : "Voir le contenu ↓"}
                            </button>
                          </div>
                        ) : (
                        <div style={{ position: "relative" }}>
                          <div className="rounded-[10px] px-3 py-2.5 group"
                            style={{ background: "rgb(248,250,248)", border: "1px solid rgba(0,0,0,0.06)" }}>
                            <p className="text-sm leading-6 pr-6" style={{ color: "rgba(0,0,0,0.7)", whiteSpace: "pre-wrap" }}>
                              {n.contenu}
                            </p>
                            <button
                              onClick={async () => {
                                if (!confirm("Supprimer cette note ?")) return;
                                const res = await fetch(`/api/direction/candidatures/${candidature.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ action: "supprimer_note", noteId: n.id }),
                                });
                                if (res.ok) setLocalNotesDiri(prev => prev.filter(x => x.id !== n.id));
                              }}
                              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                              style={{
                                width: 22, height: 22, borderRadius: "50%",
                                background: "rgba(220,38,38,0.08)", border: "none",
                                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                                color: "rgb(220,38,38)",
                              }}
                              title="Supprimer cette note"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        </div>
                      )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Nouvelle note */}
              <div style={{ borderTop: "1px solid rgba(0,0,0,0.06)", paddingTop: 16 }}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] mb-2"
                  style={{ color: "rgba(0,0,0,0.35)" }}>Ajouter une note interne</p>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Note visible uniquement par la direction…"
                  rows={3}
                  className="w-full px-4 py-3 rounded-[12px] text-sm outline-none resize-none mb-2"
                  style={{ background: "rgb(248,250,248)", border: "1px solid rgba(0,0,0,0.08)", color: "black", fontFamily: "inherit" }}
                />
                <button
                  onClick={saveNotes}
                  disabled={!notes.trim() || loading === "notes"}
                  className="w-full py-2.5 rounded-full text-sm font-semibold transition disabled:opacity-40"
                  style={{ background: "rgb(22,92,71)", color: "white" }}
                >
                  {loading === "notes" ? "Sauvegarde…" : notesSaved ? "✓ Sauvegardé" : "Ajouter la note"}
                </button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}