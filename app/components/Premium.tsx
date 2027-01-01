// app/components/Premium.tsx
// Le statut Premium (01/01/2027) : dès qu'une personne du foyer est inscrite dans
// un parcours, tout le foyer a les avantages. <Premium /> l'explique en entier sur
// les pages des parcours, <RappelPremium /> le rappelle ailleurs en une carte.

import Link from "next/link";
import Reveal from "@/app/components/Reveal";

export interface TauxPremium { premium: number; menage: number }
/** Annoncés depuis le 18/11/2026 */
const LOCATION = 30;
const COURS_INDIVIDUELS = 15;

export function Premium({ taux, enUneFois }: { taux: TauxPremium; enUneFois: number }) {
  const avantages = [
    { pct: LOCATION, titre: "Location", texte: "Les salles et le studio d'enregistrement, pour répéter ou enregistrer." },
    { pct: COURS_INDIVIDUELS, titre: "Cours individuels", texte: "Avec le prof de ton choix, à ton rythme." },
    { pct: taux.premium, titre: "Ateliers et stages", texte: "Éveil musical, modules, stages, workshops." },
  ].filter((a) => a.pct > 0);
  return (
    <>
      <Reveal className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-20">
        <h2 className="text-[2rem] leading-[1.08] text-balance sm:text-5xl lg:text-[3.4rem]">Un élève en parcours, et tout le foyer devient Premium</h2>
        <p className="max-w-xl text-lg leading-8 text-[var(--doux)]">
          Dès qu&apos;une personne de ton foyer est inscrite dans un parcours, tous ceux qui vivent avec elle ont les mêmes avantages : parents, frères et sœurs compris. Il n&apos;y a rien à payer ni à demander.
        </p>
      </Reveal>
      <Reveal effet="suite" className={`mt-12 grid gap-4 ${avantages.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {avantages.map((a) => (
          <div key={a.titre} className="carte flex flex-col p-7 lg:p-8">
            <span className="titre block text-6xl leading-none text-[var(--accent)] lg:text-7xl">−{a.pct}&nbsp;%</span>
            <h3 className="mt-8 text-xl font-semibold">{a.titre}</h3>
            <p className="mt-2 text-base leading-7 text-[var(--doux)]">{a.texte}</p>
          </div>
        ))}
      </Reveal>
      <Reveal>
        <p className="mt-8 max-w-3xl text-base leading-7 text-[var(--doux)]">
          {taux.menage > 0 && <>Un deuxième membre du ménage s&apos;inscrit aussi dans un parcours ? Il a −{taux.menage} % sur son année, avec une composition de ménage. </>}
          Et si tu paies un cours à l&apos;année en une fois, tu as encore −{enUneFois} % sur le prix déjà réduit.
        </p>
      </Reveal>
    </>
  );
}

/** Une carte à poser dans n'importe quelle section. `avantage` : ce qui concerne la page. */
export function RappelPremium({ avantage, className = "" }: { avantage?: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-5 rounded-[28px] p-7 sm:p-9 lg:flex-row lg:items-center lg:justify-between lg:gap-12 ${className}`} style={{ background: "rgb(11,34,26)", color: "white" }}>
      <div className="max-w-3xl">
        <p className="titre text-2xl leading-tight sm:text-3xl">Quelqu&apos;un de ton foyer suit un parcours&nbsp;?</p>
        <p className="mt-3 text-lg leading-8 text-white/85">Alors tout le foyer est Premium. {avantage ?? "Tu as des réductions sur les cours individuels, les ateliers, les stages et la location."}</p>
      </div>
      <Link href="/cours/parcours#premium" className="inline-flex shrink-0 items-center justify-center self-start rounded-full px-7 py-3.5 text-base font-semibold lg:self-center" style={{ background: "rgb(227,201,143)", color: "rgb(16,16,16)" }}>Voir les avantages</Link>
    </div>
  );
}