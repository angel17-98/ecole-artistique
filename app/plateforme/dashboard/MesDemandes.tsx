// "use client";
// // app/plateforme/dashboard/MesDemandes.tsx
// // Accueil du compte élève (02/12/2026) : une carte par demande d'inscription
// // (un élève × un parcours), avec la barre de progression et ce qu'il reste à
// // faire. Remplace l'ancien bloc « Ma candidature », qui n'affichait qu'une
// // seule demande et ne connaissait pas le statut « dossier_incomplet ».

// import { useEffect, useState } from "react";
// import Link from "next/link";
// import { ArrowRight, Check, Plus } from "lucide-react";
// import { PARCOURS_LABELS, TRANCHES, estTranche } from "@/lib/grille";
// import { euros, soldeApresAcompte, type RecapPrix, type Formules } from "@/lib/tarifs";

// export interface PaiementResume {
//   id: string;
//   libelle: string;
//   montant: number;
//   echeance: string;       // "AAAA-MM-JJ"
//   statut: "a_payer" | "paye" | "annule";
//   paye_at: string | null;
//   mollie_statut: string | null;     // « open » / « pending » = paiement commencé, pas encore reçu
//   methode: string | null;
// }

// const enAttente = (p: PaiementResume) => p.statut === "a_payer" && (p.mollie_statut === "open" || p.mollie_statut === "pending");

// const VERT = "rgb(22,92,71)";
// const OR = "rgb(185,151,83)";

// export interface DemandeResume {
//   id: string;
//   prenom: string;
//   parcours: string;
//   statut: string;
//   tranche: string | null;
//   pack: boolean;
//   sectionsFaites: number;
//   sectionsTotal: number;
//   sectionsManquantes: string[];
//   placeExpireAt: string | null;
//   recap: RecapPrix | null;          // prix, remises, acompte (02/12)
//   acomptePaye: number | null;       // montant payé, si déjà payé
//   groupe: string | null;            // ex. « Mardi 17h – 19h · 12 à 15 ans » (03/12)
//   formules: Formules | null;        // choix une fois / 4 fois, si pas encore choisi
//   paiements: PaiementResume[];      // échéancier du solde, une fois choisi
// }

// // ── Les étapes du suivi (décidées le 10/11) ────────────────────────────────────
// const ETAPES = [
//   "Demande envoyée",
//   "Dossier complet",
//   "Acceptée",
//   "Place réservée",
//   "Groupe confirmé",
//   "Inscrit·e",
// ];

// // Dernière étape franchie pour chaque statut
// const ETAPE_FRANCHIE: Record<string, number> = {
//   dossier_incomplet: 0,
//   en_attente: 1,
//   info_complementaire: 1,
//   validee: 2,
//   liste_attente: 2,
//   place_proposee: 2,
//   place_reservee: 3,
//   groupe_confirme: 4,
//   inscrit: 5,
// };

// function dateCourte(iso: string) {
//   return new Date(iso).toLocaleDateString("fr-BE", { day: "numeric", month: "long" });
// }

