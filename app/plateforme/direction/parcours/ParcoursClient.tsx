"use client";
// app/plateforme/direction/parcours/ParcoursClient.tsx
// Direction → Parcours & groupes (03/12/2026).
// À gauche les parcours, à droite la fiche du parcours choisi et ses groupes.
// Fiche et groupes se modifient dans le même panneau latéral que le Planning.

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, CheckCircle2, Copy, Eye, EyeOff, Pencil, Plus, Trash2, Users, XCircle } from "lucide-react";
import {
  agesTexte, ETATS_INSCRIPTIONS, euros, horaireGroupe, JOURS, nomGroupe, TYPES_PARCOURS,
  type GroupeCatalogue, type Critere, type OptionParcours, type ParcoursCatalogue, type TypeParcours,
} from "@/lib/catalogue";
import CriteresEvaluation from "./CriteresEvaluation";
import { appeler, boutonPrincipal, boutonSecondaire, Carte, champ, etiquette, OR, VERT } from "../planning/EditeurSeance";
import { Panneau, Pied } from "../planning/PlanningDirectionClient";

const ROUGE = "rgb(200,40,40)";
const BORDURE = { border: "1px solid rgba(0,0,0,0.06)" };
const COULEURS = ["rgb(22,92,71)", "rgb(185,151,83)", "rgb(170,85,60)", "rgb(52,88,130)", "rgb(132,104,168)", "rgb(60,130,120)"];
type Toast = { ok: boolean; msg: string } | null;

