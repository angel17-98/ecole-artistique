// "use client";
// // app/plateforme/direction/AccueilDirectionClient.tsx
// // Accueil de la direction (03/12/2026). Voir page.tsx pour le détail.

// import Link from "next/link";
// import {
//   FileText, Layers, Wallet, CalendarDays, Sparkles, Users, GraduationCap, Megaphone, Settings,
//   ArrowRight, CheckCircle2, CalendarClock, CalendarRange, BookOpen,
// } from "lucide-react";
// import LigneDuTemps, { type Jalon, type Repere } from "./LigneDuTemps";

// const VERT = "rgb(22,92,71)";
// const OR = "rgb(185,151,83)";
// const ROUGE = "rgb(200,40,40)";

// export interface Compteurs {
//   aExaminer: number;
//   dossiersIncomplets: number;
//   acomptesAttendus: number;
//   jourAChoisir: number;
//   groupesAConfirmer: number;
//   demandesPaiement: number;
//   paiementsEnRetard: number;
//   liensFamille: number;
//   demandes: number;
//   acceptees: number;
//   placesReservees: number;
//   inscrits: number;
// }

// // Accueil réorganisé le 03/12/2026 : les écrans sont rangés en 4 espaces,
// // chacun avec sa couleur, au lieu d'une grille de tuiles toutes pareilles.
// type Lien = { href: string; icon: typeof FileText; label: string; sub: string; badge?: (c: Compteurs) => number; urgent?: boolean };
// const ESPACES: { titre: string; sous: string; couleur: string; fond: string; liens: Lien[] }[] = [
//   {
//     titre: "Inscriptions", sous: "De la demande à l'élève inscrit·e", couleur: "rgb(22,92,71)", fond: "rgb(239,244,239)",
//     liens: [
//       { href: "/plateforme/direction/candidatures", icon: FileText, label: "Candidatures", sub: "Dossiers, acceptation, remises", badge: (c) => c.aExaminer },
//       { href: "/plateforme/direction/groupes", icon: Layers, label: "Groupes", sub: "Placer et confirmer les élèves", badge: (c) => c.jourAChoisir + c.groupesAConfirmer },
//       { href: "/plateforme/direction/paiements", icon: Wallet, label: "Paiements", sub: "Acomptes, soldes, retards", badge: (c) => c.paiementsEnRetard, urgent: true },
//     ],
//   },
//   {
//     titre: "Année scolaire", sous: "Cours, salles, dates", couleur: "rgb(150,115,50)", fond: "rgb(248,243,232)",
//     liens: [
//       { href: "/plateforme/direction/planning", icon: CalendarClock, label: "Planning", sub: "Séances, salles, présences" },
//       { href: "/plateforme/direction/programme", icon: CalendarRange, label: "Programme de l'année", sub: "Cours récurrents, salles, intervenants" },
//       { href: "/plateforme/direction/calendrier", icon: CalendarDays, label: "Calendrier", sub: "Périodes, congés, semaines A/B" },
//     ],
//   },
//   {
//     titre: "Personnes", sous: "Élèves, familles, équipe", couleur: "rgb(52,88,130)", fond: "rgb(236,241,247)",
//     liens: [
//       { href: "/plateforme/direction/eleves", icon: Users, label: "Élèves", sub: "Fiches élèves et foyers", badge: (c) => c.liensFamille },
//       { href: "/plateforme/direction/profs", icon: GraduationCap, label: "Profs", sub: "Équipe, contrats, créneaux" },
//     ],
//   },
//   {
//     titre: "Offres & Communication", sous: "Programmes, annonces, stages, workshops", couleur: "rgb(170,85,60)", fond: "rgb(249,239,235)",
//     liens: [
//       { href: "/plateforme/direction/parcours", icon: BookOpen, label: "Parcours annuels", sub: "Prix, dossier, ouverture, groupes" },
//       { href: "/plateforme/direction/offres", icon: Sparkles, label: "Offres complémentaires & stages", sub: "Stages, workshops, demandes reçues" },
//       { href: "/plateforme/direction/communication", icon: Megaphone, label: "Envoyer un mail", sub: "Annonces et newsletters" },
//     ],
//   },
// ];

