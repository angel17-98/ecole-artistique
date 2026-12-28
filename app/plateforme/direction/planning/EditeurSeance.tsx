// "use client";
// // app/plateforme/direction/planning/EditeurSeance.tsx
// // Formulaire commun (03/12/2026) : contenu d'un cours récurrent ou d'une séance.
// // Trois cartes : « Le cours » (titre, horaire + ce que la page ajoute : date,
// // jour, fréquence…), « Où et avec qui » (salle, intervenants) et « Participants »
// // (des groupes entiers, qui suivent les changements de groupe, et/ou des élèves
// // choisis un par un). Style aligné sur Paiements et Réglages.

// import { useMemo, useState } from "react";
// import { RotateCcw, Search, X } from "lucide-react";
// import { PARCOURS_LABELS, TRANCHES } from "@/lib/grille";
// import { joursDuParcours } from "@/lib/groupes";
// import {
//   cleGroupe, libelleGroupeRef, nomIntervenant, participantsDe,
//   type EleveRef, type GroupeRef, type Intervenant, type Salle,
// } from "@/lib/seances";

// export const VERT = "rgb(22,92,71)";
// export const OR = "rgb(185,151,83)";

// export interface ContenuSeance {
//   titre: string;
//   heure_debut: string;
//   heure_fin: string;
//   salle_id: string | null;
//   intervenant_ids: string[];
//   groupes: GroupeRef[];
//   eleves: string[];
//   exclus: string[];
// }

// export const contenuVide = (): ContenuSeance => ({
//   titre: "", heure_debut: "17:00", heure_fin: "19:00", salle_id: null, intervenant_ids: [], groupes: [], eleves: [], exclus: [],
// });

// // Styles partagés (mêmes champs que Réglages)
// export const champ = "w-full rounded-[12px] border border-black/10 bg-white px-3 py-2.5 text-sm text-black placeholder:text-black/30 focus:border-[rgb(22,92,71)]/40 focus:outline-none disabled:bg-black/[0.03] disabled:text-black/40";
// export const etiquette = "mb-1.5 block text-xs font-medium text-black/55";
// export const boutonPrincipal = "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-30";
// export const boutonSecondaire = "inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-black/70 transition hover:text-black disabled:opacity-30";

// /** Une carte blanche avec un titre, comme sur les autres pages */
// export function Carte({ titre, sous, children }: { titre: string; sous?: string; children: React.ReactNode }) {
//   return (
//     <section className="rounded-[20px] bg-white p-5" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//       <p className="text-sm font-semibold text-black">{titre}</p>
//       {sous && <p className="mt-0.5 text-xs leading-5 text-black/45">{sous}</p>}
//       <div className="mt-4">{children}</div>
//     </section>
//   );
// }

// function Puce({ actif, onClick, couleur = VERT, children }: { actif: boolean; onClick: () => void; couleur?: string; children: React.ReactNode }) {
//   return (
//     <button type="button" onClick={onClick}
//       className="whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-medium transition"
//       style={actif ? { background: couleur, borderColor: couleur, color: "white" } : { borderColor: "rgba(0,0,0,0.1)", color: "rgba(0,0,0,0.6)", background: "white" }}>
//       {children}
//     </button>
//   );
// }

// export default function EditeurSeance({
//   valeur, onChange, salles, intervenants, eleves, avant,
// }: {
//   valeur: ContenuSeance;
//   onChange: (v: ContenuSeance) => void;
//   salles: Salle[];
//   intervenants: Intervenant[];
//   eleves: EleveRef[];
//   /** Champs propres à la page (date, jour, fréquence…), placés dans la carte « Le cours » */
//   avant?: React.ReactNode;
// }) {
//   const maj = (p: Partial<ContenuSeance>) => onChange({ ...valeur, ...p });
//   const choisis = new Set(valeur.groupes.map(cleGroupe));

