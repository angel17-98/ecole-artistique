// "use client";
// // app/plateforme/direction/paiements/PaiementsClient.tsx
// // Espace direction → Paiements (03/12/2026).
// // En haut : totaux de l'année. Ensuite, un élève par ligne : total dû, payé,
// // reste, prochaine échéance ; clic pour voir le détail (dates de paiement).
// // Boutons : envoyer les demandes de paiement du solde, envoyer les rappels,
// // enregistrer à la main un paiement reçu autrement.

// import { Fragment, useMemo, useState } from "react";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { CheckCircle2, XCircle, Send, BellRing, ChevronDown, ChevronRight } from "lucide-react";
// import { PARCOURS_LABELS } from "@/lib/grille";
// import { LIBELLE_STATUT } from "@/lib/groupes";
// import { euros } from "@/lib/tarifs";

// const VERT = "rgb(22,92,71)";
// const OR = "rgb(185,151,83)";
// const ROUGE = "rgb(200,40,40)";

// export interface LigneEleve {
//   id: string;
//   eleve: string;
//   parcours: string;
//   statut: string;
//   groupe: string | null;
//   remises: string[];
//   totalDu: number;
//   paye: number;
//   reste: number;
//   acompte: { montant: number; le: string | null } | null;
//   acompteAttendu: number | null;
//   formule: "unique" | "quatre" | null;
//   demandeEnvoyee: string | null;
//   prochaine: { montant: number; echeance: string; retard: boolean; enAttente: boolean; methode: string | null } | null;
//   lignes: { id: string; libelle: string; montant: number; echeance: string; statut: string; paye_at: string | null; rappel_at: string | null; enAttente: boolean; methode: string | null }[];
// }

// const dateFr = (iso: string | null) =>
//   iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "short", year: "numeric" }) : "—";

// type Filtre = "tous" | "retard" | "a_demander" | "acompte";

// export default function PaiementsClient({ eleves, aujourdhui, filtreInitial = "tous" }: { eleves: LigneEleve[]; aujourdhui: string; filtreInitial?: Filtre }) {
//   const router = useRouter();
//   const [ouvert, setOuvert] = useState<string | null>(null);
//   const [filtre, setFiltre] = useState<Filtre>(filtreInitial);
//   const [enCours, setEnCours] = useState<string | null>(null);
//   const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

//   const montrer = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 4500); };
//   const appeler = async (cle: string, corps: object, succes: (d: any) => string) => {
//     setEnCours(cle);
//     try {
//       const r = await fetch("/api/direction/paiements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
//       const d = await r.json().catch(() => ({}));
//       if (!r.ok) throw new Error(d.error ?? "Erreur");
//       montrer(succes(d));
//       router.refresh();
//     } catch (e) {
//       montrer(e instanceof Error ? e.message : "Erreur", false);
//     } finally {
//       setEnCours(null);
//     }
//   };

//   const aDemander = eleves.filter((e) => e.statut === "groupe_confirme" && !e.formule && !e.demandeEnvoyee);
//   const enRetard = eleves.filter((e) => e.prochaine?.retard);
//   const dans15j = (() => { const d = new Date(`${aujourdhui}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 15); return d.toISOString().slice(0, 10); })();
//   const aRappeler = eleves.filter((e) => e.prochaine && e.prochaine.echeance <= dans15j).length;

//   // Pourquoi un bouton est grisé (03/12/2026)
//   const confirmesSansFormule = eleves.filter((e) => e.statut === "groupe_confirme" && !e.formule);
//   const raisonDemandes = aDemander.length > 0 ? null
//     : confirmesSansFormule.length > 0 ? "Demande déjà envoyée à toutes les familles concernées."
//     : "Aucune famille au groupe confirmé n'attend de demande.";
//   const prochaineEcheance = eleves
//     .flatMap((e) => e.lignes.filter((l) => l.statut === "a_payer" && !l.enAttente).map((l) => l.echeance))
//     .sort()[0];
//   const raisonRappels = aRappeler > 0 ? null
//     : prochaineEcheance
//       ? (() => {
//           const d = new Date(`${prochaineEcheance}T00:00:00Z`);
//           d.setUTCDate(d.getUTCDate() - 15);
//           return `Prochaine échéance le ${dateFr(prochaineEcheance)} : rappels possibles à partir du ${dateFr(d.toISOString().slice(0, 10))}.`;
//         })()
//       : "Aucun montant à payer pour l'instant.";

