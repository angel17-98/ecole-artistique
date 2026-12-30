"use client";
// app/cours/parcours/[slug]/ProgrammeAnnees.tsx
// Le programme d'un parcours, une année à la fois (30/12/2026), présenté comme
// des marches qui montent. Seules les années déjà écrites dans l'espace direction
// arrivent jusqu'ici ; les autres sont des marches « à venir ».

import { useState } from "react";
import type { AnneeProgramme } from "@/lib/page-parcours";

export default function ProgrammeAnnees({ annees, total }: { annees: { rang: number; annee: AnneeProgramme }[]; total: number }) {
  const [choix, setChoix] = useState(annees[0].rang);
  const { annee } = annees.find((a) => a.rang === choix) ?? annees[0];
  const matieres = annee.matieres.filter((m) => m.nom.trim());

  return (
    <>
      {total > 1 && (
        <div className="mt-12 grid items-end gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} role="group" aria-label="Choisir une année">
          {Array.from({ length: total }, (_, i) => i + 1).map((rang) => {
            const ecrite = annees.some((a) => a.rang === rang);
            const on = rang === choix;
            const hauteur = { minHeight: `calc(6rem + ${rang - 1} * clamp(0.9rem, 2.2vw, 1.9rem))` };
            const base = "flex flex-col justify-start rounded-t-2xl px-3 pt-4 text-left sm:px-5";
            const contenu = <>
              <span className="block text-sm font-medium sm:text-base">{ecrite ? "Année" : "À venir"}</span>
              <span className="titre mt-1 block text-3xl leading-none sm:text-5xl">{rang}</span>
            </>;
            return ecrite ? (
              <button key={rang} type="button" onClick={() => setChoix(rang)} aria-pressed={on} aria-label={`Année ${rang}`} style={{ ...hauteur, ...(on ? { background: "var(--accent)", color: "var(--fond)" } : { background: "var(--carte)" }) }}
                className={`${base} transition duration-300 ${on ? "" : "hover:-translate-y-1"}`}>{contenu}</button>
            ) : (
              <span key={rang} style={hauteur} className={`${base} border border-b-0 border-dashed border-[var(--trait)] text-[var(--doux)]`}>{contenu}</span>
            );
          })}
        </div>
      )}

      <div aria-live="polite" className={total > 1 ? "border-t-4 pt-10" : "mt-10"} style={{ borderColor: "var(--accent)" }}>
        {annee.objectif.trim() && <p className="titre mb-10 max-w-4xl whitespace-pre-line text-2xl leading-snug text-balance sm:text-4xl">{annee.objectif}</p>}
        {matieres.length > 0 && (
          <dl key={choix} className={`grid gap-4 md:grid-cols-2 ${matieres.length % 3 === 0 ? "lg:grid-cols-3" : matieres.length === 4 ? "xl:grid-cols-4" : matieres.length > 4 ? "lg:grid-cols-6" : ""}`}>
            {matieres.map((m, i) => (
              <div key={i} className={`carte p-6 lg:p-7 ${matieres.length === 5 ? (i < 3 ? "lg:col-span-2" : "lg:col-span-3") : matieres.length > 5 && matieres.length % 3 ? "lg:col-span-2" : ""}`}>
                <dt>
                  {m.quand.trim() && <span className="block text-base font-medium text-[var(--accent)]">{m.quand}</span>}
                  <span className="mt-1 block text-xl font-semibold leading-snug">{m.nom}</span>
                </dt>
                {m.objectif.trim() && <dd className="mt-3 whitespace-pre-line text-base leading-7 text-[var(--doux)]">{m.objectif}</dd>}
              </div>
            ))}
          </dl>
        )}
        {annee.projet.trim() && (
          <p className="mt-10 text-xl leading-8"><strong className="block text-base font-medium text-[var(--accent)]">En fin d&apos;année</strong><span className="titre text-2xl leading-snug sm:text-3xl">{annee.projet}</span></p>
        )}
      </div>
    </>
  );
}