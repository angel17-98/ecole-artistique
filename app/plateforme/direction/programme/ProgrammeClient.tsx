// "use client";
// // app/plateforme/direction/programme/ProgrammeClient.tsx
// // Direction → Programme de l'année (03/12/2026).
// // Trois onglets : Cours récurrents (la semaine type de l'année), Salles, Intervenant·es.
// // Un cours s'ajoute ou se modifie dans le même panneau latéral que les séances du Planning.

// import { useState } from "react";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { CheckCircle2, Pencil, Plus, Trash2, XCircle } from "lucide-react";
// import {
//   JOURS_LABELS, libelleGroupeRef, nomIntervenant,
//   type EleveRef, type GroupeRef, type Intervenant, type Salle,
// } from "@/lib/seances";
// import EditeurSeance, {
//   appeler, boutonPrincipal, boutonSecondaire, Carte, champ, contenuVide, etiquette, OR, versApi, VERT, type ContenuSeance,
// } from "../planning/EditeurSeance";
// import { Panneau, Pied } from "../planning/PlanningDirectionClient";

// const ROUGE = "rgb(200,40,40)";
// const BORDURE = { border: "1px solid rgba(0,0,0,0.06)" };

// export interface CoursRecurrent {
//   id: string;
//   titre: string;
//   jour: number;
//   heure_debut: string;
//   heure_fin: string;
//   frequence: "hebdo" | "semaine_a" | "semaine_b";
//   date_debut: string;
//   date_fin: string;
//   salle_id: string | null;
//   intervenant_ids: string[];
//   groupes: GroupeRef[];
//   eleves: string[];
//   exclus: string[];
//   nb_seances: number;
// }

// const FREQUENCES = { hebdo: "Chaque semaine", semaine_a: "Semaines A", semaine_b: "Semaines B" } as const;
// const finDeSemaine = (lundi: string) => {
//   const d = new Date(lundi + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 6); return d.toISOString().slice(0, 10);
// };

// type Onglet = "cours" | "salles" | "intervenants";
// type Toast = { ok: boolean; msg: string } | null;

// export default function ProgrammeClient(props: {
//   cours: CoursRecurrent[];
//   salles: Salle[];
//   intervenants: Intervenant[];
//   eleves: EleveRef[];
//   anneePrete: boolean;
//   debutAnnee: string | null;
//   finAnnee: string | null;
// }) {
//   const [onglet, setOnglet] = useState<Onglet>("cours");
//   const [toast, setToastBrut] = useState<Toast>(null);
//   const setToast = (t: Toast) => { setToastBrut(t); if (t) setTimeout(() => setToastBrut(null), 3500); };
//   const onglets: { id: Onglet; label: string; n: number }[] = [
//     { id: "cours", label: "Cours récurrents", n: props.cours.length },
//     { id: "salles", label: "Salles", n: props.salles.filter((s) => s.actif).length },
//     { id: "intervenants", label: "Intervenant·es", n: props.intervenants.filter((i) => i.actif).length },
//   ];

//   return (
//     <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
//       {toast && (
//         <div className="fixed right-6 z-[60] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
//           style={{ top: 100, background: toast.ok ? VERT : ROUGE }}>
//           {toast.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {toast.msg}
//         </div>
//       )}

//       <div className="max-w-8xl">
//         <div className="flex flex-wrap items-end justify-between gap-4">
//           <div>
//             <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
//             <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Programme de l'année</h1>
//             <p className="mt-2 max-w-8xl text-sm leading-6 text-black/55">
//               La semaine type : chaque cours crée ses séances pour toute l'année (congés exclus). Ensuite, tout se modifie
//               séance par séance dans le Planning.
//             </p>
//           </div>
//           <Link href="/plateforme/direction/planning" className={boutonSecondaire}>Ouvrir le planning →</Link>
//         </div>

//         <div className="mt-6 inline-flex rounded-full bg-black/[0.04] p-1">
//           {onglets.map((o) => (
//             <button key={o.id} onClick={() => setOnglet(o.id)} className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition"
//               style={onglet === o.id ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
//               {o.label}
//               <span className="rounded-full px-1.5 text-[10px]" style={{ background: onglet === o.id ? "rgb(239,244,239)" : "rgba(0,0,0,0.05)" }}>{o.n}</span>
//             </button>
//           ))}
//         </div>

//         <div className="mt-6">
//           {onglet === "cours" && <OngletCours {...props} setToast={setToast} />}
//           {onglet === "salles" && <OngletSalles salles={props.salles} setToast={setToast} />}
//           {onglet === "intervenants" && <OngletIntervenants intervenants={props.intervenants} setToast={setToast} />}
//         </div>
//       </div>
//     </div>
//   );
// }

// // ── Cours récurrents ────────────────────────────────────────────────────────

// interface Brouillon extends ContenuSeance {
//   id?: string;
//   jour: number;
//   frequence: CoursRecurrent["frequence"];
//   date_debut: string;
//   date_fin: string;
// }