// export default function AccueilDirectionClient({ prenom, compteurs: c, jalons, reperes, aujourdhui }: {
//   prenom: string;
//   compteurs: Compteurs;
//   jalons: Jalon[];
//   reperes: Repere[];
//   aujourdhui: string;
// }) {
//   const heure = new Date().getHours();
//   const salut = heure < 12 ? "Bonjour" : heure < 18 ? "Bon après-midi" : "Bonsoir";
//   const date = new Date().toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" });

//   const actions = [
//     { n: c.aExaminer, titre: "dossier(s) à examiner", sous: "Complets, en attente de ta réponse", href: "/plateforme/direction/candidatures", urgent: false },
//     { n: c.paiementsEnRetard, titre: "élève(s) en retard de paiement", sous: "Échéance dépassée", href: "/plateforme/direction/paiements?filtre=retard", urgent: true },
//     { n: c.jourAChoisir, titre: "élève(s) sans jour attribué", sous: "Deux jours cochés : choisis le groupe", href: "/plateforme/direction/groupes", urgent: false },
//     { n: c.groupesAConfirmer, titre: "élève(s) à confirmer dans leur groupe", sous: "Acompte payé, groupe pas encore confirmé", href: "/plateforme/direction/groupes", urgent: false },
//     { n: c.demandesPaiement, titre: "demande(s) de paiement à envoyer", sous: "Groupe confirmé, solde pas encore demandé", href: "/plateforme/direction/paiements?filtre=a_demander", urgent: false },
//     { n: c.acomptesAttendus, titre: "acompte(s) attendu(s)", sous: "Candidature acceptée, pas encore payé", href: "/plateforme/direction/paiements?filtre=acompte", urgent: false, info: true },
//     { n: c.dossiersIncomplets, titre: "dossier(s) encore incomplet(s)", sous: "La famille n'a pas fini de remplir", href: "/plateforme/direction/candidatures", urgent: false, info: true },
//     { n: c.liensFamille, titre: "lien(s) famille à valider", sous: "Demandes de rattachement à un foyer", href: "/plateforme/direction/eleves?tab=liens", urgent: false },
//   ].filter((a) => a.n > 0);

//   // Les compteurs « à suivre » (info) passent après les vraies actions
//   actions.sort((a, b) => Number(!!a.info) - Number(!!b.info) || Number(b.urgent) - Number(a.urgent));

//   return (
//     <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
//       <div className="flex items-start justify-between gap-4">
//         <div>
//           <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction · {date}</p>
//           <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">{salut}{prenom ? `, ${prenom}` : ""}</h1>
//         </div>
//         <Link href="/plateforme/direction/reglages" className="mt-2 flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-medium text-black/55 transition hover:text-black"
//           style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//           <Settings size={14} /> Réglages
//         </Link>
//       </div>

//       {/* À faire maintenant */}
//       <section className="mt-6">
//         <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">À faire maintenant</p>
//         {actions.length === 0 ? (
//           <div className="flex items-center gap-3 rounded-[20px] bg-white px-5 py-4 text-sm text-black/60" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//             <CheckCircle2 size={18} style={{ color: VERT }} /> Rien n'attend ton action pour l'instant.
//           </div>
//         ) : (
//           <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
//             {actions.map((a) => (
//               <Link key={a.titre} href={a.href}
//                 className="group flex items-center gap-4 rounded-[20px] bg-white p-4 transition hover:-translate-y-px hover:shadow-md"
//                 style={{ border: `1px solid ${a.urgent ? "rgba(200,40,40,0.25)" : a.info ? "rgba(0,0,0,0.06)" : "rgba(185,151,83,0.3)"}` }}>
//                 <span className="min-w-[44px] text-center text-3xl font-semibold" style={{ color: a.urgent ? ROUGE : a.info ? "rgba(0,0,0,0.35)" : OR }}>
//                   {a.n}
//                 </span>
//                 <span className="min-w-0 flex-1">
//                   <span className="block text-sm font-semibold leading-snug text-black">{a.titre}</span>
//                   <span className="mt-0.5 block text-xs text-black/45">{a.sous}</span>
//                 </span>
//                 <ArrowRight size={15} className="shrink-0 text-black/20 transition group-hover:translate-x-0.5 group-hover:text-black/50" />
//               </Link>
//             ))}
//           </div>
//         )}
//       </section>

