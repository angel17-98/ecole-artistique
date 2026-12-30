"use client";
// app/plateforme/direction/parcours/CriteresEvaluation.tsx
// Choix des critères d'auto-évaluation d'un parcours, et création, modification
// ou retrait d'un critère, sans quitter la fiche (30/12/2026).
// Un critère s'enregistre tout de suite et devient disponible pour tous les
// parcours. Le choix des critères, lui, s'enregistre avec la fiche.

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { NIVEAUX_PAR_DEFAUT, type Critere } from "@/lib/catalogue";
import { appeler, champ, VERT } from "../planning/EditeurSeance";

const NOUVEAU: Critere = { cle: "", label: "", niveaux: NIVEAUX_PAR_DEFAUT };

export default function CriteresEvaluation({ criteres, choisis, onChange }: {
  criteres: Critere[]; choisis: string[]; onChange: (cles: string[]) => void;
}) {
  const [liste, setListe] = useState(criteres);
  const [gerer, setGerer] = useState(false);
  const [edition, setEdition] = useState<Critere | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  // Un critère retiré reste visible tant que ce parcours l'utilise
  const visibles = liste.filter((c) => !c.archive || choisis.includes(c.cle));
  const complet = !!edition?.label.trim() && edition.niveaux.every((n) => n.trim());

  const tenter = async (action: () => Promise<void>) => {
    setEnvoi(true);
    setErreur(null);
    try { await action(); }
    catch (e) { setErreur(e instanceof Error ? e.message : "Erreur"); }
    finally { setEnvoi(false); }
  };

  const enregistrer = () => tenter(async () => {
    if (!edition) return;
    const d = await appeler("/api/direction/catalogue", { action: "evaluation_enregistrer", critere: edition }) as { critere: Critere };
    if (edition.cle) {
      setListe((l) => l.map((c) => (c.cle === d.critere.cle ? d.critere : c)));
    } else {
      setListe((l) => [...l, d.critere]);
      onChange([...choisis, d.critere.cle]); // un nouveau critère est coché d'office
    }
    setEdition(null);
  });

  const retirer = (c: Critere) => tenter(async () => {
    if (!confirm(`Retirer « ${c.label} » de la liste ? Les autres parcours qui l'utilisent et les réponses déjà données le gardent.`)) return;
    await appeler("/api/direction/catalogue", { action: "evaluation_archiver", cle: c.cle, archive: true });
    setListe((l) => l.map((x) => (x.cle === c.cle ? { ...x, archive: true } : x)));
    onChange(choisis.filter((x) => x !== c.cle));
  });

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {visibles.map((c) => {
          const on = choisis.includes(c.cle);
          return (
            <button key={c.cle} type="button" aria-pressed={on} className="whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition"
              style={on ? { background: VERT, borderColor: VERT, color: "white" } : { borderColor: "rgba(0,0,0,0.1)", color: "rgba(0,0,0,0.6)" }}
              onClick={() => onChange(on ? choisis.filter((x) => x !== c.cle) : [...choisis, c.cle])}>
              {c.label}
            </button>
          );
        })}
        <button type="button" onClick={() => { setErreur(null); setEdition({ ...NOUVEAU }); }}
          className="flex items-center gap-1 whitespace-nowrap rounded-full border border-dashed px-3 py-1.5 text-xs font-semibold transition hover:bg-black/[0.03]"
          style={{ borderColor: VERT, color: VERT }}>
          <Plus size={12} /> Ajouter un critère
        </button>
      </div>
      <button type="button" onClick={() => { setGerer(!gerer); setEdition(null); }} className="mt-2.5 text-xs font-medium text-black/50 underline-offset-2 hover:underline">
        {gerer ? "Terminer" : "Modifier ou retirer un critère"}
      </button>

      {gerer && (
        <ul className="mt-2 overflow-hidden rounded-[14px] border border-black/10 bg-white">
          {visibles.map((c, i) => (
            <li key={c.cle} className={`flex items-center gap-2 px-3.5 py-2.5 ${i ? "border-t border-black/5" : ""}`}>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-black">{c.label}</span>
                <span className="block truncate text-[11px] text-black/45">{c.niveaux.join(" · ")}</span>
              </span>
              <button type="button" aria-label={`Modifier ${c.label}`} onClick={() => { setErreur(null); setEdition({ ...c }); }} className="rounded-full p-2 text-black/40 hover:bg-black/5 hover:text-black"><Pencil size={14} /></button>
              <button type="button" aria-label={`Retirer ${c.label}`} disabled={envoi} onClick={() => retirer(c)} className="rounded-full p-2 text-black/30 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      )}

      {edition && (
        <div className="mt-3 rounded-[16px] border border-black/10 bg-[rgb(248,250,248)] p-4">
          <p className="text-sm font-semibold text-black">{edition.cle ? "Modifier le critère" : "Nouveau critère"}</p>
          <p className="mt-0.5 text-xs leading-5 text-black/50">
            {edition.cle
              ? "Le changement vaut pour tous les parcours et pour les réponses déjà données."
              : "Il sera disponible pour tous les parcours. Adapte les 5 niveaux si tu veux."}
          </p>
          <input autoFocus aria-label="Nom du critère" className={`${champ} mt-3`} value={edition.label} maxLength={60} placeholder="ex. Claquettes" onChange={(e) => setEdition({ ...edition, label: e.target.value })} />
          <div className="mt-3 space-y-1.5">
            {edition.niveaux.map((n, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <span className="w-4 text-center text-xs font-semibold text-black/40">{i + 1}</span>
                <input aria-label={`Niveau ${i + 1}`} className={champ} value={n} maxLength={40}
                  onChange={(e) => setEdition({ ...edition, niveaux: edition.niveaux.map((x, j) => (j === i ? e.target.value : x)) })} />
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={enregistrer} disabled={!complet || envoi} className="rounded-full px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-40" style={{ background: VERT }}>
              {envoi ? "Enregistrement…" : edition.cle ? "Enregistrer le critère" : "Ajouter le critère"}
            </button>
            <button type="button" onClick={() => setEdition(null)} className="rounded-full px-4 py-2 text-xs font-semibold text-black/55 hover:bg-black/5">Annuler</button>
          </div>
        </div>
      )}
      {erreur && <p className="mt-2 text-xs font-medium text-red-600">{erreur}</p>}
    </div>
  );
}