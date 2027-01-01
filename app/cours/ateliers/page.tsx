// app/cours/ateliers/page.tsx
// Cours et ateliers (01/01/2027) : cours à l'année, modules, stages et workshops.
// Tout vient de Direction → Parcours, cours et ateliers.

import Link from "next/link";
import Panneau, { ambiance } from "@/app/components/Panneau";
import { RappelPremium } from "@/app/components/Premium";
import PrevenezMoi from "@/app/components/PrevenezMoi";
import Reveal from "@/app/components/Reveal";
import { lireParametres } from "@/lib/parametres";
import { coursPublics } from "@/lib/parcours-public";
import ListeCours from "./ListeCours";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ateliers et stages | Crea'Star",
  description: "Cours à l'année, modules, stages et workshops de musique et de scène à Braine-l'Alleud, pour les enfants, les ados et les adultes.",
};

export default async function CoursEtAteliersPage({ searchParams }: { searchParams: Promise<{ format?: string }> }) {
  const [{ format }, cours, r] = await Promise.all([searchParams, coursPublics(), lireParametres()]);
  const premium = r.reduction_premium_cours;
  return (
    <main className="min-h-screen text-foreground">
      <section className="-mt-24 pt-24" style={ambiance("nuit")}>
        <div className="site-shell-wide px-6 pb-24 pt-14 md:px-10 md:pt-20 lg:px-14">
          <h1 className="max-w-6xl leading-[1] text-balance" style={{ fontSize: "clamp(2.6rem, 7vw, 6.2rem)" }}>Ateliers et stages</h1>
          <p className="mt-7 max-w-2xl text-xl leading-8 text-[var(--doux)]">
            À l&apos;année, en module ou le temps d&apos;un stage. Pas de dossier à remplir : tu choisis ce qui te plaît, et tu viens.
          </p>
          {cours.length > 0 && <Link href="/cours/ateliers/agenda" className="mt-6 inline-block text-lg font-semibold text-[var(--accent)] underline underline-offset-4">Voir l&apos;agenda des ateliers</Link>}
        </div>
      </section>

      <Panneau ton="clair">
        {cours.length > 0 ? <ListeCours key={format ?? "tout"} cours={cours} formatInitial={format} /> : (
          <div className="max-w-2xl">
            <h2 className="text-[2rem] leading-[1.08] text-balance sm:text-5xl">Les premiers ateliers arrivent</h2>
            <p className="mt-6 text-lg leading-8 text-[var(--doux)]">On prépare le programme. Laisse ton adresse en bas de cette page, et tu seras parmi les premiers prévenus.</p>
          </div>
        )}
        {premium > 0 && <Reveal className="mt-14"><RappelPremium avantage={`Tu as −${premium} % sur tous les ateliers et stages de cette page.`} /></Reveal>}
      </Panneau>

      <Panneau ton="or" id="proposer">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-20">
          <Reveal effet="gauche">
            <h2 className="text-[2rem] leading-[1.08] text-balance sm:text-5xl">Tu cherches un atelier qui n&apos;existe pas encore ?</h2>
            <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--doux)]">
              Dis-nous lequel : c&apos;est comme ça que naissent les prochains. Et si tu veux viser plus loin, regarde <Link href="/cours/parcours" className="font-semibold text-[var(--accent)] underline underline-offset-4">nos parcours</Link>.
            </p>
          </Reveal>
          <Reveal effet="droite">
            <div className="rounded-[28px] bg-white p-7 text-black shadow-[0_28px_50px_-24px_rgba(5,12,9,0.45)] sm:p-10">
              <PrevenezMoi sujet="Idée d'atelier" message="Quel atelier aimerais-tu suivre ?" />
            </div>
          </Reveal>
        </div>
      </Panneau>
    </main>
  );
}