// function OngletCours({ cours, salles, intervenants, eleves, anneePrete, debutAnnee, finAnnee, setToast }:
//   Parameters<typeof ProgrammeClient>[0] & { setToast: (t: Toast) => void }) {
//   const router = useRouter();
//   const [edition, setEdition] = useState<Brouillon | null>(null);
//   const [enCours, setEnCours] = useState(false);
//   const [erreur, setErreur] = useState<string | null>(null);

//   const nouveau = () => {
//     setErreur(null);
//     setEdition({ ...contenuVide(), jour: 2, frequence: "hebdo", date_debut: debutAnnee ?? "", date_fin: finAnnee ? finDeSemaine(finAnnee) : "" });
//   };

//   const enregistrer = async () => {
//     if (!edition) return;
//     setEnCours(true); setErreur(null);
//     try {
//       const d = edition.id
//         ? await appeler("/api/direction/programme", { action: "cours_modifier", id: edition.id, cours: versApi(edition) })
//         : await appeler("/api/direction/programme", {
//             action: "cours_creer",
//             cours: { ...versApi(edition), jour: edition.jour, frequence: edition.frequence, date_debut: edition.date_debut, date_fin: edition.date_fin },
//           });
//       setToast({ ok: true, msg: edition.id ? `${d.seances} séance(s) à venir mises à jour` : `${d.seances} séance(s) ajoutées au planning` });
//       setEdition(null);
//       router.refresh();
//     } catch (e) {
//       setErreur(e instanceof Error ? e.message : "Erreur");
//     } finally { setEnCours(false); }
//   };

//   const supprimer = async (c: CoursRecurrent) => {
//     if (!confirm(`Supprimer « ${c.titre} » et toutes ses séances à venir ? Les séances passées (et leurs présences) sont gardées.`)) return;
//     try {
//       await appeler("/api/direction/programme", { action: "cours_supprimer", id: c.id });
//       setToast({ ok: true, msg: "Cours supprimé" });
//       router.refresh();
//     } catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
//   };

//   const parJour = JOURS_LABELS.map((label, i) => ({ label, liste: cours.filter((c) => c.jour === i + 1) })).filter((j) => j.liste.length);
//   const nomSalle = (id: string | null) => salles.find((s) => s.id === id)?.nom ?? "Salle à définir";

//   return (
//     <div>
//       {!anneePrete && (
//         <div className="mb-4 rounded-[20px] p-5 text-sm leading-6 text-black/70" style={{ background: "rgba(185,151,83,0.08)", border: "1px solid rgba(185,151,83,0.25)" }}>
//           Le calendrier de l'année n'est pas encore complet (début et fin des cours) : complète-le dans{" "}
//           <Link className="font-semibold underline" href="/plateforme/direction/calendrier">Calendrier</Link> avant de créer des cours.
//         </div>
//       )}

//       <button onClick={nouveau} disabled={!anneePrete} className={boutonPrincipal} style={{ background: VERT }}>
//         <Plus size={15} /> Ajouter un cours récurrent
//       </button>

//       {cours.length === 0 && (
//         <div className="mt-5 rounded-[20px] bg-white px-6 py-10 text-center text-sm text-black/45" style={BORDURE}>
//           Aucun cours pour l'instant. Commence par la semaine type : un cours par créneau
//           <br />(ex. Chant, mardi 17h–19h, Full Artist mardi 12 à 15 ans).
//         </div>
//       )}

//       <div className="mt-6 space-y-6">
//         {parJour.map((j) => (
//           <div key={j.label}>
//             <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">{j.label}</p>
//             <div className="overflow-hidden rounded-[20px] bg-white" style={BORDURE}>
//               {j.liste.map((c, i) => (
//                 <div key={c.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4" style={i ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : undefined}>
//                   <div className="flex min-w-0 gap-4">
//                     <div className="w-[88px] shrink-0 pt-0.5 text-sm font-semibold" style={{ color: VERT }}>{c.heure_debut}–{c.heure_fin}</div>
//                     <div className="min-w-0">
//                       <div className="flex flex-wrap items-center gap-2">
//                         <span className="text-sm font-semibold text-black">{c.titre}</span>
//                         {c.frequence !== "hebdo" && (
//                           <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "rgba(185,151,83,0.12)", color: "rgb(140,105,40)" }}>{FREQUENCES[c.frequence]}</span>
//                         )}
//                       </div>
//                       <p className="mt-0.5 text-xs text-black/45">
//                         {nomSalle(c.salle_id)} · {c.intervenant_ids.map((id) => intervenants.find((x) => x.id === id)).filter(Boolean).map((x) => nomIntervenant(x!)).join(", ") || "intervenant à définir"} · {c.nb_seances} séance(s)
//                       </p>
//                       <div className="mt-2 flex flex-wrap gap-1">
//                         {c.groupes.map((g) => (
//                           <span key={libelleGroupeRef(g)} className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgba(185,151,83,0.1)", color: "rgb(130,100,40)" }}>{libelleGroupeRef(g)}</span>
//                         ))}
//                         {c.eleves.length > 0 && <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgb(239,244,239)", color: VERT }}>+ {c.eleves.length} élève(s)</span>}
//                         {c.exclus.length > 0 && <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgba(0,0,0,0.04)", color: "rgba(0,0,0,0.5)" }}>− {c.exclus.length} retiré(s)</span>}
//                         {c.groupes.length === 0 && c.eleves.length === 0 && <span className="text-[11px] text-black/35">Aucun participant</span>}
//                       </div>
//                     </div>
//                   </div>
//                   <div className="flex gap-1">
//                     <button title="Modifier" className="rounded-full p-2 text-black/40 transition hover:bg-black/5 hover:text-black"
//                       onClick={() => { setErreur(null); setEdition({ ...c }); }}><Pencil size={15} /></button>
//                     <button title="Supprimer" className="rounded-full p-2 text-black/30 transition hover:bg-red-50 hover:text-red-600"
//                       onClick={() => supprimer(c)}><Trash2 size={15} /></button>
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>
//         ))}
//       </div>