// function message(d: DemandeResume, paiementEnCours: boolean): { titre: string; texte: string; cta?: { label: string; href: string }; accent: boolean } {
//   switch (d.statut) {
//     case "dossier_incomplet": {
//       const reste = d.sectionsManquantes.map((s) => s.charAt(0).toLowerCase() + s.slice(1)).join(", ");
//       return {
//         titre: "Dossier à compléter",
//         texte:
//           d.sectionsFaites === 0
//             ? "La demande est bien reçue. Il reste le dossier à remplir : la direction n'examine que les dossiers complets. Chaque partie s'enregistre séparément, tu peux t'arrêter et revenir plus tard."
//             : `${d.sectionsFaites} partie${d.sectionsFaites > 1 ? "s" : ""} sur ${d.sectionsTotal} remplie${d.sectionsFaites > 1 ? "s" : ""}. Il reste : ${reste}.`,
//         cta: { label: d.sectionsFaites === 0 ? "Compléter le dossier" : "Continuer le dossier", href: `/candidature/dossier/${d.id}` },
//         accent: true,
//       };
//     }
//     case "en_attente":
//       return {
//         titre: "Dossier en cours d'examen",
//         texte: "Le dossier est complet et entre les mains de la direction. Tu reçois une réponse par mail dans la semaine.",
//         accent: false,
//       };
//     case "info_complementaire":
//       return {
//         titre: "Information demandée",
//         texte: "La direction t'a écrit par mail pour un détail en plus. Réponds directement à ce mail.",
//         accent: true,
//       };
//     case "validee":
//       return paiementEnCours
//         ? {
//             titre: "Paiement en cours de vérification",
//             texte: "Merci ! On attend la confirmation de la banque, ça prend en général quelques secondes. Recharge la page dans un instant.",
//             accent: false,
//           }
//         : {
//             titre: "Candidature acceptée !",
//             texte: "Prochaine étape : l'acompte, qui réserve la place. Il est déduit du total de l'année.",
//             accent: true,
//           };
//     case "liste_attente":
//       return {
//         titre: "Sur liste d'attente",
//         texte: "Le dossier est retenu, mais le groupe est complet pour l'instant. On te prévient par mail dès qu'une place se libère.",
//         accent: false,
//       };
//     case "place_proposee":
//       return {
//         titre: "Une place t'est proposée",
//         texte: d.placeExpireAt
//           ? `Réponds au mail de la direction avant le ${dateCourte(d.placeExpireAt)} pour la garder.`
//           : "Réponds rapidement au mail de la direction pour la garder.",
//         accent: true,
//       };
//     case "place_reservee":
//       return {
//         titre: "Place réservée",
//         texte: `L'acompte${d.acomptePaye ? ` de ${euros(d.acomptePaye)}` : ""} est bien reçu. Le jour définitif est confirmé une fois les groupes composés, puis tu reçois la facture${d.recap ? ` du solde (${euros(soldeApresAcompte(d.recap, d.acomptePaye))})` : ""}.`,
//         accent: false,
//       };
//     case "groupe_confirme":
//       return paiementEnCours
//         ? { titre: "Paiement en cours de vérification", texte: "Merci ! On attend la confirmation de la banque. Par virement, ça peut prendre 1 à 3 jours ouvrés.", accent: false }
//         : {
//             titre: "Groupe confirmé",
//             texte: `${d.groupe ? `${d.groupe}. ` : ""}Dernière étape : le paiement du solde, en une fois avec réduction ou en 4 fois.`,
//             accent: true,
//           };
//     case "inscrit":
//       return {
//         titre: "Inscription confirmée",
//         texte: `Bienvenue chez Crea'Star !${d.groupe ? ` Cours : ${d.groupe}.` : ""}`,
//         accent: false,
//       };
//     default:
//       return { titre: "Demande en cours", texte: "La direction te tient au courant par mail.", accent: false };
//   }
// }

// // ── Barre de progression ──────────────────────────────────────────────────────
// function Progression({ statut }: { statut: string }) {
//   const franchie = ETAPE_FRANCHIE[statut] ?? 0;
//   const enCours = Math.min(franchie + 1, ETAPES.length - 1);
//   const termine = franchie === ETAPES.length - 1;

//   return (
//     <div>
//       <div className="flex items-center gap-1.5" aria-hidden>
//         {ETAPES.map((e, i) => (
//           <div
//             key={e}
//             className="h-1.5 flex-1 rounded-full"
//             style={{
//               background: i <= franchie ? VERT : i === enCours && !termine ? OR : "rgba(0,0,0,0.08)",
//             }}
//           />
//         ))}
//       </div>
//       {/* Libellés sur ordinateur */}
//       <div className="mt-2 hidden grid-cols-6 gap-1.5 sm:grid">
//         {ETAPES.map((e, i) => (
//           <span
//             key={e}
//             className="flex items-center gap-1 text-[10px] leading-4"
//             style={{
//               color: i <= franchie ? VERT : i === enCours && !termine ? OR : "rgba(0,0,0,0.3)",
//               fontWeight: i === enCours && !termine ? 700 : 500,
//             }}
//           >
//             {i <= franchie && <Check size={10} strokeWidth={3} />}
//             {e}
//           </span>
//         ))}
//       </div>
//       {/* Une seule ligne sur téléphone */}
//       <p className="mt-2 text-[11px] sm:hidden" style={{ color: "rgba(0,0,0,0.45)" }}>
//         {termine ? (
//           "Toutes les étapes sont franchies"
//         ) : (
//           <>
//             Étape {enCours + 1} sur {ETAPES.length} : <strong style={{ color: OR }}>{ETAPES[enCours]}</strong>
//           </>
//         )}
//       </p>
//     </div>
//   );
// }

// // ── Récapitulatif du prix + paiement de l'acompte (02/12) ────────────────────
// function BlocAcompte({ d }: { d: DemandeResume & { recap: RecapPrix } }) {
//   const [enCours, setEnCours] = useState(false);
//   const [erreur, setErreur] = useState<string | null>(null);
//   const { recap } = d;

