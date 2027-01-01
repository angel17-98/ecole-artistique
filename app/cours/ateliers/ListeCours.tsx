"use client";
// app/cours/ateliers/ListeCours.tsx
// La liste des cours et ateliers, avec ses filtres par format et par âge (01/01/2027).

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { datesTexte, euros, estPonctuel, TYPES_PARCOURS, type TypeParcours } from "@/lib/catalogue";
import { agesCours, quandCours } from "@/lib/cours-public";
import type { ParcoursPublic } from "@/lib/parcours-public";

type Format = "annee" | "module" | "stage";
const FORMATS: { id: Format; label: string; types: TypeParcours[] }[] = [
  { id: "annee", label: "À l'année", types: ["annuel_direct"] },
  { id: "module", label: "En module", types: ["module"] },
  { id: "stage", label: "Stage ou workshop", types: ["stage", "atelier"] },
];
const AGES = [
  { id: "enfants", label: "Enfants", min: 0, max: 11 },
  { id: "ados", label: "Ados", min: 12, max: 17 },
  { id: "adultes", label: "Adultes", min: 18, max: 99 },
];

const dateFr = (iso: string) => datesTexte(iso, null);

function Filtre({ titre, choix, valeur, onChange }: { titre: string; choix: { id: string; label: string }[]; valeur: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={titre} className="flex flex-wrap gap-2">
      {choix.map((c) => (
        <button key={c.id} type="button" aria-pressed={valeur === c.id} onClick={() => onChange(c.id)}
          className="min-h-11 rounded-full border px-5 py-2 text-base font-medium transition"
          style={valeur === c.id ? { background: "rgb(22,92,71)", borderColor: "rgb(22,92,71)", color: "white" } : { background: "white", borderColor: "rgba(16,16,16,0.25)", color: "rgb(16,16,16)" }}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export default function ListeCours({ cours, formatInitial }: { cours: ParcoursPublic[]; formatInitial?: string }) {
  const presents = FORMATS.filter((f) => cours.some((c) => f.types.includes(c.type)));
  const [format, setFormat] = useState<string>(presents.some((f) => f.id === formatInitial) ? formatInitial! : "tout");
  const [age, setAge] = useState("tous");

  const tranche = AGES.find((a) => a.id === age);
  const types = FORMATS.find((f) => f.id === format)?.types;
  const visibles = cours.filter((c) => {
    if (types && !types.includes(c.type)) return false;
    if (!tranche) return true;
    const { min, max } = agesCours(c);
    return (min ?? 0) <= tranche.max && (max ?? 99) >= tranche.min;
  });

  return (
    <>
      {cours.length > 1 && (
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:gap-x-12">
          {presents.length > 1 && <Filtre titre="Filtrer par format" valeur={format} onChange={setFormat} choix={[{ id: "tout", label: "Tout" }, ...presents]} />}
          <Filtre titre="Filtrer par âge" valeur={age} onChange={setAge} choix={[{ id: "tous", label: "Tous les âges" }, ...AGES]} />
        </div>
      )}
      <p role="status" className="sr-only">{visibles.length} résultat{visibles.length > 1 ? "s" : ""}</p>

      <ul className={`${cours.length > 1 ? "mt-12" : ""} space-y-6 lg:space-y-8`}>
        {visibles.map((c) => {
          const quand = quandCours(c);
          return (
            <li key={c.slug}>
              <Link href={`/cours/ateliers/${c.slug}`} className="group grid overflow-hidden rounded-[28px] bg-white text-black shadow-[0_24px_44px_-22px_rgba(5,12,9,0.4)] outline-offset-4 transition duration-300 hover:-translate-y-1 md:grid-cols-[minmax(220px,1fr)_2fr]">
                <span className="relative block min-h-[200px] overflow-hidden">
                  <Image src={c.page.photo} alt="" fill unoptimized className="object-cover transition duration-700 group-hover:scale-105" style={{ objectPosition: c.page.cadrage }} />
                </span>
                <span className="flex flex-col gap-6 p-7 sm:p-9 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
                  <span className="block max-w-xl">
                    <span className="block text-base font-semibold text-[rgb(22,92,71)]">{TYPES_PARCOURS[c.type].label}, {agesCours(c).texte}</span>
                    <span className="titre mt-2 block text-3xl leading-tight sm:text-4xl">{c.nom}</span>
                    {c.page.accroche.trim() && <span className="mt-3 block text-lg leading-7 text-black/75">{c.page.accroche}</span>}
                    <span className="mt-3 block text-base leading-7 text-black/75">{quand || (estPonctuel(c.type) ? "Dates à venir" : "Horaires à venir")}</span>
                  </span>
                  <span className="block shrink-0 lg:text-right">
                    <span className="titre block text-3xl leading-none">{euros(c.prix)}</span>
                    <span className="mt-2 block text-base text-black/70">{c.type === "annuel_direct" ? "pour l'année, en 4 fois si tu veux" : c.type === "module" ? "le module" : c.type === "stage" ? "le stage" : "le workshop"}</span>
                    <span className="mt-5 inline-flex rounded-full px-6 py-3 text-base font-semibold" style={c.etat === "ouvert" ? { background: "rgb(22,92,71)", color: "white" } : { background: "rgb(222,234,226)", color: "rgb(16,60,46)" }}>
                      {c.etat === "ouvert" ? "Voir et réserver" : c.etat === "bientot" ? (c.ouvertureLe ? `Ouvre le ${dateFr(c.ouvertureLe)}` : "Inscriptions bientôt") : "Inscriptions fermées"}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {visibles.length === 0 && (
        <div className="mt-12 max-w-xl">
          <p className="titre text-3xl leading-tight">Rien pour ce choix en ce moment</p>
          <p className="mt-3 text-lg leading-8 text-[var(--doux)]">Essaie un autre filtre, ou dis-nous ce que tu cherches juste en dessous.</p>
        </div>
      )}
    </>
  );
}