//   const totaux = useMemo(() => ({
//     attendu: eleves.reduce((s, e) => s + e.totalDu, 0),
//     encaisse: eleves.reduce((s, e) => s + e.paye, 0),
//     reste: eleves.reduce((s, e) => s + e.reste, 0),
//     retard: enRetard.reduce((s, e) => s + (e.prochaine?.montant ?? 0), 0),
//   }), [eleves, enRetard]);

//   const visibles = eleves.filter((e) =>
//     filtre === "tous" ? true
//     : filtre === "retard" ? !!e.prochaine?.retard
//     : filtre === "a_demander" ? aDemander.includes(e)
//     : e.statut === "validee");

//   return (
//     <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
//       {toast && (
//         <div className="fixed right-6 top-6 z-50 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
//           style={{ background: toast.ok ? VERT : ROUGE }}>
//           {toast.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {toast.msg}
//         </div>
//       )}

//       <div className="flex flex-wrap items-end justify-between gap-4">
//         <div>
//           <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
//           <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Paiements</h1>
//           <p className="mt-2 max-w-8xl text-sm leading-6 text-black/55">
//             Acompte à l'acceptation, puis solde une fois le groupe confirmé : en une fois avec réduction, ou en 4 échéances
//             (15 jours avant chaque période). Les paiements en ligne sont enregistrés automatiquement.
//           </p>
//         </div>
//         <div className="flex flex-wrap items-start gap-3">
//           <div className="flex max-w-[260px] flex-col gap-1">
//           <button type="button" disabled={aDemander.length === 0 || !!enCours}
//             onClick={() => {
//               if (!confirm(`Envoyer la demande de paiement du solde à ${aDemander.length} famille${aDemander.length > 1 ? "s" : ""} (groupe confirmé, formule pas encore choisie) ?`)) return;
//               appeler("demandes", { action: "envoyer_demandes" }, (d) =>
//                 `${d.envoyes} demande${d.envoyes > 1 ? "s" : ""} envoyée${d.envoyes > 1 ? "s" : ""}${d.sansCalendrier ? ` · ${d.sansCalendrier} bloquée(s) : calendrier incomplet` : ""}`);
//             }}
//             className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-30" style={{ background: VERT }}>
//             <Send size={14} /> {enCours === "demandes" ? "Envoi…" : `Envoyer les demandes de paiement (${aDemander.length})`}
//           </button>
//           {raisonDemandes && <p className="px-1 text-[11px] leading-4 text-black/40">{raisonDemandes}</p>}
//           </div>
//           <div className="flex max-w-[260px] flex-col gap-1">
//           <button type="button" disabled={aRappeler === 0 || !!enCours}
//             onClick={() => {
//               if (!confirm("Envoyer un rappel pour chaque montant à payer dans les 15 jours ou en retard ? (au plus un rappel par semaine)")) return;
//               appeler("rappels", { action: "envoyer_rappels" }, (d) => `${d.envoyes} rappel${d.envoyes > 1 ? "s" : ""} envoyé${d.envoyes > 1 ? "s" : ""}`);
//             }}
//             className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-30"
//             style={{ color: VERT, border: `1px solid ${VERT}33` }}>
//             <BellRing size={14} /> {enCours === "rappels" ? "Envoi…" : `Envoyer les rappels${aRappeler > 0 ? ` (${aRappeler})` : ""}`}
//           </button>
//           {raisonRappels && <p className="px-1 text-[11px] leading-4 text-black/40">{raisonRappels}</p>}
//           </div>
//         </div>
//       </div>

//       {/* Totaux */}
//       <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
//         {[
//           { label: "Attendu sur l'année", valeur: euros(totaux.attendu), couleur: "black" },
//           { label: "Encaissé", valeur: euros(totaux.encaisse), couleur: VERT },
//           { label: "Reste à encaisser", valeur: euros(totaux.reste), couleur: "black" },
//           { label: `En retard · ${enRetard.length} élève${enRetard.length > 1 ? "s" : ""}`, valeur: euros(totaux.retard), couleur: enRetard.length ? ROUGE : "rgba(0,0,0,0.35)" },
//         ].map((t) => (
//           <div key={t.label} className="rounded-[18px] bg-white p-4" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//             <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/40">{t.label}</p>
//             <p className="mt-1 text-2xl font-semibold" style={{ color: t.couleur }}>{t.valeur}</p>
//           </div>
//         ))}
//       </div>