export default function ParcoursClient({ parcours, groupes, criteres, capaciteDefaut, elevesParParcours, elevesParGroupe, selectionInitiale }: {
  parcours: ParcoursCatalogue[];
  groupes: GroupeCatalogue[];
  criteres: Critere[];
  capaciteDefaut: number;
  elevesParParcours: Record<string, number>;
  elevesParGroupe: Record<string, number>;
  selectionInitiale: string | null;
}) {
  const router = useRouter();
  const [voirArchives, setVoirArchives] = useState(false);
  const visibles = parcours.filter((p) => voirArchives || !p.archive);
  const [choisi, setChoisi] = useState<string | null>(
    parcours.find((p) => p.slug === selectionInitiale || p.id === selectionInitiale)?.id ?? visibles[0]?.id ?? null,
  );
  const [fiche, setFiche] = useState<Partial<ParcoursCatalogue> | null>(null);
  const [groupe, setGroupe] = useState<Partial<GroupeCatalogue> | null>(null);
  const [toast, setToastBrut] = useState<Toast>(null);
  const setToast = (t: Toast) => { setToastBrut(t); if (t) setTimeout(() => setToastBrut(null), 3500); };

  const p = parcours.find((x) => x.id === choisi) ?? null;
  const groupesDe = (id: string) => groupes.filter((g) => g.parcours_id === id && !g.archive);

  const agir = async (body: object, msg: string, apres?: () => void) => {
    try { await appeler("/api/direction/catalogue", body); setToast({ ok: true, msg }); apres?.(); router.refresh(); }
    catch (e) { setToast({ ok: false, msg: e instanceof Error ? e.message : "Erreur" }); }
  };

  return (
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      {toast && (
        <div className="fixed right-6 z-[950] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
          style={{ top: 100, background: toast.ok ? VERT : ROUGE }}>
          {toast.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Parcours & groupes</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-black/55">
            Le catalogue de l'école : prix, inscription, dossier demandé, affichage sur le site et groupes de chaque parcours.
            Ouvrir un nouveau parcours se fait ici, sans toucher au code.
          </p>
        </div>
        <button onClick={() => setFiche(nouveauParcours(parcours.length + 1))} className={boutonPrincipal} style={{ background: VERT }}>
          <Plus size={15} /> Nouveau parcours
        </button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* ── Liste des parcours ── */}
        <div>
          <div className="space-y-2">
            {visibles.map((x) => {
              const etat = ETATS_INSCRIPTIONS[x.inscriptions];
              const actif = x.id === choisi;
              return (
                <button key={x.id} onClick={() => setChoisi(x.id)}
                  className={`flex w-full items-stretch overflow-hidden rounded-[18px] bg-white text-left transition hover:shadow-md ${x.archive ? "opacity-50" : ""}`}
                  style={{ border: `1.5px solid ${actif ? x.couleur : "rgba(0,0,0,0.06)"}` }}>
                  <span className="w-1.5 shrink-0" style={{ background: x.couleur }} />
                  <span className="min-w-0 flex-1 px-4 py-3">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-black">{x.nom}</span>
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: etat.fond, color: etat.couleur }}>{etat.label}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-black/45">{TYPES_PARCOURS[x.type].label} · {euros(x.prix)}</span>
                    <span className="mt-1.5 flex items-center gap-3 text-[11px] text-black/40">
                      <span>{groupesDe(x.id).length} groupe(s)</span>
                      <span>{elevesParParcours[x.slug] ?? 0} demande(s)</span>
                      <span className="flex items-center gap-1">{x.visible_site ? <><Eye size={11} /> sur le site</> : <><EyeOff size={11} /> masqué</>}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {parcours.some((x) => x.archive) && (
            <button onClick={() => setVoirArchives(!voirArchives)} className="mt-3 text-xs font-medium text-black/45 underline-offset-2 hover:underline">
              {voirArchives ? "Masquer les parcours archivés" : `Voir les parcours archivés (${parcours.filter((x) => x.archive).length})`}
            </button>
          )}
        </div>

        {/* ── Détail du parcours choisi ── */}
        {p ? (
          <Detail p={p} groupes={groupesDe(p.id)} archives={groupes.filter((g) => g.parcours_id === p.id && g.archive)}
            autres={parcours.filter((x) => x.id !== p.id && groupesDe(x.id).length > 0)}
            capaciteDefaut={capaciteDefaut} elevesParGroupe={elevesParGroupe} nbDemandes={elevesParParcours[p.slug] ?? 0}
            modifier={() => setFiche(p)} ajouterGroupe={() => setGroupe(nouveauGroupe(p.id, groupesDe(p.id)))}
            modifierGroupe={(g) => setGroupe(g)} agir={agir} />
        ) : (
          <div className="rounded-[20px] bg-white px-6 py-16 text-center text-sm text-black/40" style={BORDURE}>
            Aucun parcours. Crée le premier avec « Nouveau parcours ».
          </div>
        )}
      </div>

      {fiche && (
        <FicheParcours valeur={fiche} criteres={criteres} fermer={() => { setFiche(null); router.refresh(); }}
          enregistrer={(v) => agir({ action: "parcours_enregistrer", parcours: v }, v.id ? "Fiche enregistrée" : "Parcours créé", () => setFiche(null))} />
      )}
      {groupe && p && (
        <FicheGroupe valeur={groupe} parcours={p} capaciteDefaut={capaciteDefaut} fermer={() => setGroupe(null)}
          enregistrer={(v) => agir({ action: "groupe_enregistrer", groupe: v }, v.id ? "Groupe enregistré" : "Groupe ajouté", () => setGroupe(null))} />
      )}
    </div>
  );
}

// ── Détail d'un parcours ────────────────────────────────────────────────────

function Detail({ p, groupes, archives, autres, capaciteDefaut, elevesParGroupe, nbDemandes, modifier, ajouterGroupe, modifierGroupe, agir }: {
  p: ParcoursCatalogue; groupes: GroupeCatalogue[]; archives: GroupeCatalogue[]; autres: ParcoursCatalogue[];
  capaciteDefaut: number; elevesParGroupe: Record<string, number>; nbDemandes: number;
  modifier: () => void; ajouterGroupe: () => void; modifierGroupe: (g: GroupeCatalogue) => void;
  agir: (body: object, msg: string, apres?: () => void) => Promise<void>;
}) {
  const [copierDe, setCopierDe] = useState(autres[0]?.id ?? "");
  const etat = ETATS_INSCRIPTIONS[p.inscriptions];
  const evals = p.criteres.map((c) => c.label);
  const parJour = useMemo(() => JOURS.map((j, i) => ({ j, liste: groupes.filter((g) => g.jour === i + 1) })).filter((x) => x.liste.length), [groupes]);
  const places = groupes.reduce((s, g) => s + (g.capacite ?? capaciteDefaut), 0);
  const inscrits = groupes.reduce((s, g) => s + (elevesParGroupe[g.id] ?? 0), 0);

  const infos: { l: string; v: string }[] = [
    { l: "Prix de l'année", v: euros(p.prix) + (p.options.length ? ` · options : ${p.options.map((o) => `${o.libelle} (+${euros(o.prix)})`).join(", ")}` : "") },
    { l: "Inscription", v: `${TYPES_PARCOURS[p.type].label}${p.acompte ? " · acompte demandé" : " · sans acompte"}` },
    { l: "Âges", v: agesTexte(p.age_min, p.age_max, p.age_sur_niveau) },
    { l: "Dossier", v: [evals.length ? `Auto-évaluation : ${evals.join(", ")}` : "Pas d'auto-évaluation", p.video_requise ? "vidéo demandée" : null].filter(Boolean).join(" · ") },
    { l: "Inscriptions", v: `${etat.label}${p.inscriptions_debut ? ` · du ${dateFr(p.inscriptions_debut)}` : ""}${p.inscriptions_fin ? ` au ${dateFr(p.inscriptions_fin)}` : ""}` },
    { l: "Site", v: p.visible_site ? "Affiché sur le site" : "Masqué sur le site" },
  ];

  return (
    <div className="space-y-5">
      <nav aria-label="Ce parcours" className="flex gap-7 border-b border-black/10">
        <span aria-current="page" className="-mb-px border-b-[3px] pb-3 text-sm font-semibold text-black" style={{ borderColor: VERT }}>Infos pratiques</span>
        {(p.type === "annuel_candidature" || p.type === "annuel_direct") && (
          <Link href={`/plateforme/direction/parcours/${p.slug}`} className="pb-3 text-sm font-medium text-black/60 transition hover:text-black">Page publique</Link>
        )}
      </nav>
      <section className="overflow-hidden rounded-[20px] bg-white" style={BORDURE}>
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-5" style={{ borderTop: `4px solid ${p.couleur}` }}>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: p.couleur }}>{p.abreviation} · {TYPES_PARCOURS[p.type].label}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-black">{p.nom}</h2>
            {p.accroche && <p className="mt-1 max-w-xl text-sm leading-6 text-black/55">{p.accroche}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={modifier} className={boutonSecondaire}><Pencil size={14} /> Modifier la fiche</button>
            <button title={p.archive ? "Réactiver" : "Archiver"} className={boutonSecondaire}
              onClick={() => (p.archive || confirm(`Archiver « ${p.nom} » ? Il disparaît du site et des listes, sans rien perdre. Tu pourras le réactiver.`))
                && agir({ action: "parcours_archiver", id: p.id, archive: !p.archive }, p.archive ? "Parcours réactivé" : "Parcours archivé")}>
              <Archive size={14} /> {p.archive ? "Réactiver" : "Archiver"}
            </button>
            {nbDemandes === 0 && (
              <button title="Supprimer" className="rounded-full p-2.5 text-black/30 transition hover:bg-red-50 hover:text-red-600"
                onClick={() => confirm(`Supprimer définitivement « ${p.nom} » et ses groupes ?`) && agir({ action: "parcours_supprimer", id: p.id }, "Parcours supprimé")}>
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
        <dl className="grid gap-px md:grid-cols-2" style={{ background: "rgba(0,0,0,0.05)", borderTop: "1px solid rgba(0,0,0,0.05)" }}>
          {infos.map((i) => (
            <div key={i.l} className="bg-white px-6 py-3.5">
              <dt className="text-xs text-black/45">{i.l}</dt>
              <dd className="mt-0.5 text-sm text-black">{i.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-[20px] bg-white" style={BORDURE}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4" style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
          <div>
            <p className="text-sm font-semibold text-black">Groupes</p>
            <p className="text-xs text-black/45">{groupes.length} groupe(s) · {inscrits} élève(s) placé(s) · {places} places</p>
          </div>
          <button onClick={ajouterGroupe} className={boutonPrincipal} style={{ background: VERT }}><Plus size={15} /> Ajouter un groupe</button>
        </div>

        {groupes.length === 0 && (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-black/45">Pas encore de groupe pour ce parcours.</p>
            {autres.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-black/45">Recopier les groupes de</span>
                <select className={`${champ} !w-auto !py-1.5`} value={copierDe} onChange={(e) => setCopierDe(e.target.value)}>
                  {autres.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
                </select>
                <button className={`${boutonSecondaire} !py-1.5`} onClick={() => agir({ action: "groupes_copier", source_id: copierDe, cible_id: p.id }, "Groupes recopiés")}>
                  <Copy size={13} /> Recopier
                </button>
              </div>
            )}
          </div>
        )}

        {parJour.map(({ j, liste }) => (
          <div key={j}>
            <p className="px-6 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">{j}</p>
            {liste.map((g) => {
              const n = elevesParGroupe[g.id] ?? 0;
              const cap = g.capacite ?? capaciteDefaut;
              const plein = n >= cap;
              return (
                <div key={g.id} className="flex flex-wrap items-center gap-4 px-6 py-3" style={{ borderTop: "1px solid rgba(0,0,0,0.04)" }}>
                  <div className="w-28 shrink-0 text-sm font-semibold" style={{ color: VERT }}>{horaireGroupe(g)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-black">{g.nom?.trim() || agesTexte(g.age_min, g.age_max)}</p>
                    <p className="text-xs text-black/45">{[g.nom?.trim() ? agesTexte(g.age_min, g.age_max) : null, !g.ouvert ? "fermé aux nouvelles inscriptions" : null].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex w-40 items-center gap-2">
                    <Users size={13} className="text-black/30" />
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: "rgba(0,0,0,0.06)" }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (n / cap) * 100)}%`, background: plein ? ROUGE : VERT }} />
                    </div>
                    <span className="w-12 text-right text-xs font-medium" style={{ color: plein ? ROUGE : "rgba(0,0,0,0.6)" }}>{n}/{cap}</span>
                  </div>
                  <div className="flex gap-1">
                    <button title="Modifier" className="rounded-full p-2 text-black/40 transition hover:bg-black/5 hover:text-black" onClick={() => modifierGroupe(g)}><Pencil size={14} /></button>
                    <button title={n > 0 ? "Archiver" : "Supprimer"} className="rounded-full p-2 text-black/30 transition hover:bg-red-50 hover:text-red-600"
                      onClick={() => n > 0
                        ? confirm("Ce groupe a des élèves : l'archiver ? (il disparaît des listes, les élèves gardent leur place en attendant d'être déplacés)") && agir({ action: "groupe_archiver", id: g.id, archive: true }, "Groupe archivé")
                        : confirm(`Supprimer le groupe « ${nomGroupe(g)} » ?`) && agir({ action: "groupe_supprimer", id: g.id }, "Groupe supprimé")}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        {archives.length > 0 && (
          <div className="px-6 py-3 text-xs text-black/40" style={{ borderTop: "1px solid rgba(0,0,0,0.05)" }}>
            Archivés : {archives.map((g) => (
              <button key={g.id} className="ml-2 underline-offset-2 hover:underline" onClick={() => agir({ action: "groupe_archiver", id: g.id, archive: false }, "Groupe réactivé")}>
                {nomGroupe(g)} ↺
              </button>
            ))}
          </div>
        )}
        <div className="h-2" />
      </section>
    </div>
  );
}

// ── Fiche d'un parcours (panneau) ───────────────────────────────────────────

function nouveauParcours(ordre: number): Partial<ParcoursCatalogue> {
  return {
    nom: "", abreviation: "", type: "annuel_candidature", accroche: "", description: "", prix: 0, options: [], acompte: true,
    age_min: 12, age_max: null, age_sur_niveau: false, evaluations: [], video_requise: false, video_consigne: "",
    visible_site: false, inscriptions: "fermees", inscriptions_debut: null, inscriptions_fin: null,
    couleur: COULEURS[(ordre - 1) % COULEURS.length], ordre,
  };
}

function Interrupteur({ titre, aide, valeur, onChange }: { titre: string; aide?: string; valeur: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!valeur)} className="flex w-full items-center justify-between gap-4 text-left">
      <span>
        <span className="block text-sm font-medium text-black">{titre}</span>
        {aide && <span className="block text-xs text-black/45">{aide}</span>}
      </span>
      <span className="relative h-6 w-11 shrink-0 rounded-full transition" style={{ background: valeur ? VERT : "rgba(0,0,0,0.15)" }}>
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: valeur ? 22 : 2 }} />
      </span>
    </button>
  );
}

const nombreOuVide = (v: string) => (v === "" ? null : Number(v));

function FicheParcours({ valeur, criteres, fermer, enregistrer }: {
  valeur: Partial<ParcoursCatalogue>; criteres: Critere[]; fermer: () => void; enregistrer: (v: Partial<ParcoursCatalogue>) => void;
}) {
  const [v, setV] = useState<Partial<ParcoursCatalogue>>({ ...valeur });
  const maj = (p: Partial<ParcoursCatalogue>) => setV({ ...v, ...p });
  const options = v.options ?? [];
  const majOption = (i: number, o: Partial<OptionParcours>) => maj({ options: options.map((x, j) => (j === i ? { ...x, ...o } : x)) });

  return (
    <Panneau surtitre={v.id ? "Fiche du parcours" : "Nouveau parcours"} titre={v.nom || "Sans nom"}
      sous={v.id ? "Les changements s'appliquent aux nouvelles inscriptions." : "Tu pourras ajouter ses groupes ensuite."} fermer={fermer}>
      <div className="space-y-4">
        <Carte titre="Présentation">
          <div className="space-y-4">
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <div><label className={etiquette}>Nom</label><input className={champ} value={v.nom ?? ""} placeholder="ex. Stage Dancer" onChange={(e) => maj({ nom: e.target.value })} /></div>
              <div><label className={etiquette}>Abréviation</label><input className={champ} value={v.abreviation ?? ""} placeholder="SD" maxLength={6} onChange={(e) => maj({ abreviation: e.target.value })} /></div>
            </div>
            <div>
              <label className={etiquette}>Couleur</label>
              <div className="flex gap-2">
                {COULEURS.map((c) => (
                  <button key={c} type="button" onClick={() => maj({ couleur: c })} className="h-8 w-8 rounded-full transition"
                    style={{ background: c, boxShadow: v.couleur === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : "none" }} />
                ))}
              </div>
            </div>
            {v.id && v.slug ? (
              <p className="text-xs leading-5 text-black/55">
                L&apos;accroche, la présentation, la photo et le programme s&apos;écrivent dans l&apos;onglet « Page publique » du parcours.
              </p>
            ) : (
              <>
                <div><label className={etiquette}>Accroche (une phrase pour le site)</label><input className={champ} value={v.accroche ?? ""} onChange={(e) => maj({ accroche: e.target.value })} /></div>
                <div><label className={etiquette}>Présentation</label><textarea className={champ} rows={4} value={v.description ?? ""} onChange={(e) => maj({ description: e.target.value })} /></div>
              </>
            )}
          </div>
        </Carte>

        <Carte titre="Inscription">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(TYPES_PARCOURS) as TypeParcours[]).map((t) => (
                <button key={t} type="button" onClick={() => maj({ type: t })} className="rounded-[14px] bg-white px-3.5 py-2.5 text-left transition"
                  style={{ border: `1.5px solid ${v.type === t ? VERT : "rgba(0,0,0,0.08)"}` }}>
                  <span className="block text-sm font-semibold" style={{ color: v.type === t ? VERT : "black" }}>{TYPES_PARCOURS[t].label}</span>
                  <span className="block text-[11px] leading-4 text-black/45">{TYPES_PARCOURS[t].aide}</span>
                </button>
              ))}
            </div>
            <div>
              <label className={etiquette}>Inscriptions</label>
              <div className="inline-flex rounded-full p-1" style={{ background: "rgba(0,0,0,0.04)" }}>
                {(Object.keys(ETATS_INSCRIPTIONS) as (keyof typeof ETATS_INSCRIPTIONS)[]).map((e) => (
                  <button key={e} type="button" onClick={() => maj({ inscriptions: e })} className="rounded-full px-4 py-1.5 text-xs font-semibold transition"
                    style={v.inscriptions === e ? { background: "white", color: VERT, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "rgba(0,0,0,0.5)" }}>
                    {ETATS_INSCRIPTIONS[e].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={etiquette}>Ouverture le</label><input type="date" className={champ} value={v.inscriptions_debut ?? ""} onChange={(e) => maj({ inscriptions_debut: e.target.value || null })} /></div>
              <div><label className={etiquette}>Clôture le (facultatif)</label><input type="date" className={champ} value={v.inscriptions_fin ?? ""} onChange={(e) => maj({ inscriptions_fin: e.target.value || null })} /></div>
            </div>
            <Interrupteur titre="Affiché sur le site" aide="Page des parcours et formulaire d'inscription" valeur={!!v.visible_site} onChange={(b) => maj({ visible_site: b })} />
          </div>
        </Carte>

        <Carte titre="Prix">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={etiquette}>Prix de l'année (€)</label><input type="number" min={0} step="0.01" className={champ} value={v.prix ?? 0} onChange={(e) => maj({ prix: Number(e.target.value) })} /></div>
            </div>
            <Interrupteur titre="Acompte à l'acceptation" aide="Pourcentage réglé dans Réglages" valeur={v.acompte !== false} onChange={(b) => maj({ acompte: b })} />
            <div>
              <label className={etiquette}>Options payantes</label>
              <div className="space-y-2">
                {options.map((o, i) => (
                  <div key={i} className="grid grid-cols-[1fr_110px_auto] gap-2">
                    <input className={champ} value={o.libelle} placeholder="ex. Pack Studio & Artistes" onChange={(e) => majOption(i, { libelle: e.target.value })} />
                    <input type="number" min={0} className={champ} value={o.prix} onChange={(e) => majOption(i, { prix: Number(e.target.value) })} />
                    <button type="button" className="rounded-full p-2 text-black/30 hover:bg-red-50 hover:text-red-600" onClick={() => maj({ options: options.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
                  </div>
                ))}
                <button type="button" className="text-xs font-semibold" style={{ color: VERT }} onClick={() => maj({ options: [...options, { cle: "", libelle: "", prix: 0 }] })}>
                  + Ajouter une option
                </button>
              </div>
            </div>
          </div>
        </Carte>

        <Carte titre="Âges et dossier">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={etiquette}>Âge minimum</label><input type="number" min={0} className={champ} value={v.age_min ?? ""} onChange={(e) => maj({ age_min: nombreOuVide(e.target.value) })} /></div>
              <div><label className={etiquette}>Âge maximum</label><input type="number" min={0} className={champ} value={v.age_max ?? ""} placeholder="aucun" onChange={(e) => maj({ age_max: nombreOuVide(e.target.value) })} /></div>
            </div>
            <Interrupteur titre="Plus jeune accepté sur niveau" valeur={!!v.age_sur_niveau} onChange={(b) => maj({ age_sur_niveau: b })} />
            <div>
              <label className={etiquette}>Auto-évaluation demandée dans le dossier</label>
              <CriteresEvaluation criteres={criteres} choisis={v.evaluations ?? []} onChange={(evaluations) => maj({ evaluations })} />
            </div>
            <Interrupteur titre="Vidéo demandée" valeur={!!v.video_requise} onChange={(b) => maj({ video_requise: b })} />
            {v.video_requise && (
              <div><label className={etiquette}>Consigne pour la vidéo</label>
                <textarea className={champ} rows={2} value={v.video_consigne ?? ""} placeholder="ex. 1 à 2 minutes de danse, style libre" onChange={(e) => maj({ video_consigne: e.target.value })} /></div>
            )}
          </div>
        </Carte>

        <Pied>
          <button onClick={() => enregistrer(v)} disabled={!v.nom?.trim()} className={boutonPrincipal} style={{ background: VERT }}>
            {v.id ? "Enregistrer" : "Créer le parcours"}
          </button>
          <button onClick={fermer} className={boutonSecondaire}>Annuler</button>
        </Pied>
      </div>
    </Panneau>
  );
}

// ── Fiche d'un groupe (panneau) ─────────────────────────────────────────────

function nouveauGroupe(parcoursId: string, existants: GroupeCatalogue[]): Partial<GroupeCatalogue> {
  const dernier = existants.at(-1);
  return {
    parcours_id: parcoursId, nom: "", jour: dernier?.jour ?? 2, heure_debut: dernier?.heure_debut ?? "17:00",
    heure_fin: dernier?.heure_fin ?? "19:00", age_min: null, age_max: null, capacite: null, ouvert: true,
  };
}

function FicheGroupe({ valeur, parcours, capaciteDefaut, fermer, enregistrer }: {
  valeur: Partial<GroupeCatalogue>; parcours: ParcoursCatalogue; capaciteDefaut: number;
  fermer: () => void; enregistrer: (v: Partial<GroupeCatalogue>) => void;
}) {
  const [v, setV] = useState<Partial<GroupeCatalogue>>({ ...valeur });
  const maj = (p: Partial<GroupeCatalogue>) => setV({ ...v, ...p });
  const apercu = nomGroupe({ nom: v.nom ?? null, jour: v.jour ?? 1, age_min: v.age_min ?? null, age_max: v.age_max ?? null });

  return (
    <Panneau surtitre={parcours.nom} titre={v.id ? "Modifier le groupe" : "Nouveau groupe"} sous={apercu} fermer={fermer}>
      <div className="space-y-4">
        <Carte titre="Quand">
          <div className="space-y-4">
            <div>
              <label className={etiquette}>Jour</label>
              <div className="flex flex-wrap gap-1.5">
                {JOURS.map((j, i) => (
                  <button key={j} type="button" onClick={() => maj({ jour: i + 1 })} className="rounded-full border px-3 py-1.5 text-xs font-medium transition"
                    style={v.jour === i + 1 ? { background: VERT, borderColor: VERT, color: "white" } : { borderColor: "rgba(0,0,0,0.1)", color: "rgba(0,0,0,0.6)" }}>
                    {j}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={etiquette}>De</label><input type="time" className={champ} value={v.heure_debut ?? ""} onChange={(e) => maj({ heure_debut: e.target.value })} /></div>
              <div><label className={etiquette}>À</label><input type="time" className={champ} value={v.heure_fin ?? ""} onChange={(e) => maj({ heure_fin: e.target.value })} /></div>
            </div>
          </div>
        </Carte>

        <Carte titre="Pour qui">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={etiquette}>Âge minimum</label><input type="number" min={0} className={champ} value={v.age_min ?? ""} placeholder="aucun" onChange={(e) => maj({ age_min: nombreOuVide(e.target.value) })} /></div>
              <div><label className={etiquette}>Âge maximum</label><input type="number" min={0} className={champ} value={v.age_max ?? ""} placeholder="aucun" onChange={(e) => maj({ age_max: nombreOuVide(e.target.value) })} /></div>
            </div>
            <div>
              <label className={etiquette}>Nom du groupe (facultatif)</label>
              <input className={champ} value={v.nom ?? ""} placeholder={nomGroupe({ nom: null, jour: v.jour ?? 1, age_min: v.age_min ?? null, age_max: v.age_max ?? null })} onChange={(e) => maj({ nom: e.target.value })} />
              <p className="mt-1 text-[11px] text-black/40">Laissé vide, le nom est fait du jour et des âges.</p>
            </div>
          </div>
        </Carte>

        <Carte titre="Places">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={etiquette}>Capacité</label>
                <input type="number" min={1} className={champ} value={v.capacite ?? ""} placeholder={`${capaciteDefaut} (réglage général)`} onChange={(e) => maj({ capacite: nombreOuVide(e.target.value) })} /></div>
            </div>
            <Interrupteur titre="Ouvert aux nouvelles inscriptions" aide="Fermé : le groupe continue mais n'accepte plus de nouveaux élèves" valeur={v.ouvert !== false} onChange={(b) => maj({ ouvert: b })} />
          </div>
        </Carte>

        <Pied>
          <button onClick={() => enregistrer(v)} className={boutonPrincipal} style={{ background: VERT }}>{v.id ? "Enregistrer" : "Ajouter le groupe"}</button>
          <button onClick={fermer} className={boutonSecondaire}>Annuler</button>
        </Pied>
      </div>
    </Panneau>
  );
}

function dateFr(d: string) {
  return new Date(d + "T12:00:00Z").toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}