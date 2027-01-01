// app/cours/parcours/[slug]/page.tsx
// La page d'un parcours (30/12/2026). Les blocs, leur ordre et leurs textes
// viennent de Direction → Parcours & groupes → Page publique.
// ?apercu=1 montre le brouillon, à la direction seulement.

import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Panneau, { ambiance, type Ton } from "@/app/components/Panneau";
import PrevenezMoi from "@/app/components/PrevenezMoi";
import Reveal from "@/app/components/Reveal";
import { agesTexte, datesTexte, estCours, estPonctuel, euros, horaireGroupe, JOURS } from "@/lib/catalogue";
import { estDirection } from "@/lib/direction";
import { anneeEcrite, lecteurVideo, STATUTS_EXPERIENCE, versionPublique, type StatutExperience, type TypeBloc } from "@/lib/page-parcours";
import { lireParametres } from "@/lib/parametres";
import { brouillonParcours, parcoursPublics } from "@/lib/parcours-public";
import { lienBourse, questionsCommunes, questionsCours, type QuestionParcours } from "@/lib/questions-parcours";
import ProgrammeAnnees from "./ProgrammeAnnees";

export const dynamic = "force-dynamic";

const TITRE = "text-[2rem] leading-[1.08] text-balance sm:text-5xl lg:text-[3.4rem]";
const DOUX = "text-[var(--doux)]";
const LIEN = "font-semibold text-[var(--accent)] underline underline-offset-4";

/** L'éclairage de chaque bloc. Deux blocs voisins n'ont jamais le même (voir plus bas). */
const TONS: Record<TypeBloc, Ton> = {
  presentation: "clair", programme: "nuit", etapes: "nuit", experiences: "or",
  video: "nuit", horaires: "clair", prix: "vert", questions: "sauge",
};

const dateFr = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" }).replace(/^1 /, "1er ");

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ apercu?: string }> };

const charger = cache(async (slug: string, apercu: boolean) => {
  if (apercu && (await estDirection())) return (await brouillonParcours(slug))?.parcours ?? null;
  return (await parcoursPublics()).find((p) => p.slug === slug) ?? null;
});

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, { apercu }] = await Promise.all([params, searchParams]);
  const p = await charger(slug, apercu === "1");
  return p ? { title: `${p.nom} | Crea'Star`, description: p.page.accroche || undefined } : {};
}

