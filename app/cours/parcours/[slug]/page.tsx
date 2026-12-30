// app/cours/parcours/[slug]/page.tsx
// La page d'un parcours (30/12/2026). Les blocs, leur ordre et leurs textes
// viennent de Direction → Parcours & groupes → Page publique.
// ?apercu=1 montre le brouillon, à la direction seulement.

import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import PrevenezMoi from "@/app/components/PrevenezMoi";
import { agesTexte, euros, horaireGroupe, JOURS } from "@/lib/catalogue";
import { estDirection } from "@/lib/direction";
import { anneeEcrite, lecteurVideo, STATUTS_EXPERIENCE, versionPublique, type StatutExperience, type TypeBloc } from "@/lib/page-parcours";
import { lireParametres } from "@/lib/parametres";
import { brouillonParcours, parcoursPublics } from "@/lib/parcours-public";
import { lienBourse, questionsCommunes, type QuestionParcours } from "@/lib/questions-parcours";
import ProgrammeAnnees from "./ProgrammeAnnees";

export const dynamic = "force-dynamic";

const NUIT = "rgb(11,29,22)";
const FONDS = ["bg-background", "bg-[rgb(239,244,239)]"];
const COQUE = "site-shell-wide px-6 py-16 md:px-10 lg:px-14 lg:py-24";
const TITRE = "text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl";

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

  const libelleBouton = p.etat === "ouvert" ? "Déposer ma candidature"
    : p.ouvertureLe ? `Inscriptions le ${dateFr(p.ouvertureLe)}`
    : p.etat === "bientot" ? "Inscriptions bientôt" : "Inscriptions fermées";
  const prixVisible = c.blocs.some((b) => b.type === "prix" && b.visible);
  const lienBouton = p.etat === "ouvert" ? `/candidature?parcours=${p.slug}` : prixVisible ? "#inscription" : null;
  const bouton = (className = "") => lienBouton && (
    <Link href={lienBouton} className={`inline-flex items-center justify-center rounded-full bg-[rgb(185,151,83)] px-8 py-4 text-base font-semibold text-black transition hover:brightness-110 ${className}`}>{libelleBouton}</Link>
  );

  /** Un bloc sans contenu renvoie null : il n'y a jamais de section vide sur le site */
  const bloc: Record<TypeBloc, () => React.ReactNode> = {
    presentation: () => {
      const chiffres = c.chiffres.filter((x) => x.valeur.trim() && x.label.trim());
      if (!c.presentation.trim() && !chiffres.length) return null;
      return (
        <div className={`${COQUE} grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20`}>
          <div>
            <h2 className={TITRE}>{c.titrePresentation.trim() || p.nom}</h2>
            <p className="mt-6 max-w-xl whitespace-pre-line text-lg leading-8 text-black/75">{c.presentation}</p>
            <p className="mt-5 text-base leading-7 text-black/65">{agesTexte(p.age_min, p.age_max)}{p.age_sur_niveau ? ", ou plus jeune selon le niveau" : ""}.</p>
          </div>
          {chiffres.length > 0 && (
            <dl className="self-center border-t border-black/12">
              {chiffres.map((x, i) => (
                <div key={i} className="grid grid-cols-[96px_1fr] items-baseline gap-4 border-b border-black/12 py-4">
                  <dt className="order-2 text-base leading-6 text-black/75">{x.label}</dt>
                  <dd className="order-1 text-3xl font-semibold tracking-tight">{x.valeur}</dd>
                </div>
              ))}
            </dl>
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
        <div className={COQUE}>
          <h2 className={TITRE}>{n > 1 ? `Un programme sur ${n} ans` : "Le programme de l'année"}</h2>
          {c.programmeIntro.trim() && <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-7 text-black/70">{c.programmeIntro}</p>}
          <ProgrammeAnnees annees={ecrites} couleur={p.couleur} />
          {ecrites.length < n && <p className="mt-8 text-base leading-7 text-black/65">Le programme des autres années sera publié avant leur rentrée.</p>}
        </div>
      );
    },

    etapes: () => {
      const etapes = c.etapes.filter((e) => e.titre.trim());
      if (!etapes.length) return null;
      return (
        <div className={COQUE}>
          <h2 className={TITRE}>{c.etapesTitre.trim() || "Comment ça se passe"}</h2>
          {c.etapesIntro.trim() && <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-7 text-black/70">{c.etapesIntro}</p>}
          <ol className={`mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 ${etapes.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
            {etapes.map((e, i) => (
              <li key={i} className="border-t-4 pt-5" style={{ borderColor: p.couleur }}>
                <h3 className="text-xl font-semibold">{i + 1}. {e.titre}</h3>
                <p className="mt-2 whitespace-pre-line text-base leading-7 text-black/75">{e.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      );
    },

    experiences: () => {
      const groupes = (Object.keys(STATUTS_EXPERIENCE) as StatutExperience[])
        .map((statut) => ({ statut, liste: c.experiences.filter((e) => e.statut === statut && e.nom.trim()) }))
        .filter((g) => g.liste.length);
      if (!groupes.length) return null;
      return (
        <div className={COQUE}>
          <h2 className={TITRE}>Ce que tu peux vivre en plus</h2>
          {groupes.some((g) => g.statut !== "compris") && <p className="mt-5 max-w-2xl text-base leading-7 text-black/70">On te dit clairement ce qui est compris et ce qui se construit encore.</p>}
          <div className={`mt-10 grid gap-x-12 gap-y-10 ${groupes.length === 3 ? "lg:grid-cols-3" : groupes.length === 2 ? "md:grid-cols-2" : ""}`}>
            {groupes.map((g) => (
              <section key={g.statut} className="border-t-4 pt-5" style={{ borderColor: STATUTS_EXPERIENCE[g.statut].couleur }}>
                <h3 className="text-xl font-semibold">{STATUTS_EXPERIENCE[g.statut].label}</h3>
                <ul className={`mt-5 grid gap-5 ${groupes.length === 1 ? "md:grid-cols-2" : ""}`}>
                  {g.liste.map((e, i) => (
                    <li key={i}><strong className="block text-base font-semibold">{e.nom}</strong><span className="whitespace-pre-line text-base leading-7 text-black/75">{e.texte}</span></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      );
    },

    video: () => lecteur && (
      <div className={COQUE}>
        <div className="relative mx-auto aspect-video max-w-4xl overflow-hidden rounded-[24px] bg-black">
          <iframe src={lecteur} title={`${p.nom} en vidéo`} className="absolute inset-0 h-full w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
        </div>
      </div>
    ),

    horaires: () => (
      <div className={`${COQUE} grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-20`}>
        <div>
          <h2 className={TITRE}>{jours.length ? `${p.nom}, le ${jours.map((j) => JOURS[j - 1].toLowerCase()).join(" ou le ")}` : "Les horaires arrivent"}</h2>
          <p className="mt-5 max-w-md text-base leading-7 text-black/70">
            À l&apos;inscription, tu coches tous les groupes où tu peux venir. Les âges sont indicatifs : la direction confirme ton groupe selon ton niveau et les inscriptions.
          </p>
          <Link href="/cours/calendrier" className="mt-5 inline-block text-base font-semibold text-primary underline underline-offset-4">Voir le calendrier de l&apos;année</Link>
        </div>
        {jours.length > 0 && (
          <div className="grid gap-8 sm:grid-cols-2">
            {jours.map((j) => (
              <div key={j}>
                <h3 className="border-b-[3px] pb-2 text-lg font-semibold" style={{ borderColor: p.couleur }}>{JOURS[j - 1]}</h3>
                <ul>
                  {p.groupes.filter((g) => g.jour === j).map((g) => (
                    <li key={g.id} className="flex items-baseline justify-between gap-4 border-b border-black/10 py-3 text-base">
                      <span className="text-black/75">{g.nom?.trim() || agesTexte(g.age_min, g.age_max)}</span>
                      <span className="whitespace-nowrap font-semibold">{horaireGroupe(g)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    ),

    prix: () => (
      <div className={`${COQUE} grid gap-12 lg:grid-cols-2 lg:gap-20`}>
        <div>
          <h2 className={TITRE}>Une année en {p.nom}</h2>
          <p className="mt-5 text-6xl font-semibold tracking-tight">{euros(p.prix)}</p>
          {c.prixNote.trim() && <p className="mt-2 text-base text-black/70">{c.prixNote}</p>}
          {p.options.map((o, i) => (
            <p key={o.cle} className="mt-5 max-w-lg text-base leading-7 text-black/75">
              <strong className="font-semibold text-black">En option, {o.libelle} : +{euros(o.prix)}.</strong> {i === 0 && c.optionTexte}
            </p>
          ))}
          <p className="mt-6 max-w-lg text-base leading-7 text-black/75">
            Avec ton parcours, tu as aussi −30 % sur la location des salles et du studio, et −15 % sur les cours individuels. Les autres membres de ton ménage ont −{reglages.menage} % sur leur inscription.
          </p>
          <p className="mt-6 max-w-lg text-base leading-7 text-black/75">
            Le prix ne doit pas arrêter un talent. <Link href={bourse.href} className="font-semibold text-primary underline underline-offset-4">{bourse.label}</Link>
          </p>
        </div>
        <div className="rounded-[24px] p-7 text-white sm:p-10" style={{ background: "rgb(15,61,48)" }}>
          {p.etat === "ouvert" ? (
            <>
              <h3 className="text-2xl font-semibold tracking-tight">Comment s&apos;inscrire</h3>
              <ol className="mt-6 space-y-5">
                {[
                  ["Envoie ta demande", "Deux minutes : qui tu es, et les groupes possibles."],
                  ["Complète ton dossier", "Il t'attend dans ton espace, tu le remplis à ton rythme."],
                  ["Reçois notre réponse", "Dans la semaine qui suit ton dossier complet."],
                  ["Réserve ta place", `Un acompte de ${reglages.acompte} %. Le reste se paie en 4 fois, ou en une fois avec ${reglages.enUneFois} % de réduction.`],
                ].map(([titre, texte], i) => (
                  <li key={titre} className="text-base leading-7 text-white/85"><strong className="block font-semibold text-white">{i + 1}. {titre}</strong>{texte}</li>
                ))}
              </ol>
              {bouton("mt-8 w-full")}
              <p className="mt-3 text-center text-sm text-white/80">Rien à payer pour envoyer ta demande.</p>
            </>
          ) : (
            <>
              <h3 className="text-2xl font-semibold tracking-tight">
                {p.ouvertureLe ? `Les inscriptions ouvrent le ${dateFr(p.ouvertureLe)}` : p.etat === "bientot" ? "Les inscriptions ouvrent bientôt" : "Les inscriptions sont fermées"}
              </h3>
              <p className="mb-6 mt-3 text-base leading-7 text-white/85">Laisse-nous ton adresse : tu seras parmi les premiers prévenus{p.etat === "ferme" ? " à la prochaine ouverture" : ""}.</p>
              <div className="rounded-[18px] bg-white p-5 text-black"><PrevenezMoi parcours={p.nom} /></div>
            </>
          )}
        </div>
      </div>
    ),

    questions: () => {
      const propres: QuestionParcours[] = c.questions.filter((q) => q.question.trim() && q.reponse.trim());
      return (
        <div className={`${COQUE} grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-20`}>
          <div>
            <h2 className={TITRE}>Tu te demandes sûrement</h2>
            <p className="mt-5 text-base leading-7 text-black/70">
              Autre chose ? Regarde <Link href="/faq" className="font-semibold text-primary underline underline-offset-4">toute la FAQ</Link> ou <Link href="/contact" className="font-semibold text-primary underline underline-offset-4">écris-nous</Link>.
            </p>
          </div>
          <div className="border-t border-black/12">
            {[...propres, ...questionsCommunes(reglages)].map((q, i) => (
              <details key={i} className="group border-b border-black/12">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q.question}
                  <span aria-hidden className="text-2xl font-normal text-primary transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-2xl whitespace-pre-line pb-6 text-base leading-7 text-black/75">
                  {q.reponse} {q.lien && <Link href={q.lien.href} className="font-semibold text-primary underline underline-offset-4">{q.lien.label}</Link>}
                </p>
              </details>
            ))}
          </div>
        </div>
      );
    },
  };

  const sections = c.blocs.filter((b) => b.visible).map((b) => ({ type: b.type, contenu: bloc[b.type]() })).filter((s) => s.contenu);

  return (
    <main className="min-h-screen text-foreground">
      <section className="relative -mt-24 flex min-h-[70svh] flex-col justify-end overflow-hidden pt-32" style={{ background: NUIT }}>
        <Image src={c.photo} alt="" fill priority unoptimized className="object-cover" style={{ objectPosition: c.cadrage }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(8,16,13,0.4) 0%, rgba(8,16,13,0.2) 35%, rgba(8,16,13,0.9) 100%)" }} />
        <div className="relative site-shell-wide px-6 pb-12 md:px-10 lg:px-14 lg:pb-16">
          <Link href="/cours/parcours" className="text-base font-medium text-white/90 underline underline-offset-4">Tous les parcours</Link>
          <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-none tracking-tight text-white text-balance sm:text-6xl lg:text-7xl">
            {p.nom}{c.sousTitre.trim() && `, ${c.sousTitre.trim()}`}
          </h1>
          <div className="mt-5 flex flex-col items-start gap-6 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-xl leading-8 text-white/90">{c.accroche}</p>
            {bouton()}
          </div>
        </div>
      </section>

      {sections.map((s, i) => (
        <section key={s.type} id={s.type === "prix" ? "inscription" : undefined} className={`scroll-mt-20 ${FONDS[i % 2]}`}>{s.contenu}</section>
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