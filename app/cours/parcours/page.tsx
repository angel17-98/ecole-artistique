// app/cours/parcours/page.tsx
// Tous les parcours (30/12/2026) : les affiches, les spectacles et le comparatif.
// Chaque parcours a sa propre page, /cours/parcours/full-artist par exemple.
// Tout le contenu vient de Direction → Parcours & groupes.

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import AfficheParcours from "@/app/components/AfficheParcours";
import Panneau, { ambiance } from "@/app/components/Panneau";
import { Premium } from "@/app/components/Premium";
import Reveal from "@/app/components/Reveal";
import { lireParametres } from "@/lib/parametres";
import { agesTexte, euros, JOURS } from "@/lib/catalogue";
import { parcoursPublics, type ParcoursPublic } from "@/lib/parcours-public";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Les parcours Crea'Star",
  description:
    "Les parcours de création musicale et scénique de Crea'Star, à Braine-l'Alleud : chant, écriture, studio, danse, théâtre et un spectacle devant un vrai public.",
};

const EN_LETTRES = ["", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six"];
const joursDe = (p: ParcoursPublic) => [...new Set(p.groupes.map((g) => g.jour))].sort().map((j) => JOURS[j - 1]).join(" ou ").replace(/ ou (\w)/g, (m) => m.toLowerCase());

export default async function ParcoursPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const [{ p }, parcours, r] = await Promise.all([searchParams, parcoursPublics(), lireParametres()]);
  // Anciens liens /cours/parcours?p=full-artist
  if (p && parcours.some((x) => x.slug === p)) redirect(`/cours/parcours/${p}`);

  if (!parcours.length) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-6 py-24 text-center">
        <div className="max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight">Les parcours arrivent bientôt</h1>
          <p className="mt-4 leading-7 text-black/65">On prépare le programme de l&apos;année. Une question en attendant ?</p>
          <Link href="/contact" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white">Nous écrire</Link>
        </div>
      </main>
    );
  }

  const avecTroupe = parcours.some((x) => x.slug === "stage-dancer");
  const lignes: { critere: string; valeur: (x: ParcoursPublic) => string; fort?: boolean }[] = [
    { critere: "Ce que tu crées", valeur: (x) => x.page.comparatif.cree },
    { critere: "Le rythme", valeur: (x) => x.page.comparatif.rythme },
    { critere: "Les disciplines", valeur: (x) => x.page.comparatif.disciplines },
    { critere: "En fin d'année", valeur: (x) => x.page.comparatif.final },
    { critere: "Âges", valeur: (x) => agesTexte(x.age_min, x.age_max, x.age_sur_niveau) },
    { critere: "Jours", valeur: (x) => joursDe(x) || "Annoncés bientôt" },
    { critere: "Prix de l'année", fort: true, valeur: (x) => euros(x.prix) + (x.options.length ? `, ou ${euros(x.prix + x.options[0].prix)} avec le ${x.options[0].libelle}` : "") },
  ];

  return (
    <main className="min-h-screen text-foreground">
      <section className="-mt-24 pt-24" style={ambiance("nuit")}>
        <div className="site-shell-wide px-6 pb-28 pt-14 md:px-10 md:pt-20 lg:px-14">
          <h1 className="max-w-6xl leading-[1] text-white text-balance" style={{ fontSize: "clamp(2.4rem, 6vw, 5.4rem)" }}>
            {parcours.length > 1 ? `${EN_LETTRES[parcours.length] ?? parcours.length} façons de créer, une même scène` : parcours[0].nom}
          </h1>
          <p className="mt-7 max-w-2xl text-xl leading-8 text-white/85">
            Tu ne fais pas qu&apos;apprendre : tu inventes ce que tu vas défendre en fin d&apos;année, devant un vrai public.
          </p>
          <Reveal effet="suite" className={`mt-14 grid gap-6 ${parcours.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {parcours.map((x) => <div key={x.slug}><AfficheParcours p={x} /></div>)}
          </Reveal>
        </div>
      </section>

      {parcours.length > 1 && (
        <Panneau ton="clair">
          <Reveal>
            <h2 className="text-[2rem] leading-[1.08] text-balance sm:text-5xl">Les parcours côte à côte</h2>
            <div className="-mx-6 mt-10 overflow-x-auto px-6 pb-8 md:mx-0 md:px-0" tabIndex={0} role="region" aria-label="Comparatif des parcours">
              <table className="w-full min-w-[820px] table-fixed border-separate border-spacing-x-3 border-spacing-y-0 text-left text-base leading-7">
                <thead>
                  <tr>
                    <th className="w-[130px]"><span className="sr-only">Critère</span></th>
                    {parcours.map((x) => (
                      <th key={x.slug} scope="col" className="rounded-t-[20px] px-6 py-6 align-bottom" style={{ ...ambiance("vert"), borderBottom: `5px solid ${x.couleur === "rgb(22,92,71)" ? "rgb(11,34,26)" : x.couleur}` }}>
                        <Link href={`/cours/parcours/${x.slug}`} className="titre text-2xl leading-tight underline-offset-4 hover:underline">{x.nom}</Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lignes.filter((l) => parcours.some((x) => l.valeur(x).trim())).map((l, i, t) => (
                    <tr key={l.critere} className="align-top">
                      <th scope="row" className="py-5 pr-2 text-base font-semibold">{l.critere}</th>
                      {parcours.map((x) => (
                        <td key={x.slug} className={`bg-white px-6 py-5 ${i ? "border-t border-black/10" : ""} ${i === t.length - 1 ? "rounded-b-[20px] pb-7" : ""} ${l.fort ? "text-lg font-semibold" : "text-black/80"}`}>{l.valeur(x).trim() || "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </Panneau>
      )}

      <section className="panneau relative isolate overflow-hidden" style={ambiance("nuit")}>
        <Image src="/spectacles/salle-spectacle.jpg" alt="" fill unoptimized className="object-cover opacity-55" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,29,22,0.88) 0%, rgba(11,29,22,0.45) 100%)" }} />
        <div className="relative site-shell-wide px-6 pb-24 pt-20 md:px-10 lg:px-14 lg:pb-32 lg:pt-28">
          <Reveal><h2 className="max-w-4xl text-[2rem] leading-[1.05] text-balance sm:text-6xl">En mai, deux spectacles et un vrai public</h2></Reveal>
          <Reveal effet="suite" className="mt-12 grid gap-5 md:grid-cols-2">
            <div className="rounded-[24px] p-7 text-black shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] lg:p-9" style={{ background: "rgb(244,234,212)" }}>
              <h3 className="titre text-3xl leading-tight">Une comédie musicale</h3>
              <p className="mt-4 text-lg leading-8 text-black/80">Écrite, mise en scène et jouée par les élèves de la Comédie musicale, avec des rôles adaptés à chaque âge et à chaque niveau.</p>
            </div>
            <div className="rounded-[24px] bg-white p-7 text-black shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] lg:p-9">
              <h3 className="titre text-3xl leading-tight">Un concert</h3>
              <p className="mt-4 text-lg leading-8 text-black/80">Monté par les Full Artist avec leurs propres chansons et leurs propres tableaux{avecTroupe ? ", et chorégraphié par la troupe Stage Dancer" : ""}.</p>
            </div>
          </Reveal>
          <Reveal>
            <p className="mt-10 max-w-2xl text-lg leading-8 text-white/90">
              Toutes les deux semaines, les groupes se retrouvent pour deux heures de travail collectif. C&apos;est là que les projets se croisent : une chanson écrite en Full Artist peut très bien finir dans la comédie musicale.
            </p>
          </Reveal>
        </div>
      </section>

      <Panneau ton="or" id="premium">
        <Premium taux={{ premium: r.reduction_premium_cours, menage: r.reduction_menage_pourcentage }} enUneFois={r.reduction_paiement_unique} />
      </Panneau>
    </main>
  );
}