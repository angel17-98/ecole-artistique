// app/faq/page.tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import Reveal from "../components/Reveal";

// ─── DATA ────────────────────────────────────────────────────────────────────

const categories = [
  {
    id: "admissions",
    label: "Admissions",
    icon: "◈",
    questions: [
      {
        q: "Faut-il un niveau minimum pour s'inscrire ?",
        a: "Non pour le Full Artist et la Comédie musicale. On ne cherche pas des élèves qui savent déjà tout faire, on cherche des personnes qui ont envie de créer et de s'investir. Le Stage Dancer, notre troupe de danse, demande par contre déjà un bon niveau de danse.",
      },
      {
        q: "Comment se passe l'inscription ?",
        a: "En deux temps. D'abord une demande de deux minutes : qui tu es, le parcours et les groupes où tu peux venir. Ensuite, tu complètes ton dossier à ton rythme depuis ton espace : ta motivation, ton niveau et une courte vidéo d'une à deux minutes. Pas d'audition, pas de jury. On te répond dans la semaine qui suit ton dossier complet.",
      },
      {
        q: "À partir de quel âge peut-on rejoindre un parcours ?",
        a: "À partir de 12 ans, et il n'y a pas d'âge maximum : les adultes ont leurs propres groupes. En Stage Dancer, on accepte aussi plus jeune selon le niveau. Pour les enfants, il y a l'éveil musical de 4 à 8 ans.",
      },
      {
        q: "Les groupes d'âge sont-ils stricts ?",
        a: "Non, ils sont indicatifs. La direction place chacun selon son âge, son niveau et son aisance dans le groupe. Tu peux aussi demander un groupe plus jeune ou plus âgé.",
      },
      {
        q: "Combien d'élèves y a-t-il par groupe ?",
        a: "15 élèves maximum dans les parcours et en éveil musical, 20 en Stage Dancer. C'est ce qui permet de suivre chacun personnellement.",
      },
      {
        q: "Peut-on intégrer l'école en cours d'année ?",
        a: "En principe non : les parcours commencent en septembre et construisent un projet jusqu'au spectacle. Si une place se libère, on peut l'étudier au cas par cas. Écris-nous.",
      },
    ],
  },
  {
    id: "parcours",
    label: "Les parcours",
    icon: "◉",
    questions: [
      {
        q: "Quelle est la différence entre les parcours ?",
        a: "Les trois sont des parcours de création. En Full Artist, tu crées ta musique et ton univers d'artiste. En Comédie musicale, tu inventes une histoire avec ton groupe, tu l'écris et tu la joues en chantant et en dansant. En Stage Dancer, tu crées les chorégraphies des projets des Full Artist et tu danses avec eux sur scène.",
      },
      {
        q: "Qu'est-ce qui se passe en fin d'année ?",
        a: "Deux vrais spectacles, devant un vrai public : la comédie musicale écrite et jouée par les élèves de la Comédie musicale, et un concert monté par les Full Artist avec la troupe Stage Dancer.",
      },
      {
        q: "Le studio d'enregistrement est-il compris ?",
        a: "Oui en Full Artist, avec deux interventions d'artistes invités par an. En Comédie musicale, tu peux les ajouter avec une option. Il n'est pas compris en Stage Dancer.",
      },
      {
        q: "Peut-on suivre plusieurs parcours en même temps ?",
        a: "Oui, si leurs horaires ne se chevauchent pas. Fais une demande par parcours, et on vérifie avec toi que les groupes sont compatibles.",
      },
      {
        q: "Peut-on continuer plusieurs années ?",
        a: "Oui. Un parcours peut se poursuivre sur un à quatre ans : le niveau et les projets évoluent avec toi.",
      },
    ],
  },
  {
    id: "pratique",
    label: "Organisation",
    icon: "◆",
    questions: [
      {
        q: "Quand commencent les cours ?",
        a: "Les premiers cours ont lieu la semaine du 6 septembre 2027. Les inscriptions ouvrent le 1er avril 2027.",
      },
      {
        q: "Combien d'heures de cours par semaine ?",
        a: "Deux heures par semaine en Full Artist et en Comédie musicale, plus deux heures de travail collectif toutes les deux semaines. En Stage Dancer, c'est 1h30 par semaine.",
      },
      {
        q: "Quels sont les horaires ?",
        a: "Les parcours ont lieu en soirée, entre 17h et 21h selon l'âge. Le jour dépend du parcours. Tous les groupes sont affichés sur la page des parcours, et les congés dans le calendrier de l'année.",
      },
      {
        q: "Que se passe-t-il si je rate un cours ?",
        a: "Ça arrive. Préviens-nous, et rattrape ce qui a été travaillé avec l'aide de tes profs. Des absences répétées sans raison peuvent compromettre ta place dans le spectacle, parce que tout le groupe compte sur toi.",
      },
      {
        q: "Crea'Star est-elle une école reconnue ?",
        a: "Crea'Star est une école artistique privée. Elle ne délivre pas de diplôme homologué par la Fédération Wallonie-Bruxelles.",
      },
    ],
  },
  {
    id: "tarifs",
    label: "Tarifs",
    icon: "◇",
    questions: [
      {
        q: "Combien coûtent les parcours ?",
        a: "Le prix de l'année est affiché sur la page de chaque parcours, avec ce qu'il comprend et les options.",
      },
      {
        q: "Comment se passe le paiement ?",
        a: "Envoyer ta demande ne coûte rien. Si elle est acceptée, un acompte réserve ta place. Une fois ton groupe confirmé, tu règles le reste en 4 fois, ou en une fois avec une réduction.",
      },
      {
        q: "Et si j'arrête en cours d'année ?",
        a: "L'inscription vaut pour toute l'année, parce que chaque élève a sa place dans le projet. Tu peux arrêter à la fin de la 1re ou de la 2e période en nous prévenant par écrit. Après, l'année est due.",
      },
      {
        q: "Y a-t-il une réduction pour une famille ?",
        a: "Oui, si une autre personne de ton ménage est inscrite. Tu la demandes en complétant ton dossier, avec une composition de ménage.",
      },
      {
        q: "Je n'ai pas les moyens. Est-ce que je peux quand même m'inscrire ?",
        a: "Parles-en avec nous. La Bourse Crea'Star soutient les élèves motivés pour qui le prix serait un frein.",
      },
      {
        q: "Qu'est-ce que le statut Premium ?",
        a: "Dès qu'une personne de ton foyer est inscrite dans un parcours, tout le foyer a des réductions : 30 % sur la location des salles et du studio, 15 % sur les cours individuels, et aussi sur les cours, ateliers et stages.",
      },
    ],
  },
  {
    id: "école",
    label: "L'école",
    icon: "◎",
    questions: [
      {
        q: "Où est située l'école ?",
        a: "Grand'Route 550, 1428 Braine-l'Alleud, dans le Brabant wallon.",
      },
      {
        q: "Peut-on louer une salle ou le studio sans être élève ?",
        a: "Oui : la salle de danse, la scène, les salles individuelles et le studio d'enregistrement se louent aux artistes, groupes et compagnies. Écris-nous avec ton projet et tes dates.",
      },
      {
        q: "Y a-t-il un parking ?",
        a: "On détaillera l'accès en voiture et en transports ici avant la rentrée. D'ici là, écris-nous si tu as une question précise.",
      },
    ],
  },
];