//       {/* Filtres */}
//       <div className="mt-6 flex flex-wrap gap-2">
//         {([
//           ["tous", `Tous · ${eleves.length}`],
//           ["retard", `En retard · ${enRetard.length}`],
//           ["a_demander", `Demande à envoyer · ${aDemander.length}`],
//           ["acompte", `Acompte attendu · ${eleves.filter((e) => e.statut === "validee").length}`],
//         ] as [Filtre, string][]).map(([id, label]) => (
//           <button key={id} type="button" onClick={() => setFiltre(id)}
//             className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
//             style={filtre === id ? { background: VERT, color: "white" } : { background: "white", color: "rgba(0,0,0,0.55)", border: "1px solid rgba(0,0,0,0.08)" }}>
//             {label}
//           </button>
//         ))}
//       </div>

//       {/* Tableau */}
//       <div className="mt-4 overflow-x-auto rounded-[20px] bg-white" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//         <table className="w-full min-w-[900px] text-sm">
//           <thead>
//             <tr className="text-left text-[10px] uppercase tracking-[0.12em] text-black/40">
//               <th className="px-4 py-3 font-semibold">Élève</th>
//               <th className="px-3 py-3 font-semibold">Statut</th>
//               <th className="px-3 py-3 font-semibold">Formule</th>
//               <th className="px-3 py-3 text-right font-semibold">Total dû</th>
//               <th className="px-3 py-3 text-right font-semibold">Payé</th>
//               <th className="px-3 py-3 text-right font-semibold">Reste</th>
//               <th className="px-4 py-3 font-semibold">Prochaine échéance</th>
//             </tr>
//           </thead>
//           <tbody>
//             {visibles.length === 0 && (
//               <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-black/35">Aucun élève ici.</td></tr>
//             )}
//             {visibles.map((e) => (
//               <Fragment key={e.id}>
//                 <tr className="cursor-pointer border-t border-black/5 hover:bg-black/[0.015]" onClick={() => setOuvert(ouvert === e.id ? null : e.id)}>
//                   <td className="px-4 py-3">
//                     <div className="flex items-center gap-1.5">
//                       {ouvert === e.id ? <ChevronDown size={13} className="text-black/30" /> : <ChevronRight size={13} className="text-black/30" />}
//                       <span className="font-semibold text-black">{e.eleve}</span>
//                     </div>
//                     <p className="ml-5 text-[11px] text-black/40">{PARCOURS_LABELS[e.parcours] ?? e.parcours}{e.groupe ? ` · ${e.groupe}` : ""}</p>
//                   </td>
//                   <td className="px-3 py-3 text-xs text-black/60">{LIBELLE_STATUT[e.statut] ?? e.statut}</td>
//                   <td className="px-3 py-3 text-xs text-black/60">
//                     {e.formule === "unique" ? "En une fois" : e.formule === "quatre" ? "En 4 fois"
//                       : e.demandeEnvoyee ? `Demande envoyée le ${dateFr(e.demandeEnvoyee)}` : "—"}
//                   </td>
//                   <td className="px-3 py-3 text-right">{euros(e.totalDu)}</td>
//                   <td className="px-3 py-3 text-right" style={{ color: VERT }}>{euros(e.paye)}</td>
//                   <td className="px-3 py-3 text-right font-semibold">{euros(e.reste)}</td>
//                   <td className="px-4 py-3 text-xs">
//                     {e.prochaine?.enAttente
//                       ? <span style={{ color: OR, fontWeight: 600 }}>
//                           {euros(e.prochaine.montant)} · {e.prochaine.methode === "banktransfer" ? "virement en route" : "paiement en validation"} (Mollie)
//                         </span>
//                       : e.prochaine
//                       ? <span style={{ color: e.prochaine.retard ? ROUGE : "rgba(0,0,0,0.65)", fontWeight: e.prochaine.retard ? 700 : 400 }}>
//                           {euros(e.prochaine.montant)} · {e.prochaine.retard ? "en retard depuis le" : "avant le"} {dateFr(e.prochaine.echeance)}
//                         </span>
//                       : e.acompteAttendu != null ? <span style={{ color: OR }}>Acompte {euros(e.acompteAttendu)} attendu</span>
//                       : e.reste === 0 && e.lignes.length > 0 ? <span style={{ color: VERT }}>Tout est payé ✓</span>
//                       : <span className="text-black/35">—</span>}
//                   </td>
//                 </tr>
//                 {ouvert === e.id && (
//                   <tr className="bg-[rgb(249,250,249)]">
//                     <td colSpan={7} className="px-10 py-4">
//                       <div className="space-y-1.5 text-xs">
//                         {e.remises.length > 0 && <p className="text-black/50">Remises : {e.remises.join(" · ")}</p>}
//                         <div className="flex justify-between gap-4">
//                           <span className="text-black/60">Acompte</span>
//                           <span>{e.acompte ? <span style={{ color: VERT }}>{euros(e.acompte.montant)} · payé le {dateFr(e.acompte.le)}</span>
//                             : e.acompteAttendu != null ? `${euros(e.acompteAttendu)} · pas encore payé` : "—"}</span>
//                         </div>
//                         {e.lignes.map((l) => (
//                           <div key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
//                             <span className="text-black/60">{l.libelle}</span>
//                             <span className="flex items-center gap-3">
//                               {l.statut === "paye"
//                                 ? <span style={{ color: VERT }}>{euros(l.montant)} · payé le {dateFr(l.paye_at)}</span>
//                                 : l.enAttente
//                                 ? <span style={{ color: OR }}>{euros(l.montant)} · {l.methode === "banktransfer" ? "virement en route" : "paiement en validation"} (Mollie) · à payer avant le {dateFr(l.echeance)}</span>
//                                 : <span style={{ color: l.echeance < aujourdhui ? ROUGE : "black" }}>
//                                     {euros(l.montant)} · à payer avant le {dateFr(l.echeance)}{l.rappel_at ? ` · rappel le ${dateFr(l.rappel_at)}` : ""}
//                                   </span>}
//                               {l.statut === "a_payer" && (
//                                 <button type="button" disabled={!!enCours}
//                                   onClick={() => {
//                                     if (!confirm(`Enregistrer « ${l.libelle} » (${euros(l.montant)}) comme payé, reçu en dehors du site (espèces, virement direct) ?`)) return;
//                                     appeler(`paye-${l.id}`, { action: "marquer_paye", paiementId: l.id }, () => "Paiement enregistré ✓");
//                                   }}
//                                   className="rounded-full px-2.5 py-1 text-[10px] font-semibold disabled:opacity-40"
//                                   style={{ color: VERT, border: `1px solid ${VERT}40` }}>
//                                   Marquer payé
//                                 </button>
//                               )}
//                             </span>
//                           </div>
//                         ))}
//                         {e.lignes.length === 0 && e.statut !== "validee" && (
//                           <p className="text-black/40">Formule de paiement du solde pas encore choisie par la famille.</p>
//                         )}
//                         <Link href={`/plateforme/direction/candidatures/${e.id}`} className="inline-block pt-1 font-semibold underline" style={{ color: VERT }}>
//                           Ouvrir la fiche →
//                         </Link>
//                       </div>
//                     </td>
//                   </tr>
//                 )}
//               </Fragment>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }

