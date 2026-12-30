"use client";
// app/candidature/CandidatureClient.tsx
// Inscription aux parcours — TEMPS 1 (18/11/2026) : une seule page, 2 minutes.
//   1. Qui s'inscrit ?   2. Quel parcours ?   3. Quels groupes ?   4. Contact
// 30/12/2026 : parcours, groupes et options viennent du catalogue (voir page.tsx).
// Ensuite, on arrive sur le dossier à compléter (/candidature/dossier/[id]).

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ageAu } from "@/lib/grille";
import { JOURS, ageDansGroupe, agesTexte, euros, horaireGroupe, type GroupeCatalogue, type ParcoursCatalogue } from "@/lib/catalogue";
import { STATUT_DOSSIER_INCOMPLET } from "@/lib/dossier";

// ─── TYPES ────────────────────────────────────────────────────────────────────

interface Eleve {
  id: string;
  prenom: string;
  nom: string;
  date_naissance: string | null;
}

interface Connecte {
  email: string;
  nomFamille: string;
  telephone: string;
  eleves: Eleve[];
  enCours: { id: string; eleve_id: string; parcours: string; statut: string }[];
}

export interface ParcoursFormulaire
  extends Pick<ParcoursCatalogue, "slug" | "nom" | "accroche" | "options" | "age_min" | "age_max" | "age_sur_niveau"> {
  ouvert: boolean;
  bientot: boolean;
  ouvertureLe: string | null;   // « AAAA-MM-JJ »
  groupes: Pick<GroupeCatalogue, "id" | "nom" | "jour" | "heure_debut" | "heure_fin" | "age_min" | "age_max">[];
}

interface Props {
  connecte: Connecte | null;
  parcours: ParcoursFormulaire[];
  parcoursInitial: string | null;
}

const basculer = (liste: string[], id: string) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id]);

/** « ouverture le 1 avril » ou « inscriptions bientôt » */
const texteOuverture = (p: ParcoursFormulaire) =>
  p.ouvertureLe
    ? `ouverture le ${new Date(`${p.ouvertureLe}T12:00:00Z`).toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" })}`
    : "inscriptions bientôt";

// ─── PETITS COMPOSANTS ────────────────────────────────────────────────────────

const champ =
  "w-full rounded-[14px] border border-black/10 bg-white px-4 py-3 text-sm text-black placeholder:text-black/36 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/12 transition";

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="mb-2 block text-sm font-medium text-black/78">
      {children}
      {required && <span className="ml-1 text-primary">*</span>}
    </label>
  );
}

function Choix({
  actif, onClick, titre, sousTitre,
}: { actif: boolean; onClick: () => void; titre: string; sousTitre?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={`w-full rounded-[16px] border px-4 py-3.5 text-left transition ${
        actif ? "border-primary bg-primary/6 ring-2 ring-primary/15" : "border-black/10 bg-white hover:border-black/20"
      }`}
    >
      <span className={`block text-sm font-semibold ${actif ? "text-primary" : "text-black/80"}`}>{titre}</span>
      {sousTitre && <span className="mt-0.5 block text-xs leading-5 text-black/45">{sousTitre}</span>}
    </button>
  );
}

