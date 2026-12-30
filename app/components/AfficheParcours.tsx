// app/components/AfficheParcours.tsx
// L'affiche d'un parcours (30/12/2026) : la photo, un socle vert et un trait à sa couleur.
// Utilisée sur l'accueil et sur la page des parcours.

import Image from "next/image";
import Link from "next/link";
import { ambiance } from "@/app/components/Panneau";
import { agesTexte, euros, JOURS } from "@/lib/catalogue";
import type { ParcoursPublic } from "@/lib/parcours-public";

const jours = (p: ParcoursPublic) => [...new Set(p.groupes.map((g) => g.jour))].sort().map((j) => JOURS[j - 1].toLowerCase()).join(" ou ");

export default function AfficheParcours({ p }: { p: ParcoursPublic }) {
  const quand = jours(p);
  return (
    <Link href={`/cours/parcours/${p.slug}`} style={ambiance("vert")}
      className="group flex h-full flex-col overflow-hidden rounded-[28px] shadow-[0_28px_50px_-20px_rgba(5,12,9,0.55)] outline-offset-4 transition duration-500 hover:-translate-y-2 hover:shadow-[0_40px_60px_-20px_rgba(5,12,9,0.65)]">
      <span className="relative block aspect-[5/5] overflow-hidden">
        <Image src={p.page.photo} alt="" fill unoptimized className="object-cover transition duration-700 group-hover:scale-105" style={{ objectPosition: p.page.cadrage }} />
        <span className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: "linear-gradient(180deg, transparent, var(--fond))" }} />
      </span>
      <span className="flex flex-1 flex-col px-6 pb-6 lg:px-7 lg:pb-7">
        <span aria-hidden className="relative -mt-9 mb-9 block h-1 w-14 rounded-full" style={{ background: p.couleur === "rgb(22,92,71)" ? "white" : p.couleur }} />
        <span className="titre relative -mt-6 block text-3xl leading-none lg:text-[2.1rem]">{p.nom}</span>
        {p.page.sousTitre.trim() && <span className="mt-2 block text-lg font-medium text-[var(--accent)]">{p.page.sousTitre}</span>}
        <span className="mt-3 block text-base leading-7 text-[var(--doux)]">{p.page.accroche}</span>
        <span className="mt-auto block pt-6">
          <span className="flex items-end justify-between gap-4 border-t border-[var(--trait)] pt-4 text-base leading-6">
            <span className="text-[var(--doux)]">{agesTexte(p.age_min, p.age_max)}{quand && <span className="block">le {quand}</span>}</span>
            <span className="titre whitespace-nowrap text-xl">{euros(p.prix)}</span>
          </span>
          <span className="mt-5 flex items-center justify-center rounded-full bg-white px-5 py-3 text-base font-semibold text-black">Découvrir ce parcours</span>
        </span>
      </span>
    </Link>
  );
}