"use client";
// app/plateforme/direction/paiements/PaiementsClient.tsx
// Espace direction → Paiements (03/12/2026).
// En haut : totaux de l'année. Ensuite, un élève par ligne : total dû, payé,
// reste, prochaine échéance ; clic pour voir le détail (dates de paiement).
// Boutons : envoyer les demandes de paiement du solde, envoyer les rappels,
// enregistrer à la main un paiement reçu autrement.

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Send, BellRing, ChevronDown, ChevronRight } from "lucide-react";
import { LIBELLE_STATUT } from "@/lib/groupes";
import { euros } from "@/lib/tarifs";

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";
const ROUGE = "rgb(200,40,40)";

export interface LigneEleve {
  id: string;
  eleve: string;
  parcours: string;
  parcoursNom: string;
  statut: string;
  groupe: string | null;
  remises: string[];
  totalDu: number;
  paye: number;
  reste: number;
  acompte: { montant: number; le: string | null } | null;
  acompteAttendu: number | null;
  formule: "unique" | "quatre" | null;
  demandeEnvoyee: string | null;
  prochaine: { montant: number; echeance: string; retard: boolean; enAttente: boolean; methode: string | null } | null;
  lignes: { id: string; libelle: string; montant: number; echeance: string; statut: string; paye_at: string | null; rappel_at: string | null; enAttente: boolean; methode: string | null }[];
}

