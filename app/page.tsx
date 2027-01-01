// app/page.tsx
// Accueil (refait le 30/12/2026), pensé comme un programme de saison : la scène,
// les parcours en affiches, les vraies dates de l'année, le lieu, puis le reste.
// Parcours, cours et ateliers viennent de Direction → Parcours, cours et ateliers, les dates de
// Direction → Calendrier : rien à changer ici quand un prix ou une date bouge.

import Image from "next/image";
import AfficheParcours from "@/app/components/AfficheParcours";
import Panneau from "@/app/components/Panneau";
import { RappelPremium } from "@/app/components/Premium";
import Reveal from "@/app/components/Reveal";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/plateforme/supabase/admin";
import { agesCours, quandCours } from "@/lib/cours-public";
import { coursPublics, parcoursPublics } from "@/lib/parcours-public";
import type { EvenementCalendrier } from "@/lib/calendrier";

export const dynamic = "force-dynamic";


// Les ambiances des grandes cartes « En ce moment », l'une après l'autre
const AMBIANCES = [
  { fond: "rgb(244,234,212)", encre: "rgb(16,16,16)" },
  { fond: "rgb(22,92,71)", encre: "white" },
  { fond: "rgb(222,234,226)", encre: "rgb(16,16,16)" },
  { fond: "rgb(11,34,26)", encre: "white" },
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

export default async function HomePage() {
  const [parcours, cours, { data }] = await Promise.all([
    parcoursPublics(),
    coursPublics(),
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

  // Trois cours ou ateliers au plus, puis les cours individuels, toujours là
  const enCeMoment: { href: string; titre: string; texte: string; infos?: string; photo: string; cadrage: string }[] = [
    ...cours.slice(0, 3).map((c) => {
      const ages = agesCours(c).texte;
      return {
        href: `/cours/ateliers/${c.slug}`, titre: c.nom, texte: c.page.accroche.trim(),
        infos: [ages.charAt(0).toUpperCase() + ages.slice(1), quandCours(c)].filter(Boolean).join(". "),
        photo: c.page.photo, cadrage: c.page.cadrage,
      };
    }),
    { href: "/cours/cours-individuels", titre: "Cours individuels", texte: "Seul·e avec un·e prof, à ton rythme et sur tes objectifs.", photo: "/offres/cours-individuels.jpg", cadrage: "center" },
  ];

  return (
    <main className="min-h-screen text-foreground">
      {/* ══ LA SCÈNE ══════════════════════════════════════════════════════════ */}
      <section className="relative -mt-24 flex min-h-[92svh] flex-col justify-end overflow-hidden pt-32" style={{ background: "black" }}>
        <Image src="/home-page-2.jpg" alt="Cinq artistes sur scène, à contre-jour des projecteurs" fill priority unoptimized className="zoom-lent object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.1) 35%, rgba(6,14,10,0.92) 100%)" }} />
        <div className="relative site-shell-wide px-6 pb-24 md:px-10 lg:px-14 lg:pb-28">
          <h1 className="max-w-6xl leading-[0.98] text-white text-balance" style={{ fontSize: "clamp(2.3rem, 6.6vw, 6rem)" }}>
            La création au cœur de l&apos;apprentissage
          </h1>
          <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-lg leading-8 text-white/85">
              À Braine-l&apos;Alleud, une école où l&apos;on écrit, chante, danse, joue et enregistre ses propres projets, jusqu&apos;à la scène.
              {rentree && ` Premiers cours le ${`${jourMois(rentree)} ${annee(rentree)}`.replace(/ /g, "\u00a0")}.`}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={ouvert ? "/inscriptions" : "/cours/parcours"} className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-semibold text-white transition hover:brightness-110" style={{ background: "rgb(185,151,83)" }}>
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
        <Panneau ton="clair">
          <Reveal className="max-w-4xl">
            <h2 className="text-[2.1rem] leading-[1.05] text-balance sm:text-6xl">Choisis ce que tu veux créer</h2>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--doux)]">Nos parcours sont le cœur de l&apos;école : un cours chaque semaine, un programme qui avance d&apos;année en année, et un vrai projet à défendre sur scène.</p>
          </Reveal>
          <Reveal effet="suite" className={`mt-12 grid gap-6 ${parcours.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
            {parcours.map((p) => <div key={p.slug}><AfficheParcours p={p} /></div>)}
          </Reveal>
        </Panneau>
      )}

      {/* ══ LA SAISON ═════════════════════════════════════════════════════════ */}
      <Panneau ton="nuit">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-[2.1rem] leading-[1.05] sm:text-6xl">
            {rentree ? <>La saison <span className="whitespace-nowrap">{annee(rentree)}-{Number(annee(rentree)) + 1}</span></> : "Une saison à Crea'Star"}
          </h2>
          <Link href="/cours/calendrier" className="text-lg font-semibold text-[var(--accent)] underline underline-offset-4">Tout le calendrier</Link>
        </Reveal>
        <Reveal effet="suite" className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {saison.map((s) => (
            <div key={s.titre} className="carte flex flex-col p-7">
              <p className="titre text-3xl leading-tight text-[var(--accent)]">{s.quand}{s.an && <span className="block text-xl text-white/80">{s.an}</span>}</p>
              <h3 className="mt-auto pt-10 text-xl font-semibold">{s.titre}</h3>
              <p className="mt-2 text-base leading-7 text-[var(--doux)]">{s.texte}</p>
            </div>
          ))}
        </Reveal>
      </Panneau>

      {/* ══ LE LIEU ═══════════════════════════════════════════════════════════ */}
      <Panneau ton="sauge">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:items-center lg:gap-16">
          <Reveal effet="gauche">
            <h2 className="text-[2.1rem] leading-[1.05] text-balance sm:text-5xl">Tout se passe au même endroit</h2>
            <p className="mt-6 max-w-md text-lg leading-8 text-[var(--doux)]">
              Tu écris une chanson le mardi, tu l&apos;enregistres deux portes plus loin, tu la répètes sur scène. Pas de trajet entre trois écoles.
            </p>
            <p className="mt-6 text-lg font-semibold">Grand&apos;Route 550, 1428 Braine-l&apos;Alleud</p>
            <Link href="/a-propos/notre-ecole" className="mt-7 inline-flex rounded-full bg-black px-7 py-3.5 text-base font-semibold text-white transition hover:bg-black/80">Visiter l&apos;école</Link>
          </Reveal>
          <Reveal effet="suite" className="grid grid-cols-2 gap-4">
            {LIEU.map((l, i) => (
              <figure key={l.nom} className={i % 2 ? "pt-8 lg:pt-12" : ""}>
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[20px] shadow-[0_24px_40px_-18px_rgba(5,12,9,0.55)]">
                  <Image src={l.photo} alt="" fill unoptimized className="object-cover" />
                </span>
                <figcaption className="mt-3 text-base font-semibold">{l.nom}</figcaption>
              </figure>
            ))}
          </Reveal>
        </div>
      </Panneau>

      {/* ══ EN CE MOMENT ═════════════════════════════════════════════════════ */}
      <Panneau ton="clair">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="max-w-4xl text-[2.1rem] leading-[1.05] text-balance sm:text-6xl">{cours.length ? "En ce moment à Crea'Star" : "Et aussi à Crea'Star"}</h2>
          <Link href="/cours/ateliers" className="shrink-0 text-lg font-semibold text-[var(--accent)] underline underline-offset-4">Tous les ateliers et stages</Link>
        </Reveal>
        <ul className="mt-12 space-y-8 lg:space-y-10">
          {enCeMoment.map((o, i) => {
            const a = AMBIANCES[i % AMBIANCES.length];
            return (
              <li key={o.href}>
                <Reveal effet={i % 2 ? "droite" : "gauche"}>
                  <Link href={o.href} className="group grid overflow-hidden rounded-[28px] shadow-[0_24px_44px_-22px_rgba(5,12,9,0.45)] outline-offset-4 md:min-h-[380px] md:grid-cols-2" style={{ background: a.fond, color: a.encre }}>
                    <span className="flex flex-col p-7 sm:p-10 lg:p-12">
                      <span className="titre text-3xl leading-tight sm:text-5xl">{o.titre}</span>
                      {o.texte && <span className="mt-4 max-w-md text-lg leading-8">{o.texte}</span>}
                      {o.infos && <span className="mt-4 max-w-md text-base font-semibold leading-7">{o.infos}</span>}
                      <span className="mt-7 self-start rounded-full bg-white px-6 py-3 text-base font-semibold text-black md:mt-auto">Découvrir</span>
                    </span>
                    <span className={`relative block min-h-[200px] overflow-hidden ${i % 2 ? "md:order-first" : ""}`}>
                      <Image src={o.photo} alt="" fill unoptimized className="object-cover transition duration-700 group-hover:scale-105" style={{ objectPosition: o.cadrage }} />
                    </span>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
        <Reveal className="mt-10"><RappelPremium /></Reveal>
      </Panneau>

      {/* ══ POUR FINIR ════════════════════════════════════════════════════════ */}
      <Panneau ton="or">
        <Reveal effet="zoom" className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-[2.1rem] leading-[1.05] text-balance sm:text-5xl">Le prix ne doit pas arrêter un talent</h2>
            <p className="mt-6 text-lg leading-8 text-[var(--doux)]">Le paiement se fait en 4 fois si tu veux, et la Bourse Crea&apos;Star soutient les élèves motivés pour qui l&apos;inscription serait un frein. Parle-nous de ta situation.</p>
          </div>
          <Link href="/contact" className="inline-flex shrink-0 items-center justify-center self-start rounded-full bg-black px-9 py-4 text-lg font-semibold text-white transition hover:bg-black/80 lg:self-center">Nous écrire</Link>
        </Reveal>
      </Panneau>
    </main>
  );
}