//       {edition && (
//         <Panneau surtitre="Programme de l'année" titre={edition.id ? edition.titre || "Modifier le cours" : "Nouveau cours récurrent"}
//           sous={edition.id ? "Les changements s'appliquent à toutes les séances à venir de ce cours." : "Le cours crée une séance à chaque date de l'année, congés exclus."}
//           fermer={() => setEdition(null)}>
//           <div className="space-y-4">
//             {erreur && (
//               <div className="rounded-[16px] px-4 py-3 text-xs" style={{ background: "rgba(200,40,40,0.06)", border: "1px solid rgba(200,40,40,0.2)", color: "rgb(160,30,30)" }}>{erreur}</div>
//             )}
//             <EditeurSeance valeur={edition} onChange={(v) => setEdition({ ...edition, ...v })} salles={salles} intervenants={intervenants} eleves={eleves}
//               avant={
//                 <div className="space-y-4">
//                   <div className="grid grid-cols-2 gap-3">
//                     <div>
//                       <label className={etiquette}>Jour</label>
//                       <select className={champ} value={edition.jour} disabled={!!edition.id} onChange={(e) => setEdition({ ...edition, jour: Number(e.target.value) })}>
//                         {JOURS_LABELS.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
//                       </select>
//                     </div>
//                     <div>
//                       <label className={etiquette}>Fréquence</label>
//                       <select className={champ} value={edition.frequence} disabled={!!edition.id}
//                         onChange={(e) => setEdition({ ...edition, frequence: e.target.value as Brouillon["frequence"] })}>
//                         {Object.entries(FREQUENCES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
//                       </select>
//                     </div>
//                     <div>
//                       <label className={etiquette}>Du</label>
//                       <input type="date" className={champ} value={edition.date_debut} disabled={!!edition.id} onChange={(e) => setEdition({ ...edition, date_debut: e.target.value })} />
//                     </div>
//                     <div>
//                       <label className={etiquette}>Au</label>
//                       <input type="date" className={champ} value={edition.date_fin} disabled={!!edition.id} onChange={(e) => setEdition({ ...edition, date_fin: e.target.value })} />
//                     </div>
//                   </div>
//                   {edition.id && (
//                     <p className="text-xs leading-5 text-black/45">
//                       Le jour, la fréquence et les dates ne se changent pas : supprime le cours et recrée-le. Attention, les séances
//                       modifiées à la main seront aussi mises à jour.
//                     </p>
//                   )}
//                 </div>
//               } />
//             <Pied>
//               <button onClick={enregistrer} disabled={enCours || !edition.titre.trim()} className={boutonPrincipal} style={{ background: VERT }}>
//                 {enCours ? "Enregistrement…" : edition.id ? "Enregistrer" : "Créer et générer les séances"}
//               </button>
//               <button onClick={() => setEdition(null)} className={boutonSecondaire}>Annuler</button>
//             </Pied>
//           </div>
//         </Panneau>
//       )}
//     </div>
//   );
// }

// // ── Salles ──────────────────────────────────────────────────────────────────

// function OngletSalles({ salles, setToast }: { salles: Salle[]; setToast: (t: Toast) => void }) {
//   const router = useRouter();
//   const [edition, setEdition] = useState<Partial<Salle> | null>(null);

//   const enregistrer = async () => {
//     try { await appeler("/api/direction/programme", { action: "salle_enregistrer", salle: edition }); setEdition(null); setToast({ ok: true, msg: "Salle enregistrée" }); router.refresh(); }
//     catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
//   };
//   const supprimer = async (s: Salle) => {
//     if (!confirm(`Supprimer « ${s.nom} » ? (Si elle est déjà utilisée, elle sera seulement masquée.)`)) return;
//     try { const d = await appeler("/api/direction/programme", { action: "salle_supprimer", id: s.id }); setToast({ ok: true, msg: d.desactivee ? "Salle masquée (déjà utilisée)" : "Salle supprimée" }); router.refresh(); }
//     catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
//   };