//   const parcoursListe = ["full-artist", "comedie-musicale"];
//   const basculerGroupe = (g: GroupeRef) => maj({
//     groupes: choisis.has(cleGroupe(g)) ? valeur.groupes.filter((x) => cleGroupe(x) !== cleGroupe(g)) : [...valeur.groupes, g],
//   });
//   const basculerJour = (parcours: string, jour: string) => {
//     const gs = TRANCHES.map((t) => ({ parcours, jour, tranche: t.id as string }));
//     const tous = gs.every((g) => choisis.has(cleGroupe(g)));
//     const autres = valeur.groupes.filter((x) => !(x.parcours === parcours && x.jour === jour));
//     maj({ groupes: tous ? autres : [...autres, ...gs] });
//   };
//   const basculerIntervenant = (id: string) => maj({
//     intervenant_ids: valeur.intervenant_ids.includes(id) ? valeur.intervenant_ids.filter((x) => x !== id) : [...valeur.intervenant_ids, id],
//   });

//   return (
//     <div className="space-y-4">
//       <Carte titre="Le cours">
//         <div className="space-y-4">
//           <div>
//             <label className={etiquette}>Intitulé</label>
//             <input className={champ} value={valeur.titre} placeholder="ex. Chant, Danse, Session de travail"
//               onChange={(e) => maj({ titre: e.target.value })} />
//           </div>
//           {avant}
//           <div className="grid grid-cols-2 gap-3">
//             <div>
//               <label className={etiquette}>De</label>
//               <input type="time" className={champ} value={valeur.heure_debut} onChange={(e) => maj({ heure_debut: e.target.value })} />
//             </div>
//             <div>
//               <label className={etiquette}>À</label>
//               <input type="time" className={champ} value={valeur.heure_fin} onChange={(e) => maj({ heure_fin: e.target.value })} />
//             </div>
//           </div>
//         </div>
//       </Carte>

//       <Carte titre="Où et avec qui">
//         <div className="space-y-4">
//           <div>
//             <label className={etiquette}>Salle</label>
//             <select className={champ} value={valeur.salle_id ?? ""} onChange={(e) => maj({ salle_id: e.target.value || null })}>
//               <option value="">À définir</option>
//               {salles.filter((s) => s.actif || s.id === valeur.salle_id).map((s) => (
//                 <option key={s.id} value={s.id}>{s.nom}{s.capacite ? ` · ${s.capacite} places` : ""}</option>
//               ))}
//             </select>
//           </div>
//           <div>
//             <label className={etiquette}>Intervenant·es <span className="text-black/35">(plusieurs possibles)</span></label>
//             <div className="flex flex-wrap gap-1.5">
//               {intervenants.filter((i) => i.actif || valeur.intervenant_ids.includes(i.id)).map((i) => (
//                 <Puce key={i.id} actif={valeur.intervenant_ids.includes(i.id)} onClick={() => basculerIntervenant(i.id)}>
//                   {nomIntervenant(i)}
//                 </Puce>
//               ))}
//               {intervenants.length === 0 && <span className="text-xs text-black/40">Ajoute d'abord des intervenant·es dans Programme.</span>}
//             </div>
//           </div>
//         </div>
//       </Carte>

//       <Carte titre="Participants" sous="Choisis un ou plusieurs groupes : leurs élèves apparaissent dans la liste. Retire ou ajoute ensuite qui tu veux.">
//         <div className="space-y-4">
//           {parcoursListe.map((parcours) => (
//             <div key={parcours}>
//               <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: OR }}>{PARCOURS_LABELS[parcours] ?? parcours}</p>
//               <div className="space-y-2">
//                 {joursDuParcours(parcours).map((j) => {
//                   const gs = TRANCHES.map((t) => ({ parcours, jour: j.id, tranche: t.id as string, label: t.id === "25+" ? "25 ans +" : `${t.id.replace("-", "–")} ans` }));
//                   const tous = gs.every((g) => choisis.has(cleGroupe(g)));
//                   return (
//                     <div key={j.id} className="flex items-center gap-1.5">
//                       <button type="button" onClick={() => basculerJour(parcours, j.id)} title={tous ? "Tout retirer" : "Tout le jour"}
//                         className="w-16 shrink-0 text-left text-xs font-semibold transition hover:underline"
//                         style={{ color: tous ? VERT : "rgba(0,0,0,0.6)" }}>
//                         {j.label}
//                       </button>
//                       {gs.map((g) => (
//                         <Puce key={cleGroupe(g)} actif={choisis.has(cleGroupe(g))} onClick={() => basculerGroupe(g)} couleur={OR}>
//                           {g.label}
//                         </Puce>
//                       ))}
//                     </div>
//                   );
//                 })}
//               </div>
//             </div>
//           ))}