//       {/* Les 4 espaces */}
//       <section className="mt-8">
//         <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">Mes espaces</p>
//         <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
//           {ESPACES.map((e) => (
//             <div key={e.titre} className="flex flex-col overflow-hidden rounded-[20px] bg-white" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
//               <div className="px-5 pb-3 pt-4" style={{ background: e.fond, borderBottom: `2px solid ${e.couleur}` }}>
//                 <p className="text-sm font-bold" style={{ color: e.couleur }}>{e.titre}</p>
//                 <p className="text-xs text-black/45">{e.sous}</p>
//               </div>
//               <div className="flex-1 divide-y divide-black/[0.05]">
//                 {e.liens.map((l) => {
//                   const Icon = l.icon;
//                   const n = l.badge ? l.badge(c) : 0;
//                   return (
//                     <Link key={l.href} href={l.href} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-black/[0.02]">
//                       <Icon size={17} className="shrink-0" style={{ color: e.couleur }} />
//                       <span className="min-w-0 flex-1">
//                         <span className="block text-sm font-semibold text-black">{l.label}</span>
//                         <span className="block truncate text-xs text-black/40">{l.sub}</span>
//                       </span>
//                       {n > 0 && (
//                         <span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: l.urgent ? ROUGE : OR }}>{n}</span>
//                       )}
//                       <ArrowRight size={14} className="shrink-0 text-black/15 transition group-hover:translate-x-0.5 group-hover:text-black/45" />
//                     </Link>
//                   );
//                 })}
//               </div>
//               {e.titre === "Inscriptions" && (
//                 <div className="grid grid-cols-4 gap-1 px-4 py-3 text-center" style={{ background: "rgb(250,251,250)", borderTop: "1px solid rgba(0,0,0,0.05)" }}>
//                   {[
//                     { v: c.demandes, l: "demandes" },
//                     { v: c.acceptees, l: "acceptées" },
//                     { v: c.placesReservees, l: "réservées" },
//                     { v: c.inscrits, l: "inscrits" },
//                   ].map((s) => (
//                     <div key={s.l}>
//                       <p className="text-lg font-semibold text-black">{s.v}</p>
//                       <p className="text-[10px] text-black/40">{s.l}</p>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           ))}
//         </div>
//       </section>

//       {/* Ligne du temps de l'année */}
//       <div className="mt-10">
//         <LigneDuTemps jalons={jalons} reperes={reperes} aujourdhui={aujourdhui} />
//       </div>

//     </div>
//   );
// }

"use client";
// app/plateforme/direction/AccueilDirectionClient.tsx
// Accueil de la direction (03/12/2026). Voir page.tsx pour le détail.

import Link from "next/link";
import {
  FileText, Layers, Wallet, CalendarDays, Sparkles, Users, GraduationCap, Megaphone, Settings,
  ArrowRight, CheckCircle2, CalendarClock, CalendarRange, BookOpen,
} from "lucide-react";
import LigneDuTemps, { type Jalon, type Repere } from "./LigneDuTemps";

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";
const ROUGE = "rgb(200,40,40)";

export interface Compteurs {
  aExaminer: number;
  dossiersIncomplets: number;
  acomptesAttendus: number;
  jourAChoisir: number;
  groupesAConfirmer: number;
  demandesPaiement: number;
  paiementsEnRetard: number;
  liensFamille: number;
  demandes: number;
  acceptees: number;
  placesReservees: number;
  inscrits: number;
}