//   return (
//     <ListeSimple
//       ajouter={() => setEdition({ nom: "", capacite: null, ordre: (salles.at(-1)?.ordre ?? 0) + 1, actif: true })}
//       libelleAjout="Ajouter une salle"
//       lignes={salles.map((s) => ({
//         id: s.id, actif: s.actif, titre: s.nom, sous: s.capacite ? `${s.capacite} places` : "Capacité non précisée",
//         modifier: () => setEdition(s), supprimer: () => supprimer(s),
//       }))}
//       formulaire={edition && (
//         <Carte titre={edition.id ? "Modifier la salle" : "Nouvelle salle"}>
//           <div className="grid grid-cols-[1fr_120px] gap-3">
//             <div><label className={etiquette}>Nom</label><input className={champ} value={edition.nom ?? ""} onChange={(e) => setEdition({ ...edition, nom: e.target.value })} /></div>
//             <div><label className={etiquette}>Places</label><input type="number" min={1} className={champ} value={edition.capacite ?? ""} onChange={(e) => setEdition({ ...edition, capacite: e.target.value ? Number(e.target.value) : null })} /></div>
//           </div>
//           {edition.id && <Visible actif={edition.actif !== false} basculer={() => setEdition({ ...edition, actif: !(edition.actif !== false) })} />}
//           <BoutonsForm enregistrer={enregistrer} annuler={() => setEdition(null)} />
//         </Carte>
//       )}
//     />
//   );
// }

// // ── Intervenants ────────────────────────────────────────────────────────────

// function OngletIntervenants({ intervenants, setToast }: { intervenants: Intervenant[]; setToast: (t: Toast) => void }) {
//   const router = useRouter();
//   const [edition, setEdition] = useState<Partial<Intervenant> | null>(null);

//   const enregistrer = async () => {
//     try { await appeler("/api/direction/programme", { action: "intervenant_enregistrer", intervenant: edition }); setEdition(null); setToast({ ok: true, msg: "Enregistré" }); router.refresh(); }
//     catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
//   };
//   const supprimer = async (i: Intervenant) => {
//     if (!confirm(`Supprimer « ${i.libelle} » ? (S'il apparaît déjà dans des séances, il sera seulement masqué.)`)) return;
//     try { const d = await appeler("/api/direction/programme", { action: "intervenant_supprimer", id: i.id }); setToast({ ok: true, msg: d.desactive ? "Masqué (déjà dans des séances)" : "Supprimé" }); router.refresh(); }
//     catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
//   };

//   return (
//     <div>
//       <p className="mb-4 max-w-8xl text-sm leading-6 text-black/55">
//         Pour l'instant, une fonction suffit (ex. Prof de chant). Quand les profs auront leur compte, chaque fonction sera liée
//         à la bonne personne et ses cours apparaîtront dans son espace.
//       </p>
//       <ListeSimple
//         ajouter={() => setEdition({ libelle: "", ordre: (intervenants.at(-1)?.ordre ?? 0) + 1, actif: true })}
//         libelleAjout="Ajouter un·e intervenant·e"
//         lignes={intervenants.map((i) => ({
//           id: i.id, actif: i.actif, titre: i.libelle, sous: i.prof_nom ? `Lié à ${i.prof_nom}` : "Pas encore lié à un compte prof",
//           modifier: () => setEdition(i), supprimer: () => supprimer(i),
//         }))}
//         formulaire={edition && (
//           <Carte titre={edition.id ? "Modifier" : "Nouvel·le intervenant·e"}>
//             <label className={etiquette}>Fonction</label>
//             <input className={champ} value={edition.libelle ?? ""} placeholder="ex. Prof de chant" onChange={(e) => setEdition({ ...edition, libelle: e.target.value })} />
//             {edition.id && <Visible actif={edition.actif !== false} basculer={() => setEdition({ ...edition, actif: !(edition.actif !== false) })} />}
//             <BoutonsForm enregistrer={enregistrer} annuler={() => setEdition(null)} />
//           </Carte>
//         )}
//       />
//     </div>
//   );
// }

// // ── Petits éléments communs ─────────────────────────────────────────────────

// function ListeSimple({ lignes, formulaire, ajouter, libelleAjout }: {
//   lignes: { id: string; actif: boolean; titre: string; sous: string; modifier: () => void; supprimer: () => void }[];
//   formulaire: React.ReactNode;
//   ajouter: () => void;
//   libelleAjout: string;
// }) {
//   return (
//     <div className="max-w-8xl">
//       {formulaire ? <div className="mb-4">{formulaire}</div> : (
//         <button onClick={ajouter} className={`${boutonPrincipal} mb-4`} style={{ background: VERT }}>
//           <Plus size={15} /> {libelleAjout}
//         </button>
//       )}
//       <div className="overflow-hidden rounded-[20px] bg-white" style={BORDURE}>
//         {lignes.map((l, i) => (
//           <div key={l.id} className={`flex items-center justify-between px-5 py-3.5 ${l.actif ? "" : "opacity-50"}`} style={i ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : undefined}>
//             <div>
//               <p className="text-sm font-semibold text-black">{l.titre}{!l.actif && <span className="ml-2 text-xs font-normal text-black/40">(masqué)</span>}</p>
//               <p className="text-xs text-black/45">{l.sous}</p>
//             </div>
//             <div className="flex gap-1">
//               <button title="Modifier" className="rounded-full p-2 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={l.modifier}><Pencil size={14} /></button>
//               <button title="Supprimer" className="rounded-full p-2 text-black/30 transition hover:bg-red-50 hover:text-red-600" onClick={l.supprimer}><Trash2 size={14} /></button>
//             </div>
//           </div>
//         ))}
//         {lignes.length === 0 && <p className="px-5 py-8 text-center text-sm text-black/40">Rien pour l'instant.</p>}
//       </div>
//     </div>
//   );
// }