//           <ListeEleves valeur={valeur} maj={maj} eleves={eleves} />
//         </div>
//       </Carte>
//     </div>
//   );
// }

// /**
//  * La liste des élèves attendus : ceux des groupes cochés + ceux ajoutés à la main,
//  * moins ceux retirés. Retirer un·e élève d'un groupe le met dans « exclus »
//  * (il reste dans son groupe, il n'est juste pas attendu ici).
//  */
// function ListeEleves({ valeur, maj, eleves }: {
//   valeur: ContenuSeance; maj: (p: Partial<ContenuSeance>) => void; eleves: EleveRef[];
// }) {
//   const [recherche, setRecherche] = useState("");
//   const cles = new Set(valeur.groupes.map(cleGroupe));
//   const groupeDe = (e: EleveRef) => (e.jour && e.tranche ? valeur.groupes.find((g) => cleGroupe(g) === `${e.parcours}|${e.jour}|${e.tranche}`) ?? null : null);
//   const dansUnGroupe = (e: EleveRef) => !!(e.jour && e.tranche && cles.has(`${e.parcours}|${e.jour}|${e.tranche}`));

//   const attendus = participantsDe(valeur, eleves);
//   const idsAttendus = new Set(attendus.map((e) => e.id));
//   const retires = eleves.filter((e) => valeur.exclus.includes(e.id) && dansUnGroupe(e) && !idsAttendus.has(e.id));

//   const retirer = (e: EleveRef) => maj({
//     eleves: valeur.eleves.filter((x) => x !== e.id),
//     exclus: dansUnGroupe(e) && !valeur.exclus.includes(e.id) ? [...valeur.exclus, e.id] : valeur.exclus,
//   });
//   const ajouter = (e: EleveRef) => maj({
//     exclus: valeur.exclus.filter((x) => x !== e.id),
//     eleves: dansUnGroupe(e) || valeur.eleves.includes(e.id) ? valeur.eleves : [...valeur.eleves, e.id],
//   });

//   const trouves = useMemo(() => {
//     const q = recherche.trim().toLowerCase();
//     if (!q) return [];
//     return eleves.filter((e) => !idsAttendus.has(e.id) && `${e.prenom} ${e.nom}`.toLowerCase().includes(q)).slice(0, 8);
//   }, [recherche, eleves, idsAttendus]);

//   return (
//     <div className="border-t border-black/5 pt-4">
//       <div className="mb-2 flex items-baseline justify-between">
//         <p className="text-xs font-medium text-black/55">Élèves attendus</p>
//         <p className="text-xs font-semibold" style={{ color: VERT }}>{attendus.length}</p>
//       </div>

//       <div className="relative">
//         <input className={`${champ} pl-9`} value={recherche} placeholder="Ajouter un·e élève (prénom ou nom)…" onChange={(e) => setRecherche(e.target.value)} />
//       </div>
//       {trouves.length > 0 && (
//         <div className="mt-1.5 overflow-hidden rounded-[12px] border border-black/10 bg-white">
//           {trouves.map((e) => (
//             <button key={e.id} type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-black/[0.03]"
//               onClick={() => { ajouter(e); setRecherche(""); }}>
//               <span>{e.prenom} {e.nom}</span>
//               <span className="text-xs text-black/40">{e.parcours === "full-artist" ? "FA" : "CM"}{e.jour ? ` · ${e.jour}` : ""}{valeur.exclus.includes(e.id) ? " · retiré·e" : ""}</span>
//             </button>
//           ))}
//         </div>
//       )}