//   const payer = async () => {
//     setEnCours(true);
//     setErreur(null);
//     try {
//       const r = await fetch(`/api/candidature/acompte/${d.id}`, { method: "POST" });
//       const data = await r.json().catch(() => ({}));
//       if (!r.ok || !data.checkoutUrl) throw new Error(data.error ?? "Paiement impossible pour l'instant");
//       window.location.href = data.checkoutUrl;
//     } catch (e) {
//       setErreur(e instanceof Error ? e.message : "Paiement impossible pour l'instant");
//       setEnCours(false);
//     }
//   };

//   return (
//     <div className="mt-4 rounded-[16px] p-4" style={{ background: "rgb(249,250,249)", border: "1px solid rgba(0,0,0,0.05)" }}>
//       <div className="space-y-1.5 text-sm">
//         {recap.lignes.map((l) => (
//           <div key={l.libelle} className="flex justify-between gap-4">
//             <span className="text-black/60">{l.libelle}</span>
//             <span style={{ color: l.montant < 0 ? VERT : "black" }}>
//               {l.montant < 0 ? "−" : ""}{euros(Math.abs(l.montant))}
//             </span>
//           </div>
//         ))}
//         <div className="flex justify-between gap-4 border-t border-black/8 pt-1.5 font-semibold text-black">
//           <span>Total pour l'année</span>
//           <span>{euros(recap.total)}</span>
//         </div>
//         <div className="flex justify-between gap-4 font-bold" style={{ color: VERT }}>
//           <span>Acompte à payer maintenant</span>
//           <span>{euros(recap.acompte)}</span>
//         </div>
//         <div className="flex justify-between gap-4 text-xs text-black/45">
//           <span>Reste ensuite (facture une fois le groupe confirmé)</span>
//           <span>{euros(recap.solde)}</span>
//         </div>
//       </div>
//       <button
//         type="button"
//         onClick={payer}
//         disabled={enCours}
//         className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
//         style={{ background: VERT }}
//       >
//         {enCours ? "Ouverture du paiement…" : `Payer l'acompte · ${euros(recap.acompte)}`}
//         {!enCours && <ArrowRight size={14} />}
//       </button>
//       <p className="mt-2 text-[11px] text-black/40">Paiement sécurisé par Bancontact, via Mollie.</p>
//       {erreur && <p className="mt-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
//     </div>
//   );
// }

// // ── Paiement du solde : choix de la formule, puis échéancier (03/12) ─────────
// const dateFr = (iso: string) =>
//   new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });

// async function ouvrirPaiement(candidatureId: string, corps: object): Promise<string | null> {
//   const r = await fetch(`/api/candidature/paiement/${candidatureId}`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify(corps),
//   });
//   const data = await r.json().catch(() => ({}));
//   if (!r.ok || !data.checkoutUrl) return data.error ?? "Paiement impossible pour l'instant";
//   window.location.href = data.checkoutUrl;
//   return null;
// }

// function BlocSolde({ d }: { d: DemandeResume }) {
//   const [enCours, setEnCours] = useState<string | null>(null);
//   const [erreur, setErreur] = useState<string | null>(null);
//   const aujourdhui = new Date().toISOString().slice(0, 10);

//   const lancer = async (cle: string, corps: object) => {
//     setEnCours(cle);
//     setErreur(null);
//     const e = await ouvrirPaiement(d.id, corps);
//     if (e) { setErreur(e); setEnCours(null); }
//   };

//   // Revenir au choix une fois / 4 fois (possible tant que rien du solde n'est payé)
//   const changerFormule = async () => {
//     if (!confirm("Revenir au choix entre le paiement en une fois et en 4 fois ?")) return;
//     setEnCours("changer");
//     setErreur(null);
//     const r = await fetch(`/api/candidature/paiement/${d.id}`, {
//       method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "changer_formule" }),
//     });
//     const data = await r.json().catch(() => ({}));
//     if (!r.ok) { setErreur(data.error ?? "Changement impossible"); setEnCours(null); return; }
//     window.location.reload();
//   };