// function BoutonsForm({ enregistrer, annuler }: { enregistrer: () => void; annuler: () => void }) {
//   return (
//     <div className="mt-5 flex gap-2">
//       <button onClick={enregistrer} className={boutonPrincipal} style={{ background: VERT }}>Enregistrer</button>
//       <button onClick={annuler} className={boutonSecondaire}>Annuler</button>
//     </div>
//   );
// }

// function Visible({ actif, basculer }: { actif: boolean; basculer: () => void }) {
//   return (
//     <label className="mt-4 flex items-center gap-2 text-xs text-black/55">
//       <input type="checkbox" checked={actif} onChange={basculer} className="accent-[rgb(22,92,71)]" /> Proposé dans les listes (décocher pour masquer sans supprimer)
//     </label>
//   );
// }

"use client";
// app/plateforme/direction/programme/ProgrammeClient.tsx
// Direction → Programme de l'année (03/12/2026).
// Trois onglets : Cours récurrents (la semaine type de l'année), Salles, Intervenant·es.
// Un cours s'ajoute ou se modifie dans le même panneau latéral que les séances du Planning.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import {
  JOURS_LABELS, libelleGroupeId, nomIntervenant, type CatalogueClient,
  type EleveRef, type Intervenant, type Salle,
} from "@/lib/seances";
import EditeurSeance, {
  appeler, boutonPrincipal, boutonSecondaire, Carte, CatalogueContexte, champ, contenuVide, etiquette, OR, versApi, VERT, type ContenuSeance,
} from "../planning/EditeurSeance";
import { Panneau, Pied } from "../planning/PlanningDirectionClient";

const ROUGE = "rgb(200,40,40)";
const BORDURE = { border: "1px solid rgba(0,0,0,0.06)" };

export interface CoursRecurrent {
  id: string;
  titre: string;
  jour: number;
  heure_debut: string;
  heure_fin: string;
  frequence: "hebdo" | "semaine_a" | "semaine_b";
  date_debut: string;
  date_fin: string;
  salle_id: string | null;
  intervenant_ids: string[];
  groupe_ids: string[];
  eleves: string[];
  exclus: string[];
  nb_seances: number;
}

const FREQUENCES = { hebdo: "Chaque semaine", semaine_a: "Semaines A", semaine_b: "Semaines B" } as const;
const finDeSemaine = (lundi: string) => {
  const d = new Date(lundi + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 6); return d.toISOString().slice(0, 10);
};

type Onglet = "cours" | "salles" | "intervenants";
type Toast = { ok: boolean; msg: string } | null;

