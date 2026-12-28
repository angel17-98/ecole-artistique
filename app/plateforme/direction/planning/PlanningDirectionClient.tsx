// "use client";
// // app/plateforme/direction/planning/PlanningDirectionClient.tsx
// // Direction → Planning (03/12/2026).
// // Vue Jour (une colonne par salle) ou Semaine. Bordure pointillée = pas encore
// // publiée (invisible pour les élèves et les profs). Rouge = conflit de salle,
// // d'intervenant ou d'élève. Un clic ouvre le panneau Présences / Modifier.

// import { useEffect, useMemo, useState } from "react";
// import { createPortal } from "react-dom";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Eye, Plus, Settings2, X, XCircle } from "lucide-react";
// import {
//   conflits, enMin, JOURS_LABELS, libelleGroupeRef, nomIntervenant, participantsDe,
//   type EleveRef, type Intervenant, type Salle, type Seance,
// } from "@/lib/seances";
// import EditeurSeance, {
//   appeler, boutonPrincipal, boutonSecondaire, Carte, champ, contenuVide, etiquette, OR, versApi, VERT, type ContenuSeance,
// } from "./EditeurSeance";

// type StatutPresence = "present" | "absent" | "excuse";
// type Presence = { seance_id: string; candidature_id: string; statut: StatutPresence };

// const plus = (date: string, n: number) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// const dateLongue = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
// const dateCourte = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" });
// const PX_MIN = 1.1;
// const FOND = "rgb(246,248,246)";
// const ROUGE = "rgb(200,40,40)";
// const BORDURE = { border: "1px solid rgba(0,0,0,0.06)" };

// export default function PlanningDirectionClient(props: {
//   date: string;
//   vue: "jour" | "semaine";
//   lundi: string;
//   aujourdhui: string;
//   seances: Seance[];
//   presences: Presence[];
//   salles: Salle[];
//   intervenants: Intervenant[];
//   eleves: EleveRef[];
//   nonPubliees: number;
//   publierJusquau: string;
//   periodeLibelle: string | null;
// }) {
//   const { date, vue, lundi, aujourdhui, seances, salles, intervenants, eleves } = props;
//   const router = useRouter();
//   const [ouverte, setOuverte] = useState<{ id: string; onglet: "presences" | "modifier" } | null>(null);
//   const [creation, setCreation] = useState(false);
//   const [presences, setPresences] = useState<Presence[]>(props.presences);
//   const [message, setMessageBrut] = useState<{ ok: boolean; txt: string } | null>(null);
//   const setMessage = (m: { ok: boolean; txt: string } | null) => { setMessageBrut(m); if (m) setTimeout(() => setMessageBrut(null), 3500); };

//   const aller = (d: string, v = vue) => router.push(`/plateforme/direction/planning?date=${d}&vue=${v}`);
//   const pas = vue === "jour" ? 1 : 7;
//   const pbs = useMemo(() => conflits(seances, eleves, salles, intervenants), [seances, eleves, salles, intervenants]);
//   const seanceOuverte = seances.find((s) => s.id === ouverte?.id) ?? null;

//   const titrePeriode = vue === "jour"
//     ? dateLongue(date).replace(/^./, (c) => c.toUpperCase())
//     : `Semaine du ${dateCourte(lundi)} au ${dateCourte(plus(lundi, 6))}`;

//   return (
//     <div className="min-h-screen px-10 pb-16 lg:px-14" style={{ background: FOND, paddingTop: "calc(88px + 24px)" }}>
//       {message && (
//         <div className="fixed right-6 z-[70] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
//           style={{ top: 100, background: message.ok ? VERT : ROUGE }}>
//           {message.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {message.txt}
//         </div>
//       )}

//       {/* En-tête, comme les autres pages */}
//       <div className="flex flex-wrap items-end justify-between gap-4">
//         <div>
//           <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
//           <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Planning</h1>
//           <p className="mt-2 text-sm leading-6 text-black/55">{titrePeriode}</p>
//         </div>
//         <div className="flex flex-wrap items-center gap-2">
//           <button onClick={() => { setCreation(true); setOuverte(null); }} className={boutonPrincipal} style={{ background: VERT }}>
//             <Plus size={15} /> Séance ponctuelle
//           </button>
//           <Link href="/plateforme/direction/programme" className={boutonSecondaire}>
//             <Settings2 size={15} /> Programme
//           </Link>
//         </div>
//       </div>

//       {/* Navigation dans le temps */}
//       <div className="mt-6 flex flex-wrap items-center gap-2">
//         <div className="flex items-center rounded-full bg-white p-1" style={BORDURE}>
//           <button className="rounded-full p-1.5 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={() => aller(plus(date, -pas))} title="Précédent"><ChevronLeft size={16} /></button>
//           <button className="rounded-full px-3 py-1 text-xs font-semibold text-black/70 transition hover:bg-black/5" onClick={() => aller(aujourdhui)}>Aujourd'hui</button>
//           <button className="rounded-full p-1.5 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={() => aller(plus(date, pas))} title="Suivant"><ChevronRight size={16} /></button>
//         </div>
//         <input type="date" className="rounded-full bg-white px-4 py-2 text-xs text-black/70 focus:outline-none" style={BORDURE}
//           value={date} onChange={(e) => e.target.value && aller(e.target.value)} />
//         <div className="inline-flex rounded-full p-1" style={{ background: "rgba(0,0,0,0.04)" }}>
//           {(["jour", "semaine"] as const).map((v) => (
//             <button key={v} onClick={() => aller(date, v)} className="rounded-full px-4 py-1.5 text-xs font-semibold transition"
//               style={vue === v ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
//               {v === "jour" ? "Jour" : "Semaine"}
//             </button>
//           ))}
//         </div>
//         <Legende />
//       </div>

//       <Publication nonPubliees={props.nonPubliees} jusquau={props.publierJusquau} libelle={props.periodeLibelle}
//         onFait={(txt) => { setMessage({ ok: true, txt }); router.refresh(); }} onErreur={(txt) => setMessage({ ok: false, txt })} />

//       <div className="mt-4">
//         {vue === "jour"
//           ? <VueJour date={date} aujourdhui={aujourdhui} seances={seances.filter((s) => s.date === date)} salles={salles}
//               intervenants={intervenants} eleves={eleves} pbs={pbs} ouvrir={(id) => { setOuverte({ id, onglet: "presences" }); setCreation(false); }} />
//           : <VueSemaine lundi={lundi} aujourdhui={aujourdhui} seances={seances} salles={salles} eleves={eleves} pbs={pbs}
//               ouvrir={(id) => { setOuverte({ id, onglet: "presences" }); setCreation(false); }} allerJour={(d) => aller(d, "jour")} />}
//       </div>

//       {seanceOuverte && ouverte && (
//         <Panneau surtitre={seanceOuverte.cours_id ? "Séance du programme" : "Séance ponctuelle"} titre={seanceOuverte.titre}
//           sous={`${dateLongue(seanceOuverte.date)} · ${seanceOuverte.heure_debut}–${seanceOuverte.heure_fin}`} fermer={() => setOuverte(null)}
//           onglets={<Onglets valeur={ouverte.onglet} onChange={(o) => setOuverte({ ...ouverte, onglet: o })} />}>
//           {pbs[seanceOuverte.id] && (
//             <div className="mb-4 rounded-[16px] px-4 py-3 text-xs leading-5" style={{ background: "rgba(200,40,40,0.06)", border: "1px solid rgba(200,40,40,0.2)", color: "rgb(160,30,30)" }}>
//               <p className="mb-0.5 flex items-center gap-1.5 font-semibold"><AlertTriangle size={13} /> Conflit</p>
//               {pbs[seanceOuverte.id].map((p) => <p key={p}>{p}</p>)}
//             </div>
//           )}
//           {ouverte.onglet === "presences"
//             ? <Presences seance={seanceOuverte} eleves={eleves} presences={presences} setPresences={setPresences}
//                 intervenants={intervenants} salles={salles} aujourdhui={aujourdhui} />
//             : <Modifier key={seanceOuverte.id} seance={seanceOuverte} salles={salles} intervenants={intervenants} eleves={eleves}
//                 onFait={(txt) => { setMessage({ ok: true, txt }); setOuverte(null); router.refresh(); }} />}
//         </Panneau>
//       )}

//       {creation && (
//         <Panneau surtitre="Nouvelle séance" titre="Séance ponctuelle" sous="En dehors du programme : répétition, coaching, session de travail du samedi…" fermer={() => setCreation(false)}>
//           <Creer date={date} salles={salles} intervenants={intervenants} eleves={eleves}
//             onFait={(txt) => { setMessage({ ok: true, txt }); setCreation(false); router.refresh(); }} />
//         </Panneau>
//       )}
//     </div>
//   );
// }

// // ── Publication ─────────────────────────────────────────────────────────────

