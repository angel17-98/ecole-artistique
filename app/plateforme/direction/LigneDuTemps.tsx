"use client";
// app/plateforme/direction/LigneDuTemps.tsx
// Ligne du temps de l'accueil direction (03/12/2026).
// Frise de 12 mois (décalable de 3 mois en 3 mois) avec :
//   • les jalons de la direction (table `jalons`), modifiables d'un clic ;
//   • les dates clés du calendrier de l'école (rentrée, spectacle…), en lecture seule.
// En dessous : les prochaines échéances avec un compte à rebours.

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Check, Pencil, X, Trash2, CalendarDays } from "lucide-react";

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";
const ROUGE = "rgb(220,80,70)";

export interface Jalon {
  id: string;
  titre: string;
  date: string;          // "AAAA-MM-JJ"
  categorie: "site" | "inscriptions" | "ecole" | "admin";
  fait: boolean;
  note: string | null;
}

export interface Repere {
  titre: string;
  date: string;
}

const CATEGORIES: Record<Jalon["categorie"], { label: string; couleur: string }> = {
  site:         { label: "Site & lancement", couleur: "rgb(120,190,160)" },
  inscriptions: { label: "Inscriptions",     couleur: "rgb(214,178,104)" },
  ecole:        { label: "Année scolaire",   couleur: "rgb(132,170,215)" },
  admin:        { label: "Administratif",    couleur: "rgb(190,160,215)" },
};

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

// ─── Dates (UTC, au jour près) ───────────────────────────────────────────────
const enMs = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const iso = (d: Date) => d.toISOString().slice(0, 10);
const debutMois = (a: number, m: number) => new Date(Date.UTC(a, m, 1));
const joursEntre = (a: string, b: string) => Math.round((enMs(b) - enMs(a)) / 86_400_000);
const dateFr = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });
const dateCourte = (d: string) => `${+d.slice(8, 10)} ${MOIS[+d.slice(5, 7) - 1]}`;

function compteARebours(date: string, aujourdhui: string): { txt: string; retard: boolean } {
  const n = joursEntre(aujourdhui, date);
  if (n === 0) return { txt: "aujourd'hui", retard: false };
  if (n === 1) return { txt: "demain", retard: false };
  if (n > 0) return { txt: n < 60 ? `dans ${n} jours` : `dans ${Math.round(n / 30)} mois`, retard: false };
  return { txt: `en retard de ${-n} jour${n < -1 ? "s" : ""}`, retard: true };
}

