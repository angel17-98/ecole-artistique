"use client";
// app/plateforme/direction/groupes/GrilleGroupesClient.tsx
// Écran Groupes issu de la grille (03/12/2026).
// Par parcours : un bloc par jour, et dans chaque jour un groupe par tranche
// d'âge, à l'horaire de la grille. Chaque élève accepté y apparaît d'office
// (jour coché + tranche demandée). La direction peut le déplacer, puis
// « Confirmer le groupe » pour les élèves dont l'acompte est payé.

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Users, CalendarDays, ArrowRightLeft } from "lucide-react";
import { PARCOURS_LABELS, TRANCHES } from "@/lib/grille";
import { jourEffectif, trancheEffective, joursDuParcours, LIBELLE_STATUT } from "@/lib/groupes";

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";

export interface EleveGroupe {
  id: string;
  prenom: string;
  nom: string;
  age: number | null;
  parcours: string;
  statut: string;
  tranche: string | null;
  jours_possibles: string[];
  jour_attribue: string | null;
  tranche_attribuee: string | null;
  pack: boolean;
}

const PARCOURS = ["full-artist", "comedie-musicale"] as const;

const STYLE_STATUT: Record<string, { bg: string; color: string }> = {
  validee: { bg: "rgba(185,151,83,0.12)", color: "rgb(146,95,14)" },
  place_reservee: { bg: "rgba(24,95,165,0.08)", color: "rgb(24,95,165)" },
  groupe_confirme: { bg: "rgba(22,92,71,0.1)", color: VERT },
  inscrit: { bg: "rgba(22,92,71,0.16)", color: VERT },
};

function Pastille({ statut }: { statut: string }) {
  const s = STYLE_STATUT[statut] ?? { bg: "rgba(0,0,0,0.05)", color: "rgba(0,0,0,0.5)" };
  return (
    <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: s.bg, color: s.color }}>
      {LIBELLE_STATUT[statut] ?? statut}
    </span>
  );
}

