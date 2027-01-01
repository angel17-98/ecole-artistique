// app/inscriptions/page.tsx
// La page du bouton « S'inscrire » (01/01/2027) : on choisit d'abord quoi.
// Un parcours passe par une demande et un dossier, un atelier ou un cours
// individuel se réserve directement.

import Image from "next/image";
import Link from "next/link";
import Panneau, { ambiance } from "@/app/components/Panneau";
import { RappelPremium } from "@/app/components/Premium";
import { coursPublics, parcoursPublics } from "@/lib/parcours-public";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "S'inscrire | Crea'Star",
  description: "S'inscrire à un parcours, à un atelier, à un stage ou à un cours individuel chez Crea'Star.",
};

export default async function InscriptionsPage() {
  const [parcours, cours] = await Promise.all([parcoursPublics(), coursPublics()]);
  const ouverts = parcours.some((p) => p.etat === "ouvert");
  const choix = [
    {
      titre: "Un parcours Crea'Star", photo: "/programmes/full-artist.jpg", cadrage: "center top",
      texte: "Une année pour créer et monter sur scène. Tu envoies une demande en deux minutes, puis tu complètes ton dossier.",
      infos: parcours.map((p) => p.nom).join(", "),
      href: ouverts ? "/candidature" : "/cours/parcours", bouton: ouverts ? "Envoyer ma demande" : "Voir les parcours",
    },
    {
      titre: "Un atelier ou un stage", photo: "/offres/eveil-musical.jpg", cadrage: "center",
      texte: "À l'année, en module ou pendant les vacances. Sans dossier : tu choisis et tu réserves.",
      infos: cours.slice(0, 3).map((c) => c.nom).join(", "),
      href: "/cours/ateliers", bouton: "Voir les ateliers",
    },
    {
      titre: "Un cours individuel", photo: "/offres/cours-individuels.jpg", cadrage: "center",
      texte: "Seul·e avec un·e prof, sur tes objectifs, au moment qui t'arrange.",
      infos: "", href: "/cours/cours-individuels", bouton: "Voir les cours individuels",
    },
  ];

  return (
    <main className="min-h-screen text-foreground">
      <section className="-mt-24 pt-24" style={ambiance("nuit")}>
        <div className="site-shell-wide px-6 pb-24 pt-14 md:px-10 md:pt-20 lg:px-14">
          <h1 className="max-w-6xl leading-[1] text-balance" style={{ fontSize: "clamp(2.4rem, 6.4vw, 5.6rem)" }}>Tu veux t&apos;inscrire à quoi ?</h1>
          <p className="mt-7 text-lg text-[var(--doux)]">Tu as déjà un compte ? <Link href="/connexion" className="font-semibold text-[var(--accent)] underline underline-offset-4">Connecte-toi</Link> pour aller plus vite.</p>
        </div>
      </section>
      <Panneau ton="clair">
        <ul className="grid gap-6 lg:grid-cols-3">
          {choix.map((c) => (
            <li key={c.titre}>
              <Link href={c.href} className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-white text-black shadow-[0_24px_44px_-22px_rgba(5,12,9,0.45)] outline-offset-4 transition duration-300 hover:-translate-y-1">
                <span className="relative block aspect-[16/9] overflow-hidden">
                  <Image src={c.photo} alt="" fill unoptimized className="object-cover transition duration-700 group-hover:scale-105" style={{ objectPosition: c.cadrage }} />
                </span>
                <span className="flex flex-1 flex-col p-7 lg:p-8">
                  <span className="titre block text-3xl leading-tight">{c.titre}</span>
                  <span className="mt-3 block text-lg leading-7 text-black/75">{c.texte}</span>
                  {c.infos && <span className="mt-3 block text-base font-semibold leading-7">{c.infos}</span>}
                  <span className="mt-auto pt-7"><span className="inline-flex rounded-full px-6 py-3 text-base font-semibold text-white" style={{ background: "rgb(22,92,71)" }}>{c.bouton}</span></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <RappelPremium className="mt-10" />
      </Panneau>
    </main>
  );
}