// ─── Fenêtre d'édition ───────────────────────────────────────────────────────
function Editeur({ initial, onFermer, onEnregistre }: {
  initial: Partial<Jalon>;
  onFermer: () => void;
  onEnregistre: () => void;
}) {
  const [titre, setTitre] = useState(initial.titre ?? "");
  const [date, setDate] = useState(initial.date ?? "");
  const [categorie, setCategorie] = useState<Jalon["categorie"]>(initial.categorie ?? "ecole");
  const [note, setNote] = useState(initial.note ?? "");
  const [fait, setFait] = useState(!!initial.fait);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const appeler = async (corps: object) => {
    setEnCours(true);
    setErreur(null);
    try {
      const r = await fetch("/api/direction/jalons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "Erreur");
      onEnregistre();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur");
      setEnCours(false);
    }
  };

  const champ = "w-full rounded-[12px] border border-black/10 px-3 py-2.5 text-sm text-black focus:border-[rgb(22,92,71)]/40 focus:outline-none";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(3px)" }}
      onClick={onFermer}>
      <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="text-base font-semibold text-black">{initial.id ? "Modifier le jalon" : "Nouveau jalon"}</p>
          <button type="button" onClick={onFermer} className="text-black/30 hover:text-black/60"><X size={18} /></button>
        </div>
        <div className="mt-4 space-y-3">
          <input value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. Ouverture des inscriptions" className={champ} autoFocus />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={champ} />
            <select value={categorie} onChange={(e) => setCategorie(e.target.value as Jalon["categorie"])} className={champ}>
              {Object.entries(CATEGORIES).map(([id, c]) => <option key={id} value={id}>{c.label}</option>)}
            </select>
          </div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Note (facultatif)" className={`${champ} resize-none`} />
          <label className="flex items-center gap-2 text-sm text-black/70">
            <input type="checkbox" checked={fait} onChange={(e) => setFait(e.target.checked)} /> Fait
          </label>
        </div>
        {erreur && <p className="mt-3 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-600">{erreur}</p>}
        <div className="mt-5 flex items-center justify-between gap-3">
          {initial.id ? (
            <button type="button" disabled={enCours}
              onClick={() => confirm(`Supprimer « ${initial.titre} » ?`) && appeler({ action: "supprimer", id: initial.id })}
              className="flex items-center gap-1.5 text-xs font-semibold text-red-600 disabled:opacity-40">
              <Trash2 size={13} /> Supprimer
            </button>
          ) : <span />}
          <button type="button" disabled={enCours || !titre.trim() || !date}
            onClick={() => appeler({ action: "enregistrer", id: initial.id, titre, date, categorie, note, fait })}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40" style={{ background: VERT }}>
            {enCours ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Composant principal ─────────────────────────────────────────────────────
type Point =
  | { genre: "jalon"; date: string; titre: string; jalon: Jalon }
  | { genre: "repere"; date: string; titre: string };

export default function LigneDuTemps({ jalons, reperes, aujourdhui }: { jalons: Jalon[]; reperes: Repere[]; aujourdhui: string }) {
  const router = useRouter();
  const [decalage, setDecalage] = useState(0); // en trimestres
  const [edition, setEdition] = useState<Partial<Jalon> | null>(null);
  const [toutVoir, setToutVoir] = useState(false);

  // Fenêtre de 12 mois : à partir du mois précédent, décalée de 3 mois par clic
  const a0 = +aujourdhui.slice(0, 4);
  const m0 = +aujourdhui.slice(5, 7) - 2 + decalage * 3;
  const debut = debutMois(a0, m0);
  const fin = debutMois(a0, m0 + 12);
  const debutIso = iso(debut);
  const finIso = iso(fin);
  const duree = fin.getTime() - debut.getTime();
  const pct = (d: string) => ((enMs(d) - debut.getTime()) / duree) * 100;

  const mois = Array.from({ length: 12 }, (_, i) => debutMois(a0, m0 + i));
  const pctAujourdhui = pct(aujourdhui);

  // Points visibles, répartis sur 4 lignes (2 au-dessus, 2 en dessous) pour éviter les chevauchements
  const points = useMemo(() => {
    const tous: Point[] = [
      ...jalons.map((j) => ({ genre: "jalon" as const, date: j.date, titre: j.titre, jalon: j })),
      ...reperes.map((r) => ({ genre: "repere" as const, date: r.date, titre: r.titre })),
    ]
      .filter((p) => p.date >= debutIso && p.date < finIso)
      .sort((a, b) => a.date.localeCompare(b.date));
    const finLigne = [-100, -100, -100, -100, -100, -100];
    const ORDRE_LIGNES = [0, 3, 1, 4, 2, 5]; // près de l'axe d'abord, en alternant haut / bas
    return tous.map((p) => {
      const x = pct(p.date);
      const ligne = ORDRE_LIGNES.find((l) => x - finLigne[l] > 13) ?? ORDRE_LIGNES[tous.indexOf(p) % 6];
      finLigne[ligne] = x;
      return { ...p, x, ligne };
    });
  }, [jalons, reperes, debutIso, finIso]); // eslint-disable-line react-hooks/exhaustive-deps

  const basculer = async (id: string) => {
    await fetch("/api/direction/jalons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "basculer", id }) });
    router.refresh();
  };

  // Liste : en retard d'abord, puis à venir ; « tout voir » ajoute les jalons faits
  const aFaire = jalons.filter((j) => !j.fait).sort((a, b) => a.date.localeCompare(b.date));
  const liste = toutVoir ? [...jalons].sort((a, b) => a.date.localeCompare(b.date)) : aFaire.slice(0, 6);
  const faits = jalons.filter((j) => j.fait).length;

  // Position verticale (en px depuis le haut de la zone) de chaque ligne :
  // 0-2 au-dessus de l'axe (de la plus proche à la plus éloignée), 3-5 en dessous
  const Y_LIGNE = [98, 60, 22, 184, 222, 260];
  const Y_AXE = 158;
  const HAUTEUR = 322;
  const H_ETIQUETTE = 30;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">L'année en un coup d'œil</p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setDecalage((d) => d - 1)} title="3 mois plus tôt"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black/50 hover:text-black" style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
            <ChevronLeft size={15} />
          </button>
          {decalage !== 0 && (
            <button type="button" onClick={() => setDecalage(0)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black/55" style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
              Aujourd'hui
            </button>
          )}
          <button type="button" onClick={() => setDecalage((d) => d + 1)} title="3 mois plus tard"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black/50 hover:text-black" style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
            <ChevronRight size={15} />
          </button>
          <button type="button" onClick={() => setEdition({ date: aujourdhui, categorie: "ecole" })}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white" style={{ background: VERT }}>
            <Plus size={13} /> Ajouter un jalon
          </button>
        </div>
      </div>

      {/* ── Frise ── */}
      <div className="overflow-x-auto rounded-[24px]"
        style={{ background: "linear-gradient(135deg, rgb(8,20,14) 0%, rgb(14,48,36) 60%, rgb(22,70,54) 100%)", boxShadow: "0 8px 30px rgba(8,20,14,0.18)" }}>
        <div className="relative mx-6 min-w-[860px]" style={{ height: HAUTEUR }}>
          {/* Mois */}
          {mois.map((m, i) => (
            <div key={i} className="absolute bottom-0 top-0" style={{ left: `${(i / 12) * 100}%` }}>
              <div className="absolute bottom-0 top-0 w-px" style={{ background: "rgba(255,255,255,0.05)" }} />
              <span className="absolute whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ top: Y_AXE + 10, left: 6, color: m.getUTCMonth() === 0 ? OR : "rgba(255,255,255,0.35)" }}>
                {MOIS[m.getUTCMonth()]}{m.getUTCMonth() === 0 || i === 0 ? ` ${m.getUTCFullYear()}` : ""}
              </span>
            </div>
          ))}

          {/* Axe + partie écoulée */}
          <div className="absolute left-0 right-0 h-[3px] rounded-full" style={{ top: Y_AXE, background: "rgba(255,255,255,0.12)" }} />
          {pctAujourdhui > 0 && (
            <div className="absolute left-0 h-[3px] rounded-full" style={{ top: Y_AXE, width: `${Math.min(pctAujourdhui, 100)}%`, background: `linear-gradient(90deg, rgba(185,151,83,0.2), ${OR})` }} />
          )}

          {/* Aujourd'hui */}
          {pctAujourdhui >= 0 && pctAujourdhui <= 100 && (
            <div className="absolute" style={{ left: `${pctAujourdhui}%`, top: 0, bottom: 0 }}>
              <div className="absolute bottom-6 top-6 w-px" style={{ background: "rgba(185,151,83,0.55)" }} />
              <span className="absolute -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em]"
                style={{ bottom: 0, background: OR, color: "rgb(8,20,14)" }}>
                Aujourd'hui
              </span>
            </div>
          )}

          {/* Points */}
          {points.map((p, i) => {
            const enHaut = p.ligne <= 2;
            const y = Y_LIGNE[p.ligne];
            const estJalon = p.genre === "jalon";
            const cat = estJalon ? CATEGORIES[p.jalon.categorie] : null;
            const retard = estJalon && !p.jalon.fait && p.date < aujourdhui;
            const couleur = !estJalon ? "rgba(255,255,255,0.85)" : retard ? ROUGE : cat!.couleur;
            const contenu = (
              <>
                {/* tige vers l'axe */}
                <span className="absolute w-px" style={{
                  left: 0, background: couleur, opacity: 0.35,
                  top: enHaut ? H_ETIQUETTE : Y_AXE - y + 6,
                  height: enHaut ? Y_AXE - y - H_ETIQUETTE : y - Y_AXE - 6,
                }} />
                {/* pastille sur l'axe */}
                <span className="absolute -translate-x-1/2" style={{ top: Y_AXE - y - 5, left: 0 }}>
                  {estJalon ? (
                    <span className="flex h-[13px] w-[13px] items-center justify-center rounded-full"
                      style={{ background: p.jalon.fait ? couleur : "rgb(8,20,14)", border: `2px solid ${couleur}` }}>
                      {p.jalon.fait && <Check size={8} strokeWidth={4} color="rgb(8,20,14)" />}
                    </span>
                  ) : (
                    <span className="block h-[11px] w-[11px] rotate-45" style={{ background: couleur }} />
                  )}
                </span>
                {/* étiquette */}
                <span className="block max-w-[150px] -translate-x-2 rounded-[10px] px-2 py-1 text-left transition group-hover:bg-white/10">
                  <span className="block text-[9px] font-bold uppercase tracking-[0.1em]" style={{ color: couleur }}>
                    {dateCourte(p.date)}{retard ? " · en retard" : ""}
                  </span>
                  <span className={`block truncate text-[11px] font-medium leading-4 ${estJalon && p.jalon.fait ? "line-through opacity-50" : ""}`}
                    style={{ color: "rgba(255,255,255,0.88)" }} title={p.titre}>
                    {p.titre}
                  </span>
                </span>
              </>
            );
            return estJalon ? (
              <button key={`j-${p.jalon.id}`} type="button" onClick={() => setEdition(p.jalon)}
                className="group absolute text-left" style={{ left: `${p.x}%`, top: y }} title={`${p.titre} · cliquer pour modifier`}>
                {contenu}
              </button>
            ) : (
              <Link key={`r-${i}`} href="/plateforme/direction/calendrier"
                className="group absolute" style={{ left: `${p.x}%`, top: y }} title={`${p.titre} · calendrier de l'école`}>
                {contenu}
              </Link>
            );
          })}
        </div>

        {/* Légende */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t px-6 py-3" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
          {Object.values(CATEGORIES).map((c) => (
            <span key={c.label} className="flex items-center gap-1.5 text-[10px] font-medium" style={{ color: "rgba(255,255,255,0.55)" }}>
              <span className="h-2 w-2 rounded-full" style={{ background: c.couleur }} /> {c.label}
            </span>
          ))}
          <span className="flex items-center gap-1.5 text-[10px] font-medium" style={{ color: "rgba(255,255,255,0.55)" }}>
            <span className="h-2 w-2 rotate-45" style={{ background: "rgba(255,255,255,0.85)" }} /> Calendrier de l'école
          </span>
          <span className="ml-auto text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>
            {faits} / {jalons.length} jalons faits
          </span>
        </div>
      </div>

      {/* ── Prochaines échéances ── */}
      <div className="mt-4 rounded-[20px] bg-white" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <p className="text-sm font-semibold text-black">{toutVoir ? "Tous les jalons" : "Prochaines échéances"}</p>
          <button type="button" onClick={() => setToutVoir((v) => !v)} className="text-xs font-semibold" style={{ color: VERT }}>
            {toutVoir ? "Voir les prochaines" : `Tout voir (${jalons.length})`}
          </button>
        </div>
        {liste.length === 0 ? (
          <p className="px-5 pb-4 pt-2 text-sm text-black/40">Aucun jalon à venir. Ajoute-en un avec « Ajouter un jalon ».</p>
        ) : (
          <ul className="divide-y divide-black/5">
            {liste.map((j) => {
              const r = compteARebours(j.date, aujourdhui);
              const cat = CATEGORIES[j.categorie];
              return (
                <li key={j.id} className="flex items-center gap-3 px-5 py-3">
                  <button type="button" onClick={() => basculer(j.id)} title={j.fait ? "Marquer comme pas fait" : "Marquer comme fait"}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition"
                    style={{ border: `2px solid ${cat.couleur}`, background: j.fait ? cat.couleur : "white" }}>
                    {j.fait && <Check size={11} strokeWidth={3.5} color="white" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${j.fait ? "text-black/35 line-through" : "text-black"}`}>{j.titre}</p>
                    <p className="truncate text-xs text-black/40">
                      <span style={{ color: cat.couleur }}>●</span> {cat.label} · {dateFr(j.date)}
                      {j.note ? ` · ${j.note}` : ""}
                    </p>
                  </div>
                  {!j.fait && (
                    <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={r.retard ? { background: "rgba(220,80,70,0.1)", color: "rgb(190,50,40)" } : { background: "rgb(239,244,239)", color: VERT }}>
                      {r.txt}
                    </span>
                  )}
                  <button type="button" onClick={() => setEdition(j)} title="Modifier" className="shrink-0 text-black/25 hover:text-black/60">
                    <Pencil size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex items-center gap-1.5 px-5 pb-4 pt-1 text-[11px] text-black/35">
          <CalendarDays size={12} /> Rentrée, spectacle et fin des cours viennent du{" "}
          <Link href="/plateforme/direction/calendrier" className="font-semibold underline" style={{ color: VERT }}>calendrier de l'école</Link>.
        </div>
      </div>

      {edition && (
        <Editeur initial={edition} onFermer={() => setEdition(null)}
          onEnregistre={() => { setEdition(null); router.refresh(); }} />
      )}
    </section>
  );
}