//   // Échéancier déjà choisi
//   if (d.paiements.length > 0) {
//     const prochaine = d.paiements.find((p) => p.statut === "a_payer");
//     const reste = d.paiements.filter((p) => p.statut === "a_payer").reduce((s, p) => s + p.montant, 0);
//     return (
//       <div className="mt-4 rounded-[16px] p-4" style={{ background: "rgb(249,250,249)", border: "1px solid rgba(0,0,0,0.05)" }}>
//         <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-black/40">Paiements</p>
//         <div className="mt-2 space-y-1.5 text-sm">
//           {d.acomptePaye != null && (
//             <div className="flex justify-between gap-4">
//               <span className="text-black/60">Acompte</span>
//               <span style={{ color: VERT }}>{euros(d.acomptePaye)} · payé</span>
//             </div>
//           )}
//           {d.paiements.map((p) => {
//             const attente = enAttente(p);
//             const retard = p.statut === "a_payer" && !attente && p.echeance < aujourdhui;
//             return (
//               <div key={p.id} className="flex flex-wrap justify-between gap-x-4">
//                 <span className="text-black/60">{p.libelle}</span>
//                 <span style={{ color: p.statut === "paye" ? VERT : attente ? OR : retard ? "rgb(200,40,40)" : "black" }}>
//                   {euros(p.montant)} · {p.statut === "paye"
//                     ? `payé${p.paye_at ? ` le ${dateFr(p.paye_at)}` : ""}`
//                     : attente
//                       ? (p.methode === "banktransfer" ? "virement en cours de réception" : "paiement en cours de validation")
//                       : `${retard ? "en retard, était dû le" : "avant le"} ${dateFr(p.echeance)}`}
//                 </span>
//               </div>
//             );
//           })}
//           {reste > 0 && (
//             <div className="flex justify-between gap-4 border-t border-black/8 pt-1.5 font-semibold text-black">
//               <span>Reste à payer</span><span>{euros(reste)}</span>
//             </div>
//           )}
//         </div>
//         {prochaine && enAttente(prochaine) && (
//           <p className="mt-3 rounded-[12px] px-3 py-2 text-xs leading-5" style={{ background: "rgba(185,151,83,0.1)", color: "rgb(120,90,30)" }}>
//             {prochaine.methode === "banktransfer"
//               ? "Ton virement est en route : Mollie t'a envoyé les coordonnées et la référence par mail. Il apparaîtra ici dès réception (1 à 3 jours ouvrés)."
//               : "Ton paiement est en cours de validation par la banque. Il apparaîtra ici dès confirmation."}
//           </p>
//         )}
//         {prochaine && !enAttente(prochaine) && (
//           <button type="button" disabled={!!enCours} onClick={() => lancer(prochaine.id, { action: "payer", paiementId: prochaine.id })}
//             className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
//             style={{ background: VERT }}>
//             {enCours ? "Ouverture du paiement…" : `Payer ${prochaine.libelle.toLowerCase().startsWith("échéance") ? `l'échéance ${prochaine.libelle.match(/\d\/4/)?.[0] ?? ""}` : "le solde"} · ${euros(prochaine.montant)}`}
//             {!enCours && <ArrowRight size={14} />}
//           </button>
//         )}
//         <p className="mt-2 text-[11px] leading-4 text-black/40">
//           Bancontact ou virement (1 à 3 jours ouvrés). Chaque montant doit être payé avant sa date : sans paiement, pas d'accès au cours de la période.
//         </p>
//         {!d.paiements.some((p) => p.statut === "paye") && (
//           <button type="button" disabled={!!enCours} onClick={changerFormule}
//             className="mt-2 text-xs font-semibold underline underline-offset-2 disabled:opacity-40" style={{ color: VERT }}>
//             {enCours === "changer" ? "Un instant…" : "Changer de formule (une fois / 4 fois)"}
//           </button>
//         )}
//         {erreur && <p className="mt-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
//       </div>
//     );
//   }

//   // Choix de la formule
//   if (!d.formules) {
//     return (
//       <p className="mt-4 rounded-[14px] bg-black/[0.03] px-4 py-3 text-xs leading-5 text-black/55">
//         Les dates de paiement seront disponibles dès que le calendrier de l'année est publié. On te prévient par mail.
//       </p>
//     );
//   }
//   const f = d.formules;
//   const Option = ({ cle, titre, montant, sous, detail }: { cle: "unique" | "quatre"; titre: string; montant: string; sous: string; detail: string }) => (
//     <div className="flex flex-col rounded-[16px] bg-white p-4" style={{ border: cle === "unique" ? `1.5px solid ${OR}66` : "1px solid rgba(0,0,0,0.08)" }}>
//       <p className="text-sm font-bold text-black">{titre}</p>
//       <p className="mt-1 text-xl font-semibold" style={{ color: VERT }}>{montant}</p>
//       <p className="text-xs font-semibold" style={{ color: cle === "unique" ? OR : "rgba(0,0,0,0.45)" }}>{sous}</p>
//       <p className="mt-2 flex-1 text-[11px] leading-4 text-black/50">{detail}</p>
//       <button type="button" disabled={!!enCours} onClick={() => lancer(cle, { action: "choisir", formule: cle })}
//         className="mt-3 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50" style={{ background: VERT }}>
//         {enCours === cle ? "Ouverture du paiement…" : cle === "unique" ? "Payer en une fois" : "Payer en 4 fois"}
//       </button>
//     </div>
//   );
//   return (
//     <div className="mt-4">
//       <div className="grid gap-3 sm:grid-cols-2">
//         <Option cle="unique" titre="En une fois" montant={euros(f.unique.montant)}
//           sous={`−${f.reductionUnique} % · tu économises ${euros(f.economie)}`}
//           detail={`À payer avant le ${dateFr(f.unique.echeance)}.`} />
//         <Option cle="quatre" titre="En 4 fois" montant={`4 × ${euros(f.quatre[0].montant)}`}
//           sous="une échéance par période"
//           detail={`Avant le ${f.quatre.map((e) => dateFr(e.echeance)).join(", ")}.`} />
//       </div>
//       <p className="mt-2 text-[11px] leading-4 text-black/40">
//         Bancontact ou virement. Chaque montant doit être payé avant sa date : sans paiement, pas d'accès au cours de la période.
//       </p>
//       {erreur && <p className="mt-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
//     </div>
//   );
// }