// Accueil réorganisé le 03/12/2026 : les écrans sont rangés en 4 espaces,
// chacun avec sa couleur, au lieu d'une grille de tuiles toutes pareilles.
type Lien = { href: string; icon: typeof FileText; label: string; sub: string; badge?: (c: Compteurs) => number; urgent?: boolean };
const ESPACES: { titre: string; sous: string; couleur: string; fond: string; liens: Lien[] }[] = [
  {
    titre: "Inscriptions", sous: "De la demande à l'élève inscrit·e", couleur: "rgb(22,92,71)", fond: "rgb(239,244,239)",
    liens: [
      { href: "/plateforme/direction/parcours", icon: BookOpen, label: "Parcours & groupes", sub: "Prix, dossier, ouverture, groupes" },
      { href: "/plateforme/direction/candidatures", icon: FileText, label: "Candidatures", sub: "Dossiers, acceptation, remises", badge: (c) => c.aExaminer },
      { href: "/plateforme/direction/groupes", icon: Layers, label: "Groupes", sub: "Placer et confirmer les élèves", badge: (c) => c.jourAChoisir + c.groupesAConfirmer },
      { href: "/plateforme/direction/paiements", icon: Wallet, label: "Paiements", sub: "Acomptes, soldes, retards", badge: (c) => c.paiementsEnRetard, urgent: true },
    ],
  },
  {
    titre: "Année scolaire", sous: "Cours, salles, dates", couleur: "rgb(150,115,50)", fond: "rgb(248,243,232)",
    liens: [
      { href: "/plateforme/direction/planning", icon: CalendarClock, label: "Planning", sub: "Séances, salles, présences" },
      { href: "/plateforme/direction/programme", icon: CalendarRange, label: "Programme de l'année", sub: "Cours récurrents, salles, intervenants" },
      { href: "/plateforme/direction/calendrier", icon: CalendarDays, label: "Calendrier", sub: "Périodes, congés, semaines A/B" },
    ],
  },
  {
    titre: "Personnes", sous: "Élèves, familles, équipe", couleur: "rgb(52,88,130)", fond: "rgb(236,241,247)",
    liens: [
      { href: "/plateforme/direction/eleves", icon: Users, label: "Élèves", sub: "Fiches élèves et foyers", badge: (c) => c.liensFamille },
      { href: "/plateforme/direction/profs", icon: GraduationCap, label: "Profs", sub: "Équipe, contrats, créneaux" },
    ],
  },
  {
    titre: "Communication & offres", sous: "Annonces, stages, workshops", couleur: "rgb(170,85,60)", fond: "rgb(249,239,235)",
    liens: [
      { href: "/plateforme/direction/communication", icon: Megaphone, label: "Envoyer un mail", sub: "Annonces et newsletters" },
      { href: "/plateforme/direction/offres", icon: Sparkles, label: "Offres & stages", sub: "Stages, workshops, demandes reçues" },
    ],
  },
];