// function Publication({ nonPubliees, jusquau, libelle, onFait, onErreur }: {
//   nonPubliees: number; jusquau: string; libelle: string | null; onFait: (t: string) => void; onErreur: (t: string) => void;
// }) {
//   const [date, setDate] = useState(jusquau);
//   const [enCours, setEnCours] = useState(false);
//   if (nonPubliees === 0) return null;
//   const publier = async () => {
//     if (!confirm(`Publier toutes les séances jusqu'au ${dateCourte(date)} ? Elles deviendront visibles pour les élèves et les profs concernés.`)) return;
//     setEnCours(true);
//     try { const d = await appeler("/api/direction/seances", { action: "publier", jusquau: date }); onFait(`${d.publiees} séance(s) publiée(s)`); }
//     catch (e) { onErreur(e instanceof Error ? e.message : "Erreur"); }
//     finally { setEnCours(false); }
//   };
//   return (
//     <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[20px] px-5 py-3.5" style={{ background: "rgba(185,151,83,0.08)", border: "1px solid rgba(185,151,83,0.25)" }}>
//       <Eye size={17} style={{ color: OR }} />
//       <p className="text-sm text-black/70">
//         <span className="font-semibold text-black">{nonPubliees} séance{nonPubliees > 1 ? "s" : ""}</span> pas encore publiée{nonPubliees > 1 ? "s" : ""} : les élèves et les profs ne les voient pas.
//       </p>
//       <span className="ml-auto flex flex-wrap items-center gap-2 text-sm text-black/60">
//         Publier jusqu'au
//         <input type="date" className="rounded-full bg-white px-3 py-1.5 text-xs focus:outline-none" style={BORDURE} value={date} onChange={(e) => setDate(e.target.value)} />
//         {libelle && date === jusquau && <span className="text-xs text-black/40">({libelle})</span>}
//         <button onClick={publier} disabled={enCours || !date} className={`${boutonPrincipal} !px-4 !py-1.5 !text-xs`} style={{ background: VERT }}>
//           {enCours ? "…" : "Publier"}
//         </button>
//       </span>
//     </div>
//   );
// }

// function Legende() {
//   const pastille = (style: React.CSSProperties) => <span className="inline-block h-3 w-4 rounded-[4px]" style={style} />;
//   return (
//     <div className="ml-auto flex flex-wrap gap-4 text-xs text-black/45">
//       <span className="flex items-center gap-1.5">{pastille({ background: "rgb(239,244,239)", borderLeft: `3px solid ${VERT}` })} Publiée</span>
//       <span className="flex items-center gap-1.5">{pastille({ background: "white", border: `1px dashed ${OR}` })} Pas encore publiée</span>
//       <span className="flex items-center gap-1.5">{pastille({ background: "rgba(200,40,40,0.08)", borderLeft: `3px solid ${ROUGE}` })} Conflit</span>
//       <span className="flex items-center gap-1.5">{pastille({ background: "rgba(0,0,0,0.05)" })} Annulée</span>
//     </div>
//   );
// }

// // ── Tuile d'une séance ──────────────────────────────────────────────────────

// function CarteSeance({ s, eleves, salles, pbs, ouvrir, compacte, style }: {
//   s: Seance; eleves: EleveRef[]; salles: Salle[]; pbs: Record<string, string[]>; ouvrir: (id: string) => void; compacte?: boolean; style?: React.CSSProperties;
// }) {
//   const n = participantsDe(s, eleves).length;
//   const conflit = !!pbs[s.id];
//   const fond = s.annulee ? "rgba(0,0,0,0.04)" : conflit ? "rgba(200,40,40,0.07)" : s.publiee ? "rgb(239,244,239)" : "white";
//   const barre = s.annulee ? "rgba(0,0,0,0.2)" : conflit ? ROUGE : s.publiee ? VERT : OR;
//   return (
//     <button onClick={() => ouvrir(s.id)} style={{
//       ...style, background: fond, borderLeft: `3px solid ${barre}`,
//       ...(s.publiee || s.annulee || conflit ? {} : { border: `1px dashed ${OR}`, borderLeft: `3px solid ${OR}` }),
//     }} className="flex w-full flex-col justify-start overflow-hidden rounded-[10px] px-2.5 py-1.5 text-left transition hover:shadow-md">
//       <span className={`flex items-center gap-1 text-xs font-semibold ${s.annulee ? "text-black/35 line-through" : "text-black"}`}>
//         {conflit && <AlertTriangle size={12} className="shrink-0" style={{ color: ROUGE }} />}
//         <span className="truncate">{s.titre}</span>
//       </span>
//       <span className="truncate text-[11px] text-black/50">
//         {s.heure_debut}–{s.heure_fin}{compacte ? ` · ${salles.find((x) => x.id === s.salle_id)?.nom ?? "sans salle"}` : ""} · {n} él.
//       </span>
//       {!compacte && s.groupes.length > 0 && <span className="truncate text-[10px] text-black/35">{s.groupes.map(libelleGroupeRef).join(", ")}</span>}
//       {s.annulee && <span className="text-[10px] font-semibold text-black/45">Annulée</span>}
//     </button>
//   );
// }

// // ── Vue Jour : une colonne par salle ────────────────────────────────────────

// function VueJour({ date, aujourdhui, seances, salles, intervenants, eleves, pbs, ouvrir }: {
//   date: string; aujourdhui: string; seances: Seance[]; salles: Salle[]; intervenants: Intervenant[]; eleves: EleveRef[];
//   pbs: Record<string, string[]>; ouvrir: (id: string) => void;
// }) {
//   const sansSalle = seances.filter((s) => !s.salle_id || !salles.some((x) => x.id === s.salle_id));
//   const colonnes = [
//     ...salles.filter((s) => s.actif || seances.some((x) => x.salle_id === s.id)).map((s) => ({ id: s.id, nom: s.nom, sous: s.capacite ? `${s.capacite} places` : "", liste: seances.filter((x) => x.salle_id === s.id) })),
//     ...(sansSalle.length ? [{ id: "_", nom: "Salle à définir", sous: "", liste: sansSalle }] : []),
//   ];
//   const debut = Math.min(14 * 60, ...seances.map((s) => Math.floor(enMin(s.heure_debut) / 60) * 60));
//   const fin = Math.max(21 * 60, ...seances.map((s) => Math.ceil(enMin(s.heure_fin) / 60) * 60));
//   const heures = Array.from({ length: (fin - debut) / 60 + 1 }, (_, i) => debut + i * 60);
//   const hauteur = (fin - debut) * PX_MIN;
//   const maintenant = (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); })();
//   const trait = "1px solid rgba(0,0,0,0.05)";

//   if (seances.length === 0) {
//     return <div className="rounded-[20px] bg-white px-6 py-14 text-center text-sm text-black/40" style={BORDURE}>Aucune séance ce jour-là.</div>;
//   }

//   return (
//     <div className="overflow-x-auto rounded-[20px] bg-white" style={BORDURE}>
//       <div className="flex min-w-max pb-4">
//         <div className="w-14 shrink-0" style={{ borderRight: trait }}>
//           <div className="h-14" style={{ borderBottom: trait }} />
//           <div className="relative" style={{ height: hauteur }}>
//             {heures.map((h) => (
//               <div key={h} className="absolute right-2 -translate-y-1/2 text-[10px] font-medium text-black/35" style={{ top: (h - debut) * PX_MIN }}>{h / 60}h</div>
//             ))}
//           </div>
//         </div>
//         {colonnes.map((c) => (
//           <div key={c.id} className="w-[200px] shrink-0" style={{ borderRight: trait }}>
//             <div className="flex h-14 flex-col justify-center px-3" style={{ borderBottom: trait }}>
//               <p className="truncate text-xs font-semibold text-black">{c.nom}</p>
//               <p className="text-[10px] text-black/35">{c.sous}</p>
//             </div>
//             <div className="relative" style={{ height: hauteur }}>
//               {heures.map((h) => <div key={h} className="absolute inset-x-0" style={{ top: (h - debut) * PX_MIN, borderTop: "1px solid rgba(0,0,0,0.04)" }} />)}
//               {date === aujourdhui && maintenant > debut && maintenant < fin && (
//                 <div className="absolute inset-x-0 z-10" style={{ top: (maintenant - debut) * PX_MIN, borderTop: `2px solid ${ROUGE}` }} />
//               )}
//               {colonnesInternes(c.liste).map(({ s, rang, nb }) => (
//                 <div key={s.id} className="absolute p-0.5" style={{
//                   top: (enMin(s.heure_debut) - debut) * PX_MIN, height: (enMin(s.heure_fin) - enMin(s.heure_debut)) * PX_MIN,
//                   left: `${(rang / nb) * 100}%`, width: `${100 / nb}%`,
//                 }}>
//                   <CarteSeance s={s} eleves={eleves} salles={salles} pbs={pbs} ouvrir={ouvrir} style={{ height: "100%" }} />
//                 </div>
//               ))}
//             </div>
//           </div>
//         ))}
//       </div>
//       {intervenants.length === 0 && <p className="px-5 py-3 text-xs text-black/40" style={{ borderTop: trait }}>Astuce : ajoute les intervenant·es dans Programme pour voir les conflits d'horaire des profs.</p>}
//     </div>
//   );
// }

