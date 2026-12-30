// app/page.tsx
// Accueil (refait le 30/12/2026), pensé comme un programme de saison : la scène,
// les parcours en affiches, les vraies dates de l'année, le lieu, puis le reste.
// Les parcours viennent de Direction → Parcours & groupes (textes : onglet Page publique), les dates de
// Direction → Calendrier : rien à changer ici quand un prix ou une date bouge.

import Image from "next/image";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { JOURS, agesTexte, euros } from "@/lib/catalogue";
import { parcoursPublics, type ParcoursPublic } from "@/lib/parcours-public";
import type { EvenementCalendrier } from "@/lib/calendrier";

export const dynamic = "force-dynamic";

const NUIT = "rgb(11,29,22)";
const OR_CLAIR = "rgb(227,201,143)";

const AUTRES_OFFRES = [
  { href: "/cours/eveil-musical", photo: "/offres/eveil-musical.jpg", titre: "Éveil musical", texte: "De 4 à 8 ans, le mercredi après-midi. La musique par le jeu, sans solfège." },
  { href: "/cours/cours-individuels", photo: "/offres/cours-individuels.jpg", titre: "Cours individuels", texte: "Seul·e avec un·e prof, à ton rythme et sur tes objectifs." },
  { href: "/stages", photo: "/hero-studio-4.jpg", titre: "Stages & workshops", texte: "Quelques heures ou quelques jours pour essayer, progresser, rencontrer." },
];

const LIEU = [
  { photo: "/espaces/scene.jpg", nom: "La scène" },
  { photo: "/offres/studio.jpg", nom: "Le studio d'enregistrement" },
  { photo: "/espaces/salle-danse.jpg", nom: "La salle de danse" },
  { photo: "/espaces/salle-individuel.jpg", nom: "Les salles individuelles" },
];

const jourMois = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", timeZone: "Europe/Brussels" }).replace(/^1 /, "1er ");
const annee = (iso: string) => iso.slice(0, 4);
const jours = (p: ParcoursPublic) => [...new Set(p.groupes.map((g) => g.jour))].sort().map((j) => JOURS[j - 1].toLowerCase()).join(" ou ");