// ─── COMPOSANT ACCORDÉON ─────────────────────────────────────────────────────

function AccordionItem({ q, a, isOpen, onToggle }: {
  q: string;
  a: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-black/6 last:border-0">
      <button
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-6 py-5 text-left transition hover:text-primary"
        aria-expanded={isOpen}
      >
        <span className="text-sm font-semibold leading-snug sm:text-base">{q}</span>
        <span
          className={`mt-0.5 shrink-0 text-lg font-light text-black/30 transition-transform duration-300 ${isOpen ? "rotate-45 text-primary" : ""}`}
        >
          +
        </span>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"}`}
      >
        <p className="pb-6 text-sm leading-7 text-black/60 sm:text-base sm:leading-8">
          {a}
        </p>
      </div>
    </div>
  );
}

// ─── PAGE ────────────────────────────────────────────────────────────────────

export default function FAQPage() {
  const [activeCategory, setActiveCategory] = useState("admissions");
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const currentCategory = categories.find((c) => c.id === activeCategory)!;

  const filteredQuestions = search.trim().length > 1
    ? categories.flatMap((c) =>
        c.questions
          .filter(
            (q) =>
              q.q.toLowerCase().includes(search.toLowerCase()) ||
              q.a.toLowerCase().includes(search.toLowerCase())
          )
          .map((q) => ({ ...q, categoryLabel: c.label }))
      )
    : currentCategory.questions.map((q) => ({ ...q, categoryLabel: currentCategory.label }));

  const isSearching = search.trim().length > 1;

  return (
    <main className="min-h-screen text-foreground">

      {/* ══ HERO — typographique ════════════════════════════════════════════ */}
      <section className="relative bg-background pt-15 pb-14 md:pt-15 md:pb-16">
        <div className="site-shell-wide px-6 md:px-10 lg:px-14">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.28em] text-primary/78">
              À propos · FAQ
            </p>
            <div className="my-5 h-px w-12 bg-[rgb(185,151,83)]" />
            <h1 className="max-w-8xl text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Les questions qu'on nous pose le plus
            </h1>
            <p className="mt-5 max-w-8xl text-sm leading-7 text-black/56 sm:text-base sm:leading-8">
              Candidature, parcours, tarifs, organisation de l'école — tout ce que tu veux
              savoir avant de te lancer. Si ta question n'est pas là, écris-nous.
            </p>
          </Reveal>

          {/* Barre de recherche */}
          <Reveal delay={1}>
            <div className="relative mt-8 max-w-lg">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 text-sm select-none">
                ⌕
              </span>
              <input
                type="search"
                placeholder="Chercher une question…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setOpenQuestion(null);
                }}
                className="w-full rounded-full border border-black/10 bg-white py-3 pl-10 pr-5 text-sm text-black placeholder:text-black/34 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/10 transition"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ CONTENU ════════════════════════════════════════════════════════ */}
      <section className="relative bg-background pb-20 md:pb-24">
        <div className="site-shell-wide px-6 md:px-10 lg:px-14">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 lg:items-start">

            {/* ── Navigation catégories — sidebar desktop, tabs mobile ── */}
            {!isSearching && (
              <Reveal>
                {/* Mobile : tabs horizontaux */}
                <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setActiveCategory(c.id); setOpenQuestion(null); }}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                        activeCategory === c.id
                          ? "bg-[rgb(22,92,71)] text-white"
                          : "border border-black/10 text-black/60 hover:border-primary/30 hover:text-primary"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                {/* Desktop : liste verticale sticky */}
                <nav className="sticky top-28 hidden lg:block">
                  <p className="mb-4 text-[10px] uppercase tracking-[0.22em] text-black/36">
                    Catégories
                  </p>
                  <ul className="space-y-1">
                    {categories.map((c) => (
                      <li key={c.id}>
                        <button
                          onClick={() => { setActiveCategory(c.id); setOpenQuestion(null); }}
                          className={`flex w-full items-center gap-3 rounded-[14px] px-4 py-2.5 text-sm font-medium text-left transition ${
                            activeCategory === c.id
                              ? "bg-[rgb(22,92,71)] text-white"
                              : "text-black/60 hover:bg-[rgb(239,244,239)] hover:text-primary"
                          }`}
                        >
                          <span className={`text-xs ${activeCategory === c.id ? "text-white/60" : "text-black/28"}`}>
                            {c.icon}
                          </span>
                          {c.label}
                          <span className={`ml-auto text-xs ${activeCategory === c.id ? "text-white/50" : "text-black/24"}`}>
                            {c.questions.length}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>

                </nav>
              </Reveal>
            )}

            {/* ── Questions ── */}
            <div className={isSearching ? "lg:col-span-2" : ""}>
              {isSearching ? (
                <Reveal>
                  <p className="mb-6 text-sm text-black/44">
                    {filteredQuestions.length} résultat{filteredQuestions.length !== 1 ? "s" : ""} pour «&nbsp;{search}&nbsp;»
                  </p>
                  {filteredQuestions.length === 0 ? (
                    <div className="rounded-[20px] border border-black/6 bg-white p-8 text-center">
                      <p className="text-base font-medium text-black/60">Aucune question trouvée.</p>
                      <p className="mt-2 text-sm text-black/40">
                        Essaie d'autres mots-clés ou{" "}
                        <Link href="/contact" className="text-primary underline underline-offset-2">
                          contacte-nous directement
                        </Link>.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-[20px] border border-black/6 bg-white px-6 py-2 shadow-[0_6px_24px_rgba(16,16,16,0.04)]">
                      {filteredQuestions.map((item, i) => (
                        <div key={i}>
                          {i > 0 && <div className="text-[10px] uppercase tracking-[0.18em] text-black/28 py-2">{item.categoryLabel}</div>}
                          <AccordionItem
                            q={item.q}
                            a={item.a}
                            isOpen={openQuestion === `search-${i}`}
                            onToggle={() => setOpenQuestion(openQuestion === `search-${i}` ? null : `search-${i}`)}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </Reveal>
              ) : (
                <Reveal>
                  <div className="mb-6 flex items-baseline gap-3">
                    <h2 className="text-xl font-semibold sm:text-2xl">
                      {currentCategory.label}
                    </h2>
                    <span className="text-sm text-black/34">
                      {currentCategory.questions.length} questions
                    </span>
                  </div>
                  <div className="rounded-[20px] border border-black/6 bg-white px-6 py-2 shadow-[0_6px_24px_rgba(16,16,16,0.04)]">
                    {currentCategory.questions.map((item, i) => (
                      <AccordionItem
                        key={i}
                        q={item.q}
                        a={item.a}
                        isOpen={openQuestion === `${activeCategory}-${i}`}
                        onToggle={() =>
                          setOpenQuestion(
                            openQuestion === `${activeCategory}-${i}` ? null : `${activeCategory}-${i}`
                          )
                        }
                      />
                    ))}
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ══ CTA CONTACT — vert émeraude ════════════════════════════════════ */}
      <section className="relative text-white overflow-hidden" style={{ background: "rgb(22,92,71)" }}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(185,151,83,0.14),transparent_52%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(15,75,57,0.65),transparent_55%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.14),transparent)]" />

        <div className="relative site-shell-wide px-6 py-10 md:px-10 lg:px-50 lg:py-10">
          <div className="grid gap-0 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-white/55">
                Une autre question ?
              </p>
              <h2 className="mt-4 max-w-5xl text-2xl font-semibold leading-tight tracking-tight text-balance sm:text-3xl">
                On répond à tout.
              </h2>
              <p className="mt-3 max-w-5xl text-sm leading-7 text-white/65">
                Candidature, tarifs, organisation, visite de l'école — si tu veux en savoir plus avant de te décider, c'est le bon endroit.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold !text-[rgb(22,92,71)] transition hover:bg-white/90"
              >
                Nous écrire →
              </Link>
              <Link
                href="/candidature"
                className="inline-flex items-center justify-center rounded-full border border-white/30 px-7 py-3.5 text-sm font-medium text-white/90 transition hover:border-white/50 hover:text-white"
              >
                Déposer une candidature
              </Link>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}