export default function AccueilDirectionClient({ prenom, compteurs: c, jalons, reperes, aujourdhui }: {
  prenom: string;
  compteurs: Compteurs;
  jalons: Jalon[];
  reperes: Repere[];
  aujourdhui: string;
}) {
  const heure = new Date().getHours();
  const salut = heure < 12 ? "Bonjour" : heure < 18 ? "Bon après-midi" : "Bonsoir";
  const date = new Date().toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" });

  const actions = [
    { n: c.aExaminer, titre: "dossier(s) à examiner", sous: "Complets, en attente de ta réponse", href: "/plateforme/direction/candidatures", urgent: false },
    { n: c.paiementsEnRetard, titre: "élève(s) en retard de paiement", sous: "Échéance dépassée", href: "/plateforme/direction/paiements?filtre=retard", urgent: true },
    { n: c.jourAChoisir, titre: "élève(s) à placer dans un groupe", sous: "Acceptés, pas encore dans un groupe", href: "/plateforme/direction/groupes", urgent: false },
    { n: c.groupesAConfirmer, titre: "élève(s) à confirmer dans leur groupe", sous: "Acompte payé, groupe pas encore confirmé", href: "/plateforme/direction/groupes", urgent: false },
    { n: c.demandesPaiement, titre: "demande(s) de paiement à envoyer", sous: "Groupe confirmé, solde pas encore demandé", href: "/plateforme/direction/paiements?filtre=a_demander", urgent: false },
    { n: c.acomptesAttendus, titre: "acompte(s) attendu(s)", sous: "Candidature acceptée, pas encore payé", href: "/plateforme/direction/paiements?filtre=acompte", urgent: false, info: true },
    { n: c.dossiersIncomplets, titre: "dossier(s) encore incomplet(s)", sous: "La famille n'a pas fini de remplir", href: "/plateforme/direction/candidatures", urgent: false, info: true },
    { n: c.liensFamille, titre: "lien(s) famille à valider", sous: "Demandes de rattachement à un foyer", href: "/plateforme/direction/eleves?tab=liens", urgent: false },
  ].filter((a) => a.n > 0);

  // Les compteurs « à suivre » (info) passent après les vraies actions
  actions.sort((a, b) => Number(!!a.info) - Number(!!b.info) || Number(b.urgent) - Number(a.urgent));

  return (
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction · {date}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">{salut}{prenom ? `, ${prenom}` : ""}</h1>
        </div>
        <Link href="/plateforme/direction/reglages" className="mt-2 flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-medium text-black/55 transition hover:text-black"
          style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
          <Settings size={14} /> Réglages
        </Link>
      </div>

      {/* À faire maintenant */}
      <section className="mt-6">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">À faire maintenant</p>
        {actions.length === 0 ? (
          <div className="flex items-center gap-3 rounded-[20px] bg-white px-5 py-4 text-sm text-black/60" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
            <CheckCircle2 size={18} style={{ color: VERT }} /> Rien n'attend ton action pour l'instant.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {actions.map((a) => (
              <Link key={a.titre} href={a.href}
                className="group flex items-center gap-4 rounded-[20px] bg-white p-4 transition hover:-translate-y-px hover:shadow-md"
                style={{ border: `1px solid ${a.urgent ? "rgba(200,40,40,0.25)" : a.info ? "rgba(0,0,0,0.06)" : "rgba(185,151,83,0.3)"}` }}>
                <span className="min-w-[44px] text-center text-3xl font-semibold" style={{ color: a.urgent ? ROUGE : a.info ? "rgba(0,0,0,0.35)" : OR }}>
                  {a.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug text-black">{a.titre}</span>
                  <span className="mt-0.5 block text-xs text-black/45">{a.sous}</span>
                </span>
                <ArrowRight size={15} className="shrink-0 text-black/20 transition group-hover:translate-x-0.5 group-hover:text-black/50" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Les 4 espaces */}
      <section className="mt-8">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">Mes espaces</p>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {ESPACES.map((e) => (
            <div key={e.titre} className="flex flex-col overflow-hidden rounded-[20px] bg-white" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
              <div className="px-5 pb-3 pt-4" style={{ background: e.fond, borderBottom: `2px solid ${e.couleur}` }}>
                <p className="text-sm font-bold" style={{ color: e.couleur }}>{e.titre}</p>
                <p className="text-xs text-black/45">{e.sous}</p>
              </div>
              <div className="flex-1 divide-y divide-black/[0.05]">
                {e.liens.map((l) => {
                  const Icon = l.icon;
                  const n = l.badge ? l.badge(c) : 0;
                  return (
                    <Link key={l.href} href={l.href} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-black/[0.02]">
                      <Icon size={17} className="shrink-0" style={{ color: e.couleur }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-black">{l.label}</span>
                        <span className="block truncate text-xs text-black/40">{l.sub}</span>
                      </span>
                      {n > 0 && (
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: l.urgent ? ROUGE : OR }}>{n}</span>
                      )}
                      <ArrowRight size={14} className="shrink-0 text-black/15 transition group-hover:translate-x-0.5 group-hover:text-black/45" />
                    </Link>
                  );
                })}
              </div>
              {e.titre === "Inscriptions" && (
                <div className="grid grid-cols-4 gap-1 px-4 py-3 text-center" style={{ background: "rgb(250,251,250)", borderTop: "1px solid rgba(0,0,0,0.05)" }}>
                  {[
                    { v: c.demandes, l: "demandes" },
                    { v: c.acceptees, l: "acceptées" },
                    { v: c.placesReservees, l: "réservées" },
                    { v: c.inscrits, l: "inscrits" },
                  ].map((s) => (
                    <div key={s.l}>
                      <p className="text-lg font-semibold text-black">{s.v}</p>
                      <p className="text-[10px] text-black/40">{s.l}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Ligne du temps de l'année */}
      <div className="mt-10">
        <LigneDuTemps jalons={jalons} reperes={reperes} aujourdhui={aujourdhui} />
      </div>

    </div>
  );
}