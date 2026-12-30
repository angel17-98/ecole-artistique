// app/plateforme/direction/DirectionSidebar.tsx
// Menu latéral de la direction, réduit à 6 entrées le 03/12/2026 (demande
// d'Angélie : trop d'entrées, on ne voyait pas tout). Les autres écrans
// (Calendrier, Offres, Élèves, Profs, Communication) s'ouvrent depuis l'accueil.
// Messages est gelé depuis le 10/11 (remplacé par WhatsApp) : plus dans le menu.
// 28/12/2026 : icônes et libellés plus lisibles sur le fond sombre (demande d'Angélie).
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/plateforme/supabase/client";
import { LayoutDashboard, FileText, Layers, Wallet, Settings, LogOut, CalendarClock } from "lucide-react";

const NAV = [
  //Première ligne doit avoir exact: true
  { href: "/plateforme/direction", icon: LayoutDashboard, label: "Accueil", court: "Accueil", exact: true },
  { href: "/plateforme/direction/candidatures", icon: FileText, label: "Candidatures", court: "Candid.", alerte: true },
  { href: "/plateforme/direction/groupes", icon: Layers, label: "Groupes", court: "Groupes" },
  { href: "/plateforme/direction/planning", icon: CalendarClock, label: "Planning", court: "Planning" },
  { href: "/plateforme/direction/paiements", icon: Wallet, label: "Paiements", court: "Paiem." },
  { href: "/plateforme/direction/reglages", icon: Settings, label: "Réglages", court: "Réglages" },
];

export default function DirectionSidebar({
  profile,
  photoSrc,
}: {
  profile: { prenom?: string; nom?: string; photo_url?: string } | null;
  photoSrc: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [aExaminer, setAExaminer] = useState(0);

  // Pastille sur Candidatures : dossiers complets à examiner
  useEffect(() => {
    const supabase = createClient();
    const compter = async () => {
      const { count } = await supabase
        .from("candidatures")
        .select("id", { count: "exact", head: true })
        .in("statut", ["en_attente", "info_complementaire"]);
      setAExaminer(count ?? 0);
    };
    compter();
    const interval = setInterval(compter, 30_000);
    const sub = supabase
      .channel("direction-alerts")
      .on("postgres_changes", { event: "*", schema: "public", table: "candidatures" }, compter)
      .subscribe();
    return () => {
      clearInterval(interval);
      supabase.removeChannel(sub);
    };
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/plateforme/login");
    router.refresh();
  };

  return (
    <aside
      className="fixed left-0 z-30 flex w-[72px] flex-col items-center gap-0 py-5"
      style={{ background: "rgb(8, 20, 14)", borderRight: "1px solid rgba(255,255,255,0.05)", top: "88px", bottom: "0" }}
    >
      <Link href="/plateforme/direction"
        className="mb-5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px]"
        style={{ background: "linear-gradient(135deg, rgb(22,92,71) 0%, rgb(30,115,88) 100%)" }}>
        <span className="text-[10px] font-black tracking-wider text-white">CS</span>
      </Link>

      <nav className="flex w-full flex-1 flex-col items-center gap-5 px-2">
        {NAV.map((item) => {
          const actif = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
          const compte = item.alerte ? aExaminer : 0;
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} title={item.label}
              className={`group relative flex h-[54px] w-full shrink-0 flex-col items-center justify-center rounded-[12px] transition-all duration-200 ${actif ? "" : "hover:bg-white/[0.08]"}`}
              style={{ background: actif ? "rgba(22,92,71,0.7)" : "transparent" }}>
              <Icon size={19} strokeWidth={actif ? 2.2 : 1.8} style={{ color: actif ? "rgb(214,182,116)" : "rgba(255,255,255,0.82)" }} />
              <span className="mt-1 text-[9px] font-semibold tracking-wide" style={{ color: actif ? "rgb(214,182,116)" : "rgba(255,255,255,0.7)" }}>
                {item.court}
              </span>
              {compte > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[8px] font-bold"
                  style={{ background: "rgb(185,151,83)", color: "white" }}>
                  {compte > 99 ? "99+" : compte}
                </span>
              )}
              <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-[8px] px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100"
                style={{ background: "rgb(8,20,14)", border: "1px solid rgba(255,255,255,0.1)" }}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mb-3 h-px w-8" style={{ background: "rgba(255,255,255,0.06)" }} />

      <div className="mb-1 flex flex-col items-center gap-2 px-2">
        <div className="h-8 w-8 flex-shrink-0 overflow-hidden rounded-full" style={{ border: "1.5px solid rgba(185,151,83,0.4)" }}>
          {photoSrc ? (
            <img src={photoSrc} alt={profile?.prenom ?? ""} className="h-full w-full object-cover object-top" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold"
              style={{ background: "rgba(22,92,71,0.5)", color: "rgb(185,151,83)" }}>
              {(profile?.prenom?.[0] ?? "") + (profile?.nom?.[0] ?? "")}
            </div>
          )}
        </div>
        <button onClick={handleLogout} title="Déconnexion"
          className="flex h-8 w-8 items-center justify-center rounded-[10px] transition-all hover:bg-white/10 hover:text-white"
          style={{ color: "rgba(255,255,255,0.65)" }}>
          <LogOut size={14} />
        </button>
      </div>
    </aside>
  );
}