export default async function PageParcoursPublic({ params, searchParams }: Props) {
  const [{ slug }, { apercu }] = await Promise.all([params, searchParams]);
  const [p, r] = await Promise.all([charger(slug, apercu === "1"), lireParametres()]);
  if (!p) notFound();

  const c = p.page;
  const reglages = { acompte: r.acompte_pourcentage, enUneFois: r.reduction_paiement_unique, menage: r.reduction_menage_pourcentage };
  const direction = apercu === "1" && (await estDirection());
  const bourse = lienBourse();
  const jours = [...new Set(p.groupes.map((g) => g.jour))].sort();
  const lecteur = lecteurVideo(c.video);

  // Cours et ateliers (01/01/2027) : pas de dossier, et un stage a des dates précises
  const cours = estCours(p.type);
  const dates = estPonctuel(p.type);
  const annuel = p.type === "annuel_direct";
  const avecMinimum = p.groupes.some((g) => g.minimum && g.decision_le);

  const libelleBouton = p.etat === "ouvert" ? (cours ? "S'inscrire" : "Déposer ma candidature")
    : p.ouvertureLe ? `Inscriptions le ${dateFr(p.ouvertureLe)}`
    : p.etat === "bientot" ? "Inscriptions bientôt" : "Inscriptions fermées";
  const prixVisible = c.blocs.some((b) => b.type === "prix" && b.visible);
  const lienBouton = p.etat === "ouvert" && !cours ? `/candidature?parcours=${p.slug}` : prixVisible ? "#inscription" : null;
  const bouton = (className = "") => lienBouton && (
    <Link href={lienBouton} className={`inline-flex items-center justify-center rounded-full bg-[rgb(185,151,83)] px-8 py-4 text-base font-semibold text-black transition hover:brightness-110 ${className}`}>{libelleBouton}</Link>
  );

  /** Un bloc sans contenu renvoie null : il n'y a jamais de section vide sur le site */
  const bloc: Record<TypeBloc, () => React.ReactNode> = {
    presentation: () => {
      const chiffres = c.chiffres.filter((x) => x.valeur.trim() && x.label.trim());
      if (!c.presentation.trim() && !chiffres.length) return null;
      return (
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
          <Reveal effet="gauche">
            <h2 className={TITRE}>{c.titrePresentation.trim() || p.nom}</h2>
            <p className={`mt-7 max-w-xl whitespace-pre-line text-lg leading-8 ${DOUX}`}>{c.presentation}</p>
            <p className="mt-6 text-lg font-semibold text-[var(--accent)]">{agesTexte(p.age_min, p.age_max)}{p.age_sur_niveau ? ", ou plus jeune selon le niveau" : ""}</p>
          </Reveal>
          {chiffres.length > 0 && (
            <Reveal effet="suite" className="grid grid-cols-2 gap-3 sm:gap-4">
              {chiffres.map((x, i) => (
                <div key={i} className={`carte flex flex-col justify-between gap-5 p-5 sm:p-7 ${chiffres.length % 2 && i === 0 ? "col-span-2" : ""}`}>
                  <span className="titre block text-4xl leading-none text-[var(--accent)] sm:text-6xl">{x.valeur}</span>
                  <span className={`block text-base leading-6 ${DOUX}`}>{x.label}</span>
                </div>
              ))}
            </Reveal>
          )}
        </div>
      );
    },

    programme: () => {
      const v = versionPublique(c);
      const ecrites = v.annees.map((annee, i) => ({ rang: i + 1, annee })).filter((x) => anneeEcrite(x.annee));
      if (!ecrites.length) return null;
      const n = v.annees.length;
      return (
        <Reveal>
          <h2 className={TITRE}>{n > 1 ? `Un programme sur ${n} ans` : "Le programme de l'année"}</h2>
          {c.programmeIntro.trim() && <p className={`mt-6 max-w-2xl whitespace-pre-line text-lg leading-8 ${DOUX}`}>{c.programmeIntro}</p>}
          <ProgrammeAnnees annees={ecrites} total={n} />
          {ecrites.length < n && <p className={`mt-8 text-base leading-7 ${DOUX}`}>Le programme des autres années sera publié avant leur rentrée.</p>}
        </Reveal>
      );
    },

    etapes: () => {
      const etapes = c.etapes.filter((e) => e.titre.trim());
      if (!etapes.length) return null;
      return (
        <>
          <Reveal>
            <h2 className={TITRE}>{c.etapesTitre.trim() || "Comment ça se passe"}</h2>
            {c.etapesIntro.trim() && <p className={`mt-6 max-w-2xl whitespace-pre-line text-lg leading-8 ${DOUX}`}>{c.etapesIntro}</p>}
          </Reveal>
          <Reveal effet="suite" className={`mt-12 grid items-start gap-4 sm:grid-cols-2 ${etapes.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
            {etapes.map((e, i) => (
              <div key={i} style={{ "--marche": `${(i % (etapes.length % 3 === 0 ? 3 : 4)) * 1.75}rem` } as React.CSSProperties} className="lg:pt-[var(--marche)]">
                <div className="carte p-6 lg:p-7">
                  <span className="titre block text-5xl leading-none text-[var(--accent)]">{i + 1}</span>
                  <h3 className="mt-6 text-xl font-semibold leading-snug">{e.titre}</h3>
                  <p className={`mt-2 whitespace-pre-line text-base leading-7 ${DOUX}`}>{e.texte}</p>
                </div>
              </div>
            ))}
          </Reveal>
        </>
      );
    },

    experiences: () => {
      const experiences = (Object.keys(STATUTS_EXPERIENCE) as StatutExperience[])
        .flatMap((statut) => c.experiences.filter((e) => e.statut === statut && e.nom.trim()));
      if (!experiences.length) return null;
      return (
        <>
          <Reveal>
            <h2 className={TITRE}>Ce que tu peux vivre en plus</h2>
            {experiences.some((e) => e.statut !== "compris") && <p className={`mt-6 max-w-2xl text-lg leading-8 ${DOUX}`}>On te dit clairement ce qui est compris et ce qui se construit encore.</p>}
          </Reveal>
          <Reveal effet="suite" className={`mt-12 grid gap-4 sm:grid-cols-2 ${experiences.length % 3 === 0 || experiences.length > 4 ? "lg:grid-cols-3" : ""}`}>
            {experiences.map((e, i) => (
              <div key={i} className="carte flex flex-col p-6 lg:p-8">
                <span className="self-start rounded-full px-4 py-1.5 text-sm font-semibold"
                  style={e.statut === "compris" ? { background: "rgb(22,92,71)", color: "white" } : e.statut === "preparation" ? { background: "rgb(227,201,143)", color: "rgb(60,42,10)" } : { boxShadow: "inset 0 0 0 1.5px rgba(16,16,16,0.4)" }}>
                  {STATUTS_EXPERIENCE[e.statut].label}
                </span>
                <h3 className="titre mt-7 text-2xl leading-tight">{e.nom}</h3>
                {e.texte.trim() && <p className={`mt-3 whitespace-pre-line text-base leading-7 ${DOUX}`}>{e.texte}</p>}
              </div>
            ))}
          </Reveal>
        </>
      );
    },

    video: () => lecteur && (
      <Reveal effet="zoom">
        <div className="relative mx-auto aspect-video max-w-5xl overflow-hidden rounded-[28px] bg-black shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)]">
          <iframe src={lecteur} title={`${p.nom} en vidéo`} className="absolute inset-0 h-full w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
        </div>
      </Reveal>
    ),

    horaires: () => (
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <Reveal effet="gauche">
          <h2 className={TITRE}>{!jours.length ? (dates ? "Les dates arrivent" : "Les horaires arrivent") : dates ? (p.groupes.length > 1 ? "Choisis tes dates" : datesTexte(p.groupes[0].date_debut!, p.groupes[0].date_fin)) : `Le ${jours.map((j) => JOURS[j - 1].toLowerCase()).join(" ou le ")}`}</h2>
          <p className={`mt-6 max-w-md text-lg leading-8 ${DOUX}`}>
            {!cours ? "À l'inscription, tu coches tous les groupes où tu peux venir. Les âges sont indicatifs : la direction confirme ton groupe selon ton niveau et les inscriptions."
              : avecMinimum ? "Le minimum d'inscrits et le jour de la décision sont indiqués. S'il n'est pas atteint, tu es remboursé·e en entier."
              : dates ? "Ta place est réservée dès ton inscription." : "Tu choisis ton groupe à l'inscription, et ta place est réservée."}
          </p>
          {(!cours || annuel) && <Link href="/cours/calendrier" className={`mt-6 inline-block text-lg ${LIEN}`}>Voir le calendrier de l&apos;année</Link>}
        </Reveal>
        {jours.length > 0 && (
          <Reveal effet="suite" className="grid content-start gap-4 sm:grid-cols-2">
            {p.groupes.map((g) => (
              <div key={g.id} className="billet">
                <span className="flex items-center justify-center rounded-l-[1.1rem] px-2 py-7 text-base font-semibold" style={{ background: "rgb(22,92,71)", color: "white" }}><span className="text-center leading-6">{dates && g.date_debut ? datesTexte(g.date_debut, g.date_fin, true) : JOURS[g.jour - 1]}</span></span>
                <span className="flex flex-col justify-center border-l-2 border-dashed border-black/20 py-5 pl-6 pr-4">
                  <span className="titre whitespace-nowrap text-xl leading-tight">{horaireGroupe(g)}</span>
                  <span className="mt-1 text-base text-black/75">{g.nom?.trim() || agesTexte(g.age_min ?? (cours ? p.age_min : null), g.age_max ?? (cours ? p.age_max : null))}</span>
                  {!dates && g.date_debut && <span className="mt-1 text-base text-black/75">{datesTexte(g.date_debut, g.date_fin)}{g.seances ? `, ${g.seances} séances` : ""}</span>}
                  {g.minimum && g.decision_le && <span className="mt-2 text-sm leading-5 text-black/70">Ouvre à partir de {g.minimum} inscrits, décision le {dateFr(g.decision_le)}</span>}
                </span>
              </div>
            ))}
          </Reveal>
        )}
      </div>
    ),

    prix: () => (
      <div className="grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-20">
        <Reveal effet="gauche">
          <h2 className={TITRE}>{!cours ? `Une année en ${p.nom}` : annuel ? "Le prix de l'année" : p.type === "module" ? "Le prix du module" : p.type === "stage" ? "Le prix du stage" : "Le prix du workshop"}</h2>
          <p className="titre mt-8 text-6xl leading-none text-[var(--accent)] sm:text-8xl">{euros(p.prix)}</p>
          {c.prixNote.trim() && <p className="mt-4 text-lg">{c.prixNote}</p>}
          {p.options.map((o, i) => (
            <p key={o.cle} className={`carte mt-8 max-w-lg p-6 text-base leading-7 ${DOUX}`}>
              <strong className="block text-lg font-semibold text-[var(--texte)]">En option, {o.libelle} : +{euros(o.prix)}</strong> {i === 0 && c.optionTexte}
            </p>
          ))}
          {annuel && (
            <p className={`mt-8 max-w-lg text-lg leading-8 ${DOUX}`}>
              En 4 fois sans supplément, soit 4 × {euros(Math.round(p.prix * 25) / 100)}, ou en une fois avec {reglages.enUneFois} % de réduction : {euros(Math.round(p.prix * (100 - reglages.enUneFois)) / 100)}.
            </p>
          )}
          {!cours && <><p className={`mt-8 max-w-lg text-lg leading-8 ${DOUX}`}>
            Avec ton parcours, tu as aussi −30 % sur la location des salles et du studio, et −15 % sur les cours individuels. Les autres membres de ton ménage ont −{reglages.menage} % sur leur inscription.
          </p>
          <p className={`mt-6 max-w-lg text-lg leading-8 ${DOUX}`}>
            Le prix ne doit pas arrêter un talent. <Link href={bourse.href} className={LIEN}>{bourse.label}</Link>
          </p></>}
        </Reveal>
        <Reveal effet="droite">
          <div className="rounded-[28px] bg-white p-7 text-black shadow-[0_40px_70px_-24px_rgba(0,0,0,0.6)] sm:p-10">
            {p.etat === "ouvert" ? (
              <>
                <h3 className="titre text-3xl leading-tight">Comment s&apos;inscrire</h3>
                <ol className="mt-8 space-y-6">
                  {(cours ? [
                    dates ? ["Choisis tes dates", "Celles qui te conviennent dans la liste."] : ["Choisis ton groupe", "Celui qui correspond à ton âge et à ton agenda."],
                    ["Dis-nous qui vient", "Deux minutes, sans dossier à remplir."],
                    ["Paie en ligne", annuel ? `Tout de suite avec ${reglages.enUneFois} % de réduction, ou le premier quart.` : "En une fois, et ta place est réservée."],
                  ] : [
                    ["Envoie ta demande", "Deux minutes : qui tu es, et les groupes possibles."],
                    ["Complète ton dossier", "Il t'attend dans ton espace, tu le remplis à ton rythme."],
                    ["Reçois notre réponse", "Dans la semaine qui suit ton dossier complet."],
                    ["Réserve ta place", `Un acompte de ${reglages.acompte} %. Le reste se paie en 4 fois, ou en une fois avec ${reglages.enUneFois} % de réduction.`],
                  ]).map(([titre, texte], i) => (
                    <li key={titre} className="grid grid-cols-[2.5rem_1fr] text-base leading-7 text-black/75">
                      <span aria-hidden className="titre text-3xl leading-none" style={{ color: "rgb(22,92,71)" }}>{i + 1}</span>
                      <span><strong className="block text-lg font-semibold leading-6 text-black">{titre}</strong>{texte}</span>
                    </li>
                  ))}
                </ol>
                {!cours && <>{bouton("mt-9 w-full")}
                <p className="mt-3 text-center text-sm text-black/70">Rien à payer pour envoyer ta demande.</p></>}
                {cours && direction && <p className="mt-8 rounded-[16px] px-5 py-4 text-base leading-7" style={{ background: "rgb(244,234,212)" }}>Le bouton d&apos;inscription et de paiement arrivera ici.</p>}
              </>
            ) : (
              <>
                <h3 className="titre text-3xl leading-tight">
                  {p.ouvertureLe ? `Les inscriptions ouvrent le ${dateFr(p.ouvertureLe)}` : p.etat === "bientot" ? "Les inscriptions ouvrent bientôt" : "Les inscriptions sont fermées"}
                </h3>
                <p className="mb-7 mt-4 text-lg leading-8 text-black/75">Laisse-nous ton adresse : tu seras parmi les premiers prévenus{p.etat === "ferme" ? " à la prochaine ouverture" : ""}.</p>
                <PrevenezMoi parcours={p.nom} />
              </>
            )}
          </div>
        </Reveal>
      </div>
    ),

    questions: () => {
      const propres: QuestionParcours[] = c.questions.filter((q) => q.question.trim() && q.reponse.trim());
      return (
        <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-20">
          <Reveal effet="gauche">
            <h2 className={TITRE}>Tu te demandes sûrement</h2>
            <p className={`mt-6 text-lg leading-8 ${DOUX}`}>
              Autre chose ? Regarde <Link href="/faq" className={LIEN}>toute la FAQ</Link> ou <Link href="/contact" className={LIEN}>écris-nous</Link>.
            </p>
          </Reveal>
          <Reveal effet="suite" className="grid content-start gap-3">
            {[...propres, ...(cours ? questionsCours(reglages, { annuel, minimum: avecMinimum }) : questionsCommunes(reglages))].map((q, i) => (
              <details key={i} className="carte group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-lg font-semibold leading-7 [&::-webkit-details-marker]:hidden">
                  {q.question.replace(/ ([?!:;»])/g, "\u00a0$1")}
                  <span aria-hidden className="text-3xl font-normal leading-none text-[var(--accent)] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className={`max-w-2xl whitespace-pre-line px-6 pb-6 text-base leading-7 ${DOUX}`}>
                  {q.reponse} {q.lien && <Link href={q.lien.href} className={LIEN}>{q.lien.label}</Link>}
                </p>
              </details>
            ))}
          </Reveal>
        </div>
      );
    },
  };

  // Si deux blocs voisins ont le même éclairage (blocs cachés ou déplacés), le second en change
  const sections: { type: TypeBloc; contenu: React.ReactNode; ton: Ton }[] = [];
  for (const b of c.blocs) {
    const contenu = b.visible ? bloc[b.type]() : null;
    if (!contenu) continue;
    const precedent = sections.at(-1)?.ton;
    const ton = TONS[b.type] !== precedent ? TONS[b.type] : precedent === "clair" ? "sauge" : precedent === "nuit" ? "vert" : "clair";
    sections.push({ type: b.type, contenu, ton });
  }

  return (
    <main className="min-h-screen text-foreground">
      <section className="relative -mt-24 flex min-h-[86svh] flex-col justify-end overflow-hidden pt-32" style={ambiance("nuit")}>
        <Image src={c.photo} alt="" fill priority unoptimized className="zoom-lent object-cover" style={{ objectPosition: c.cadrage }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(8,16,13,0.45) 0%, rgba(8,16,13,0.08) 35%, var(--fond) 100%)" }} />
        <div className="relative site-shell-wide px-6 pb-24 text-white md:px-10 lg:px-14 lg:pb-28">
          {!cours && <Link href="/cours/parcours" className="text-base font-medium underline underline-offset-4">Tous les parcours</Link>}
          <h1 className="mt-5 max-w-6xl leading-[0.95] text-balance" style={{ fontSize: "clamp(2.7rem, 8.4vw, 7.5rem)" }}>{p.nom}</h1>
          {c.sousTitre.trim() && <p className="titre mt-3 text-2xl text-[var(--accent)] sm:text-4xl">{c.sousTitre.trim()}</p>}
          <div className="mt-6 flex flex-col items-start gap-7 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-xl leading-8">{c.accroche}</p>
            {bouton()}
          </div>
        </div>
      </section>

      {sections.map((s) => (
        <Panneau key={s.type} ton={s.ton} id={s.type === "prix" ? "inscription" : undefined}>{s.contenu}</Panneau>
      ))}

      {direction && (
        <p className="sticky bottom-0 z-40 px-6 py-3 text-center text-sm font-semibold text-black" style={{ background: "rgb(227,201,143)" }}>
          Aperçu du brouillon : seule la direction voit cette version.{" "}
          <Link href={`/plateforme/direction/parcours/${p.slug}`} className="underline underline-offset-4">Revenir à l&apos;écriture</Link>
        </p>
      )}
    </main>
  );
}