// // ── Une demande ───────────────────────────────────────────────────────────────
// function CarteDemande({ d, paiementEnCours }: { d: DemandeResume; paiementEnCours: boolean }) {
//   const m = message(d, paiementEnCours);
//   const montrerAcompte = d.statut === "validee" && !paiementEnCours && d.recap && d.recap.acompte > 0;
//   const parcours = PARCOURS_LABELS[d.parcours] ?? d.parcours;
//   const tranche = estTranche(d.tranche) ? TRANCHES.find((t) => t.id === d.tranche)?.label : null;

//   return (
//     <div
//       className="rounded-[20px] bg-white p-5"
//       style={{
//         border: m.accent ? `1.5px solid ${OR}55` : "1px solid rgba(0,0,0,0.06)",
//         boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
//       }}
//     >
//       <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
//         <p className="text-base font-semibold text-black">
//           {d.prenom} <span className="font-normal text-black/40">·</span>{" "}
//           <span style={{ color: VERT }}>{parcours}</span>
//         </p>
//         <p className="text-xs text-black/40">
//           {tranche ? `Groupe d'âge indicatif : ${tranche}` : ""}
//           {tranche && d.pack ? " · " : ""}
//           {d.pack ? "Pack Studio & Artistes" : ""}
//         </p>
//       </div>

//       <div className="mt-4">
//         <Progression statut={d.statut} />
//       </div>

//       <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
//         <div className="min-w-0">
//           <p className="text-sm font-bold text-black">{m.titre}</p>
//           <p className="mt-1 text-xs leading-5 text-black/55">{m.texte}</p>
//         </div>
//         {m.cta && (
//           <Link
//             href={m.cta.href}
//             className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold !text-white transition hover:opacity-90"
//             style={{ background: VERT }}
//           >
//             {m.cta.label} <ArrowRight size={14} />
//           </Link>
//         )}
//       </div>

//       {montrerAcompte && <BlocAcompte d={d as DemandeResume & { recap: RecapPrix }} />}
//       {["groupe_confirme", "inscrit"].includes(d.statut) && !(paiementEnCours && d.statut === "groupe_confirme") && <BlocSolde d={d} />}
//     </div>
//   );
// }

// // ── Bloc complet ──────────────────────────────────────────────────────────────
// export default function MesDemandes({
//   demandes, candidaturesArrondies, paiementEnCours = false,
// }: {
//   demandes: DemandeResume[];
//   candidaturesArrondies: number;
//   paiementEnCours?: boolean;        // retour de Mollie (?paiement=acompte)
// }) {
//   // Retour de Mollie : l'adresse contient ?paiement=acompte (ou =solde). Le webhook met
//   // quelques secondes à confirmer ; en attendant on affiche « en vérification »
//   // et on recharge la page une fois, 4 secondes plus tard.
//   const [retourMollie, setRetourMollie] = useState(false);
//   useEffect(() => {
//     const type = new URLSearchParams(window.location.search).get("paiement");
//     if (!type) return;
//     setRetourMollie(true);
//     const recharger = () => {
//       const url = new URL(window.location.href);
//       url.searchParams.delete("paiement");
//       window.location.replace(url.toString());
//     };
//     // Solde : on demande nous-mêmes à Mollie où en est le paiement (03/12/2026),
//     // puis on recharge. Acompte : on laisse quelques secondes au webhook.
//     if (type === "solde") {
//       const aVerifier = demandes.filter((d) => ["groupe_confirme", "inscrit"].includes(d.statut));
//       Promise.allSettled(aVerifier.map((d) =>
//         fetch(`/api/candidature/paiement/${d.id}`, {
//           method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "verifier" }),
//         }),
//       )).finally(() => setTimeout(recharger, 800));
//       return;
//     }
//     const t = setTimeout(recharger, 4000);
//     return () => clearTimeout(t);
//   }, []); // eslint-disable-line react-hooks/exhaustive-deps
//   paiementEnCours = paiementEnCours || retourMollie;