// /** Dans une même colonne, les séances qui se chevauchent sont mises côte à côte */
// function colonnesInternes(liste: Seance[]) {
//   const tri = [...liste].sort((a, b) => enMin(a.heure_debut) - enMin(b.heure_debut));
//   const res: { s: Seance; rang: number; nb: number }[] = [];
//   let paquet: { s: Seance; rang: number }[] = [];
//   let finPaquet = -1;
//   const fermer = () => { const nb = Math.max(1, ...paquet.map((p) => p.rang + 1)); paquet.forEach((p) => res.push({ ...p, nb })); paquet = []; };
//   for (const s of tri) {
//     if (enMin(s.heure_debut) >= finPaquet) { fermer(); finPaquet = -1; }
//     const libres = [...Array(paquet.length + 1).keys()].filter((r) => !paquet.some((p) => p.rang === r && enMin(p.s.heure_fin) > enMin(s.heure_debut)));
//     paquet.push({ s, rang: libres[0] });
//     finPaquet = Math.max(finPaquet, enMin(s.heure_fin));
//   }
//   fermer();
//   return res;
// }

// // ── Vue Semaine ─────────────────────────────────────────────────────────────

// function VueSemaine({ lundi, aujourdhui, seances, salles, eleves, pbs, ouvrir, allerJour }: {
//   lundi: string; aujourdhui: string; seances: Seance[]; salles: Salle[]; eleves: EleveRef[];
//   pbs: Record<string, string[]>; ouvrir: (id: string) => void; allerJour: (d: string) => void;
// }) {
//   const jours = JOURS_LABELS.map((label, i) => ({ label, date: plus(lundi, i) }));
//   return (
//     <div className="grid grid-cols-7 gap-3">
//       {jours.map((j) => {
//         const liste = seances.filter((s) => s.date === j.date).sort((a, b) => a.heure_debut.localeCompare(b.heure_debut));
//         const auj = j.date === aujourdhui;
//         return (
//           <div key={j.date} className="min-h-[220px] overflow-hidden rounded-[20px] bg-white" style={auj ? { border: `1.5px solid ${VERT}` } : BORDURE}>
//             <button onClick={() => allerJour(j.date)} className="w-full px-3 py-3 text-left transition hover:bg-black/[0.02]" style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
//               <p className="text-xs font-semibold" style={{ color: auj ? VERT : "black" }}>{j.label}</p>
//               <p className="text-[11px] text-black/40">{dateCourte(j.date)}</p>
//             </button>
//             <div className="space-y-1.5 p-2">
//               {liste.map((s) => <CarteSeance key={s.id} s={s} eleves={eleves} salles={salles} pbs={pbs} ouvrir={ouvrir} compacte />)}
//             </div>
//           </div>
//         );
//       })}
//     </div>
//   );
// }

// // ── Panneau latéral ─────────────────────────────────────────────────────────

// export function Panneau({ surtitre, titre, sous, fermer, onglets, children }: {
//   surtitre: string; titre: string; sous: string; fermer: () => void; onglets?: React.ReactNode; children: React.ReactNode;
// }) {
//   // Rendu directement dans <body> : rien dans la page ne peut le décaler ou le rendre transparent.
//   const [monte, setMonte] = useState(false);
//   useEffect(() => {
//     setMonte(true);
//     const ech = (e: KeyboardEvent) => e.key === "Escape" && fermer();
//     window.addEventListener("keydown", ech);
//     return () => window.removeEventListener("keydown", ech);
//   }, [fermer]);
//   if (!monte) return null;
//   return createPortal(
//     <>
//       <div onClick={fermer} style={{ position: "fixed", left: 72, right: 0, top: 88, bottom: 0, zIndex: 900, background: "rgba(0,0,0,0.25)" }} />
//       <aside className="flex flex-col shadow-2xl"
//         style={{ position: "fixed", right: 0, top: 88, bottom: 0, zIndex: 901, width: "min(560px, 100vw - 72px)", background: FOND }}>
//         <div className="px-7 pb-4 pt-6" style={{ background: "white", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
//           <div className="flex items-start justify-between gap-4">
//             <div className="min-w-0">
//               <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>{surtitre}</p>
//               <h2 className="mt-1 truncate text-2xl font-semibold tracking-tight text-black">{titre}</h2>
//               <p className="mt-1 text-sm text-black/55 first-letter:uppercase">{sous}</p>
//             </div>
//             <button onClick={fermer} title="Fermer" className="rounded-full p-2 text-black/35 transition hover:bg-black/5 hover:text-black"><X size={18} /></button>
//           </div>
//           {onglets && <div className="mt-4">{onglets}</div>}
//         </div>
//         <div className="flex-1 overflow-y-auto px-7 pt-5">{children}</div>
//       </aside>
//     </>,
//     document.body,
//   );
// }

// /** Barre de boutons collée en bas du panneau */
// export function Pied({ children }: { children: React.ReactNode }) {
//   return (
//     <div className="sticky bottom-0 -mx-7 mt-6 flex flex-wrap items-center gap-2 px-7 py-4" style={{ background: "white", borderTop: "1px solid rgba(0,0,0,0.06)" }}>
//       {children}
//     </div>
//   );
// }

// function Onglets({ valeur, onChange }: { valeur: "presences" | "modifier"; onChange: (o: "presences" | "modifier") => void }) {
//   return (
//     <div className="inline-flex rounded-full bg-black/[0.04] p-1">
//       {(["presences", "modifier"] as const).map((o) => (
//         <button key={o} onClick={() => onChange(o)} className="rounded-full px-4 py-1.5 text-xs font-semibold transition"
//           style={valeur === o ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
//           {o === "presences" ? "Présences" : "Modifier"}
//         </button>
//       ))}
//     </div>
//   );
// }

// function Alerte({ ok, children }: { ok: boolean; children: React.ReactNode }) {
//   return (
//     <div className="mb-4 rounded-[16px] px-4 py-3 text-xs" style={ok
//       ? { background: "rgb(239,244,239)", color: VERT }
//       : { background: "rgba(200,40,40,0.06)", border: "1px solid rgba(200,40,40,0.2)", color: "rgb(160,30,30)" }}>
//       {children}
//     </div>
//   );
// }

// // ── Présences ───────────────────────────────────────────────────────────────

// const LIB_PRESENCE: Record<StatutPresence, { court: string; long: string; couleur: string }> = {
//   present: { court: "P", long: "Présent·e", couleur: "rgb(22,92,71)" },
//   absent: { court: "A", long: "Absent·e", couleur: "rgb(200,40,40)" },
//   excuse: { court: "E", long: "Excusé·e", couleur: "rgb(185,151,83)" },
// };

// function Presences({ seance, eleves, presences, setPresences, intervenants, salles, aujourdhui }: {
//   seance: Seance; eleves: EleveRef[]; presences: Presence[]; setPresences: (p: Presence[] | ((p: Presence[]) => Presence[])) => void;
//   intervenants: Intervenant[]; salles: Salle[]; aujourdhui: string;
// }) {
//   const [erreur, setErreur] = useState<string | null>(null);
//   const liste = participantsDe(seance, eleves);
//   const statutDe = (id: string) => presences.find((p) => p.seance_id === seance.id && p.candidature_id === id)?.statut ?? null;

//   const noter = async (candidature_id: string, statut: StatutPresence | null) => {
//     const avant = presences;
//     setPresences((ps) => [...ps.filter((p) => !(p.seance_id === seance.id && p.candidature_id === candidature_id)),
//       ...(statut ? [{ seance_id: seance.id, candidature_id, statut }] : [])]);
//     try { await appeler("/api/direction/seances", { action: "presence", seance_id: seance.id, candidature_id, statut }); setErreur(null); }
//     catch (e) { setPresences(avant); setErreur(e instanceof Error ? e.message : "Erreur"); }
//   };
//   const tousPresents = async () => { for (const e of liste) if (!statutDe(e.id)) await noter(e.id, "present"); };

//   const comptes = { present: 0, absent: 0, excuse: 0 } as Record<StatutPresence, number>;
//   liste.forEach((e) => { const s = statutDe(e.id); if (s) comptes[s]++; });
//   const nomSalle = salles.find((s) => s.id === seance.salle_id)?.nom ?? "À définir";
//   const profs = seance.intervenant_ids.map((id) => intervenants.find((i) => i.id === id)).filter(Boolean).map((i) => nomIntervenant(i!)).join(", ") || "À définir";

