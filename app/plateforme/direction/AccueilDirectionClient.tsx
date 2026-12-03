"use client";
// app/plateforme/direction/AccueilDirectionClient.tsx
// Accueil de la direction (03/12/2026). Voir page.tsx pour le détail.

import Link from "next/link";
import {
  FileText, Layers, Wallet, CalendarDays, Sparkles, Users, GraduationCap, Megaphone, Settings,
  ArrowRight, CheckCircle2,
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

const MODULES = [
  { href: "/plateforme/direction/candidatures", icon: FileText, label: "Candidatures", sub: "Dossiers, acceptation, remises" },
  { href: "/plateforme/direction/groupes", icon: Layers, label: "Groupes", sub: "Placer les élèves, confirmer les groupes" },
  { href: "/plateforme/direction/paiements", icon: Wallet, label: "Paiements", sub: "Acomptes, soldes, retards" },
  { href: "/plateforme/direction/calendrier", icon: CalendarDays, label: "Calendrier", sub: "Semaine type, congés, périodes" },
  { href: "/plateforme/direction/offres", icon: Sparkles, label: "Offres & stages", sub: "Stages, workshops, demandes reçues" },
  { href: "/plateforme/direction/communication", icon: Megaphone, label: "Envoyer un mail", sub: "Annonces et newsletters" },
  { href: "/plateforme/direction/eleves", icon: Users, label: "Élèves", sub: "Fiches élèves et foyers" },
  { href: "/plateforme/direction/profs", icon: GraduationCap, label: "Profs", sub: "Équipe, contrats, créneaux" },
  { href: "/plateforme/direction/reglages", icon: Settings, label: "Réglages", sub: "Capacité, acompte, réductions" },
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
    { n: c.jourAChoisir, titre: "élève(s) sans jour attribué", sous: "Deux jours cochés : choisis le groupe", href: "/plateforme/direction/groupes", urgent: false },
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
      <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction · {date}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">{salut}{prenom ? `, ${prenom}` : ""}</h1>

      {/* À faire maintenant */}
      <section className="mt-8">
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

      {/* Inscriptions en un coup d'œil */}
      <section className="mt-8">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">Inscriptions en cours</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { v: c.demandes, l: "demandes" },
            { v: c.acceptees, l: "acceptées" },
            { v: c.placesReservees, l: "places réservées (acompte payé)" },
            { v: c.inscrits, l: "inscrits" },
          ].map((s) => (
            <div key={s.l} className="rounded-[18px] bg-white p-4" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
              <p className="text-2xl font-semibold text-black">{s.v}</p>
              <p className="mt-0.5 text-xs text-black/45">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ligne du temps de l'année */}
      <div className="mt-8">
        <LigneDuTemps jalons={jalons} reperes={reperes} aujourdhui={aujourdhui} />
      </div>

      {/* Tous les modules */}
      <section className="mt-8">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-black/35">Tous les modules</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.href} href={m.href}
                className="group flex flex-col gap-3 rounded-[18px] bg-white p-5 transition hover:-translate-y-px hover:shadow-md"
                style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px]" style={{ background: "rgb(239,244,239)", color: VERT }}>
                  <Icon size={19} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-black transition-colors group-hover:text-[rgb(22,92,71)]">{m.label}</span>
                  <span className="mt-0.5 block text-xs leading-4 text-black/40">{m.sub}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}