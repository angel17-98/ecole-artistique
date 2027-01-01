// app/cours/ateliers/agenda/page.tsx
// L'agenda des ateliers et stages (01/01/2027) : d'abord ce qui a une date, mois
// par mois, puis les ateliers de toute l'année, jour par jour. Tout vient de
// Direction → Parcours, cours et ateliers.

import Link from "next/link";
import Panneau, { ambiance } from "@/app/components/Panneau";
import Reveal from "@/app/components/Reveal";
import { agesTexte, datesTexte, horaireGroupe, JOURS, TYPES_PARCOURS } from "@/lib/catalogue";
import { coursPublics, type GroupePublic, type ParcoursPublic } from "@/lib/parcours-public";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Agenda des ateliers | Crea'Star",
  description: "Les dates des stages, workshops et modules de Crea'Star, et les ateliers de toute l'année.",
};

interface Date_ { c: ParcoursPublic; g: GroupePublic }

const moisDe = (iso: string) => {
  const t = new Date(`${iso.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString("fr-BE", { month: "long", year: "numeric", timeZone: "UTC" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function Billet({ c, g, talon }: Date_ & { talon: string }) {
  return (
    <li>
      <Link href={`/cours/ateliers/${c.slug}`} className="billet h-full transition duration-300 hover:-translate-y-1">
        <span className="flex items-center justify-center rounded-l-[1.1rem] px-2 py-7 text-center text-base font-semibold leading-6" style={{ background: "rgb(22,92,71)", color: "white" }}>{talon}</span>
        <span className="flex flex-col justify-center border-l-2 border-dashed border-black/20 py-5 pl-6 pr-4">
          <span className="titre text-xl leading-tight">{c.nom}</span>
          <span className="mt-1.5 text-base leading-6 text-black/75">
            {TYPES_PARCOURS[c.type].label}, {agesTexte(g.age_min ?? c.age_min, g.age_max ?? c.age_max).toLowerCase()}
          </span>
          <span className="text-base leading-6 text-black/75">
            {c.type === "module" && g.date_debut ? `Le ${JOURS[g.jour - 1].toLowerCase()}, ${datesTexte(g.date_debut, g.date_fin)}, ${horaireGroupe(g)}` : horaireGroupe(g)}
          </span>
        </span>
      </Link>
    </li>
  );
}

const GRILLE = "mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

export default async function AgendaPage() {
  const toutes: Date_[] = (await coursPublics()).flatMap((c) => c.groupes.map((g) => ({ c, g })));
  const datees = toutes.filter((x) => x.g.date_debut).sort((a, b) => a.g.date_debut!.localeCompare(b.g.date_debut!) || a.g.heure_debut.localeCompare(b.g.heure_debut));
  const annee = toutes.filter((x) => !x.g.date_debut).sort((a, b) => a.g.jour - b.g.jour || a.g.heure_debut.localeCompare(b.g.heure_debut));
  const mois = [...new Set(datees.map((x) => x.g.date_debut!.slice(0, 7)))];

  return (
    <main className="min-h-screen text-foreground">
      <section className="-mt-24 pt-24" style={ambiance("nuit")}>
        <div className="site-shell-wide px-6 pb-24 pt-14 md:px-10 md:pt-20 lg:px-14">
          <Link href="/cours/ateliers" className="text-base font-medium underline underline-offset-4">Tous les ateliers et stages</Link>
          <h1 className="mt-5 max-w-6xl leading-[1] text-balance" style={{ fontSize: "clamp(2.4rem, 6.4vw, 5.6rem)" }}>L&apos;agenda des ateliers</h1>
          <p className="mt-7 max-w-2xl text-xl leading-8 text-[var(--doux)]">
            Les prochaines dates, et les ateliers de toute l&apos;année. Pour les parcours, regarde <Link href="/cours/calendrier" className="font-semibold text-[var(--accent)] underline underline-offset-4">leur calendrier</Link>.
          </p>
        </div>
      </section>

      {toutes.length === 0 && (
        <Panneau ton="clair">
          <h2 className="text-[2rem] leading-[1.08] text-balance sm:text-5xl">Les dates arrivent bientôt</h2>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--doux)]">
            On prépare le programme. <Link href="/cours/ateliers#proposer" className="font-semibold text-[var(--accent)] underline underline-offset-4">Dis-nous ce que tu cherches</Link>, et tu seras prévenu·e.
          </p>
        </Panneau>
      )}

      {datees.length > 0 && (
        <Panneau ton="clair">
          <div className="space-y-14">
            {mois.map((m) => (
              <Reveal key={m}>
                <h2 className="text-3xl leading-tight sm:text-4xl">{moisDe(m)}</h2>
                <ul className={GRILLE}>
                  {datees.filter((x) => x.g.date_debut!.startsWith(m)).map((x) => (
                    <Billet key={x.g.id} {...x} talon={x.c.type === "module" ? `Dès le ${datesTexte(x.g.date_debut!, null, true)}` : datesTexte(x.g.date_debut!, x.g.date_fin, true)} />
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </Panneau>
      )}

      {annee.length > 0 && (
        <Panneau ton="sauge">
          <Reveal>
            <h2 className="text-3xl leading-tight sm:text-4xl">Toute l&apos;année, chaque semaine</h2>
            <ul className={GRILLE}>{annee.map((x) => <Billet key={x.g.id} {...x} talon={JOURS[x.g.jour - 1]} />)}</ul>
          </Reveal>
        </Panneau>
      )}
    </main>
  );
}