//   if (demandes.length === 0) {
//     return (
//       <Link
//         href="/candidature"
//         className="group flex items-center gap-5 rounded-[20px] border border-[rgb(22,92,71)]/15 bg-[rgb(239,244,239)] p-5 transition-all hover:border-[rgb(22,92,71)]/30 hover:bg-[rgb(229,240,234)]"
//       >
//         <div className="min-w-[56px] shrink-0 text-center">
//           {candidaturesArrondies > 0 ? (
//             <>
//               <p className="text-2xl font-bold" style={{ color: VERT }}>+{candidaturesArrondies}</p>
//               <p className="text-[9px] uppercase tracking-[0.1em] text-black/35">demandes</p>
//             </>
//           ) : (
//             <span className="text-3xl">🎓</span>
//           )}
//         </div>
//         <div className="min-w-0 flex-1">
//           <p className="text-sm font-bold leading-snug text-black">S'inscrire à un parcours</p>
//           <p className="mt-1 text-xs text-black/50">Comédie musicale ou Full Artist · 2 minutes pour faire la demande.</p>
//         </div>
//         <ArrowRight size={16} className="shrink-0 text-black/25 transition-all group-hover:translate-x-0.5 group-hover:text-[rgb(22,92,71)]" />
//       </Link>
//     );
//   }

//   return (
//     <div className="space-y-3">
//       {demandes.map((d) => (
//         <CarteDemande key={d.id} d={d} paiementEnCours={paiementEnCours} />
//       ))}
//       <Link
//         href="/candidature"
//         className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold transition hover:opacity-80"
//         style={{ color: VERT }}
//       >
//         <Plus size={13} /> Inscrire un autre élève
//       </Link>
//     </div>
//   );
// }

"use client";
// app/plateforme/dashboard/MesDemandes.tsx
// Accueil du compte élève (02/12/2026) : une carte par demande d'inscription
// (un élève × un parcours), avec la barre de progression et ce qu'il reste à
// faire. Remplace l'ancien bloc « Ma candidature », qui n'affichait qu'une
// seule demande et ne connaissait pas le statut « dossier_incomplet ».

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Plus } from "lucide-react";
import { TRANCHES, estTranche } from "@/lib/grille";
import { euros, soldeApresAcompte, type RecapPrix, type Formules } from "@/lib/tarifs";

export interface PaiementResume {
  id: string;
  libelle: string;
  montant: number;
  echeance: string;       // "AAAA-MM-JJ"
  statut: "a_payer" | "paye" | "annule";
  paye_at: string | null;
  mollie_statut: string | null;     // « open » / « pending » = paiement commencé, pas encore reçu
  methode: string | null;
}

const enAttente = (p: PaiementResume) => p.statut === "a_payer" && (p.mollie_statut === "open" || p.mollie_statut === "pending");

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";

export interface DemandeResume {
  id: string;
  prenom: string;
  parcours: string;
  parcoursNom: string;              // nom du catalogue (03/12)
  statut: string;
  tranche: string | null;
  pack: boolean;
  sectionsFaites: number;
  sectionsTotal: number;
  sectionsManquantes: string[];
  placeExpireAt: string | null;
  recap: RecapPrix | null;          // prix, remises, acompte (02/12)
  acomptePaye: number | null;       // montant payé, si déjà payé
  groupe: string | null;            // ex. « Mardi 17h – 19h · 12 à 15 ans » (03/12)
  formules: Formules | null;        // choix une fois / 4 fois, si pas encore choisi
  paiements: PaiementResume[];      // échéancier du solde, une fois choisi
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
        texte: `L'acompte${d.acomptePaye ? ` de ${euros(d.acomptePaye)}` : ""} est bien reçu. Le jour définitif est confirmé une fois les groupes composés, puis tu reçois la facture${d.recap ? ` du solde (${euros(soldeApresAcompte(d.recap, d.acomptePaye))})` : ""}.`,
        accent: false,
      };
    case "groupe_confirme":
      return paiementEnCours
        ? { titre: "Paiement en cours de vérification", texte: "Merci ! On attend la confirmation de la banque. Par virement, ça peut prendre 1 à 3 jours ouvrés.", accent: false }
        : {
            titre: "Groupe confirmé",
            texte: `${d.groupe ? `${d.groupe}. ` : ""}Dernière étape : le paiement du solde, en une fois avec réduction ou en 4 fois.`,
            accent: true,
          };
    case "inscrit":
      return {
        titre: "Inscription confirmée",
        texte: `Bienvenue chez Crea'Star !${d.groupe ? ` Cours : ${d.groupe}.` : ""}`,
        accent: false,
      };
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