export default function GrilleGroupesClient({ eleves, capacite }: { eleves: EleveGroupe[]; capacite: number }) {
  const router = useRouter();
  const [parcours, setParcours] = useState<(typeof PARCOURS)[number]>("full-artist");
  const [enCours, setEnCours] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const montrer = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const appeler = async (cle: string, corps: object, succes: (d: any) => string) => {
    setEnCours(cle);
    try {
      const r = await fetch("/api/direction/groupes-grille", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corps),
      });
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

  const duParcours = useMemo(() => eleves.filter((e) => e.parcours === parcours), [eleves, parcours]);
  const jours = joursDuParcours(parcours);
  const sansJour = duParcours.filter((e) => !jourEffectif(e) || !trancheEffective(e));
  const membres = (jour: string, tranche: string) =>
    duParcours.filter((e) => jourEffectif(e) === jour && trancheEffective(e) === tranche);

  // Toutes les destinations possibles pour « Déplacer »
  const destinations = jours.flatMap((j) => TRANCHES.map((t) => ({ valeur: `${j.id}|${t.id}`, label: `${j.label} ${t.horaire} · ${t.label}` })));

  const placer = (e: EleveGroupe, valeur: string) => {
    const [jour, tranche] = valeur.split("|");
    if (["groupe_confirme", "inscrit"].includes(e.statut)
      && !confirm(`${e.prenom} a déjà reçu son groupe. Le déplacer ? La famille recevra un mail avec le nouveau jour et le nouvel horaire (statut et paiements inchangés).`)) return;
    appeler(`placer-${e.id}`, { action: "placer", candidatureId: e.id, jour, tranche }, (d) =>
      d.mailEnvoye ? `${e.prenom} déplacé·e · famille prévenue par mail ✓` : `${e.prenom} placé·e ✓`);
  };

  const LigneEleve = ({ e }: { e: EleveGroupe }) => {
    const jour = jourEffectif(e);
    const tranche = trancheEffective(e);
    const deplace = (e.tranche_attribuee && e.tranche_attribuee !== e.tranche) || (e.jour_attribue && !e.jours_possibles.includes(e.jour_attribue));
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[12px] bg-white px-3 py-2" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
        <Link href={`/plateforme/direction/candidatures/${e.id}`} className="min-w-0 flex-1 text-sm font-semibold text-black hover:underline">
          {e.prenom} {e.nom}
          {e.age ? <span className="ml-1.5 text-xs font-normal text-black/40">{e.age} ans</span> : null}
          {e.pack ? <span className="ml-1.5 text-[10px] font-semibold" style={{ color: OR }}>Pack</span> : null}
        </Link>
        <Pastille statut={e.statut} />
        {deplace && (
          <span className="text-[10px] text-black/40">
            demandé : {TRANCHES.find((t) => t.id === e.tranche)?.label ?? "—"}, {e.jours_possibles.join(" / ") || "—"}
          </span>
        )}
        <label className="flex items-center gap-1 text-black/35" title="Déplacer dans un autre groupe">
          <ArrowRightLeft size={12} />
          <select
            value={jour && tranche ? `${jour}|${tranche}` : ""}
            disabled={enCours === `placer-${e.id}`}
            onChange={(ev) => ev.target.value && placer(e, ev.target.value)}
            className="max-w-[170px] rounded-[8px] border border-black/10 bg-white px-1.5 py-1 text-[11px] text-black/70"
          >
            {!(jour && tranche) && <option value="">Choisir…</option>}
            {destinations.map((d) => (
              <option key={d.valeur} value={d.valeur}>{d.label}</option>
            ))}
          </select>
        </label>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      {toast && (
        <div className="fixed right-6 top-6 z-50 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
          style={{ background: toast.ok ? VERT : "rgb(220,38,38)" }}>
          {toast.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />} {toast.msg}
        </div>
      )}

      <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Groupes</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-black/55">
        Chaque élève accepté apparaît dans le groupe de son jour et de sa tranche d'âge. Déplace-le si besoin, puis
        confirme le groupe : les élèves dont l'acompte est payé passent à « Groupe confirmé » et reçoivent un mail
        avec leur jour et leur horaire. Capacité : {capacite} élèves par groupe.
      </p>

      {/* Parcours */}
      <div className="mt-6 flex gap-2">
        {PARCOURS.map((p) => {
          const n = eleves.filter((e) => e.parcours === p).length;
          return (
            <button key={p} type="button" onClick={() => setParcours(p)}
              className="rounded-full px-4 py-2 text-sm font-semibold transition"
              style={parcours === p ? { background: VERT, color: "white" } : { background: "white", color: "rgba(0,0,0,0.6)", border: "1px solid rgba(0,0,0,0.08)" }}>
              {PARCOURS_LABELS[p]} <span className="opacity-60">· {n}</span>
            </button>
          );
        })}
      </div>

      {/* Jour à choisir */}
      {sansJour.length > 0 && (
        <section className="mt-6 rounded-[20px] p-5" style={{ background: "rgba(185,151,83,0.08)", border: "1px solid rgba(185,151,83,0.25)" }}>
          <p className="text-sm font-bold text-black">Jour à choisir · {sansJour.length}</p>
          <p className="mt-0.5 text-xs text-black/50">Ces élèves ont coché plusieurs jours (ou aucun groupe ne correspond) : choisis leur groupe.</p>
          <div className="mt-3 space-y-2">
            {sansJour.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1"><LigneEleve e={e} /></div>
                {trancheEffective(e) && e.jours_possibles.map((j) => (
                  <button key={j} type="button" disabled={!!enCours}
                    onClick={() => placer(e, `${j}|${trancheEffective(e)}`)}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" style={{ background: VERT }}>
                    {joursDuParcours(parcours).find((x) => x.id === j)?.label ?? j}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Grille : un bloc par jour */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {jours.map((j) => (
          <section key={j.id} className="rounded-[24px] bg-white p-5" style={{ border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-black">
              <CalendarDays size={17} style={{ color: VERT }} /> {j.label}
            </h2>
            <div className="mt-4 space-y-4">
              {TRANCHES.map((t) => {
                const liste = membres(j.id, t.id);
                const payes = liste.filter((e) => e.statut === "place_reservee").length;
                const confirmes = liste.filter((e) => ["groupe_confirme", "inscrit"].includes(e.statut)).length;
                const plein = liste.length >= capacite;
                const cle = `confirmer-${j.id}-${t.id}`;
                return (
                  <div key={t.id} className="rounded-[16px] p-4" style={{ background: "rgb(249,250,249)", border: "1px solid rgba(0,0,0,0.05)" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-black">{t.label} <span className="font-normal text-black/45">· {t.horaire}</span></p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px]" style={{ color: plein ? "rgb(220,38,38)" : "rgba(0,0,0,0.45)" }}>
                          <Users size={11} /> {liste.length} / {capacite}
                          {confirmes > 0 && <span className="ml-1" style={{ color: VERT }}>· {confirmes} confirmé{confirmes > 1 ? "s" : ""}</span>}
                        </p>
                      </div>
                      <button type="button" disabled={payes === 0 || !!enCours}
                        onClick={() => {
                          if (!confirm(`Confirmer le groupe ${j.label} ${t.horaire} · ${t.label} ?\n\n${payes} élève${payes > 1 ? "s" : ""} (acompte payé) recevr${payes > 1 ? "ont" : "a"} un mail avec le jour et l'horaire.`)) return;
                          appeler(cle, { action: "confirmer", parcours, jour: j.id, tranche: t.id }, (d) =>
                            `${d.confirmes} élève${d.confirmes > 1 ? "s" : ""} confirmé${d.confirmes > 1 ? "s" : ""}${d.ignores ? ` · ${d.ignores} sans acompte, non confirmé${d.ignores > 1 ? "s" : ""}` : ""}`);
                        }}
                        className="rounded-full px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-30"
                        style={{ background: VERT }}>
                        {enCours === cle ? "Confirmation…" : payes > 0 ? `Confirmer le groupe (${payes})` : "Confirmer le groupe"}
                      </button>
                    </div>
                    {liste.length > 0 ? (
                      <div className="mt-3 space-y-1.5">
                        {liste.map((e) => <LigneEleve key={e.id} e={e} />)}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-black/35">Personne pour l'instant.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}