// app/cours/parcours/page.tsx
// Tous les parcours (30/12/2026) : les affiches, les spectacles et le comparatif.
// Chaque parcours a sa propre page, /cours/parcours/full-artist par exemple.
// Tout le contenu vient de Direction → Parcours & groupes.

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { agesTexte, euros, JOURS } from "@/lib/catalogue";
import { parcoursPublics, type ParcoursPublic } from "@/lib/parcours-public";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Les parcours Crea'Star",
  description:
    "Les parcours de création musicale et scénique de Crea'Star, à Braine-l'Alleud : chant, écriture, studio, danse, théâtre et un spectacle devant un vrai public.",
};

const NUIT = "rgb(11,29,22)";
const EN_LETTRES = ["", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six"];
const joursDe = (p: ParcoursPublic) => [...new Set(p.groupes.map((g) => g.jour))].sort().map((j) => JOURS[j - 1]).join(" ou ").replace(/ ou (\w)/g, (m) => m.toLowerCase());

export default async function ParcoursPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const [{ p }, parcours] = await Promise.all([searchParams, parcoursPublics()]);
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
      <section className="-mt-24 pt-24" style={{ background: NUIT }}>
        <div className="site-shell-wide px-6 pb-16 pt-14 md:px-10 md:pt-20 lg:px-14">
          <h1 className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white text-balance sm:text-5xl lg:text-6xl">
            {parcours.length > 1 ? `${EN_LETTRES[parcours.length] ?? parcours.length} façons de créer, une même scène` : parcours[0].nom}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/80">
            Tu ne fais pas qu&apos;apprendre : tu inventes ce que tu vas défendre en fin d&apos;année, devant un vrai public.
          </p>
          <ul className={`mt-10 grid gap-4 ${parcours.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {parcours.map((x) => (
              <li key={x.slug}>
                <Link href={`/cours/parcours/${x.slug}`} className="group relative block min-h-[300px] overflow-hidden rounded-[20px] outline-offset-4 sm:min-h-[420px]">
                  <Image src={x.page.photo} alt="" fill unoptimized className="object-cover" style={{ objectPosition: x.page.cadrage }} />
                  <span className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,29,22,0.05) 25%, rgba(11,29,22,0.95) 100%)" }} />
                  <span className="absolute inset-x-0 bottom-0 block p-6">
                    <span className="block text-2xl font-semibold text-white lg:text-3xl">{x.nom}{x.page.sousTitre.trim() && `, ${x.page.sousTitre.trim()}`}</span>
                    <span className="mt-1.5 block text-base leading-6 text-white/85">{x.page.accroche}</span>
                    <span className="mt-3 block text-base font-semibold text-[rgb(227,201,143)] underline-offset-4 group-hover:underline">Découvrir ce parcours</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {parcours.length > 1 && (
        <section className="bg-background">
          <div className="site-shell-wide px-6 py-16 md:px-10 lg:px-14 lg:py-24">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Les parcours côte à côte</h2>
            <div className="-mx-6 mt-8 overflow-x-auto px-6 md:mx-0 md:px-0" tabIndex={0} role="region" aria-label="Comparatif des parcours">
              <table className="w-full min-w-[760px] table-fixed border-collapse text-left text-base leading-6">
                <thead>
                  <tr className="align-bottom">
                    <th className="w-[150px] pb-4"><span className="sr-only">Critère</span></th>
                    {parcours.map((x) => (
                      <th key={x.slug} scope="col" className="border-b-[3px] px-4 pb-4 text-lg font-semibold" style={{ borderColor: x.couleur }}>
                        <Link href={`/cours/parcours/${x.slug}`} className="underline-offset-4 hover:underline">{x.nom}</Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lignes.filter((l) => parcours.some((x) => l.valeur(x).trim())).map((l) => (
                    <tr key={l.critere} className="align-top">
                      <th scope="row" className="border-b border-black/10 py-4 pr-4 text-sm font-medium text-black/65">{l.critere}</th>
                      {parcours.map((x) => (
                        <td key={x.slug} className={`border-b border-black/10 px-4 py-4 ${l.fort ? "font-semibold" : "text-black/80"}`}>{l.valeur(x).trim() || "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="relative overflow-hidden" style={{ background: NUIT }}>
        <Image src="/spectacles/salle-spectacle.jpg" alt="" fill unoptimized className="object-cover opacity-45" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(11,29,22,0.96) 20%, rgba(11,29,22,0.55) 100%)" }} />
        <div className="relative site-shell-wide px-6 py-20 md:px-10 lg:px-14 lg:py-28">
          <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white text-balance sm:text-5xl">En mai, deux spectacles et un vrai public</h2>
          <div className="mt-8 grid max-w-4xl gap-8 text-base leading-7 text-white/85 sm:grid-cols-2">
            <p><strong className="block text-lg font-semibold text-white">Une comédie musicale</strong>Écrite, mise en scène et jouée par les élèves de la Comédie musicale, avec des rôles adaptés à chaque âge et à chaque niveau.</p>
            <p><strong className="block text-lg font-semibold text-white">Un concert</strong>Monté par les Full Artist avec leurs propres chansons et leurs propres tableaux{avecTroupe ? ", et chorégraphié par la troupe Stage Dancer" : ""}.</p>
          </div>
          <p className="mt-8 max-w-2xl text-base leading-7 text-white/85">
            Toutes les deux semaines, les groupes se retrouvent pour deux heures de travail collectif. C&apos;est là que les projets se croisent : une chanson écrite en Full Artist peut très bien finir dans la comédie musicale.
          </p>
        </div>
      </section>
    </main>
  );
}