//       {attendus.length > 0 ? (
//         <div className="mt-3 max-h-80 overflow-y-auto rounded-[14px] border border-black/[0.06]">
//           {attendus.map((e, i) => {
//             const g = groupeDe(e);
//             const aLaMain = valeur.eleves.includes(e.id) && !g;
//             return (
//               <div key={e.id} className="flex items-center justify-between gap-3 px-3.5 py-2" style={i ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : undefined}>
//                 <div className="min-w-0">
//                   <p className="truncate text-sm font-medium text-black">{e.prenom} {e.nom}</p>
//                   <p className="truncate text-[11px]" style={{ color: aLaMain ? VERT : "rgba(0,0,0,0.4)" }}>
//                     {aLaMain ? "Ajouté·e à la main" : g ? libelleGroupeRef(g) : ""}
//                   </p>
//                 </div>
//                 <button type="button" onClick={() => retirer(e)} title="Retirer de la liste"
//                   className="shrink-0 rounded-full p-1.5 text-black/30 transition hover:bg-red-50 hover:text-red-600"><X size={14} /></button>
//               </div>
//             );
//           })}
//         </div>
//       ) : (
//         <p className="mt-3 rounded-[14px] px-4 py-4 text-center text-xs text-black/40" style={{ background: "rgba(0,0,0,0.025)" }}>
//           Choisis un groupe ou ajoute des élèves.
//         </p>
//       )}

//       {retires.length > 0 && (
//         <div className="mt-3">
//           <p className="mb-1.5 text-[11px] text-black/40">Retiré·es (restent dans leur groupe) :</p>
//           <div className="flex flex-wrap gap-1.5">
//             {retires.map((e) => (
//               <button key={e.id} type="button" onClick={() => ajouter(e)} title="Remettre dans la liste"
//                 className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1 text-xs text-black/45 line-through decoration-black/25 transition hover:text-black hover:no-underline">
//                 {e.prenom} {e.nom} <RotateCcw size={11} />
//               </button>
//             ))}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// /** Corps JSON commun envoyé aux routes */
// export const versApi = (v: ContenuSeance) => ({
//   titre: v.titre, heure_debut: v.heure_debut, heure_fin: v.heure_fin, salle_id: v.salle_id,
//   intervenant_ids: v.intervenant_ids, groupes: v.groupes, eleves: v.eleves, exclus: v.exclus,
// });

// export async function appeler(url: string, body: unknown): Promise<any> {
//   const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
//   const d = await r.json().catch(() => ({}));
//   if (!r.ok) throw new Error(d.error ?? "Opération impossible");
//   return d;
// }

"use client";
// app/plateforme/direction/planning/EditeurSeance.tsx
// Formulaire commun (03/12/2026) : contenu d'un cours récurrent ou d'une séance.
// Trois cartes : « Le cours » (titre, horaire + ce que la page ajoute : date,
// jour, fréquence…), « Où et avec qui » (salle, intervenants) et « Participants »
// (des groupes entiers, qui suivent les changements de groupe, et/ou des élèves
// choisis un par un). Style aligné sur Paiements et Réglages.

import { createContext, useContext, useMemo, useState } from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { JOURS, horaireGroupe, type GroupeCatalogue } from "@/lib/catalogue";
import {
  libelleGroupeId, nomIntervenant, participantsDe, type CatalogueClient,
  type EleveRef, type Intervenant, type Salle,
} from "@/lib/seances";

/** Le catalogue (parcours + groupes), fourni une fois par la page (Planning, Programme) */
export const CatalogueContexte = createContext<CatalogueClient>({ parcours: [], groupes: [] });
export const useCatalogue = () => useContext(CatalogueContexte);

export const VERT = "rgb(22,92,71)";
export const OR = "rgb(185,151,83)";

export interface ContenuSeance {
  titre: string;
  heure_debut: string;
  heure_fin: string;
  salle_id: string | null;
  intervenant_ids: string[];
  groupe_ids: string[];
  eleves: string[];
  exclus: string[];
}

export const contenuVide = (): ContenuSeance => ({
  titre: "", heure_debut: "17:00", heure_fin: "19:00", salle_id: null, intervenant_ids: [], groupe_ids: [], eleves: [], exclus: [],
});