//   return (
//     <div className="space-y-4 pb-6">
//       <div className="grid grid-cols-2 gap-3">
//         <div className="rounded-[16px] bg-white px-4 py-3" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//           <p className="text-xs text-black/45">Salle</p>
//           <p className="mt-0.5 text-sm font-semibold text-black">{nomSalle}</p>
//         </div>
//         <div className="rounded-[16px] bg-white px-4 py-3" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//           <p className="text-xs text-black/45">Avec</p>
//           <p className="mt-0.5 text-sm font-semibold text-black">{profs}</p>
//         </div>
//       </div>
//       {seance.note && <Alerte ok>{seance.note}</Alerte>}
//       {!seance.publiee && <p className="text-xs" style={{ color: OR }}>Pas encore publiée : invisible pour les élèves et les profs.</p>}
//       {seance.annulee && <Alerte ok={false}>Séance annulée : pas de présences à noter.</Alerte>}
//       {erreur && <Alerte ok={false}>{erreur}</Alerte>}

//       <Carte titre={`${liste.length} élève${liste.length > 1 ? "s" : ""} attendu${liste.length > 1 ? "s" : ""}`}
//         sous={`${comptes.present} présent·e·s · ${comptes.absent} absent·e·s · ${comptes.excuse} excusé·e·s`}>
//         {!seance.annulee && seance.date <= aujourdhui && liste.some((e) => !statutDe(e.id)) && (
//           <button onClick={tousPresents} className={`${boutonSecondaire} mb-3 !px-4 !py-1.5 !text-xs`}>Marquer les autres présent·es</button>
//         )}
//         <div className="-mx-5 divide-y divide-black/[0.05]">
//           {liste.map((e) => {
//             const st = statutDe(e.id);
//             return (
//               <div key={e.id} className="flex items-center justify-between px-5 py-2.5">
//                 <div>
//                   <p className="text-sm font-medium text-black">{e.prenom} {e.nom}</p>
//                   <p className="text-xs text-black/40">{e.parcours === "full-artist" ? "FA" : "CM"}{e.jour ? ` · ${e.jour}` : ""}{seance.eleves.includes(e.id) ? " · ajouté·e à la main" : ""}</p>
//                 </div>
//                 <div className="flex gap-1">
//                   {(Object.keys(LIB_PRESENCE) as StatutPresence[]).map((k) => (
//                     <button key={k} title={LIB_PRESENCE[k].long} disabled={seance.annulee}
//                       onClick={() => noter(e.id, st === k ? null : k)}
//                       className="h-8 w-8 rounded-full border text-xs font-bold transition disabled:opacity-30"
//                       style={st === k ? { background: LIB_PRESENCE[k].couleur, borderColor: LIB_PRESENCE[k].couleur, color: "white" } : { borderColor: "rgba(0,0,0,0.1)", color: "rgba(0,0,0,0.35)" }}>
//                       {LIB_PRESENCE[k].court}
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             );
//           })}
//           {liste.length === 0 && <p className="px-5 py-4 text-center text-xs text-black/40">Aucun élève attendu : ajoute des groupes ou des élèves dans « Modifier ».</p>}
//         </div>
//       </Carte>
//     </div>
//   );
// }

// // ── Modifier une séance ─────────────────────────────────────────────────────

// function Modifier({ seance, salles, intervenants, eleves, onFait }: {
//   seance: Seance; salles: Salle[]; intervenants: Intervenant[]; eleves: EleveRef[]; onFait: (t: string) => void;
// }) {
//   const [valeur, setValeur] = useState<ContenuSeance>({
//     titre: seance.titre, heure_debut: seance.heure_debut, heure_fin: seance.heure_fin, salle_id: seance.salle_id,
//     intervenant_ids: seance.intervenant_ids, groupes: seance.groupes, eleves: seance.eleves, exclus: seance.exclus,
//   });
//   const [date, setDate] = useState(seance.date);
//   const [note, setNote] = useState(seance.note ?? "");
//   const [portee, setPortee] = useState<"seule" | "suivantes">("seule");
//   const [enCours, setEnCours] = useState(false);
//   const [erreur, setErreur] = useState<string | null>(null);

//   const envoyer = async (body: object, txt: (d: any) => string) => {
//     setEnCours(true); setErreur(null);
//     try { const d = await appeler("/api/direction/seances", body); onFait(txt(d)); }
//     catch (e) { setErreur(e instanceof Error ? e.message : "Erreur"); }
//     finally { setEnCours(false); }
//   };

//   const enregistrer = () => envoyer({
//     action: "modifier", id: seance.id, portee,
//     champs: { ...versApi(valeur), note, ...(portee === "seule" && date !== seance.date ? { date } : {}) },
//   }, (d) => portee === "suivantes" ? `${d.seances} séance(s) mises à jour` : "Séance mise à jour");

//   return (
//     <div className="space-y-4">
//       {erreur && <Alerte ok={false}>{erreur}</Alerte>}

//       {seance.cours_id && (
//         <div className="grid grid-cols-2 gap-2">
//           {([["seule", "Cette séance seulement", "Les autres dates ne changent pas"], ["suivantes", "Et toutes les suivantes", "Jusqu'à la fin du cours"]] as const).map(([v, t, st]) => (
//             <button key={v} type="button" onClick={() => setPortee(v)} className="rounded-[16px] bg-white px-4 py-3 text-left transition"
//               style={{ border: `1.5px solid ${portee === v ? VERT : "rgba(0,0,0,0.06)"}` }}>
//               <p className="text-sm font-semibold" style={{ color: portee === v ? VERT : "black" }}>{t}</p>
//               <p className="text-xs text-black/45">{st}</p>
//             </button>
//           ))}
//         </div>
//       )}

//       <EditeurSeance valeur={valeur} onChange={setValeur} salles={salles} intervenants={intervenants} eleves={eleves}
//         avant={portee === "seule" ? (
//           <div>
//             <label className={etiquette}>Date</label>
//             <input type="date" className={champ} value={date} onChange={(e) => setDate(e.target.value)} />
//           </div>
//         ) : null} />

//       <Carte titre="Note" sous={portee === "suivantes" ? "La note ne concerne que cette séance-ci." : "Visible sur la séance."}>
//         <textarea className={champ} rows={2} value={note} placeholder="ex. Apporter sa partition, répétition générale…" onChange={(e) => setNote(e.target.value)} />
//       </Carte>

//       <Pied>
//         <button onClick={enregistrer} disabled={enCours} className={boutonPrincipal} style={{ background: VERT }}>
//           {enCours ? "Enregistrement…" : "Enregistrer"}
//         </button>
//         <button disabled={enCours} className={boutonSecondaire}
//           onClick={() => envoyer({ action: "modifier", id: seance.id, portee: "seule", champs: { annulee: !seance.annulee } },
//             () => seance.annulee ? "Séance rétablie" : "Séance annulée")}>
//           {seance.annulee ? "Rétablir la séance" : "Annuler cette séance"}
//         </button>
//         {!seance.cours_id && (
//           <button disabled={enCours} className="ml-auto rounded-full px-4 py-2.5 text-sm font-semibold transition hover:bg-red-50" style={{ color: "rgb(200,40,40)" }}
//             onClick={() => confirm("Supprimer cette séance ponctuelle ?") && envoyer({ action: "supprimer", id: seance.id }, () => "Séance supprimée")}>
//             Supprimer
//           </button>
//         )}
//       </Pied>
//     </div>
//   );
// }

// // ── Séance ponctuelle ───────────────────────────────────────────────────────

// export function Creer({ date, salles, intervenants, eleves, onFait }: {
//   date: string; salles: Salle[]; intervenants: Intervenant[]; eleves: EleveRef[]; onFait: (t: string) => void;
// }) {
//   const [valeur, setValeur] = useState<ContenuSeance>({ ...contenuVide(), heure_debut: "10:00", heure_fin: "13:00" });
//   const [jour, setJour] = useState(date);
//   const [note, setNote] = useState("");
//   const [publiee, setPubliee] = useState(false);
//   const [enCours, setEnCours] = useState(false);
//   const [erreur, setErreur] = useState<string | null>(null);

//   const creer = async () => {
//     setEnCours(true); setErreur(null);
//     try { await appeler("/api/direction/seances", { action: "ajouter", seance: { ...versApi(valeur), date: jour, note, publiee } }); onFait("Séance ajoutée"); }
//     catch (e) { setErreur(e instanceof Error ? e.message : "Erreur"); }
//     finally { setEnCours(false); }
//   };

//   return (
//     <div className="space-y-4">
//       {erreur && <Alerte ok={false}>{erreur}</Alerte>}
//       <EditeurSeance valeur={valeur} onChange={setValeur} salles={salles} intervenants={intervenants} eleves={eleves}
//         avant={
//           <div>
//             <label className={etiquette}>Date</label>
//             <input type="date" className={champ} value={jour} onChange={(e) => setJour(e.target.value)} />
//           </div>
//         } />