export default async function HomePage() {
  const [parcours, { data }] = await Promise.all([
    parcoursPublics(),
    supabaseAdmin.from("calendrier_evenements").select("type, date_debut, date_fin")
      .eq("visible", true).in("type", ["debut_cours", "fin_cours", "spectacle"]).order("date_debut"),
  ]);
  const dates = (data ?? []) as Pick<EvenementCalendrier, "type" | "date_debut" | "date_fin">[];
  const quand = (type: string) => dates.find((e) => e.type === type)?.date_debut ?? null;
  const rentree = quand("debut_cours");
  const spectacle = quand("spectacle");

  const ouvert = parcours.some((p) => p.etat === "ouvert");
  const ouverture = parcours.map((p) => p.ouvertureLe).filter((d): d is string => !!d).sort()[0] ?? null;

  // La saison : seulement ce qui a une date, ou ce qui est vrai toute l'année
  const saison = [
    ouvert
      ? { quand: "En ce moment", titre: "Les inscriptions sont ouvertes", texte: "Ta demande prend deux minutes. Tu complètes ensuite ton dossier à ton rythme." }
      : ouverture
        ? { quand: jourMois(ouverture), an: annee(ouverture), titre: "Les inscriptions ouvrent", texte: "Ta demande prendra deux minutes, et la réponse arrive dans la semaine qui suit ton dossier." }
        : null,
    rentree ? { quand: jourMois(rentree), an: annee(rentree), titre: "Premier cours", texte: "Tu rencontres ton groupe, et tu commences à créer dès la première semaine." } : null,
    { quand: "Toute l'année", titre: "On écrit, on répète, on enregistre", texte: "Cours chaque semaine, travail collectif toutes les deux semaines, studio et artistes invités." },
    spectacle ? { quand: jourMois(spectacle), an: annee(spectacle), titre: "Le rideau se lève", texte: "Une comédie musicale et un concert, créés par les élèves, devant un vrai public." } : null,
  ].filter((x) => x !== null) as { quand: string; an?: string; titre: string; texte: string }[];

  return (
    <main className="min-h-screen text-foreground">
      {/* ══ LA SCÈNE ══════════════════════════════════════════════════════════ */}
      <section className="relative -mt-24 flex min-h-[92svh] flex-col justify-end overflow-hidden pt-32" style={{ background: "black" }}>
        <Image src="/home-page-2.jpg" alt="Cinq artistes sur scène, à contre-jour des projecteurs" fill priority unoptimized className="object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.1) 35%, rgba(6,14,10,0.92) 100%)" }} />
        <div className="relative site-shell-wide px-6 pb-12 md:px-10 lg:px-14 lg:pb-16">
          <h1 className="max-w-5xl font-semibold leading-[0.98] tracking-tight text-white text-balance" style={{ fontSize: "clamp(2.6rem, 7.4vw, 6.4rem)" }}>
            La création au cœur de l&apos;apprentissage
          </h1>
          <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-lg leading-8 text-white/85">
              À Braine-l&apos;Alleud, une école où l&apos;on écrit, chante, danse, joue et enregistre ses propres projets, jusqu&apos;à la scène.
              {rentree && ` Premiers cours le ${`${jourMois(rentree)} ${annee(rentree)}`.replace(/ /g, "\u00a0")}.`}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={ouvert ? "/candidature" : "/cours/parcours"} className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-semibold text-white transition hover:brightness-110" style={{ background: "rgb(185,151,83)" }}>
                {ouvert ? "S'inscrire" : "Découvrir les parcours"}
              </Link>
              <Link href={ouvert ? "/cours/parcours" : "/a-propos/notre-ecole"} className="inline-flex items-center justify-center rounded-full border border-white/50 px-8 py-4 text-base font-semibold text-white transition hover:bg-white/10">
                {ouvert ? "Découvrir les parcours" : "Voir l'école"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══ LES AFFICHES ══════════════════════════════════════════════════════ */}
      {parcours.length > 0 && (
        <section className="bg-background">
          <div className="site-shell-wide px-6 py-16 md:px-10 lg:px-14 lg:py-24">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl">Choisis ce que tu veux créer</h2>
              <p className="mt-5 text-lg leading-8 text-black/70">Nos parcours sont le cœur de l&apos;école : un cours chaque semaine, un programme qui avance d&apos;année en année, et un vrai projet à défendre sur scène.</p>
            </div>
            <ul className={`mt-10 grid gap-x-5 gap-y-10 ${parcours.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
              {parcours.map((p) => (
                <li key={p.slug}>
                  <Link href={`/cours/parcours/${p.slug}`} className="group block outline-offset-8">
                    <span className="relative block aspect-[4/5] overflow-hidden rounded-[20px]" style={{ background: p.couleur }}>
                      <Image src={p.page.photo} alt="" fill unoptimized className="object-cover" style={{ objectPosition: p.page.cadrage }} />
                      <span className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,29,22,0) 45%, rgba(11,29,22,0.92) 100%)" }} />
                      <span className="absolute inset-x-0 bottom-0 block p-6 lg:p-7">
                        <span className="block text-3xl font-semibold leading-none tracking-tight text-white lg:text-4xl">{p.nom}</span>
                        <span className="mt-3 block text-base leading-6 text-white/85">{p.page.accroche}</span>
                      </span>
                    </span>
                    <span className="mt-4 flex items-baseline justify-between gap-4 border-t-[3px] pt-3" style={{ borderColor: p.couleur }}>
                      <span className="text-base text-black/70">
                        {agesTexte(p.age_min, p.age_max)}{jours(p) ? `, le ${jours(p)}` : ""}
                      </span>
                      <span className="whitespace-nowrap text-base font-semibold">{euros(p.prix)}</span>
                    </span>
                    <span className="mt-2 block text-base font-semibold text-primary underline-offset-4 group-hover:underline">Découvrir ce parcours</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ══ LA SAISON ═════════════════════════════════════════════════════════ */}
      <section style={{ background: NUIT }}>
        <div className="site-shell-wide px-6 py-16 md:px-10 lg:px-14 lg:py-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
              {rentree ? `La saison ${annee(rentree)}-${Number(annee(rentree)) + 1}` : "Une saison à Crea'Star"}
            </h2>
            <Link href="/cours/calendrier" className="text-base font-semibold underline underline-offset-4" style={{ color: OR_CLAIR }}>Tout le calendrier</Link>
          </div>
          <ol className="mt-10 border-t border-white/20">
            {saison.map((s) => (
              <li key={s.titre} className="grid gap-x-10 gap-y-2 border-b border-white/20 py-7 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_minmax(0,1.6fr)] md:items-baseline">
                <p className="text-3xl font-semibold tracking-tight lg:text-4xl" style={{ color: OR_CLAIR }}>
                  {s.quand}{s.an && <span className="ml-2 text-base font-medium tracking-normal text-white/60">{s.an}</span>}
                </p>
                <h3 className="text-xl font-semibold text-white">{s.titre}</h3>
                <p className="text-base leading-7 text-white/75">{s.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ══ LE LIEU ═══════════════════════════════════════════════════════════ */}
      <section className="bg-[rgb(239,244,239)]">
        <div className="site-shell-wide grid gap-10 px-6 py-16 md:px-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:px-14 lg:py-24">
          <div className="self-center">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl">Tout se passe au même endroit</h2>
            <p className="mt-6 max-w-md text-lg leading-8 text-black/70">
              Tu écris une chanson le mardi, tu l&apos;enregistres deux portes plus loin, tu la répètes sur scène. Pas de trajet entre trois écoles.
            </p>
            <p className="mt-5 text-base leading-7 text-black/70">Grand&apos;Route 550, 1428 Braine-l&apos;Alleud</p>
            <Link href="/a-propos/notre-ecole" className="mt-5 inline-block text-base font-semibold text-primary underline underline-offset-4">Visiter l&apos;école</Link>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {LIEU.map((l) => (
              <li key={l.nom}>
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[14px]">
                  <Image src={l.photo} alt={l.nom} fill unoptimized className="object-cover" />
                </span>
                <span className="mt-2 block text-sm font-medium text-black/75">{l.nom}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ══ AUTRES FAÇONS DE VENIR ════════════════════════════════════════════ */}
      <section className="bg-background">
        <div className="site-shell-wide px-6 py-16 md:px-10 lg:px-14 lg:py-24">
          <h2 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">Les autres cours et ateliers</h2>
          <ul className="mt-8 border-t border-black/12">
            {AUTRES_OFFRES.map((o) => (
              <li key={o.href} className="border-b border-black/12">
                <Link href={o.href} className="group grid grid-cols-[96px_1fr] items-center gap-5 py-5 sm:grid-cols-[180px_1fr_1.4fr] sm:gap-8">
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-[12px]"><Image src={o.photo} alt="" fill unoptimized className="object-cover" /></span>
                  <span className="text-xl font-semibold underline-offset-4 group-hover:underline sm:text-2xl">{o.titre}</span>
                  <span className="col-span-2 text-base leading-7 text-black/70 sm:col-span-1">{o.texte}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ══ POUR FINIR ════════════════════════════════════════════════════════ */}
      <section style={{ background: "rgb(22,92,71)" }}>
        <div className="site-shell-wide flex flex-col gap-8 px-6 py-16 md:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-14 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white text-balance sm:text-4xl">Le prix ne doit pas arrêter un talent</h2>
            <p className="mt-4 text-lg leading-8 text-white/85">Le paiement se fait en 4 fois si tu veux, et la Bourse Crea&apos;Star soutient les élèves motivés pour qui l&apos;inscription serait un frein. Parle-nous de ta situation.</p>
          </div>
          <Link href="/contact" className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-8 py-4 text-base font-semibold text-black transition hover:bg-white/90">Nous écrire</Link>
        </div>
      </section>
    </main>
  );
}