// ── Paiement du solde : choix de la formule, puis échéancier (03/12) ─────────
const dateFr = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });

async function ouvrirPaiement(candidatureId: string, corps: object): Promise<string | null> {
  const r = await fetch(`/api/candidature/paiement/${candidatureId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.checkoutUrl) return data.error ?? "Paiement impossible pour l'instant";
  window.location.href = data.checkoutUrl;
  return null;
}

function BlocSolde({ d }: { d: DemandeResume }) {
  const [enCours, setEnCours] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const lancer = async (cle: string, corps: object) => {
    setEnCours(cle);
    setErreur(null);
    const e = await ouvrirPaiement(d.id, corps);
    if (e) { setErreur(e); setEnCours(null); }
  };

  // Revenir au choix une fois / 4 fois (possible tant que rien du solde n'est payé)
  const changerFormule = async () => {
    if (!confirm("Revenir au choix entre le paiement en une fois et en 4 fois ?")) return;
    setEnCours("changer");
    setErreur(null);
    const r = await fetch(`/api/candidature/paiement/${d.id}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "changer_formule" }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { setErreur(data.error ?? "Changement impossible"); setEnCours(null); return; }
    window.location.reload();
  };

  // Échéancier déjà choisi
  if (d.paiements.length > 0) {
    const prochaine = d.paiements.find((p) => p.statut === "a_payer");
    const reste = d.paiements.filter((p) => p.statut === "a_payer").reduce((s, p) => s + p.montant, 0);
    return (
      <div className="mt-4 rounded-[16px] p-4" style={{ background: "rgb(249,250,249)", border: "1px solid rgba(0,0,0,0.05)" }}>
        <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-black/40">Paiements</p>
        <div className="mt-2 space-y-1.5 text-sm">
          {d.acomptePaye != null && (
            <div className="flex justify-between gap-4">
              <span className="text-black/60">Acompte</span>
              <span style={{ color: VERT }}>{euros(d.acomptePaye)} · payé</span>
            </div>
          )}
          {d.paiements.map((p) => {
            const attente = enAttente(p);
            const retard = p.statut === "a_payer" && !attente && p.echeance < aujourdhui;
            return (
              <div key={p.id} className="flex flex-wrap justify-between gap-x-4">
                <span className="text-black/60">{p.libelle}</span>
                <span style={{ color: p.statut === "paye" ? VERT : attente ? OR : retard ? "rgb(200,40,40)" : "black" }}>
                  {euros(p.montant)} · {p.statut === "paye"
                    ? `payé${p.paye_at ? ` le ${dateFr(p.paye_at)}` : ""}`
                    : attente
                      ? (p.methode === "banktransfer" ? "virement en cours de réception" : "paiement en cours de validation")
                      : `${retard ? "en retard, était dû le" : "avant le"} ${dateFr(p.echeance)}`}
                </span>
              </div>
            );
          })}
          {reste > 0 && (
            <div className="flex justify-between gap-4 border-t border-black/8 pt-1.5 font-semibold text-black">
              <span>Reste à payer</span><span>{euros(reste)}</span>
            </div>
          )}
        </div>
        {prochaine && enAttente(prochaine) && (
          <p className="mt-3 rounded-[12px] px-3 py-2 text-xs leading-5" style={{ background: "rgba(185,151,83,0.1)", color: "rgb(120,90,30)" }}>
            {prochaine.methode === "banktransfer"
              ? "Ton virement est en route : Mollie t'a envoyé les coordonnées et la référence par mail. Il apparaîtra ici dès réception (1 à 3 jours ouvrés)."
              : "Ton paiement est en cours de validation par la banque. Il apparaîtra ici dès confirmation."}
          </p>
        )}
        {prochaine && !enAttente(prochaine) && (
          <button type="button" disabled={!!enCours} onClick={() => lancer(prochaine.id, { action: "payer", paiementId: prochaine.id })}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
            style={{ background: VERT }}>
            {enCours ? "Ouverture du paiement…" : `Payer ${prochaine.libelle.toLowerCase().startsWith("échéance") ? `l'échéance ${prochaine.libelle.match(/\d\/4/)?.[0] ?? ""}` : "le solde"} · ${euros(prochaine.montant)}`}
            {!enCours && <ArrowRight size={14} />}
          </button>
        )}
        <p className="mt-2 text-[11px] leading-4 text-black/40">
          Bancontact ou virement (1 à 3 jours ouvrés). Chaque montant doit être payé avant sa date : sans paiement, pas d'accès au cours de la période.
        </p>
        {!d.paiements.some((p) => p.statut === "paye") && (
          <button type="button" disabled={!!enCours} onClick={changerFormule}
            className="mt-2 text-xs font-semibold underline underline-offset-2 disabled:opacity-40" style={{ color: VERT }}>
            {enCours === "changer" ? "Un instant…" : "Changer de formule (une fois / 4 fois)"}
          </button>
        )}
        {erreur && <p className="mt-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
      </div>
    );
  }

  // Choix de la formule
  if (!d.formules) {
    return (
      <p className="mt-4 rounded-[14px] bg-black/[0.03] px-4 py-3 text-xs leading-5 text-black/55">
        Les dates de paiement seront disponibles dès que le calendrier de l'année est publié. On te prévient par mail.
      </p>
    );
  }
  const f = d.formules;
  const Option = ({ cle, titre, montant, sous, detail }: { cle: "unique" | "quatre"; titre: string; montant: string; sous: string; detail: string }) => (
    <div className="flex flex-col rounded-[16px] bg-white p-4" style={{ border: cle === "unique" ? `1.5px solid ${OR}66` : "1px solid rgba(0,0,0,0.08)" }}>
      <p className="text-sm font-bold text-black">{titre}</p>
      <p className="mt-1 text-xl font-semibold" style={{ color: VERT }}>{montant}</p>
      <p className="text-xs font-semibold" style={{ color: cle === "unique" ? OR : "rgba(0,0,0,0.45)" }}>{sous}</p>
      <p className="mt-2 flex-1 text-[11px] leading-4 text-black/50">{detail}</p>
      <button type="button" disabled={!!enCours} onClick={() => lancer(cle, { action: "choisir", formule: cle })}
        className="mt-3 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50" style={{ background: VERT }}>
        {enCours === cle ? "Ouverture du paiement…" : cle === "unique" ? "Payer en une fois" : "Payer en 4 fois"}
      </button>
    </div>
  );
  return (
    <div className="mt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Option cle="unique" titre="En une fois" montant={euros(f.unique.montant)}
          sous={`−${f.reductionUnique} % · tu économises ${euros(f.economie)}`}
          detail={`À payer avant le ${dateFr(f.unique.echeance)}.`} />
        <Option cle="quatre" titre="En 4 fois" montant={`4 × ${euros(f.quatre[0].montant)}`}
          sous="une échéance par période"
          detail={`Avant le ${f.quatre.map((e) => dateFr(e.echeance)).join(", ")}.`} />
      </div>
      <p className="mt-2 text-[11px] leading-4 text-black/40">
        Bancontact ou virement. Chaque montant doit être payé avant sa date : sans paiement, pas d'accès au cours de la période.
      </p>
      {erreur && <p className="mt-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
    </div>
  );
}

// ── Une demande ───────────────────────────────────────────────────────────────
function CarteDemande({ d, paiementEnCours }: { d: DemandeResume; paiementEnCours: boolean }) {
  const m = message(d, paiementEnCours);
  const montrerAcompte = d.statut === "validee" && !paiementEnCours && d.recap && d.recap.acompte > 0;
  const parcours = d.parcoursNom || d.parcours;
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
      {["groupe_confirme", "inscrit"].includes(d.statut) && !(paiementEnCours && d.statut === "groupe_confirme") && <BlocSolde d={d} />}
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
  // Retour de Mollie : l'adresse contient ?paiement=acompte (ou =solde). Le webhook met
  // quelques secondes à confirmer ; en attendant on affiche « en vérification »
  // et on recharge la page une fois, 4 secondes plus tard.
  const [retourMollie, setRetourMollie] = useState(false);
  useEffect(() => {
    const type = new URLSearchParams(window.location.search).get("paiement");
    if (!type) return;
    setRetourMollie(true);
    const recharger = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("paiement");
      window.location.replace(url.toString());
    };
    // Solde : on demande nous-mêmes à Mollie où en est le paiement (03/12/2026),
    // puis on recharge. Acompte : on laisse quelques secondes au webhook.
    if (type === "solde") {
      const aVerifier = demandes.filter((d) => ["groupe_confirme", "inscrit"].includes(d.statut));
      Promise.allSettled(aVerifier.map((d) =>
        fetch(`/api/candidature/paiement/${d.id}`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "verifier" }),
        }),
      )).finally(() => setTimeout(recharger, 800));
      return;
    }
    const t = setTimeout(recharger, 4000);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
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