//       <Carte titre="Note" sous="Facultatif : ce qu'il faut savoir ou apporter.">
//         <textarea className={champ} rows={2} value={note} placeholder="ex. Répétition générale, apporter sa tenue de scène…" onChange={(e) => setNote(e.target.value)} />
//       </Carte>

//       <button type="button" onClick={() => setPubliee(!publiee)} className="flex w-full items-center justify-between rounded-[20px] bg-white px-5 py-4 text-left"
//         style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//         <span>
//           <span className="block text-sm font-semibold text-black">Publier tout de suite</span>
//           <span className="block text-xs text-black/45">Sinon, elle partira avec la prochaine publication du planning.</span>
//         </span>
//         <span className="relative h-6 w-11 shrink-0 rounded-full transition" style={{ background: publiee ? VERT : "rgba(0,0,0,0.15)" }}>
//           <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: publiee ? 22 : 2 }} />
//         </span>
//       </button>

//       <Pied>
//         <button onClick={creer} disabled={enCours || !valeur.titre.trim()} className={boutonPrincipal} style={{ background: VERT }}>
//           {enCours ? "Ajout…" : "Ajouter la séance"}
//         </button>
//       </Pied>
//     </div>
//   );
// }

"use client";
// app/plateforme/direction/planning/PlanningDirectionClient.tsx
// Direction → Planning (03/12/2026).
// Vue Jour (une colonne par salle) ou Semaine. Bordure pointillée = pas encore
// publiée (invisible pour les élèves et les profs). Rouge = conflit de salle,
// d'intervenant ou d'élève. Un clic ouvre le panneau Présences / Modifier.

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Eye, Plus, Settings2, X, XCircle } from "lucide-react";
import {
  conflits, enMin, JOURS_LABELS, libelleGroupeId, nomIntervenant, participantsDe, type CatalogueClient,
  type EleveRef, type Intervenant, type Salle, type Seance,
} from "@/lib/seances";
import EditeurSeance, {
  appeler, boutonPrincipal, boutonSecondaire, Carte, CatalogueContexte, champ, useCatalogue, contenuVide, etiquette, OR, versApi, VERT, type ContenuSeance,
} from "./EditeurSeance";

type StatutPresence = "present" | "absent" | "excuse";
type Presence = { seance_id: string; candidature_id: string; statut: StatutPresence };

const plus = (date: string, n: number) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dateLongue = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dateCourte = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" });
const PX_MIN = 1.1;
const FOND = "rgb(246,248,246)";
const ROUGE = "rgb(200,40,40)";
const BORDURE = { border: "1px solid rgba(0,0,0,0.06)" };