function Bloc({ numero, titre, children }: { numero: number; titre: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] border border-black/6 bg-white p-6 shadow-[0_4px_16px_rgba(16,16,16,0.04)] sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{numero}</span>
        <h2 className="text-lg font-semibold text-black">{titre}</h2>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────

export default function CandidatureClient({ connecte, parcours, parcoursInitial }: Props) {
  const router = useRouter();
  const eleves = connecte?.eleves ?? [];

  // 1. Qui
  const [pourQui, setPourQui] = useState<"moi" | "enfant" | null>(null);
  const [eleveId, setEleveId] = useState<string | "nouveau">(eleves.length > 0 ? eleves[0].id : "nouveau");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState(connecte?.nomFamille ?? "");
  const [dateNaissance, setDateNaissance] = useState("");

  // 2. Parcours
  const [slug, setSlug] = useState<string | null>(parcoursInitial);
  const [options, setOptions] = useState<string[]>([]);

  // 3. Groupes possibles
  const [groupes, setGroupes] = useState<string[]>([]);
  const [voirTout, setVoirTout] = useState(false);

  // 4. Contact
  const [prenomParent, setPrenomParent] = useState("");
  const [nomParent, setNomParent] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState(connecte?.telephone ?? "");
  const [piege, setPiege] = useState("");

  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [fin, setFin] = useState<null | "compte_existant" | "mail">(null);

  // ── Dérivés ──
  const eleve = eleves.find((e) => e.id === eleveId) ?? null;
  const dateEffective = eleve?.date_naissance ?? dateNaissance;
  const doitSaisirDate = !eleve || !eleve.date_naissance;
  const age = dateEffective ? ageAu(dateEffective) : null;
  const prenomEleve = eleve?.prenom ?? prenom.trim();
  const choisi = parcours.find((p) => p.slug === slug && p.ouvert) ?? null;
  const tropJeune = age !== null && !!choisi && choisi.age_min !== null && age < choisi.age_min;
  const horsAge = tropJeune || (age !== null && !!choisi && choisi.age_max !== null && age > choisi.age_max);

  // Groupes de son âge d'abord ; les autres se déplient. Un groupe coché reste toujours visible.
  const conseilles = age !== null && choisi ? choisi.groupes.filter((g) => ageDansGroupe(age, g)) : [];
  const groupesAffiches = !choisi ? []
    : voirTout || conseilles.length === 0 ? choisi.groupes
    : choisi.groupes.filter((g) => conseilles.includes(g) || groupes.includes(g.id));

  // Demande déjà commencée pour cet élève et ce parcours ?
  const dejaEnCours = choisi && eleve
    ? connecte?.enCours.find((c) => c.eleve_id === eleve.id && c.parcours === choisi.slug) ?? null
    : null;

  const choisirParcours = (nouveau: string) => {
    if (nouveau === slug) return;
    setSlug(nouveau);
    setGroupes([]);
    setOptions([]);
    setVoirTout(false);
  };

  const nouvelEleve = !connecte || eleveId === "nouveau";
  const valide =
    !!choisi && (choisi.groupes.length === 0 || groupes.length > 0) && !dejaEnCours &&
    (!nouvelEleve || (prenom.trim() && nom.trim())) &&
    (!doitSaisirDate || (dateNaissance && age !== null)) &&
    (connecte
      ? true
      : !!pourQui && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && telephone.replace(/\D/g, "").length >= 8 &&
        (pourQui === "moi" || (prenomParent.trim() && nomParent.trim())));

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valide || !choisi) {
      setErreur(
        !choisi ? "Choisis un parcours."
        : dejaEnCours ? `Une demande est déjà en cours pour ${prenomEleve} dans ce parcours.`
        : choisi.groupes.length > 0 && groupes.length === 0 ? "Coche au moins un groupe possible."
        : "Il manque une information : vérifie les champs marqués d'une étoile.");
      return;
    }
    setEnvoi(true);
    setErreur(null);
    try {
      const r = await fetch("/api/candidature/demande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eleveId: connecte && eleveId !== "nouveau" ? eleveId : null,
          prenom, nom,
          dateNaissance: doitSaisirDate ? dateNaissance : null,
          parcours: choisi.slug, groupes, options,
          pourQui, prenomParent, nomParent,
          email: connecte ? null : email,
          telephone,
          site_web: piege,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "Envoi impossible");

      if (d.compteExistant) { setFin("compte_existant"); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      if (d.id && d.session) { router.push(`/candidature/dossier/${d.id}`); return; }
      setFin("mail");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Envoi impossible");
    } finally {
      setEnvoi(false);
    }
  };

  // ─── ÉCRANS DE FIN ──────────────────────────────────────────────────────────
  if (fin) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[rgb(239,244,239)] px-6 py-24">
        <div className="w-full max-w-lg rounded-[28px] border border-black/8 bg-white p-8 text-center shadow-[0_8px_40px_rgba(0,0,0,0.06)] sm:p-10">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-2xl text-primary">✉</div>
          {fin === "compte_existant" ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight text-black">Tu as déjà un compte</h1>
              <p className="mt-3 text-sm leading-7 text-black/60">
                Un compte existe déjà avec <strong className="text-black">{email}</strong>. On vient de t&apos;envoyer
                un lien de connexion : ouvre-le, puis termine l&apos;inscription de {prenomEleve || "l'élève"} en une minute.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight text-black">Demande bien reçue !</h1>
              <p className="mt-3 text-sm leading-7 text-black/60">
                On t&apos;a envoyé un mail à <strong className="text-black">{email}</strong> avec un lien pour compléter
                le dossier de {prenomEleve}.
              </p>
            </>
          )}
          <p className="mt-4 text-xs text-black/45">Rien reçu ? Regarde dans les courriers indésirables.</p>
        </div>
      </main>
    );
  }

  // ─── AUCUN PARCOURS OUVERT ──────────────────────────────────────────────────
  if (!parcours.some((p) => p.ouvert)) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[rgb(239,244,239)] px-6 py-24">
        <div className="w-full max-w-lg rounded-[28px] border border-black/8 bg-white p-8 text-center shadow-[0_8px_40px_rgba(0,0,0,0.06)] sm:p-10">
          <h1 className="text-2xl font-semibold tracking-tight text-black">
            {parcours.length > 0 ? "Les inscriptions ouvrent bientôt" : "Les inscriptions sont fermées"}
          </h1>
          {parcours.length > 0 && (
            <ul className="mt-5 space-y-2 text-sm text-black/65">
              {parcours.map((p) => <li key={p.slug}><strong className="text-black/80">{p.nom}</strong> · {texteOuverture(p)}</li>)}
            </ul>
          )}
          <p className="mt-5 text-sm leading-7 text-black/60">Une question en attendant ? Écris-nous, on te répond avec plaisir.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/cours/parcours" className="rounded-full bg-primary px-6 py-3 text-sm font-semibold !text-white transition hover:bg-primary-strong">Découvrir les parcours</Link>
            <Link href="/contact" className="rounded-full border border-black/12 px-6 py-3 text-sm font-semibold text-black/70 transition hover:border-black/25">Nous contacter</Link>
          </div>
        </div>
      </main>
    );
  }

  // ─── FORMULAIRE ─────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-[rgb(239,244,239)] px-6 pb-20 pt-12 md:px-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs uppercase tracking-[0.26em] text-primary/80">Inscription · Parcours annuels</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-black sm:text-4xl">
          S&apos;inscrire en deux minutes
        </h1>
        <p className="mt-3 text-sm leading-7 text-black/60 sm:text-base">
          Commence par ces quelques infos. Ensuite, tu complètes le dossier
          à ton rythme, depuis ton espace.
        </p>
        {!connecte && (
          <p className="mt-2 text-sm text-black/50">
            Tu as déjà un compte ?{" "}
            <Link href="/connexion?next=/candidature" className="font-semibold text-primary hover:underline">Connecte-toi d&apos;abord</Link>
          </p>
        )}

        <form onSubmit={envoyer} className="mt-8 space-y-4" noValidate>

          {/* ── 1. QUI ── */}
          <Bloc numero={1} titre="Qui s'inscrit ?">
            {connecte ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {eleves.map((e) => (
                  <Choix key={e.id} actif={eleveId === e.id} onClick={() => setEleveId(e.id)}
                    titre={`${e.prenom} ${e.nom}`}
                    sousTitre={e.date_naissance ? `${ageAu(e.date_naissance) ?? "?"} ans à la rentrée` : "Date de naissance à compléter"} />
                ))}
                <Choix actif={eleveId === "nouveau"} onClick={() => setEleveId("nouveau")}
                  titre="+ Une autre personne" sousTitre="Ajouter un élève à ton foyer" />
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Choix actif={pourQui === "moi"} onClick={() => setPourQui("moi")} titre="Je m'inscris" sousTitre="C'est pour moi" />
                <Choix actif={pourQui === "enfant"} onClick={() => setPourQui("enfant")} titre="J'inscris mon enfant" sousTitre="Je suis le parent" />
              </div>
            )}

            {nouvelEleve && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label required>{pourQui === "enfant" ? "Prénom de l'enfant" : "Prénom"}</Label>
                  <input className={champ} autoComplete={pourQui === "enfant" ? "off" : "given-name"} value={prenom} onChange={(e) => setPrenom(e.target.value)} />
                </div>
                <div>
                  <Label required>{pourQui === "enfant" ? "Nom de l'enfant" : "Nom"}</Label>
                  <input className={champ} autoComplete={pourQui === "enfant" ? "off" : "family-name"} value={nom} onChange={(e) => setNom(e.target.value)} />
                </div>
              </div>
            )}

            {doitSaisirDate && (
              <div className="sm:max-w-[50%]">
                <Label required>Date de naissance</Label>
                <input type="date" className={champ} value={dateNaissance} onChange={(e) => setDateNaissance(e.target.value)} />
              </div>
            )}
          </Bloc>

          {/* ── 2. PARCOURS ── */}
          <Bloc numero={2} titre="Quel parcours ?">
            <div className="grid gap-2.5">
              {parcours.map((p) => p.ouvert ? (
                <Choix key={p.slug} actif={choisi?.slug === p.slug} onClick={() => choisirParcours(p.slug)} titre={p.nom} sousTitre={p.accroche ?? undefined} />
              ) : (
                <div key={p.slug} className="rounded-[16px] border border-dashed border-black/12 px-4 py-3.5">
                  <span className="block text-sm font-semibold text-black/45">{p.nom} · {texteOuverture(p)}</span>
                  {p.accroche && <span className="mt-0.5 block text-xs leading-5 text-black/45">{p.accroche}</span>}
                </div>
              ))}
            </div>
            <p className="text-xs text-black/45">
              <Link href="/cours/parcours" className="font-semibold text-primary hover:underline">Découvrir les parcours en détail</Link>
            </p>

            {choisi?.options.map((o) => (
              <label key={o.cle} className="flex cursor-pointer items-start gap-3 rounded-[16px] border px-4 py-3.5"
                style={{ borderColor: "rgba(185,151,83,0.35)", background: "rgba(185,151,83,0.07)" }}>
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[rgb(185,151,83)]" checked={options.includes(o.cle)} onChange={() => setOptions((x) => basculer(x, o.cle))} />
                <span>
                  <span className="block text-sm font-semibold text-black/80">Ajouter : {o.libelle} (+{euros(o.prix)})</span>
                  <span className="mt-0.5 block text-xs leading-5 text-black/50">En option, pour toute l&apos;année.</span>
                </span>
              </label>
            ))}

            {choisi && horsAge && (
              <p className="rounded-[14px] bg-[rgb(239,244,239)] px-4 py-3 text-sm leading-6 text-black/65">
                {prenomEleve || "L'élève"} aura {age} ans à la rentrée, et ce parcours s&apos;adresse aux{" "}
                {agesTexte(choisi.age_min, choisi.age_max)}.{" "}
                {tropJeune && choisi.age_sur_niveau
                  ? "On accepte plus jeune selon le niveau : la direction décidera avec toi à partir du dossier."
                  : "Tu peux tout de même envoyer ta demande : la direction en discutera avec toi."}
                {tropJeune && age !== null && age < 12 && (
                  <> Pour les 8–12 ans, il y a aussi l&apos;<strong>initiation</strong> le mercredi après-midi, et l&apos;<strong>éveil musical</strong> pour les 4–8 ans.</>
                )}
              </p>
            )}

            {dejaEnCours && (
              <p className="rounded-[14px] bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                Une demande est déjà en cours pour {prenomEleve} dans ce parcours.{" "}
                {dejaEnCours.statut === STATUT_DOSSIER_INCOMPLET
                  ? <Link href={`/candidature/dossier/${dejaEnCours.id}`} className="font-semibold underline">Reprendre son dossier</Link>
                  : <Link href="/plateforme/dashboard" className="font-semibold underline">Suivre sa candidature</Link>}
              </p>
            )}
          </Bloc>

          {/* ── 3. GROUPES ── */}
          <Bloc numero={3} titre="Quels groupes sont possibles ?">
            {!choisi ? (
              <p className="text-sm text-black/45">Choisis d&apos;abord un parcours.</p>
            ) : choisi.groupes.length === 0 ? (
              <p className="text-sm leading-6 text-black/60">Les horaires de ce parcours seront annoncés prochainement. Tu peux déjà envoyer ta demande.</p>
            ) : (
              <div>
                <p className="mb-3 text-xs leading-5 text-black/50">
                  Coche tous les groupes où {prenomEleve ? `${prenomEleve} peut` : "tu peux"} venir. Plus tu en coches, plus on a de
                  chances de te trouver une place. Les âges sont indicatifs : la direction confirme le groupe selon le niveau.
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {groupesAffiches.map((g) => {
                    const on = groupes.includes(g.id);
                    return (
                      <button key={g.id} type="button" onClick={() => setGroupes((x) => basculer(x, g.id))} aria-pressed={on}
                        className={`flex items-center gap-3 rounded-[16px] border px-4 py-3.5 text-left transition ${
                          on ? "border-primary bg-primary/6 ring-2 ring-primary/15" : "border-black/10 bg-white hover:border-black/20"
                        }`}>
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border text-xs ${
                          on ? "border-primary bg-primary !text-white" : "border-black/20"
                        }`}>{on ? "✓" : ""}</span>
                        <span>
                          <span className="block text-sm font-semibold text-black/80">{JOURS[g.jour - 1]} {horaireGroupe(g)}</span>
                          <span className="mt-0.5 block text-xs leading-5 text-black/50">
                            {[g.nom?.trim(), agesTexte(g.age_min, g.age_max)].filter(Boolean).join(" · ")}
                            {conseilles.includes(g) && <strong className="font-semibold text-primary"> · conseillé</strong>}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {groupesAffiches.length < choisi.groupes.length && (
                  <button type="button" onClick={() => setVoirTout(true)} className="mt-3 text-sm font-semibold text-primary hover:underline">
                    Voir les groupes des autres âges
                  </button>
                )}
              </div>
            )}
          </Bloc>

          {/* ── 4. CONTACT ── */}
          <Bloc numero={4} titre={connecte ? "Contact" : "Tes coordonnées"}>
            {!connecte && pourQui === "enfant" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label required>Ton prénom (parent)</Label>
                  <input className={champ} autoComplete="given-name" value={prenomParent} onChange={(e) => setPrenomParent(e.target.value)} />
                </div>
                <div>
                  <Label required>Ton nom</Label>
                  <input className={champ} autoComplete="family-name" value={nomParent} onChange={(e) => setNomParent(e.target.value)} />
                </div>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label required={!connecte}>Adresse mail</Label>
                {connecte ? (
                  <input className={`${champ} bg-black/[0.03] text-black/50`} value={connecte.email} disabled />
                ) : (
                  <input type="email" autoComplete="email" className={champ} placeholder="prenom@exemple.be" value={email} onChange={(e) => setEmail(e.target.value)} />
                )}
              </div>
              <div>
                <Label required={!connecte}>Téléphone</Label>
                <input type="tel" autoComplete="tel" className={champ} placeholder="+32 4XX XX XX XX" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
              </div>
            </div>
            {!connecte && (
              <p className="text-xs leading-5 text-black/45">
                On crée ton espace Crea&apos;Star avec cette adresse, sans mot de passe : tu te connectes avec un lien reçu par mail.
              </p>
            )}
          </Bloc>

          {/* Champ piège invisible pour les robots */}
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
            value={piege} onChange={(e) => setPiege(e.target.value)} />

          {erreur && <p className="rounded-[14px] bg-red-50 px-4 py-3 text-sm text-red-600">{erreur}</p>}

          <div className="rounded-[24px] bg-white p-6 text-center shadow-[0_4px_16px_rgba(16,16,16,0.04)]">
            <button type="submit" disabled={envoi}
              className="w-full rounded-full bg-primary px-6 py-4 text-sm font-semibold !text-white transition hover:bg-primary-strong disabled:opacity-50 sm:w-auto sm:px-12">
              {envoi ? "Envoi…" : "Envoyer ma demande"}
            </button>
            <p className="mt-3 text-xs leading-5 text-black/45">
              Inscription pour l&apos;année. Rien à payer maintenant : le paiement vient après l&apos;acceptation du dossier.
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}