export default function ProgrammeClient(props: {
  cours: CoursRecurrent[];
  salles: Salle[];
  intervenants: Intervenant[];
  eleves: EleveRef[];
  anneePrete: boolean;
  debutAnnee: string | null;
  finAnnee: string | null;
  catalogue: CatalogueClient;
}) {
  const [onglet, setOnglet] = useState<Onglet>("cours");
  const [toast, setToastBrut] = useState<Toast>(null);
  const setToast = (t: Toast) => { setToastBrut(t); if (t) setTimeout(() => setToastBrut(null), 3500); };
  const onglets: { id: Onglet; label: string; n: number }[] = [
    { id: "cours", label: "Cours récurrents", n: props.cours.length },
    { id: "salles", label: "Salles", n: props.salles.filter((s) => s.actif).length },
    { id: "intervenants", label: "Intervenant·es", n: props.intervenants.filter((i) => i.actif).length },
  ];

  return (
    <CatalogueContexte.Provider value={props.catalogue}>
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      {toast && (
        <div className="fixed right-6 z-[60] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
          style={{ top: 100, background: toast.ok ? VERT : ROUGE }}>
          {toast.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Programme de l'année</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/55">
              La semaine type : chaque cours crée ses séances pour toute l'année (congés exclus). Ensuite, tout se modifie
              séance par séance dans le Planning.
            </p>
          </div>
          <Link href="/plateforme/direction/planning" className={boutonSecondaire}>Ouvrir le planning →</Link>
        </div>

        <div className="mt-6 inline-flex rounded-full bg-black/[0.04] p-1">
          {onglets.map((o) => (
            <button key={o.id} onClick={() => setOnglet(o.id)} className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition"
              style={onglet === o.id ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
              {o.label}
              <span className="rounded-full px-1.5 text-[10px]" style={{ background: onglet === o.id ? "rgb(239,244,239)" : "rgba(0,0,0,0.05)" }}>{o.n}</span>
            </button>
          ))}
        </div>

        <div className="mt-6">
          {onglet === "cours" && <OngletCours {...props} setToast={setToast} />}
          {onglet === "salles" && <OngletSalles salles={props.salles} setToast={setToast} />}
          {onglet === "intervenants" && <OngletIntervenants intervenants={props.intervenants} setToast={setToast} />}
        </div>
      </div>
    </div>
    </CatalogueContexte.Provider>
  );
}

// ── Cours récurrents ────────────────────────────────────────────────────────

interface Brouillon extends ContenuSeance {
  id?: string;
  jour: number;
  frequence: CoursRecurrent["frequence"];
  date_debut: string;
  date_fin: string;
}

function OngletCours({ cours, salles, intervenants, eleves, anneePrete, debutAnnee, finAnnee, catalogue, setToast }:
  Parameters<typeof ProgrammeClient>[0] & { setToast: (t: Toast) => void }) {
  const router = useRouter();
  const [edition, setEdition] = useState<Brouillon | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const nouveau = () => {
    setErreur(null);
    setEdition({ ...contenuVide(), jour: 2, frequence: "hebdo", date_debut: debutAnnee ?? "", date_fin: finAnnee ? finDeSemaine(finAnnee) : "" });
  };

  const enregistrer = async () => {
    if (!edition) return;
    setEnCours(true); setErreur(null);
    try {
      const d = edition.id
        ? await appeler("/api/direction/programme", { action: "cours_modifier", id: edition.id, cours: versApi(edition) })
        : await appeler("/api/direction/programme", {
            action: "cours_creer",
            cours: { ...versApi(edition), jour: edition.jour, frequence: edition.frequence, date_debut: edition.date_debut, date_fin: edition.date_fin },
          });
      setToast({ ok: true, msg: edition.id ? `${d.seances} séance(s) à venir mises à jour` : `${d.seances} séance(s) ajoutées au planning` });
      setEdition(null);
      router.refresh();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur");
    } finally { setEnCours(false); }
  };

  const supprimer = async (c: CoursRecurrent) => {
    if (!confirm(`Supprimer « ${c.titre} » et toutes ses séances à venir ? Les séances passées (et leurs présences) sont gardées.`)) return;
    try {
      await appeler("/api/direction/programme", { action: "cours_supprimer", id: c.id });
      setToast({ ok: true, msg: "Cours supprimé" });
      router.refresh();
    } catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
  };

  const parJour = JOURS_LABELS.map((label, i) => ({ label, liste: cours.filter((c) => c.jour === i + 1) })).filter((j) => j.liste.length);
  const nomSalle = (id: string | null) => salles.find((s) => s.id === id)?.nom ?? "Salle à définir";

  return (
    <div>
      {!anneePrete && (
        <div className="mb-4 rounded-[20px] p-5 text-sm leading-6 text-black/70" style={{ background: "rgba(185,151,83,0.08)", border: "1px solid rgba(185,151,83,0.25)" }}>
          Le calendrier de l'année n'est pas encore complet (début et fin des cours) : complète-le dans{" "}
          <Link className="font-semibold underline" href="/plateforme/direction/calendrier">Calendrier</Link> avant de créer des cours.
        </div>
      )}

      <button onClick={nouveau} disabled={!anneePrete} className={boutonPrincipal} style={{ background: VERT }}>
        <Plus size={15} /> Ajouter un cours récurrent
      </button>

      {cours.length === 0 && (
        <div className="mt-5 rounded-[20px] bg-white px-6 py-10 text-center text-sm text-black/45" style={BORDURE}>
          Aucun cours pour l'instant. Commence par la semaine type : un cours par créneau
          <br />(ex. Chant, mardi 17h–19h, Full Artist mardi 12 à 15 ans).
        </div>
      )}

      <div className="mt-6 space-y-6">
        {parJour.map((j) => (
          <div key={j.label}>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">{j.label}</p>
            <div className="overflow-hidden rounded-[20px] bg-white" style={BORDURE}>
              {j.liste.map((c, i) => (
                <div key={c.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4" style={i ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : undefined}>
                  <div className="flex min-w-0 gap-4">
                    <div className="w-[88px] shrink-0 pt-0.5 text-sm font-semibold" style={{ color: VERT }}>{c.heure_debut}–{c.heure_fin}</div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-black">{c.titre}</span>
                        {c.frequence !== "hebdo" && (
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "rgba(185,151,83,0.12)", color: "rgb(140,105,40)" }}>{FREQUENCES[c.frequence]}</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-black/45">
                        {nomSalle(c.salle_id)} · {c.intervenant_ids.map((id) => intervenants.find((x) => x.id === id)).filter(Boolean).map((x) => nomIntervenant(x!)).join(", ") || "intervenant à définir"} · {c.nb_seances} séance(s)
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {c.groupe_ids.map((id) => (
                          <span key={id} className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgba(185,151,83,0.1)", color: "rgb(130,100,40)" }}>{libelleGroupeId(id, catalogue)}</span>
                        ))}
                        {c.eleves.length > 0 && <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgb(239,244,239)", color: VERT }}>+ {c.eleves.length} élève(s)</span>}
                        {c.exclus.length > 0 && <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgba(0,0,0,0.04)", color: "rgba(0,0,0,0.5)" }}>− {c.exclus.length} retiré(s)</span>}
                        {c.groupe_ids.length === 0 && c.eleves.length === 0 && <span className="text-[11px] text-black/35">Aucun participant</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button title="Modifier" className="rounded-full p-2 text-black/40 transition hover:bg-black/5 hover:text-black"
                      onClick={() => { setErreur(null); setEdition({ ...c }); }}><Pencil size={15} /></button>
                    <button title="Supprimer" className="rounded-full p-2 text-black/30 transition hover:bg-red-50 hover:text-red-600"
                      onClick={() => supprimer(c)}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {edition && (
        <Panneau surtitre="Programme de l'année" titre={edition.id ? edition.titre || "Modifier le cours" : "Nouveau cours récurrent"}
          sous={edition.id ? "Les changements s'appliquent à toutes les séances à venir de ce cours." : "Le cours crée une séance à chaque date de l'année, congés exclus."}
          fermer={() => setEdition(null)}>
          <div className="space-y-4">
            {erreur && (
              <div className="rounded-[16px] px-4 py-3 text-xs" style={{ background: "rgba(200,40,40,0.06)", border: "1px solid rgba(200,40,40,0.2)", color: "rgb(160,30,30)" }}>{erreur}</div>
            )}
            <EditeurSeance valeur={edition} onChange={(v) => setEdition({ ...edition, ...v })} salles={salles} intervenants={intervenants} eleves={eleves}
              avant={
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={etiquette}>Jour</label>
                      <select className={champ} value={edition.jour} disabled={!!edition.id} onChange={(e) => setEdition({ ...edition, jour: Number(e.target.value) })}>
                        {JOURS_LABELS.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={etiquette}>Fréquence</label>
                      <select className={champ} value={edition.frequence} disabled={!!edition.id}
                        onChange={(e) => setEdition({ ...edition, frequence: e.target.value as Brouillon["frequence"] })}>
                        {Object.entries(FREQUENCES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={etiquette}>Du</label>
                      <input type="date" className={champ} value={edition.date_debut} disabled={!!edition.id} onChange={(e) => setEdition({ ...edition, date_debut: e.target.value })} />
                    </div>
                    <div>
                      <label className={etiquette}>Au</label>
                      <input type="date" className={champ} value={edition.date_fin} disabled={!!edition.id} onChange={(e) => setEdition({ ...edition, date_fin: e.target.value })} />
                    </div>
                  </div>
                  {edition.id && (
                    <p className="text-xs leading-5 text-black/45">
                      Le jour, la fréquence et les dates ne se changent pas : supprime le cours et recrée-le. Attention, les séances
                      modifiées à la main seront aussi mises à jour.
                    </p>
                  )}
                </div>
              } />
            <Pied>
              <button onClick={enregistrer} disabled={enCours || !edition.titre.trim()} className={boutonPrincipal} style={{ background: VERT }}>
                {enCours ? "Enregistrement…" : edition.id ? "Enregistrer" : "Créer et générer les séances"}
              </button>
              <button onClick={() => setEdition(null)} className={boutonSecondaire}>Annuler</button>
            </Pied>
          </div>
        </Panneau>
      )}
    </div>
  );
}

// ── Salles ──────────────────────────────────────────────────────────────────

function OngletSalles({ salles, setToast }: { salles: Salle[]; setToast: (t: Toast) => void }) {
  const router = useRouter();
  const [edition, setEdition] = useState<Partial<Salle> | null>(null);

  const enregistrer = async () => {
    try { await appeler("/api/direction/programme", { action: "salle_enregistrer", salle: edition }); setEdition(null); setToast({ ok: true, msg: "Salle enregistrée" }); router.refresh(); }
    catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
  };
  const supprimer = async (s: Salle) => {
    if (!confirm(`Supprimer « ${s.nom} » ? (Si elle est déjà utilisée, elle sera seulement masquée.)`)) return;
    try { const d = await appeler("/api/direction/programme", { action: "salle_supprimer", id: s.id }); setToast({ ok: true, msg: d.desactivee ? "Salle masquée (déjà utilisée)" : "Salle supprimée" }); router.refresh(); }
    catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
  };

  return (
    <ListeSimple
      ajouter={() => setEdition({ nom: "", capacite: null, ordre: (salles.at(-1)?.ordre ?? 0) + 1, actif: true })}
      libelleAjout="Ajouter une salle"
      lignes={salles.map((s) => ({
        id: s.id, actif: s.actif, titre: s.nom, sous: s.capacite ? `${s.capacite} places` : "Capacité non précisée",
        modifier: () => setEdition(s), supprimer: () => supprimer(s),
      }))}
      formulaire={edition && (
        <Carte titre={edition.id ? "Modifier la salle" : "Nouvelle salle"}>
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <div><label className={etiquette}>Nom</label><input className={champ} value={edition.nom ?? ""} onChange={(e) => setEdition({ ...edition, nom: e.target.value })} /></div>
            <div><label className={etiquette}>Places</label><input type="number" min={1} className={champ} value={edition.capacite ?? ""} onChange={(e) => setEdition({ ...edition, capacite: e.target.value ? Number(e.target.value) : null })} /></div>
          </div>
          {edition.id && <Visible actif={edition.actif !== false} basculer={() => setEdition({ ...edition, actif: !(edition.actif !== false) })} />}
          <BoutonsForm enregistrer={enregistrer} annuler={() => setEdition(null)} />
        </Carte>
      )}
    />
  );
}

// ── Intervenants ────────────────────────────────────────────────────────────

function OngletIntervenants({ intervenants, setToast }: { intervenants: Intervenant[]; setToast: (t: Toast) => void }) {
  const router = useRouter();
  const [edition, setEdition] = useState<Partial<Intervenant> | null>(null);

  const enregistrer = async () => {
    try { await appeler("/api/direction/programme", { action: "intervenant_enregistrer", intervenant: edition }); setEdition(null); setToast({ ok: true, msg: "Enregistré" }); router.refresh(); }
    catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
  };
  const supprimer = async (i: Intervenant) => {
    if (!confirm(`Supprimer « ${i.libelle} » ? (S'il apparaît déjà dans des séances, il sera seulement masqué.)`)) return;
    try { const d = await appeler("/api/direction/programme", { action: "intervenant_supprimer", id: i.id }); setToast({ ok: true, msg: d.desactive ? "Masqué (déjà dans des séances)" : "Supprimé" }); router.refresh(); }
    catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
  };

  return (
    <div>
      <p className="mb-4 max-w-2xl text-sm leading-6 text-black/55">
        Pour l'instant, une fonction suffit (ex. Prof de chant). Quand les profs auront leur compte, chaque fonction sera liée
        à la bonne personne et ses cours apparaîtront dans son espace.
      </p>
      <ListeSimple
        ajouter={() => setEdition({ libelle: "", ordre: (intervenants.at(-1)?.ordre ?? 0) + 1, actif: true })}
        libelleAjout="Ajouter un·e intervenant·e"
        lignes={intervenants.map((i) => ({
          id: i.id, actif: i.actif, titre: i.libelle, sous: i.prof_nom ? `Lié à ${i.prof_nom}` : "Pas encore lié à un compte prof",
          modifier: () => setEdition(i), supprimer: () => supprimer(i),
        }))}
        formulaire={edition && (
          <Carte titre={edition.id ? "Modifier" : "Nouvel·le intervenant·e"}>
            <label className={etiquette}>Fonction</label>
            <input className={champ} value={edition.libelle ?? ""} placeholder="ex. Prof de chant" onChange={(e) => setEdition({ ...edition, libelle: e.target.value })} />
            {edition.id && <Visible actif={edition.actif !== false} basculer={() => setEdition({ ...edition, actif: !(edition.actif !== false) })} />}
            <BoutonsForm enregistrer={enregistrer} annuler={() => setEdition(null)} />
          </Carte>
        )}
      />
    </div>
  );
}

// ── Petits éléments communs ─────────────────────────────────────────────────

function ListeSimple({ lignes, formulaire, ajouter, libelleAjout }: {
  lignes: { id: string; actif: boolean; titre: string; sous: string; modifier: () => void; supprimer: () => void }[];
  formulaire: React.ReactNode;
  ajouter: () => void;
  libelleAjout: string;
}) {
  return (
    <div className="max-w-2xl">
      {formulaire ? <div className="mb-4">{formulaire}</div> : (
        <button onClick={ajouter} className={`${boutonPrincipal} mb-4`} style={{ background: VERT }}>
          <Plus size={15} /> {libelleAjout}
        </button>
      )}
      <div className="overflow-hidden rounded-[20px] bg-white" style={BORDURE}>
        {lignes.map((l, i) => (
          <div key={l.id} className={`flex items-center justify-between px-5 py-3.5 ${l.actif ? "" : "opacity-50"}`} style={i ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : undefined}>
            <div>
              <p className="text-sm font-semibold text-black">{l.titre}{!l.actif && <span className="ml-2 text-xs font-normal text-black/40">(masqué)</span>}</p>
              <p className="text-xs text-black/45">{l.sous}</p>
            </div>
            <div className="flex gap-1">
              <button title="Modifier" className="rounded-full p-2 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={l.modifier}><Pencil size={14} /></button>
              <button title="Supprimer" className="rounded-full p-2 text-black/30 transition hover:bg-red-50 hover:text-red-600" onClick={l.supprimer}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {lignes.length === 0 && <p className="px-5 py-8 text-center text-sm text-black/40">Rien pour l'instant.</p>}
      </div>
    </div>
  );
}

function BoutonsForm({ enregistrer, annuler }: { enregistrer: () => void; annuler: () => void }) {
  return (
    <div className="mt-5 flex gap-2">
      <button onClick={enregistrer} className={boutonPrincipal} style={{ background: VERT }}>Enregistrer</button>
      <button onClick={annuler} className={boutonSecondaire}>Annuler</button>
    </div>
  );
}

function Visible({ actif, basculer }: { actif: boolean; basculer: () => void }) {
  return (
    <label className="mt-4 flex items-center gap-2 text-xs text-black/55">
      <input type="checkbox" checked={actif} onChange={basculer} className="accent-[rgb(22,92,71)]" /> Proposé dans les listes (décocher pour masquer sans supprimer)
    </label>
  );
}