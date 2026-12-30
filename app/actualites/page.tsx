// app/actualites/page.tsx
import Link from "next/link";
import Reveal from "../components/Reveal";

// ─── DATA ────────────────────────────────────────────────────────────────────

type MilestoneStatus = "done" | "current" | "upcoming";

const milestones: {
  date: string;
  title: string;
  description: string;
  status: MilestoneStatus;
}[] = [
  {
    date: "Décembre 2025",
    title: "Naissance du projet",
    description: "Angélie et Mélissa décident de créer Crea'Star : une école de création musicale et scénique dans le Brabant wallon, avec la scène, le studio et les cours sous un même toit.",
    status: "done",
  },
  {
    date: "Mars 2026",
    title: "Les premiers plans",
    description: "L'architecte dessine les espaces de la première école Crea'Star.",
    status: "done",
  },
  {
    date: "Décembre 2026",
    title: "Le site prend forme",
    description: "Les parcours, le calendrier et l'inscription en ligne sont construits et testés.",
    status: "current",
  },
  {
    date: "Premier trimestre 2027",
    title: "L'équipe pédagogique",
    description: "On rencontre les artistes qui donneront cours, et on prépare le programme avec eux.",
    status: "upcoming",
  },
  {
    date: "1er avril 2027",
    title: "Ouverture des inscriptions",
    description: "Tu choisis ton parcours, tu envoies ta demande et tu complètes ton dossier en ligne.",
    status: "upcoming",
  },
  {
    date: "6 septembre 2027",
    title: "Premiers cours",
    description: "Les premiers groupes démarrent, Grand'Route 550 à Braine-l'Alleud.",
    status: "upcoming",
  },
  {
    date: "Mai 2028",
    title: "Premiers spectacles",
    description: "Une comédie musicale et un concert, créés par les élèves, devant un vrai public.",
    status: "upcoming",
  },
];

// ─── PAGE ────────────────────────────────────────────────────────────────────

const statusConfig: Record<MilestoneStatus, { dot: string; label: string; labelStyle: string }> = {
  done: {
    dot: "bg-[rgb(22,92,71)]",
    label: "Accompli",
    labelStyle: "bg-[rgb(239,244,239)] text-[rgb(22,92,71)]",
  },
  current: {
    dot: "bg-[rgb(185,151,83)]",
    label: "En cours",
    labelStyle: "bg-[rgb(185,151,83)] text-black",
  },
  upcoming: {
    dot: "bg-black/14 border border-black/10",
    label: "À venir",
    labelStyle: "bg-white/12 text-white/80",
  },
};

export default function ActualitesPage() {
  return (
    <main className="min-h-screen text-foreground">

      {/* ══ HERO ════════════════════════════════════════════════════════════ */}
      <section className="relative bg-background pt-15 pb-14 md:pt-15 md:pb-16">
        <div className="site-shell-wide px-6 md:px-10 lg:px-14">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.28em] text-primary/78">
              À propos · Actualités
            </p>
            <div className="my-5 h-px w-12 bg-[rgb(185,151,83)]" />
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Le projet, en direct
            </h1>
            <p className="mt-5 max-w-8xl text-sm leading-7 text-black/56 sm:text-base sm:leading-8">
              Crea'Star ouvre en septembre 2027. Voici où on en est, et les étapes qui nous
              rapprochent du premier cours.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ══ TIMELINE ════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden text-white" style={{ background: "rgb(22,92,71)" }}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(185,151,83,0.14),transparent_52%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(15,75,57,0.65),transparent_55%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.14),transparent)]" />

        <div className="relative site-shell-wide px-6 py-10 md:px-10 lg:px-14 lg:py-15">
          <Reveal>
            <div className="mb-14">
              <p className="text-xs uppercase tracking-[0.28em] text-white/55">
                Avancement
              </p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
                De l'idée à l'ouverture
              </h2>
            </div>
          </Reveal>

          <div className="relative">
            {/* Ligne verticale */}
            <div className="absolute left-[0.6rem] top-2 bottom-2 hidden w-px bg-white/12 sm:block" />

            <div className="space-y-0">
              {milestones.map((m, i) => {
                const cfg = statusConfig[m.status];
                const isLast = i === milestones.length - 1;
                return (
                  <Reveal key={m.date} delay={(i % 3) as 0 | 1 | 2}>
                    <div className={`relative grid gap-4 pb-10 sm:grid-cols-[2rem_1fr] sm:gap-8 ${isLast ? "pb-0" : ""}`}>
                      {/* Point */}
                      <div className="hidden sm:flex sm:flex-col sm:items-center sm:pt-1">
                        <div className={`relative z-10 h-5 w-5 rounded-full ${cfg.dot} ring-4 ring-[rgb(22,92,71)]`} />
                      </div>

                      {/* Contenu */}
                      <div className={`rounded-[20px] border p-6 transition ${
                        m.status === "done"
                          ? "border-white/15 bg-white/8"
                          : m.status === "current"
                          ? "border-[rgba(185,151,83,0.35)] bg-[rgba(185,151,83,0.08)]"
                          : "border-white/8 bg-white/4"
                      }`}>
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          <span className={`rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${cfg.labelStyle}`}>
                            {cfg.label}
                          </span>
                          <span className="text-xs text-white/45">{m.date}</span>
                        </div>
                        <h3 className={`text-base font-semibold leading-snug sm:text-lg ${m.status === "upcoming" ? "text-white/80" : "text-white"}`}>
                          {m.title}
                        </h3>
                        <p className={`mt-2 text-sm leading-7 ${m.status === "upcoming" ? "text-white/65" : "text-white/75"}`}>
                          {m.description}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ══ CTA PRÉINSCRIPTION ══════════════════════════════════════════════ */}
      <section className="relative bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(16,16,16,0.06),transparent)]" />

        <div className="site-shell-wide px-6 py-10 md:px-10 lg:px-14">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px] border border-black/6 bg-[linear-gradient(135deg,rgb(255,253,249)_0%,rgb(237,244,237)_100%)] px-8 py-12 shadow-[0_20px_64px_rgba(16,16,16,0.07)] lg:px-14 lg:py-14">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(185,151,83,0.08),transparent_28%),radial-gradient(circle_at_right_bottom,rgba(22,92,71,0.08),transparent_30%)]" />

              <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-primary/78">
                    Ouverture en septembre 2027
                  </p>
                  <h2 className="mt-4 max-w-8xl text-2xl font-semibold leading-tight tracking-tight text-balance sm:text-3xl">
                    Tu veux être là dès le premier jour ?
                  </h2>
                  <p className="mt-4 max-w-8xl text-sm leading-7 text-black/60 sm:text-base">
                    Regarde les parcours et choisis celui qui te ressemble. Si les inscriptions ne sont pas encore ouvertes, laisse ton adresse : tu seras prévenu·e en premier.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
                  <Link
                    href="/cours/parcours"
                    className="inline-flex items-center justify-center rounded-full bg-[rgb(22,92,71)] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[rgb(15,75,57)]"
                  >
                    Voir les parcours
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center rounded-full border border-black/12 px-7 py-3.5 text-sm font-medium text-black/70 transition hover:border-black/24 hover:text-black"
                  >
                    Poser une question
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

    </main>
  );
}