const dateFr = (iso: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "short", year: "numeric" }) : "—";

type Filtre = "tous" | "retard" | "a_demander" | "acompte";

export default function PaiementsClient({ eleves, aujourdhui, filtreInitial = "tous" }: { eleves: LigneEleve[]; aujourdhui: string; filtreInitial?: Filtre }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<Filtre>(filtreInitial);
  const [enCours, setEnCours] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const montrer = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 4500); };
  const appeler = async (cle: string, corps: object, succes: (d: any) => string) => {
    setEnCours(cle);
    try {
      const r = await fetch("/api/direction/paiements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "Erreur");
      montrer(succes(d));
      router.refresh();
    } catch (e) {
      montrer(e instanceof Error ? e.message : "Erreur", false);
    } finally {
      setEnCours(null);
    }
  };

  const aDemander = eleves.filter((e) => e.statut === "groupe_confirme" && !e.formule && !e.demandeEnvoyee);
  const enRetard = eleves.filter((e) => e.prochaine?.retard);
  const dans15j = (() => { const d = new Date(`${aujourdhui}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 15); return d.toISOString().slice(0, 10); })();
  const aRappeler = eleves.filter((e) => e.prochaine && e.prochaine.echeance <= dans15j).length;

  // Pourquoi un bouton est grisé (03/12/2026)
  const confirmesSansFormule = eleves.filter((e) => e.statut === "groupe_confirme" && !e.formule);
  const raisonDemandes = aDemander.length > 0 ? null
    : confirmesSansFormule.length > 0 ? "Demande déjà envoyée à toutes les familles concernées."
    : "Aucune famille au groupe confirmé n'attend de demande.";
  const prochaineEcheance = eleves
    .flatMap((e) => e.lignes.filter((l) => l.statut === "a_payer" && !l.enAttente).map((l) => l.echeance))
    .sort()[0];
  const raisonRappels = aRappeler > 0 ? null
    : prochaineEcheance
      ? (() => {
          const d = new Date(`${prochaineEcheance}T00:00:00Z`);
          d.setUTCDate(d.getUTCDate() - 15);
          return `Prochaine échéance le ${dateFr(prochaineEcheance)} : rappels possibles à partir du ${dateFr(d.toISOString().slice(0, 10))}.`;
        })()
      : "Aucun montant à payer pour l'instant.";

  const totaux = useMemo(() => ({
    attendu: eleves.reduce((s, e) => s + e.totalDu, 0),
    encaisse: eleves.reduce((s, e) => s + e.paye, 0),
    reste: eleves.reduce((s, e) => s + e.reste, 0),
    retard: enRetard.reduce((s, e) => s + (e.prochaine?.montant ?? 0), 0),
  }), [eleves, enRetard]);

  const visibles = eleves.filter((e) =>
    filtre === "tous" ? true
    : filtre === "retard" ? !!e.prochaine?.retard
    : filtre === "a_demander" ? aDemander.includes(e)
    : e.statut === "validee");

  return (
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      {toast && (
        <div className="fixed right-6 top-6 z-50 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
          style={{ background: toast.ok ? VERT : ROUGE }}>
          {toast.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Paiements</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-black/55">
            Acompte à l'acceptation, puis solde une fois le groupe confirmé : en une fois avec réduction, ou en 4 échéances
            (15 jours avant chaque période). Les paiements en ligne sont enregistrés automatiquement.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex max-w-[260px] flex-col gap-1">
          <button type="button" disabled={aDemander.length === 0 || !!enCours}
            onClick={() => {
              if (!confirm(`Envoyer la demande de paiement du solde à ${aDemander.length} famille${aDemander.length > 1 ? "s" : ""} (groupe confirmé, formule pas encore choisie) ?`)) return;
              appeler("demandes", { action: "envoyer_demandes" }, (d) =>
                `${d.envoyes} demande${d.envoyes > 1 ? "s" : ""} envoyée${d.envoyes > 1 ? "s" : ""}${d.sansCalendrier ? ` · ${d.sansCalendrier} bloquée(s) : calendrier incomplet` : ""}`);
            }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-30" style={{ background: VERT }}>
            <Send size={14} /> {enCours === "demandes" ? "Envoi…" : `Envoyer les demandes de paiement (${aDemander.length})`}
          </button>
          {raisonDemandes && <p className="px-1 text-[11px] leading-4 text-black/40">{raisonDemandes}</p>}
          </div>
          <div className="flex max-w-[260px] flex-col gap-1">
          <button type="button" disabled={aRappeler === 0 || !!enCours}
            onClick={() => {
              if (!confirm("Envoyer un rappel pour chaque montant à payer dans les 15 jours ou en retard ? (au plus un rappel par semaine)")) return;
              appeler("rappels", { action: "envoyer_rappels" }, (d) => `${d.envoyes} rappel${d.envoyes > 1 ? "s" : ""} envoyé${d.envoyes > 1 ? "s" : ""}`);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-30"
            style={{ color: VERT, border: `1px solid ${VERT}33` }}>
            <BellRing size={14} /> {enCours === "rappels" ? "Envoi…" : `Envoyer les rappels${aRappeler > 0 ? ` (${aRappeler})` : ""}`}
          </button>
          {raisonRappels && <p className="px-1 text-[11px] leading-4 text-black/40">{raisonRappels}</p>}
          </div>
        </div>
      </div>

      {/* Totaux */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Attendu sur l'année", valeur: euros(totaux.attendu), couleur: "black" },
          { label: "Encaissé", valeur: euros(totaux.encaisse), couleur: VERT },
          { label: "Reste à encaisser", valeur: euros(totaux.reste), couleur: "black" },
          { label: `En retard · ${enRetard.length} élève${enRetard.length > 1 ? "s" : ""}`, valeur: euros(totaux.retard), couleur: enRetard.length ? ROUGE : "rgba(0,0,0,0.35)" },
        ].map((t) => (
          <div key={t.label} className="rounded-[18px] bg-white p-4" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/40">{t.label}</p>
            <p className="mt-1 text-2xl font-semibold" style={{ color: t.couleur }}>{t.valeur}</p>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="mt-6 flex flex-wrap gap-2">
        {([
          ["tous", `Tous · ${eleves.length}`],
          ["retard", `En retard · ${enRetard.length}`],
          ["a_demander", `Demande à envoyer · ${aDemander.length}`],
          ["acompte", `Acompte attendu · ${eleves.filter((e) => e.statut === "validee").length}`],
        ] as [Filtre, string][]).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFiltre(id)}
            className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
            style={filtre === id ? { background: VERT, color: "white" } : { background: "white", color: "rgba(0,0,0,0.55)", border: "1px solid rgba(0,0,0,0.08)" }}>
            {label}
          </button>
        ))}
      </div>

      {/* Tableau */}
      <div className="mt-4 overflow-x-auto rounded-[20px] bg-white" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-[0.12em] text-black/40">
              <th className="px-4 py-3 font-semibold">Élève</th>
              <th className="px-3 py-3 font-semibold">Statut</th>
              <th className="px-3 py-3 font-semibold">Formule</th>
              <th className="px-3 py-3 text-right font-semibold">Total dû</th>
              <th className="px-3 py-3 text-right font-semibold">Payé</th>
              <th className="px-3 py-3 text-right font-semibold">Reste</th>
              <th className="px-4 py-3 font-semibold">Prochaine échéance</th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-black/35">Aucun élève ici.</td></tr>
            )}
            {visibles.map((e) => (
              <Fragment key={e.id}>
                <tr className="cursor-pointer border-t border-black/5 hover:bg-black/[0.015]" onClick={() => setOuvert(ouvert === e.id ? null : e.id)}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {ouvert === e.id ? <ChevronDown size={13} className="text-black/30" /> : <ChevronRight size={13} className="text-black/30" />}
                      <span className="font-semibold text-black">{e.eleve}</span>
                    </div>
                    <p className="ml-5 text-[11px] text-black/40">{e.parcoursNom}{e.groupe ? ` · ${e.groupe}` : ""}</p>
                  </td>
                  <td className="px-3 py-3 text-xs text-black/60">{LIBELLE_STATUT[e.statut] ?? e.statut}</td>
                  <td className="px-3 py-3 text-xs text-black/60">
                    {e.formule === "unique" ? "En une fois" : e.formule === "quatre" ? "En 4 fois"
                      : e.demandeEnvoyee ? `Demande envoyée le ${dateFr(e.demandeEnvoyee)}` : "—"}
                  </td>
                  <td className="px-3 py-3 text-right">{euros(e.totalDu)}</td>
                  <td className="px-3 py-3 text-right" style={{ color: VERT }}>{euros(e.paye)}</td>
                  <td className="px-3 py-3 text-right font-semibold">{euros(e.reste)}</td>
                  <td className="px-4 py-3 text-xs">
                    {e.prochaine?.enAttente
                      ? <span style={{ color: OR, fontWeight: 600 }}>
                          {euros(e.prochaine.montant)} · {e.prochaine.methode === "banktransfer" ? "virement en route" : "paiement en validation"} (Mollie)
                        </span>
                      : e.prochaine
                      ? <span style={{ color: e.prochaine.retard ? ROUGE : "rgba(0,0,0,0.65)", fontWeight: e.prochaine.retard ? 700 : 400 }}>
                          {euros(e.prochaine.montant)} · {e.prochaine.retard ? "en retard depuis le" : "avant le"} {dateFr(e.prochaine.echeance)}
                        </span>
                      : e.acompteAttendu != null ? <span style={{ color: OR }}>Acompte {euros(e.acompteAttendu)} attendu</span>
                      : e.reste === 0 && e.lignes.length > 0 ? <span style={{ color: VERT }}>Tout est payé ✓</span>
                      : <span className="text-black/35">—</span>}
                  </td>
                </tr>
                {ouvert === e.id && (
                  <tr className="bg-[rgb(249,250,249)]">
                    <td colSpan={7} className="px-10 py-4">
                      <div className="space-y-1.5 text-xs">
                        {e.remises.length > 0 && <p className="text-black/50">Remises : {e.remises.join(" · ")}</p>}
                        <div className="flex justify-between gap-4">
                          <span className="text-black/60">Acompte</span>
                          <span>{e.acompte ? <span style={{ color: VERT }}>{euros(e.acompte.montant)} · payé le {dateFr(e.acompte.le)}</span>
                            : e.acompteAttendu != null ? `${euros(e.acompteAttendu)} · pas encore payé` : "—"}</span>
                        </div>
                        {e.lignes.map((l) => (
                          <div key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                            <span className="text-black/60">{l.libelle}</span>
                            <span className="flex items-center gap-3">
                              {l.statut === "paye"
                                ? <span style={{ color: VERT }}>{euros(l.montant)} · payé le {dateFr(l.paye_at)}</span>
                                : l.enAttente
                                ? <span style={{ color: OR }}>{euros(l.montant)} · {l.methode === "banktransfer" ? "virement en route" : "paiement en validation"} (Mollie) · à payer avant le {dateFr(l.echeance)}</span>
                                : <span style={{ color: l.echeance < aujourdhui ? ROUGE : "black" }}>
                                    {euros(l.montant)} · à payer avant le {dateFr(l.echeance)}{l.rappel_at ? ` · rappel le ${dateFr(l.rappel_at)}` : ""}
                                  </span>}
                              {l.statut === "a_payer" && (
                                <button type="button" disabled={!!enCours}
                                  onClick={() => {
                                    if (!confirm(`Enregistrer « ${l.libelle} » (${euros(l.montant)}) comme payé, reçu en dehors du site (espèces, virement direct) ?`)) return;
                                    appeler(`paye-${l.id}`, { action: "marquer_paye", paiementId: l.id }, () => "Paiement enregistré ✓");
                                  }}
                                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold disabled:opacity-40"
                                  style={{ color: VERT, border: `1px solid ${VERT}40` }}>
                                  Marquer payé
                                </button>
                              )}
                            </span>
                          </div>
                        ))}
                        {e.lignes.length === 0 && e.statut !== "validee" && (
                          <p className="text-black/40">Formule de paiement du solde pas encore choisie par la famille.</p>
                        )}
                        <Link href={`/plateforme/direction/candidatures/${e.id}`} className="inline-block pt-1 font-semibold underline" style={{ color: VERT }}>
                          Ouvrir la fiche →
                        </Link>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}