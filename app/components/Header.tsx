"use client";
// app/components/Header.tsx
// Menu du site public : L'école ▾ · Parcours Crea'Star ▾ · Ateliers et stages ▾ ·
// Cours individuels · Location, puis « S'inscrire ». Les liens viennent de
// lib/navigation.ts, et les parcours de l'espace direction (voir app/layout.tsx).

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/plateforme/supabase/client";
import { estActif, LIEN_INSCRIPTION, menuDuSite, rubriqueActive, type ParcoursMenu, type RubriqueNav } from "@/lib/navigation";

const OR = "rgb(185,151,83)";

// ─── ORDINATEUR ──────────────────────────────────────────────────────────────

const styleRubrique = "whitespace-nowrap rounded-full px-3 py-2.5 text-[15px] font-medium transition duration-200 2xl:px-4";

function Rubrique({ r, pathname }: { r: RubriqueNav; pathname: string }) {
  const active = rubriqueActive(pathname, r);
  const soulignement = <span aria-hidden className={`mt-0.5 block h-0.5 rounded-full transition ${active ? "bg-[rgb(227,201,143)]" : "bg-transparent"}`} />;

  if (!r.groupes.length) {
    return <Link href={r.href} aria-current={active ? "page" : undefined} className={`${styleRubrique} text-white hover:bg-white/15`}>{r.label}{soulignement}</Link>;
  }
  const deux = r.groupes.length > 1;
  return (
    // focus-within : le menu s'ouvre aussi au clavier (Tab), pas seulement au survol
    <div className="group relative">
      <button type="button" aria-haspopup="true" className={`${styleRubrique} text-white group-focus-within:bg-white group-focus-within:text-black group-hover:bg-white group-hover:text-black`}>
        {r.label} <span aria-hidden className="text-xs">▾</span>{soulignement}
      </button>
      <div className="invisible absolute left-0 top-full z-50 pt-4 opacity-0 transition-opacity duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className={`grid gap-8 rounded-[24px] bg-white p-7 text-black shadow-[0_24px_70px_rgba(0,0,0,0.28)] ${deux ? "w-[600px] grid-cols-[1.2fr_1fr]" : "w-[290px]"}`}>
          {r.groupes.map((g) => (
            <div key={g.titre}>
              <p className="px-3 text-sm font-semibold text-primary">{g.titre}</p>
              <ul className="mt-2">
                {g.liens.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={estActif(pathname, l.href) ? "page" : undefined}
                      onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
                      className={`block rounded-[14px] px-3 py-2 transition hover:bg-[rgb(239,244,239)] ${estActif(pathname, l.href) ? "bg-[rgb(239,244,239)]" : ""}`}>
                      <span className={`block leading-6 ${l.description ? "text-[17px] font-semibold" : "text-base"}`}>{l.label}</span>
                      {l.description && <span className="line-clamp-2 text-sm leading-5 text-black/65">{l.description}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── TÉLÉPHONE ───────────────────────────────────────────────────────────────

function RubriqueMobile({ r, pathname, onNavigate }: { r: RubriqueNav; pathname: string; onNavigate: () => void }) {
  const liens = r.groupes.flatMap((g) => g.liens);
  return (
    <div className="border-b border-white/20 py-4 last:border-0">
      {liens.length === 0 ? (
        <Link href={r.href} onClick={onNavigate} aria-current={estActif(pathname, r.href) ? "page" : undefined} className="block py-1 text-xl font-semibold text-white">{r.label}</Link>
      ) : (
        <details className="group/r" open={rubriqueActive(pathname, r)}>
          <summary className="flex cursor-pointer list-none items-center justify-between py-1 text-xl font-semibold text-white [&::-webkit-details-marker]:hidden">
            {r.label}<span aria-hidden className="text-2xl font-normal leading-none transition-transform group-open/r:rotate-45">+</span>
          </summary>
          <ul className="mt-2">
            {liens.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={onNavigate} aria-current={estActif(pathname, l.href) ? "page" : undefined}
                  className={`block rounded-[14px] py-2.5 text-[17px] ${estActif(pathname, l.href) ? "font-semibold text-[rgb(227,201,143)]" : "text-white/85"}`}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// ─── HEADER ──────────────────────────────────────────────────────────────────

export default function Header({ parcours }: { parcours: ParcoursMenu[] }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname() ?? "";

  const menu = menuDuSite(parcours);

  // ── Auth state + récupération du rôle ──────────────────
  useEffect(() => {
    const supabase = createClient();

    async function fetchUserAndRole(userId: string) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      setUserRole(profile?.role ?? null);
    }

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) fetchUserAndRole(data.user.id);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        fetchUserAndRole(u.id);
      } else {
        setUserRole(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // ── Href "Mon espace" selon le rôle ────────────────────
  const monEspaceHref =
    userRole === "direction"
      ? "/plateforme/direction"
      : "/plateforme/dashboard";

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setUserRole(null);
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  // ── Fermer le menu mobile quand on change de page ──────
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // ── Mobile scroll lock ──────────────────────────────────
  useEffect(() => {
    if (!mobileOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = originalOverflow; };
  }, [mobileOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    if (mobileOpen) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const fermer = () => setMobileOpen(false);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/8 bg-black/70 backdrop-blur-xl">
        <div className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(185,151,83,0.18),transparent)]" />

        <div className="site-shell-wide">
          <div className="flex min-h-[88px] items-center justify-between gap-4 px-6 md:px-10 lg:px-14">

            {/* Logo */}
            <Link href="/" className="relative inline-flex items-center shrink-0">
              <img
                src="/Logo-footer.png"
                alt="Logo CREA'STAR"
                className="block h-[48px] w-auto sm:h-[56px]"
              />
            </Link>

            {/* Nav desktop */}
            <nav aria-label="Menu principal" className="hidden items-center xl:flex 2xl:gap-1">
              {menu.map((m) => <Rubrique key={m.label} r={m} pathname={pathname} />)}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={LIEN_INSCRIPTION.href}
                className="hidden sm:inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white transition duration-200 hover:brightness-110"
                style={{ background: OR }}
              >
                {LIEN_INSCRIPTION.label}
              </Link>

              {user ? (
                <>
                  <Link
                    href={monEspaceHref}
                    className="hidden md:inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition duration-200 hover:bg-white/85"                  >
                    Mon espace
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="hidden 2xl:inline-flex items-center justify-center rounded-full border border-white/30 px-4 py-2.5 text-sm font-medium text-white/85 transition duration-200 hover:bg-white/10 hover:text-white"
                  >
                    Déconnexion
                  </button>
                </>
              ) : (
                <Link
                  href="/plateforme/login"
                  className="hidden md:inline-flex items-center justify-center rounded-full border border-white/20 bg-white/50 px-5 py-2.5 text-sm font-medium text-white transition duration-200 hover:bg-white/40"
                >
                  Connexion
                </Link>
              )}

              {/* Burger mobile */}
              <button
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/14 bg-white/12 text-lg text-white transition duration-200 hover:bg-white/18 xl:hidden"
                aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((v) => !v)}
              >
                {mobileOpen ? "✕" : "☰"}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── MENU MOBILE ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex flex-col">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={fermer}
          />

          {/* Drawer */}
          <aside className="relative ml-auto flex h-full w-full max-w-sm flex-col overflow-y-auto bg-[rgb(10,10,10)] px-5 pb-10 pt-28 shadow-2xl">
            <div className="space-y-3">
              <Link
                href={LIEN_INSCRIPTION.href}
                onClick={fermer}
                className="flex items-center justify-center rounded-full px-6 py-3.5 text-sm font-semibold text-white transition hover:brightness-110"
                style={{ background: OR }}
              >
                {LIEN_INSCRIPTION.label}
              </Link>

              <nav aria-label="Menu principal">
                {menu.map((m) => <RubriqueMobile key={m.label} r={m} pathname={pathname} onNavigate={fermer} />)}
              </nav>

              <div className="pt-2">
                {user ? (
                  <div className="space-y-2">
                    <Link
                      href={monEspaceHref}
                      onClick={fermer}
                      className="flex items-center justify-center gap-2 rounded-full bg-[rgb(22,92,71)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[rgb(18,75,58)]"
                    >
                      ◈ Mon espace Crea'Star
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full rounded-full border border-white/14 px-4 py-3 text-sm font-medium text-white/60 transition hover:bg-white/8 hover:text-white"
                    >
                      Déconnexion
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/plateforme/login"
                    onClick={fermer}
                    className="flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-[rgb(var(--background-soft))]"
                  >
                    Connexion
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}