export default function PlanningDirectionClient(props: {
  date: string;
  vue: "jour" | "semaine";
  lundi: string;
  aujourdhui: string;
  seances: Seance[];
  presences: Presence[];
  salles: Salle[];
  intervenants: Intervenant[];
  eleves: EleveRef[];
  nonPubliees: number;
  publierJusquau: string;
  periodeLibelle: string | null;
  catalogue: CatalogueClient;
}) {
  const { date, vue, lundi, aujourdhui, seances, salles, intervenants, eleves } = props;
  const router = useRouter();
  const [ouverte, setOuverte] = useState<{ id: string; onglet: "presences" | "modifier" } | null>(null);
  const [creation, setCreation] = useState(false);
  const [presences, setPresences] = useState<Presence[]>(props.presences);
  const [message, setMessageBrut] = useState<{ ok: boolean; txt: string } | null>(null);
  const setMessage = (m: { ok: boolean; txt: string } | null) => { setMessageBrut(m); if (m) setTimeout(() => setMessageBrut(null), 3500); };

  const aller = (d: string, v = vue) => router.push(`/plateforme/direction/planning?date=${d}&vue=${v}`);
  const pas = vue === "jour" ? 1 : 7;
  const pbs = useMemo(() => conflits(seances, eleves, salles, intervenants), [seances, eleves, salles, intervenants]);
  const seanceOuverte = seances.find((s) => s.id === ouverte?.id) ?? null;

  const titrePeriode = vue === "jour"
    ? dateLongue(date).replace(/^./, (c) => c.toUpperCase())
    : `Semaine du ${dateCourte(lundi)} au ${dateCourte(plus(lundi, 6))}`;

  return (
    <CatalogueContexte.Provider value={props.catalogue}>
    <div className="min-h-screen px-10 pb-16 lg:px-14" style={{ background: FOND, paddingTop: "calc(88px + 24px)" }}>
      {message && (
        <div className="fixed right-6 z-[70] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
          style={{ top: 100, background: message.ok ? VERT : ROUGE }}>
          {message.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {message.txt}
        </div>
      )}

      {/* En-tête, comme les autres pages */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Planning</h1>
          <p className="mt-2 text-sm leading-6 text-black/55">{titrePeriode}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => { setCreation(true); setOuverte(null); }} className={boutonPrincipal} style={{ background: VERT }}>
            <Plus size={15} /> Séance ponctuelle
          </button>
          <Link href="/plateforme/direction/programme" className={boutonSecondaire}>
            <Settings2 size={15} /> Programme
          </Link>
        </div>
      </div>

      {/* Navigation dans le temps */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-full bg-white p-1" style={BORDURE}>
          <button className="rounded-full p-1.5 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={() => aller(plus(date, -pas))} title="Précédent"><ChevronLeft size={16} /></button>
          <button className="rounded-full px-3 py-1 text-xs font-semibold text-black/70 transition hover:bg-black/5" onClick={() => aller(aujourdhui)}>Aujourd'hui</button>
          <button className="rounded-full p-1.5 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={() => aller(plus(date, pas))} title="Suivant"><ChevronRight size={16} /></button>
        </div>
        <input type="date" className="rounded-full bg-white px-4 py-2 text-xs text-black/70 focus:outline-none" style={BORDURE}
          value={date} onChange={(e) => e.target.value && aller(e.target.value)} />
        <div className="inline-flex rounded-full p-1" style={{ background: "rgba(0,0,0,0.04)" }}>
          {(["jour", "semaine"] as const).map((v) => (
            <button key={v} onClick={() => aller(date, v)} className="rounded-full px-4 py-1.5 text-xs font-semibold transition"
              style={vue === v ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
              {v === "jour" ? "Jour" : "Semaine"}
            </button>
          ))}
        </div>
        <Legende />
      </div>

      <Publication nonPubliees={props.nonPubliees} jusquau={props.publierJusquau} libelle={props.periodeLibelle}
        onFait={(txt) => { setMessage({ ok: true, txt }); router.refresh(); }} onErreur={(txt) => setMessage({ ok: false, txt })} />

      <div className="mt-4">
        {vue === "jour"
          ? <VueJour date={date} aujourdhui={aujourdhui} seances={seances.filter((s) => s.date === date)} salles={salles}
              intervenants={intervenants} eleves={eleves} pbs={pbs} ouvrir={(id) => { setOuverte({ id, onglet: "presences" }); setCreation(false); }} />
          : <VueSemaine lundi={lundi} aujourdhui={aujourdhui} seances={seances} salles={salles} eleves={eleves} pbs={pbs}
              ouvrir={(id) => { setOuverte({ id, onglet: "presences" }); setCreation(false); }} allerJour={(d) => aller(d, "jour")} />}
      </div>

      {seanceOuverte && ouverte && (
        <Panneau surtitre={seanceOuverte.cours_id ? "Séance du programme" : "Séance ponctuelle"} titre={seanceOuverte.titre}
          sous={`${dateLongue(seanceOuverte.date)} · ${seanceOuverte.heure_debut}–${seanceOuverte.heure_fin}`} fermer={() => setOuverte(null)}
          onglets={<Onglets valeur={ouverte.onglet} onChange={(o) => setOuverte({ ...ouverte, onglet: o })} />}>
          {pbs[seanceOuverte.id] && (
            <div className="mb-4 rounded-[16px] px-4 py-3 text-xs leading-5" style={{ background: "rgba(200,40,40,0.06)", border: "1px solid rgba(200,40,40,0.2)", color: "rgb(160,30,30)" }}>
              <p className="mb-0.5 flex items-center gap-1.5 font-semibold"><AlertTriangle size={13} /> Conflit</p>
              {pbs[seanceOuverte.id].map((p) => <p key={p}>{p}</p>)}
            </div>
          )}
          {ouverte.onglet === "presences"
            ? <Presences seance={seanceOuverte} eleves={eleves} presences={presences} setPresences={setPresences}
                intervenants={intervenants} salles={salles} aujourdhui={aujourdhui} />
            : <Modifier key={seanceOuverte.id} seance={seanceOuverte} salles={salles} intervenants={intervenants} eleves={eleves}
                onFait={(txt) => { setMessage({ ok: true, txt }); setOuverte(null); router.refresh(); }} />}
        </Panneau>
      )}

      {creation && (
        <Panneau surtitre="Nouvelle séance" titre="Séance ponctuelle" sous="En dehors du programme : répétition, coaching, session de travail du samedi…" fermer={() => setCreation(false)}>
          <Creer date={date} salles={salles} intervenants={intervenants} eleves={eleves}
            onFait={(txt) => { setMessage({ ok: true, txt }); setCreation(false); router.refresh(); }} />
        </Panneau>
      )}
    </div>
    </CatalogueContexte.Provider>
  );
}

// ── Publication ─────────────────────────────────────────────────────────────

function Publication({ nonPubliees, jusquau, libelle, onFait, onErreur }: {
  nonPubliees: number; jusquau: string; libelle: string | null; onFait: (t: string) => void; onErreur: (t: string) => void;
}) {
  const [date, setDate] = useState(jusquau);
  const [enCours, setEnCours] = useState(false);
  if (nonPubliees === 0) return null;
  const publier = async () => {
    if (!confirm(`Publier toutes les séances jusqu'au ${dateCourte(date)} ? Elles deviendront visibles pour les élèves et les profs concernés.`)) return;
    setEnCours(true);
    try { const d = await appeler("/api/direction/seances", { action: "publier", jusquau: date }); onFait(`${d.publiees} séance(s) publiée(s)`); }
    catch (e) { onErreur(e instanceof Error ? e.message : "Erreur"); }
    finally { setEnCours(false); }
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[20px] px-5 py-3.5" style={{ background: "rgba(185,151,83,0.08)", border: "1px solid rgba(185,151,83,0.25)" }}>
      <Eye size={17} style={{ color: OR }} />
      <p className="text-sm text-black/70">
        <span className="font-semibold text-black">{nonPubliees} séance{nonPubliees > 1 ? "s" : ""}</span> pas encore publiée{nonPubliees > 1 ? "s" : ""} : les élèves et les profs ne les voient pas.
      </p>
      <span className="ml-auto flex flex-wrap items-center gap-2 text-sm text-black/60">
        Publier jusqu'au
        <input type="date" className="rounded-full bg-white px-3 py-1.5 text-xs focus:outline-none" style={BORDURE} value={date} onChange={(e) => setDate(e.target.value)} />
        {libelle && date === jusquau && <span className="text-xs text-black/40">({libelle})</span>}
        <button onClick={publier} disabled={enCours || !date} className={`${boutonPrincipal} !px-4 !py-1.5 !text-xs`} style={{ background: VERT }}>
          {enCours ? "…" : "Publier"}
        </button>
      </span>
    </div>
  );
}

function Legende() {
  const pastille = (style: React.CSSProperties) => <span className="inline-block h-3 w-4 rounded-[4px]" style={style} />;
  return (
    <div className="ml-auto flex flex-wrap gap-4 text-xs text-black/45">
      <span className="flex items-center gap-1.5">{pastille({ background: "rgb(239,244,239)", borderLeft: `3px solid ${VERT}` })} Publiée</span>
      <span className="flex items-center gap-1.5">{pastille({ background: "white", border: `1px dashed ${OR}` })} Pas encore publiée</span>
      <span className="flex items-center gap-1.5">{pastille({ background: "rgba(200,40,40,0.08)", borderLeft: `3px solid ${ROUGE}` })} Conflit</span>
      <span className="flex items-center gap-1.5">{pastille({ background: "rgba(0,0,0,0.05)" })} Annulée</span>
    </div>
  );
}

// ── Tuile d'une séance ──────────────────────────────────────────────────────

function CarteSeance({ s, eleves, salles, pbs, ouvrir, compacte, style }: {
  s: Seance; eleves: EleveRef[]; salles: Salle[]; pbs: Record<string, string[]>; ouvrir: (id: string) => void; compacte?: boolean; style?: React.CSSProperties;
}) {
  const catalogue = useCatalogue();
  const n = participantsDe(s, eleves).length;
  const conflit = !!pbs[s.id];
  const fond = s.annulee ? "rgba(0,0,0,0.04)" : conflit ? "rgba(200,40,40,0.07)" : s.publiee ? "rgb(239,244,239)" : "white";
  const barre = s.annulee ? "rgba(0,0,0,0.2)" : conflit ? ROUGE : s.publiee ? VERT : OR;
  return (
    <button onClick={() => ouvrir(s.id)} style={{
      ...style, background: fond, borderLeft: `3px solid ${barre}`,
      ...(s.publiee || s.annulee || conflit ? {} : { border: `1px dashed ${OR}`, borderLeft: `3px solid ${OR}` }),
    }} className="flex w-full flex-col justify-start overflow-hidden rounded-[10px] px-2.5 py-1.5 text-left transition hover:shadow-md">
      <span className={`flex items-center gap-1 text-xs font-semibold ${s.annulee ? "text-black/35 line-through" : "text-black"}`}>
        {conflit && <AlertTriangle size={12} className="shrink-0" style={{ color: ROUGE }} />}
        <span className="truncate">{s.titre}</span>
      </span>
      <span className="truncate text-[11px] text-black/50">
        {s.heure_debut}–{s.heure_fin}{compacte ? ` · ${salles.find((x) => x.id === s.salle_id)?.nom ?? "sans salle"}` : ""} · {n} él.
      </span>
      {!compacte && s.groupe_ids.length > 0 && <span className="truncate text-[10px] text-black/35">{s.groupe_ids.map((id) => libelleGroupeId(id, catalogue)).join(", ")}</span>}
      {s.annulee && <span className="text-[10px] font-semibold text-black/45">Annulée</span>}
    </button>
  );
}

// ── Vue Jour : une colonne par salle ────────────────────────────────────────

function VueJour({ date, aujourdhui, seances, salles, intervenants, eleves, pbs, ouvrir }: {
  date: string; aujourdhui: string; seances: Seance[]; salles: Salle[]; intervenants: Intervenant[]; eleves: EleveRef[];
  pbs: Record<string, string[]>; ouvrir: (id: string) => void;
}) {
  const sansSalle = seances.filter((s) => !s.salle_id || !salles.some((x) => x.id === s.salle_id));
  const colonnes = [
    ...salles.filter((s) => s.actif || seances.some((x) => x.salle_id === s.id)).map((s) => ({ id: s.id, nom: s.nom, sous: s.capacite ? `${s.capacite} places` : "", liste: seances.filter((x) => x.salle_id === s.id) })),
    ...(sansSalle.length ? [{ id: "_", nom: "Salle à définir", sous: "", liste: sansSalle }] : []),
  ];
  const debut = Math.min(14 * 60, ...seances.map((s) => Math.floor(enMin(s.heure_debut) / 60) * 60));
  const fin = Math.max(21 * 60, ...seances.map((s) => Math.ceil(enMin(s.heure_fin) / 60) * 60));
  const heures = Array.from({ length: (fin - debut) / 60 + 1 }, (_, i) => debut + i * 60);
  const hauteur = (fin - debut) * PX_MIN;
  const maintenant = (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); })();
  const trait = "1px solid rgba(0,0,0,0.05)";

  if (seances.length === 0) {
    return <div className="rounded-[20px] bg-white px-6 py-14 text-center text-sm text-black/40" style={BORDURE}>Aucune séance ce jour-là.</div>;
  }

  return (
    <div className="overflow-x-auto rounded-[20px] bg-white" style={BORDURE}>
      <div className="flex min-w-max pb-4">
        <div className="w-14 shrink-0" style={{ borderRight: trait }}>
          <div className="h-14" style={{ borderBottom: trait }} />
          <div className="relative" style={{ height: hauteur }}>
            {heures.map((h) => (
              <div key={h} className="absolute right-2 -translate-y-1/2 text-[10px] font-medium text-black/35" style={{ top: (h - debut) * PX_MIN }}>{h / 60}h</div>
            ))}
          </div>
        </div>
        {colonnes.map((c) => (
          <div key={c.id} className="w-[200px] shrink-0" style={{ borderRight: trait }}>
            <div className="flex h-14 flex-col justify-center px-3" style={{ borderBottom: trait }}>
              <p className="truncate text-xs font-semibold text-black">{c.nom}</p>
              <p className="text-[10px] text-black/35">{c.sous}</p>
            </div>
            <div className="relative" style={{ height: hauteur }}>
              {heures.map((h) => <div key={h} className="absolute inset-x-0" style={{ top: (h - debut) * PX_MIN, borderTop: "1px solid rgba(0,0,0,0.04)" }} />)}
              {date === aujourdhui && maintenant > debut && maintenant < fin && (
                <div className="absolute inset-x-0 z-10" style={{ top: (maintenant - debut) * PX_MIN, borderTop: `2px solid ${ROUGE}` }} />
              )}
              {colonnesInternes(c.liste).map(({ s, rang, nb }) => (
                <div key={s.id} className="absolute p-0.5" style={{
                  top: (enMin(s.heure_debut) - debut) * PX_MIN, height: (enMin(s.heure_fin) - enMin(s.heure_debut)) * PX_MIN,
                  left: `${(rang / nb) * 100}%`, width: `${100 / nb}%`,
                }}>
                  <CarteSeance s={s} eleves={eleves} salles={salles} pbs={pbs} ouvrir={ouvrir} style={{ height: "100%" }} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {intervenants.length === 0 && <p className="px-5 py-3 text-xs text-black/40" style={{ borderTop: trait }}>Astuce : ajoute les intervenant·es dans Programme pour voir les conflits d'horaire des profs.</p>}
    </div>
  );
}

/** Dans une même colonne, les séances qui se chevauchent sont mises côte à côte */
function colonnesInternes(liste: Seance[]) {
  const tri = [...liste].sort((a, b) => enMin(a.heure_debut) - enMin(b.heure_debut));
  const res: { s: Seance; rang: number; nb: number }[] = [];
  let paquet: { s: Seance; rang: number }[] = [];
  let finPaquet = -1;
  const fermer = () => { const nb = Math.max(1, ...paquet.map((p) => p.rang + 1)); paquet.forEach((p) => res.push({ ...p, nb })); paquet = []; };
  for (const s of tri) {
    if (enMin(s.heure_debut) >= finPaquet) { fermer(); finPaquet = -1; }
    const libres = [...Array(paquet.length + 1).keys()].filter((r) => !paquet.some((p) => p.rang === r && enMin(p.s.heure_fin) > enMin(s.heure_debut)));
    paquet.push({ s, rang: libres[0] });
    finPaquet = Math.max(finPaquet, enMin(s.heure_fin));
  }
  fermer();
  return res;
}

// ── Vue Semaine ─────────────────────────────────────────────────────────────

function VueSemaine({ lundi, aujourdhui, seances, salles, eleves, pbs, ouvrir, allerJour }: {
  lundi: string; aujourdhui: string; seances: Seance[]; salles: Salle[]; eleves: EleveRef[];
  pbs: Record<string, string[]>; ouvrir: (id: string) => void; allerJour: (d: string) => void;
}) {
  const jours = JOURS_LABELS.map((label, i) => ({ label, date: plus(lundi, i) }));
  return (
    <div className="grid grid-cols-7 gap-3">
      {jours.map((j) => {
        const liste = seances.filter((s) => s.date === j.date).sort((a, b) => a.heure_debut.localeCompare(b.heure_debut));
        const auj = j.date === aujourdhui;
        return (
          <div key={j.date} className="min-h-[220px] overflow-hidden rounded-[20px] bg-white" style={auj ? { border: `1.5px solid ${VERT}` } : BORDURE}>
            <button onClick={() => allerJour(j.date)} className="w-full px-3 py-3 text-left transition hover:bg-black/[0.02]" style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
              <p className="text-xs font-semibold" style={{ color: auj ? VERT : "black" }}>{j.label}</p>
              <p className="text-[11px] text-black/40">{dateCourte(j.date)}</p>
            </button>
            <div className="space-y-1.5 p-2">
              {liste.map((s) => <CarteSeance key={s.id} s={s} eleves={eleves} salles={salles} pbs={pbs} ouvrir={ouvrir} compacte />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Panneau latéral ─────────────────────────────────────────────────────────

export function Panneau({ surtitre, titre, sous, fermer, onglets, children }: {
  surtitre: string; titre: string; sous: string; fermer: () => void; onglets?: React.ReactNode; children: React.ReactNode;
}) {
  // Rendu directement dans <body> : rien dans la page ne peut le décaler ou le rendre transparent.
  const [monte, setMonte] = useState(false);
  useEffect(() => {
    setMonte(true);
    const ech = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", ech);
    return () => window.removeEventListener("keydown", ech);
  }, [fermer]);
  if (!monte) return null;
  return createPortal(
    <>
      <div onClick={fermer} style={{ position: "fixed", left: 72, right: 0, top: 88, bottom: 0, zIndex: 900, background: "rgba(0,0,0,0.25)" }} />
      <aside className="flex flex-col shadow-2xl"
        style={{ position: "fixed", right: 0, top: 88, bottom: 0, zIndex: 901, width: "min(560px, 100vw - 72px)", background: FOND }}>
        <div className="px-7 pb-4 pt-6" style={{ background: "white", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>{surtitre}</p>
              <h2 className="mt-1 truncate text-2xl font-semibold tracking-tight text-black">{titre}</h2>
              <p className="mt-1 text-sm text-black/55 first-letter:uppercase">{sous}</p>
            </div>
            <button onClick={fermer} title="Fermer" className="rounded-full p-2 text-black/35 transition hover:bg-black/5 hover:text-black"><X size={18} /></button>
          </div>
          {onglets && <div className="mt-4">{onglets}</div>}
        </div>
        <div className="flex-1 overflow-y-auto px-7 pt-5">{children}</div>
      </aside>
    </>,
    document.body,
  );
}

/** Barre de boutons collée en bas du panneau */
export function Pied({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-7 mt-6 flex flex-wrap items-center gap-2 px-7 py-4" style={{ background: "white", borderTop: "1px solid rgba(0,0,0,0.06)" }}>
      {children}
    </div>
  );
}

function Onglets({ valeur, onChange }: { valeur: "presences" | "modifier"; onChange: (o: "presences" | "modifier") => void }) {
  return (
    <div className="inline-flex rounded-full bg-black/[0.04] p-1">
      {(["presences", "modifier"] as const).map((o) => (
        <button key={o} onClick={() => onChange(o)} className="rounded-full px-4 py-1.5 text-xs font-semibold transition"
          style={valeur === o ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
          {o === "presences" ? "Présences" : "Modifier"}
        </button>
      ))}
    </div>
  );
}

function Alerte({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <div className="mb-4 rounded-[16px] px-4 py-3 text-xs" style={ok
      ? { background: "rgb(239,244,239)", color: VERT }
      : { background: "rgba(200,40,40,0.06)", border: "1px solid rgba(200,40,40,0.2)", color: "rgb(160,30,30)" }}>
      {children}
    </div>
  );
}

// ── Présences ───────────────────────────────────────────────────────────────

const LIB_PRESENCE: Record<StatutPresence, { court: string; long: string; couleur: string }> = {
  present: { court: "P", long: "Présent·e", couleur: "rgb(22,92,71)" },
  absent: { court: "A", long: "Absent·e", couleur: "rgb(200,40,40)" },
  excuse: { court: "E", long: "Excusé·e", couleur: "rgb(185,151,83)" },
};

function Presences({ seance, eleves, presences, setPresences, intervenants, salles, aujourdhui }: {
  seance: Seance; eleves: EleveRef[]; presences: Presence[]; setPresences: (p: Presence[] | ((p: Presence[]) => Presence[])) => void;
  intervenants: Intervenant[]; salles: Salle[]; aujourdhui: string;
}) {
  const catalogue = useCatalogue();
  const [erreur, setErreur] = useState<string | null>(null);
  const liste = participantsDe(seance, eleves);
  const statutDe = (id: string) => presences.find((p) => p.seance_id === seance.id && p.candidature_id === id)?.statut ?? null;

  const noter = async (candidature_id: string, statut: StatutPresence | null) => {
    const avant = presences;
    setPresences((ps) => [...ps.filter((p) => !(p.seance_id === seance.id && p.candidature_id === candidature_id)),
      ...(statut ? [{ seance_id: seance.id, candidature_id, statut }] : [])]);
    try { await appeler("/api/direction/seances", { action: "presence", seance_id: seance.id, candidature_id, statut }); setErreur(null); }
    catch (e) { setPresences(avant); setErreur(e instanceof Error ? e.message : "Erreur"); }
  };
  const tousPresents = async () => { for (const e of liste) if (!statutDe(e.id)) await noter(e.id, "present"); };

  const comptes = { present: 0, absent: 0, excuse: 0 } as Record<StatutPresence, number>;
  liste.forEach((e) => { const s = statutDe(e.id); if (s) comptes[s]++; });
  const nomSalle = salles.find((s) => s.id === seance.salle_id)?.nom ?? "À définir";
  const profs = seance.intervenant_ids.map((id) => intervenants.find((i) => i.id === id)).filter(Boolean).map((i) => nomIntervenant(i!)).join(", ") || "À définir";

  return (
    <div className="space-y-4 pb-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[16px] bg-white px-4 py-3" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
          <p className="text-xs text-black/45">Salle</p>
          <p className="mt-0.5 text-sm font-semibold text-black">{nomSalle}</p>
        </div>
        <div className="rounded-[16px] bg-white px-4 py-3" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
          <p className="text-xs text-black/45">Avec</p>
          <p className="mt-0.5 text-sm font-semibold text-black">{profs}</p>
        </div>
      </div>
      {seance.note && <Alerte ok>{seance.note}</Alerte>}
      {!seance.publiee && <p className="text-xs" style={{ color: OR }}>Pas encore publiée : invisible pour les élèves et les profs.</p>}
      {seance.annulee && <Alerte ok={false}>Séance annulée : pas de présences à noter.</Alerte>}
      {erreur && <Alerte ok={false}>{erreur}</Alerte>}

      <Carte titre={`${liste.length} élève${liste.length > 1 ? "s" : ""} attendu${liste.length > 1 ? "s" : ""}`}
        sous={`${comptes.present} présent·e·s · ${comptes.absent} absent·e·s · ${comptes.excuse} excusé·e·s`}>
        {!seance.annulee && seance.date <= aujourdhui && liste.some((e) => !statutDe(e.id)) && (
          <button onClick={tousPresents} className={`${boutonSecondaire} mb-3 !px-4 !py-1.5 !text-xs`}>Marquer les autres présent·es</button>
        )}
        <div className="-mx-5 divide-y divide-black/[0.05]">
          {liste.map((e) => {
            const st = statutDe(e.id);
            return (
              <div key={e.id} className="flex items-center justify-between px-5 py-2.5">
                <div>
                  <p className="text-sm font-medium text-black">{e.prenom} {e.nom}</p>
                  <p className="text-xs text-black/40">{e.groupe_id ? libelleGroupeId(e.groupe_id, catalogue) : e.parcours}{seance.eleves.includes(e.id) ? " · ajouté·e à la main" : ""}</p>
                </div>
                <div className="flex gap-1">
                  {(Object.keys(LIB_PRESENCE) as StatutPresence[]).map((k) => (
                    <button key={k} title={LIB_PRESENCE[k].long} disabled={seance.annulee}
                      onClick={() => noter(e.id, st === k ? null : k)}
                      className="h-8 w-8 rounded-full border text-xs font-bold transition disabled:opacity-30"
                      style={st === k ? { background: LIB_PRESENCE[k].couleur, borderColor: LIB_PRESENCE[k].couleur, color: "white" } : { borderColor: "rgba(0,0,0,0.1)", color: "rgba(0,0,0,0.35)" }}>
                      {LIB_PRESENCE[k].court}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          {liste.length === 0 && <p className="px-5 py-4 text-center text-xs text-black/40">Aucun élève attendu : ajoute des groupes ou des élèves dans « Modifier ».</p>}
        </div>
      </Carte>
    </div>
  );
}

// ── Modifier une séance ─────────────────────────────────────────────────────

function Modifier({ seance, salles, intervenants, eleves, onFait }: {
  seance: Seance; salles: Salle[]; intervenants: Intervenant[]; eleves: EleveRef[]; onFait: (t: string) => void;
}) {
  const [valeur, setValeur] = useState<ContenuSeance>({
    titre: seance.titre, heure_debut: seance.heure_debut, heure_fin: seance.heure_fin, salle_id: seance.salle_id,
    intervenant_ids: seance.intervenant_ids, groupe_ids: seance.groupe_ids, eleves: seance.eleves, exclus: seance.exclus,
  });
  const [date, setDate] = useState(seance.date);
  const [note, setNote] = useState(seance.note ?? "");
  const [portee, setPortee] = useState<"seule" | "suivantes">("seule");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const envoyer = async (body: object, txt: (d: any) => string) => {
    setEnCours(true); setErreur(null);
    try { const d = await appeler("/api/direction/seances", body); onFait(txt(d)); }
    catch (e) { setErreur(e instanceof Error ? e.message : "Erreur"); }
    finally { setEnCours(false); }
  };

  const enregistrer = () => envoyer({
    action: "modifier", id: seance.id, portee,
    champs: { ...versApi(valeur), note, ...(portee === "seule" && date !== seance.date ? { date } : {}) },
  }, (d) => portee === "suivantes" ? `${d.seances} séance(s) mises à jour` : "Séance mise à jour");

  return (
    <div className="space-y-4">
      {erreur && <Alerte ok={false}>{erreur}</Alerte>}

      {seance.cours_id && (
        <div className="grid grid-cols-2 gap-2">
          {([["seule", "Cette séance seulement", "Les autres dates ne changent pas"], ["suivantes", "Et toutes les suivantes", "Jusqu'à la fin du cours"]] as const).map(([v, t, st]) => (
            <button key={v} type="button" onClick={() => setPortee(v)} className="rounded-[16px] bg-white px-4 py-3 text-left transition"
              style={{ border: `1.5px solid ${portee === v ? VERT : "rgba(0,0,0,0.06)"}` }}>
              <p className="text-sm font-semibold" style={{ color: portee === v ? VERT : "black" }}>{t}</p>
              <p className="text-xs text-black/45">{st}</p>
            </button>
          ))}
        </div>
      )}

      <EditeurSeance valeur={valeur} onChange={setValeur} salles={salles} intervenants={intervenants} eleves={eleves}
        avant={portee === "seule" ? (
          <div>
            <label className={etiquette}>Date</label>
            <input type="date" className={champ} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        ) : null} />

      <Carte titre="Note" sous={portee === "suivantes" ? "La note ne concerne que cette séance-ci." : "Visible sur la séance."}>
        <textarea className={champ} rows={2} value={note} placeholder="ex. Apporter sa partition, répétition générale…" onChange={(e) => setNote(e.target.value)} />
      </Carte>

      <Pied>
        <button onClick={enregistrer} disabled={enCours} className={boutonPrincipal} style={{ background: VERT }}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button disabled={enCours} className={boutonSecondaire}
          onClick={() => envoyer({ action: "modifier", id: seance.id, portee: "seule", champs: { annulee: !seance.annulee } },
            () => seance.annulee ? "Séance rétablie" : "Séance annulée")}>
          {seance.annulee ? "Rétablir la séance" : "Annuler cette séance"}
        </button>
        {!seance.cours_id && (
          <button disabled={enCours} className="ml-auto rounded-full px-4 py-2.5 text-sm font-semibold transition hover:bg-red-50" style={{ color: "rgb(200,40,40)" }}
            onClick={() => confirm("Supprimer cette séance ponctuelle ?") && envoyer({ action: "supprimer", id: seance.id }, () => "Séance supprimée")}>
            Supprimer
          </button>
        )}
      </Pied>
    </div>
  );
}

// ── Séance ponctuelle ───────────────────────────────────────────────────────

export function Creer({ date, salles, intervenants, eleves, onFait }: {
  date: string; salles: Salle[]; intervenants: Intervenant[]; eleves: EleveRef[]; onFait: (t: string) => void;
}) {
  const [valeur, setValeur] = useState<ContenuSeance>({ ...contenuVide(), heure_debut: "10:00", heure_fin: "13:00" });
  const [jour, setJour] = useState(date);
  const [note, setNote] = useState("");
  const [publiee, setPubliee] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const creer = async () => {
    setEnCours(true); setErreur(null);
    try { await appeler("/api/direction/seances", { action: "ajouter", seance: { ...versApi(valeur), date: jour, note, publiee } }); onFait("Séance ajoutée"); }
    catch (e) { setErreur(e instanceof Error ? e.message : "Erreur"); }
    finally { setEnCours(false); }
  };

  return (
    <div className="space-y-4">
      {erreur && <Alerte ok={false}>{erreur}</Alerte>}
      <EditeurSeance valeur={valeur} onChange={setValeur} salles={salles} intervenants={intervenants} eleves={eleves}
        avant={
          <div>
            <label className={etiquette}>Date</label>
            <input type="date" className={champ} value={jour} onChange={(e) => setJour(e.target.value)} />
          </div>
        } />

      <Carte titre="Note" sous="Facultatif : ce qu'il faut savoir ou apporter.">
        <textarea className={champ} rows={2} value={note} placeholder="ex. Répétition générale, apporter sa tenue de scène…" onChange={(e) => setNote(e.target.value)} />
      </Carte>

      <button type="button" onClick={() => setPubliee(!publiee)} className="flex w-full items-center justify-between rounded-[20px] bg-white px-5 py-4 text-left"
        style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
        <span>
          <span className="block text-sm font-semibold text-black">Publier tout de suite</span>
          <span className="block text-xs text-black/45">Sinon, elle partira avec la prochaine publication du planning.</span>
        </span>
        <span className="relative h-6 w-11 shrink-0 rounded-full transition" style={{ background: publiee ? VERT : "rgba(0,0,0,0.15)" }}>
          <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: publiee ? 22 : 2 }} />
        </span>
      </button>

      <Pied>
        <button onClick={creer} disabled={enCours || !valeur.titre.trim()} className={boutonPrincipal} style={{ background: VERT }}>
          {enCours ? "Ajout…" : "Ajouter la séance"}
        </button>
      </Pied>
    </div>
  );
}