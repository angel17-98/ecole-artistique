"use client";
// app/cours/parcours/[slug]/ProgrammeAnnees.tsx
// Le programme d'un parcours, une année à la fois (30/12/2026). Seules les années
// déjà écrites dans l'espace direction arrivent jusqu'ici.

import { useState } from "react";
import type { AnneeProgramme } from "@/lib/page-parcours";

export default function ProgrammeAnnees({ annees, couleur }: { annees: { rang: number; annee: AnneeProgramme }[]; couleur: string }) {
  const [choix, setChoix] = useState(0);
  const { rang, annee } = annees[Math.min(choix, annees.length - 1)];
  const matieres = annee.matieres.filter((m) => m.nom.trim());

  return (
    <>
      {annees.length > 1 ? (
        <div className="mt-10 flex border-b border-black/15" role="group" aria-label="Choisir une année">
          {annees.map((a, i) => (
            <button key={a.rang} type="button" onClick={() => setChoix(i)} aria-pressed={i === choix}
              className={`-mb-px min-h-14 flex-1 border-b-4 pb-3 pr-2 pt-2 text-left text-base font-semibold transition sm:text-xl ${i === choix ? "text-black" : "border-transparent text-black/60 hover:text-black"}`}
              style={i === choix ? { borderColor: couleur } : undefined}>
              Année {a.rang}
            </button>
          ))}
        </div>
      ) : (
        <h3 className="mt-10 border-b-4 pb-3 text-xl font-semibold" style={{ borderColor: couleur }}>Année {rang}</h3>
      )}

      <div aria-live="polite">
        {annee.objectif.trim() && <p className="mt-8 max-w-3xl whitespace-pre-line text-2xl font-semibold leading-snug tracking-tight text-balance">{annee.objectif}</p>}
        {matieres.length > 0 && (
          <dl className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
            {matieres.map((m, i) => (
              <div key={i}>
                <dt className="text-lg font-semibold">{m.nom}{m.quand.trim() && <span className="mt-0.5 block text-base font-normal text-black/65">{m.quand}</span>}</dt>
                {m.objectif.trim() && <dd className="mt-2 whitespace-pre-line text-base leading-7 text-black/75">{m.objectif}</dd>}
              </div>
            ))}
          </dl>
        )}
        {annee.projet.trim() && <p className="mt-10 border-t border-black/15 pt-5 text-lg leading-8"><strong className="font-semibold">En fin d&apos;année :</strong> {annee.projet}</p>}
      </div>
    </>
  );
}