// Styles partagés (mêmes champs que Réglages)
export const champ = "w-full rounded-[12px] border border-black/10 bg-white px-3 py-2.5 text-sm text-black placeholder:text-black/30 focus:border-[rgb(22,92,71)]/40 focus:outline-none disabled:bg-black/[0.03] disabled:text-black/40";
export const etiquette = "mb-1.5 block text-xs font-medium text-black/55";
export const boutonPrincipal = "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-30";
export const boutonSecondaire = "inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-black/70 transition hover:text-black disabled:opacity-30";

/** Une carte blanche avec un titre, comme sur les autres pages */
export function Carte({ titre, sous, children }: { titre: string; sous?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] bg-white p-5" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
      <p className="text-sm font-semibold text-black">{titre}</p>
      {sous && <p className="mt-0.5 text-xs leading-5 text-black/45">{sous}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Puce({ actif, onClick, couleur = VERT, children }: { actif: boolean; onClick: () => void; couleur?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className="whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-medium transition"
      style={actif ? { background: couleur, borderColor: couleur, color: "white" } : { borderColor: "rgba(0,0,0,0.1)", color: "rgba(0,0,0,0.6)", background: "white" }}>
      {children}
    </button>
  );
}

export default function EditeurSeance({
  valeur, onChange, salles, intervenants, eleves, avant,
}: {
  valeur: ContenuSeance;
  onChange: (v: ContenuSeance) => void;
  salles: Salle[];
  intervenants: Intervenant[];
  eleves: EleveRef[];
  /** Champs propres à la page (date, jour, fréquence…), placés dans la carte « Le cours » */
  avant?: React.ReactNode;
}) {
  const catalogue = useCatalogue();
  const maj = (p: Partial<ContenuSeance>) => onChange({ ...valeur, ...p });
  const choisis = new Set(valeur.groupe_ids);
  const basculerGroupe = (id: string) => maj({
    groupe_ids: choisis.has(id) ? valeur.groupe_ids.filter((x) => x !== id) : [...valeur.groupe_ids, id],
  });
  const basculerTous = (ids: string[]) => {
    const tous = ids.every((id) => choisis.has(id));
    const autres = valeur.groupe_ids.filter((x) => !ids.includes(x));
    maj({ groupe_ids: tous ? autres : [...autres, ...ids] });
  };
  // Parcours du catalogue qui ont des groupes, avec leurs groupes rangés par jour
  const parParcours = catalogue.parcours
    .map((p) => {
      const gs = catalogue.groupes.filter((g) => g.parcours_id === p.id && (!g.archive || choisis.has(g.id)));
      const jours = [...new Set(gs.map((g) => g.jour))].sort((a, b) => a - b)
        .map((j) => ({ jour: j, liste: gs.filter((g) => g.jour === j).sort((a, b) => a.heure_debut.localeCompare(b.heure_debut) || a.ordre - b.ordre) }));
      return { p, jours };
    })
    .filter((x) => x.jours.length > 0 && (!x.p.archive || x.jours.some((j) => j.liste.some((g) => choisis.has(g.id)))));
  const basculerIntervenant = (id: string) => maj({
    intervenant_ids: valeur.intervenant_ids.includes(id) ? valeur.intervenant_ids.filter((x) => x !== id) : [...valeur.intervenant_ids, id],
  });

  return (
    <div className="space-y-4">
      <Carte titre="Le cours">
        <div className="space-y-4">
          <div>
            <label className={etiquette}>Intitulé</label>
            <input className={champ} value={valeur.titre} placeholder="ex. Chant, Danse, Session de travail"
              onChange={(e) => maj({ titre: e.target.value })} />
          </div>
          {avant}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={etiquette}>De</label>
              <input type="time" className={champ} value={valeur.heure_debut} onChange={(e) => maj({ heure_debut: e.target.value })} />
            </div>
            <div>
              <label className={etiquette}>À</label>
              <input type="time" className={champ} value={valeur.heure_fin} onChange={(e) => maj({ heure_fin: e.target.value })} />
            </div>
          </div>
        </div>
      </Carte>

      <Carte titre="Où et avec qui">
        <div className="space-y-4">
          <div>
            <label className={etiquette}>Salle</label>
            <select className={champ} value={valeur.salle_id ?? ""} onChange={(e) => maj({ salle_id: e.target.value || null })}>
              <option value="">À définir</option>
              {salles.filter((s) => s.actif || s.id === valeur.salle_id).map((s) => (
                <option key={s.id} value={s.id}>{s.nom}{s.capacite ? ` · ${s.capacite} places` : ""}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={etiquette}>Intervenant·es <span className="text-black/35">(plusieurs possibles)</span></label>
            <div className="flex flex-wrap gap-1.5">
              {intervenants.filter((i) => i.actif || valeur.intervenant_ids.includes(i.id)).map((i) => (
                <Puce key={i.id} actif={valeur.intervenant_ids.includes(i.id)} onClick={() => basculerIntervenant(i.id)}>
                  {nomIntervenant(i)}
                </Puce>
              ))}
              {intervenants.length === 0 && <span className="text-xs text-black/40">Ajoute d'abord des intervenant·es dans Programme.</span>}
            </div>
          </div>
        </div>
      </Carte>

      <Carte titre="Participants" sous="Choisis un ou plusieurs groupes : leurs élèves apparaissent dans la liste. Retire ou ajoute ensuite qui tu veux.">
        <div className="space-y-4">
          {parParcours.map(({ p, jours }) => (
            <div key={p.id}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: p.couleur }}>{p.nom}</p>
              <div className="space-y-2">
                {jours.map(({ jour, liste }) => {
                  const ids = liste.map((g) => g.id);
                  const tous = ids.every((id) => choisis.has(id));
                  return (
                    <div key={jour} className="flex items-start gap-1.5">
                      <button type="button" onClick={() => basculerTous(ids)} title={tous ? "Tout retirer" : "Tout le jour"}
                        className="w-16 shrink-0 pt-1.5 text-left text-xs font-semibold transition hover:underline"
                        style={{ color: tous ? VERT : "rgba(0,0,0,0.6)" }}>
                        {JOURS[jour - 1]}
                      </button>
                      <div className="flex flex-wrap gap-1.5">
                        {liste.map((g) => (
                          <Puce key={g.id} actif={choisis.has(g.id)} onClick={() => basculerGroupe(g.id)} couleur={p.couleur}>
                            <span title={horaireGroupe(g)}>{etiquetteGroupe(g)}</span>
                          </Puce>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {parParcours.length === 0 && (
            <p className="text-xs text-black/40">Aucun groupe : crée-les dans Direction → Parcours & groupes.</p>
          )}

          <ListeEleves valeur={valeur} maj={maj} eleves={eleves} catalogue={catalogue} />
        </div>
      </Carte>
    </div>
  );
}

/**
 * La liste des élèves attendus : ceux des groupes cochés + ceux ajoutés à la main,
 * moins ceux retirés. Retirer un·e élève d'un groupe le met dans « exclus »
 * (il reste dans son groupe, il n'est juste pas attendu ici).
 */
function ListeEleves({ valeur, maj, eleves, catalogue }: {
  valeur: ContenuSeance; maj: (p: Partial<ContenuSeance>) => void; eleves: EleveRef[]; catalogue: CatalogueClient;
}) {
  const [recherche, setRecherche] = useState("");
  const dansUnGroupe = (e: EleveRef) => !!e.groupe_id && valeur.groupe_ids.includes(e.groupe_id);
  const groupeDe = (e: EleveRef) => (dansUnGroupe(e) ? e.groupe_id : null);
  const abreviation = (slug: string) => catalogue.parcours.find((p) => p.slug === slug)?.abreviation || slug;

  const attendus = participantsDe(valeur, eleves);
  const idsAttendus = new Set(attendus.map((e) => e.id));
  const retires = eleves.filter((e) => valeur.exclus.includes(e.id) && dansUnGroupe(e) && !idsAttendus.has(e.id));

  const retirer = (e: EleveRef) => maj({
    eleves: valeur.eleves.filter((x) => x !== e.id),
    exclus: dansUnGroupe(e) && !valeur.exclus.includes(e.id) ? [...valeur.exclus, e.id] : valeur.exclus,
  });
  const ajouter = (e: EleveRef) => maj({
    exclus: valeur.exclus.filter((x) => x !== e.id),
    eleves: dansUnGroupe(e) || valeur.eleves.includes(e.id) ? valeur.eleves : [...valeur.eleves, e.id],
  });

  const trouves = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return [];
    return eleves.filter((e) => !idsAttendus.has(e.id) && `${e.prenom} ${e.nom}`.toLowerCase().includes(q)).slice(0, 8);
  }, [recherche, eleves, idsAttendus]);

  return (
    <div className="border-t border-black/5 pt-4">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-xs font-medium text-black/55">Élèves attendus</p>
        <p className="text-xs font-semibold" style={{ color: VERT }}>{attendus.length}</p>
      </div>

      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
        <input className={`${champ} pl-9`} value={recherche} placeholder="Ajouter un·e élève (prénom ou nom)…" onChange={(e) => setRecherche(e.target.value)} />
      </div>
      {trouves.length > 0 && (
        <div className="mt-1.5 overflow-hidden rounded-[12px] border border-black/10 bg-white">
          {trouves.map((e) => (
            <button key={e.id} type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-black/[0.03]"
              onClick={() => { ajouter(e); setRecherche(""); }}>
              <span>{e.prenom} {e.nom}</span>
              <span className="text-xs text-black/40">{e.groupe_id ? libelleGroupeId(e.groupe_id, catalogue) : abreviation(e.parcours)}{valeur.exclus.includes(e.id) ? " · retiré·e" : ""}</span>
            </button>
          ))}
        </div>
      )}

      {attendus.length > 0 ? (
        <div className="mt-3 max-h-80 overflow-y-auto rounded-[14px] border border-black/[0.06]">
          {attendus.map((e, i) => {
            const g = groupeDe(e);
            const aLaMain = valeur.eleves.includes(e.id) && !g;
            return (
              <div key={e.id} className="flex items-center justify-between gap-3 px-3.5 py-2" style={i ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : undefined}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-black">{e.prenom} {e.nom}</p>
                  <p className="truncate text-[11px]" style={{ color: aLaMain ? VERT : "rgba(0,0,0,0.4)" }}>
                    {aLaMain ? "Ajouté·e à la main" : g ? libelleGroupeId(g, catalogue) : ""}
                  </p>
                </div>
                <button type="button" onClick={() => retirer(e)} title="Retirer de la liste"
                  className="shrink-0 rounded-full p-1.5 text-black/30 transition hover:bg-red-50 hover:text-red-600"><X size={14} /></button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 rounded-[14px] px-4 py-4 text-center text-xs text-black/40" style={{ background: "rgba(0,0,0,0.025)" }}>
          Choisis un groupe ou ajoute des élèves.
        </p>
      )}

      {retires.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] text-black/40">Retiré·es (restent dans leur groupe) :</p>
          <div className="flex flex-wrap gap-1.5">
            {retires.map((e) => (
              <button key={e.id} type="button" onClick={() => ajouter(e)} title="Remettre dans la liste"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1 text-xs text-black/45 line-through decoration-black/25 transition hover:text-black hover:no-underline">
                {e.prenom} {e.nom} <RotateCcw size={11} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Étiquette courte d'un groupe dans le sélecteur : son nom, sinon ses âges (« 12–15 ans ») */
function etiquetteGroupe(g: GroupeCatalogue): string {
  if (g.nom?.trim()) return g.nom.trim();
  if (g.age_min !== null && g.age_max !== null) return `${g.age_min}–${g.age_max} ans`;
  if (g.age_min !== null) return `${g.age_min} ans +`;
  if (g.age_max !== null) return `≤ ${g.age_max} ans`;
  return horaireGroupe(g);
}

/** Corps JSON commun envoyé aux routes */
export const versApi = (v: ContenuSeance) => ({
  titre: v.titre, heure_debut: v.heure_debut, heure_fin: v.heure_fin, salle_id: v.salle_id,
  intervenant_ids: v.intervenant_ids, groupe_ids: v.groupe_ids, eleves: v.eleves, exclus: v.exclus,
});

export async function appeler(url: string, body: unknown): Promise<any> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Opération impossible");
  return d;
}