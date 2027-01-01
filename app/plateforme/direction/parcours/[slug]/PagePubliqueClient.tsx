"use client";
// app/plateforme/direction/parcours/[slug]/PagePubliqueClient.tsx
// L'écran « Page publique » d'un parcours (30/12/2026). À gauche les blocs de la
// page (ordre, visible ou caché), à droite le bloc choisi. Tout s'enregistre tout
// seul en brouillon ; le site ne change qu'avec « Publier les changements ».

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, CheckCircle2, ExternalLink, ImagePlus, Plus, Trash2, XCircle } from "lucide-react";
import { estCours, estPonctuel, TYPES_PARCOURS, type TypeParcours } from "@/lib/catalogue";
import {
  anneeEcrite, ANNEES_MAX, anneeVide, BLOCS, BLOCS_COURS, CADRAGES, lecteurVideo, scolaireSuivante, STATUTS_EXPERIENCE,
  type AnneeProgramme, type PageParcours, type StatutExperience, type TypeBloc,
} from "@/lib/page-parcours";
import { appeler, boutonPrincipal, boutonSecondaire, Carte, champ, etiquette, VERT } from "../../planning/EditeurSeance";

type Choix = "entete" | TypeBloc;
type Enregistrement = "ok" | "attente" | "erreur";
const URL_API = "/api/direction/page-parcours";
const dateHeure = (iso: string) => new Date(iso).toLocaleString("fr-BE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" });

/** Réduit la photo avant l'envoi : une photo de téléphone est souvent trop lourde */
async function alleger(f: File): Promise<Blob> {
  try {
    const image = await createImageBitmap(f);
    const r = Math.min(1, 2000 / Math.max(image.width, image.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * r); toile.height = Math.round(image.height * r);
    toile.getContext("2d")!.drawImage(image, 0, 0, toile.width, toile.height);
    return await new Promise((ok) => toile.toBlob((b) => ok(b ?? f), "image/jpeg", 0.85));
  } catch { return f; }
}

const deplacer = <T,>(liste: T[], i: number, pas: number): T[] => {
  const j = i + pas;
  if (j < 0 || j >= liste.length) return liste;
  const l = [...liste]; [l[i], l[j]] = [l[j], l[i]];
  return l;
};

export default function PagePubliqueClient({ id, slug, nom, type, couleur, options, nbGroupes, visible, publieLe, aPublier, initiale }: {
  id: string; slug: string; nom: string; type: TypeParcours; couleur: string; options: string[]; nbGroupes: number;
  visible: boolean; publieLe: string | null; aPublier: boolean; initiale: PageParcours;
}) {
  const [page, setPage] = useState(initiale);
  const [choix, setChoix] = useState<Choix>("entete");
  const [enr, setEnr] = useState<Enregistrement>("ok");
  const [publie, setPublie] = useState({ le: publieLe, aFaire: aPublier });
  const [occupe, setOccupe] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const derniere = useRef(initiale);
  const sauvee = useRef(initiale);
  const file = useRef<Promise<unknown>>(Promise.resolve());

  // Un cours ou un atelier n'a pas tous les blocs d'un parcours (01/01/2027)
  const cours = estCours(type);
  const montres = page.blocs.filter((b) => !cours || BLOCS_COURS.includes(b.type));
  const libelleBloc = (t: TypeBloc) => (t === "horaires" && estPonctuel(type) ? "Dates" : BLOCS[t].label);
  const bouger = (i: number, pas: number) => {
    const ordre = deplacer(montres, i, pas);
    maj({ blocs: [...ordre, ...page.blocs.filter((b) => !montres.includes(b))] });
  };

  const dire = (ok: boolean, msg: string) => { setToast({ ok, msg }); setTimeout(() => setToast(null), 4000); };

  const maj = (p: Partial<PageParcours>) => {
    derniere.current = { ...derniere.current, ...p };
    setPage(derniere.current);
    setEnr("attente");
    setPublie((x) => ({ ...x, aFaire: true }));
  };

  /** Les envois passent l'un après l'autre : un ancien texte ne peut pas écraser un nouveau */
  const enregistrer = (): Promise<boolean> => {
    const suite = file.current.then(async () => {
      const p = derniere.current;
      if (p === sauvee.current) return true;
      try {
        await appeler(URL_API, { action: "enregistrer", parcours_id: id, page: p });
        sauvee.current = p;
        if (p === derniere.current) setEnr("ok");
        return true;
      } catch { setEnr("erreur"); return false; }
    });
    file.current = suite;
    return suite;
  };

  useEffect(() => {
    if (page === sauvee.current) return;
    const t = setTimeout(enregistrer, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => {
    const garder = (e: BeforeUnloadEvent) => { if (derniere.current !== sauvee.current) e.preventDefault(); };
    window.addEventListener("beforeunload", garder);
    return () => {
      window.removeEventListener("beforeunload", garder);
      if (derniere.current !== sauvee.current) enregistrer(); // départ vers un autre écran de l'espace direction
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apercu = async () => {
    const onglet = window.open("", "_blank"); // ouvert tout de suite, sinon le navigateur le bloque
    if (await enregistrer()) { if (onglet) onglet.location.href = `/cours/${cours ? "ateliers" : "parcours"}/${slug}?apercu=1`; }
    else { onglet?.close(); dire(false, "Le brouillon n'a pas pu être enregistré. Vérifie ta connexion."); }
  };

  const publier = async () => {
    setOccupe(true);
    const suite = file.current.then(async () => {
      const p = derniere.current;
      try {
        const d = await appeler(URL_API, { action: "publier", parcours_id: id, page: p });
        sauvee.current = p;
        const aJour = p === derniere.current;
        if (aJour) setEnr("ok");
        setPublie({ le: d.publie_at, aFaire: !aJour });
        dire(true, visible ? "Page publiée sur le site" : "Page publiée. Elle s'affichera quand la fiche sera « affichée sur le site ».");
      } catch (e) { dire(false, e instanceof Error ? e.message : "Publication impossible"); }
    });
    file.current = suite;
    await suite;
    setOccupe(false);
  };

  const etat = [
    enr === "erreur" ? "Brouillon non enregistré, vérifie ta connexion." : enr === "attente" ? "Enregistrement du brouillon…" : "Brouillon enregistré.",
    publie.aFaire ? (publie.le ? "Des changements attendent d'être publiés." : "Cette page n'a pas encore été publiée d'ici.") : `En ligne depuis le ${dateHeure(publie.le!)}.`,
    !visible ? cours ? "Ce cours est masqué sur le site." : "Le parcours est masqué sur le site." : "",
  ].filter(Boolean).join(" ");

  return (
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      {toast && (
        <div role="status" className="fixed right-6 z-[950] flex max-w-md items-center gap-2 rounded-[20px] px-5 py-3 text-sm font-semibold text-white shadow-lg"
          style={{ top: 100, background: toast.ok ? VERT : "rgb(200,40,40)" }}>
          {toast.ok ? <CheckCircle2 size={15} className="shrink-0" /> : <XCircle size={15} className="shrink-0" />} {toast.msg}
        </div>
      )}

      <Link href={`/plateforme/direction/parcours?p=${slug}`} className="text-sm font-medium underline-offset-4 hover:underline" style={{ color: VERT }}>Parcours, cours et ateliers</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          {cours && <p className="text-sm font-medium text-black/60">{TYPES_PARCOURS[type].label}</p>}
          <h1 className="text-3xl font-semibold tracking-tight text-black">{nom}</h1>
          <p role="status" className="mt-2 text-sm leading-6" style={{ color: enr === "erreur" ? "rgb(180,35,35)" : "rgba(0,0,0,0.6)" }}>{etat}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={apercu} className={boutonSecondaire}><ExternalLink size={14} /> Voir l&apos;aperçu</button>
          <button onClick={publier} disabled={occupe || !publie.aFaire} className={boutonPrincipal} style={{ background: VERT }}>
            {occupe ? "Publication…" : "Publier les changements"}
          </button>
        </div>
      </div>

      <nav aria-label={cours ? "Ce cours" : "Ce parcours"} className="mt-6 flex gap-7 border-b border-black/10">
        <Link href={`/plateforme/direction/parcours?p=${slug}`} className="pb-3 text-sm font-medium text-black/60 transition hover:text-black">Infos pratiques</Link>
        <span aria-current="page" className="-mb-px border-b-[3px] pb-3 text-sm font-semibold text-black" style={{ borderColor: VERT }}>Page publique</span>
      </nav>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* ── Les blocs ── */}
        <section>
          <h2 className="text-base font-semibold text-black">Les blocs de la page</h2>
          <p className="mb-3 mt-1 text-xs leading-5 text-black/55">Clique sur un bloc pour l&apos;écrire. Change l&apos;ordre avec les flèches, décoche pour cacher.</p>
          <ol className="overflow-hidden rounded-[16px] border border-black/10 bg-white">
            <li className="border-b border-black/5" style={{ background: choix === "entete" ? "rgb(233,242,237)" : "white" }}>
              <button onClick={() => setChoix("entete")} aria-pressed={choix === "entete"} className={`w-full py-3.5 pl-11 pr-3 text-left text-sm ${choix === "entete" ? "font-semibold" : ""}`}>Photo et accroche</button>
            </li>
            {montres.map((b, i) => {
              const nomBloc = libelleBloc(b.type);
              return (
                <li key={b.type} className="flex items-center border-b border-black/5 last:border-0" style={{ background: choix === b.type ? "rgb(233,242,237)" : "white" }}>
                  <input type="checkbox" checked={b.visible} aria-label={`Afficher « ${nomBloc} » sur la page`} className="ml-4 h-4 w-4 shrink-0" style={{ accentColor: VERT }}
                    onChange={(e) => maj({ blocs: page.blocs.map((x) => (x.type === b.type ? { ...x, visible: e.target.checked } : x)) })} />
                  <button onClick={() => setChoix(b.type)} aria-pressed={choix === b.type}
                    className={`min-w-0 flex-1 py-3.5 pl-3 text-left text-sm ${choix === b.type ? "font-semibold" : ""} ${b.visible ? "text-black" : "text-black/55"}`}>{nomBloc}</button>
                  <button onClick={() => bouger(i, -1)} disabled={i === 0} aria-label={`Monter « ${nomBloc} »`} className="p-2 text-black/50 hover:text-black disabled:opacity-20"><ArrowUp size={15} /></button>
                  <button onClick={() => bouger(i, 1)} disabled={i === montres.length - 1} aria-label={`Descendre « ${nomBloc} »`} className="mr-1 p-2 text-black/50 hover:text-black disabled:opacity-20"><ArrowDown size={15} /></button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* ── Le bloc choisi ── */}
        <div className="space-y-5">
          {choix !== "entete" && !page.blocs.find((b) => b.type === choix)?.visible && (
            <p className="rounded-[14px] px-4 py-3 text-sm" style={{ background: "rgb(246,237,216)", color: "rgb(100,72,20)" }}>Ce bloc est caché. Coche-le à gauche pour l&apos;afficher sur la page.</p>
          )}
          {choix === "entete" && <Entete page={page} maj={maj} nom={nom} cours={cours} erreur={(m) => dire(false, m)} />}
          {choix === "presentation" && <Presentation page={page} maj={maj} />}
          {choix === "programme" && <Programme page={page} maj={maj} couleur={couleur} />}
          {choix === "etapes" && (
            <Carte titre={BLOCS.etapes.label} sous={BLOCS.etapes.aide}>
              <div className="space-y-4">
                <Ligne label="Titre" value={page.etapesTitre} max={120} placeholder="ex. Comment naît un projet" onChange={(etapesTitre) => maj({ etapesTitre })} />
                <Zone label="Introduction (facultatif)" value={page.etapesIntro} max={600} onChange={(etapesIntro) => maj({ etapesIntro })} />
                <Liste nom="étape" liste={page.etapes} max={8} vide={{ titre: "", texte: "" }} onChange={(etapes) => maj({ etapes })}
                  rendu={(e, m) => <>
                    <Ligne label="Titre de l'étape" value={e.titre} max={100} onChange={(titre) => m({ titre })} />
                    <Zone label="Texte" value={e.texte} max={500} onChange={(texte) => m({ texte })} />
                  </>} />
              </div>
            </Carte>
          )}
          {choix === "experiences" && (
            <Carte titre={BLOCS.experiences.label} sous={BLOCS.experiences.aide}>
              <Liste nom="expérience" liste={page.experiences} max={20} vide={{ nom: "", texte: "", statut: "preparation" as StatutExperience }} onChange={(experiences) => maj({ experiences })}
                rendu={(e, m) => <>
                  <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
                    <Ligne label="Expérience" value={e.nom} max={100} placeholder="ex. Un clip vidéo" onChange={(nomExp) => m({ nom: nomExp })} />
                    <label><span className={etiquette}>Étiquette</span>
                      <select className={champ} value={e.statut} style={{ background: STATUTS_EXPERIENCE[e.statut].fond }} onChange={(ev) => m({ statut: ev.target.value as StatutExperience })}>
                        {Object.entries(STATUTS_EXPERIENCE).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                      </select></label>
                  </div>
                  <Zone label="Une phrase (facultatif)" value={e.texte} max={400} onChange={(texte) => m({ texte })} />
                </>} />
            </Carte>
          )}
          {choix === "video" && (
            <Carte titre={BLOCS.video.label} sous={BLOCS.video.aide}>
              <Ligne label="Lien de la vidéo" value={page.video} max={300} placeholder="https://www.youtube.com/watch?v=…" onChange={(video) => maj({ video })} />
              {page.video.trim() && (lecteurVideo(page.video)
                ? <div className="mt-4 aspect-video max-w-xl overflow-hidden rounded-[16px] bg-black"><iframe src={lecteurVideo(page.video)!} title="Aperçu de la vidéo" className="h-full w-full" allowFullScreen /></div>
                : <p className="mt-2 text-sm" style={{ color: "rgb(180,35,35)" }}>Ce lien n&apos;est pas reconnu. Colle l&apos;adresse d&apos;une vidéo YouTube ou Vimeo.</p>)}
            </Carte>
          )}
          {choix === "horaires" && (
            <Carte titre={libelleBloc("horaires")} sous={cours ? "Rempli tout seul avec les groupes ou les dates ouverts." : BLOCS.horaires.aide}>
              <p className="text-sm leading-6 text-black/70">
                {estPonctuel(type)
                  ? nbGroupes ? `${nbGroupes} date${nbGroupes > 1 ? "s" : ""} ouverte${nbGroupes > 1 ? "s" : ""} en ce moment.` : "Aucune date ouverte : la page dira que les dates arrivent."
                  : nbGroupes ? `${nbGroupes} groupe${nbGroupes > 1 ? "s" : ""} ouvert${nbGroupes > 1 ? "s" : ""} en ce moment.` : "Aucun groupe ouvert : la page dira que les horaires arrivent."}{" "}
                <Link href={`/plateforme/direction/parcours?p=${slug}`} className="font-semibold underline underline-offset-4" style={{ color: VERT }}>{estPonctuel(type) ? "Gérer les dates" : "Gérer les groupes"}</Link>
              </p>
            </Carte>
          )}
          {choix === "prix" && (
            <Carte titre={BLOCS.prix.label} sous={BLOCS.prix.aide}>
              <div className="space-y-4">
                <Ligne label="Précision sous le prix (facultatif)" value={page.prixNote} max={200} placeholder={cours ? "ex. Matériel compris" : "ex. Studio et artistes invités compris"} onChange={(prixNote) => maj({ prixNote })} />
                {options.length > 0 && <Zone label={`Ce que comprend l'option « ${options[0]} »`} value={page.optionTexte} max={500} onChange={(optionTexte) => maj({ optionTexte })} />}
                <Link href={`/plateforme/direction/parcours?p=${slug}`} className="inline-block text-sm font-semibold underline underline-offset-4" style={{ color: VERT }}>Modifier le prix ou les options</Link>
              </div>
            </Carte>
          )}
          {choix === "premium" && (
            <Carte titre={BLOCS.premium.label} sous={BLOCS.premium.aide}>
              <p className="text-sm leading-6 text-black/70">
                Ce bloc explique qu&apos;un élève inscrit dans un parcours rend tout son foyer Premium. Il est le même sur toutes les pages de parcours : rien à écrire ici.{" "}
                <Link href="/plateforme/direction/reglages" className="font-semibold underline underline-offset-4" style={{ color: VERT }}>Modifier les taux</Link>
              </p>
            </Carte>
          )}
          {choix === "questions" && (
            <Carte titre={BLOCS.questions.label} sous={cours ? "Tes questions s'affichent avant les questions communes (inscription, paiement, minimum d'inscrits)." : BLOCS.questions.aide}>
              <Liste nom="question" liste={page.questions} max={20} vide={{ question: "", reponse: "" }} onChange={(questions) => maj({ questions })}
                rendu={(q, m) => <>
                  <Ligne label="Question" value={q.question} max={200} onChange={(question) => m({ question })} />
                  <Zone label="Réponse" value={q.reponse} max={1500} onChange={(reponse) => m({ reponse })} />
                </>} />
            </Carte>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Petits champs ───────────────────────────────────────────────────────────

interface PropsChamp { label: string; value: string; max: number; placeholder?: string; onChange: (v: string) => void }
const Ligne = ({ label, value, max, placeholder, onChange }: PropsChamp) => (
  <label className="block"><span className={etiquette}>{label}</span>
    <input className={champ} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
);
const Zone = ({ label, value, max, placeholder, onChange, rows = 2 }: PropsChamp & { rows?: number }) => (
  <label className="block"><span className={etiquette}>{label}</span>
    <textarea className={`${champ} [field-sizing:content]`} rows={rows} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
);

/** Une liste d'éléments à ajouter, déplacer et retirer */
function Liste<T extends object>({ nom, liste, vide, max, onChange, rendu }: {
  nom: string; liste: T[]; vide: T; max: number; onChange: (l: T[]) => void; rendu: (x: T, maj: (p: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <div>
      {liste.map((x, i) => (
        <div key={i} className="flex gap-2 border-t border-black/10 py-4">
          <div className="min-w-0 flex-1 space-y-3">{rendu(x, (p) => onChange(liste.map((y, j) => (j === i ? { ...y, ...p } : y))))}</div>
          <div className="flex flex-col pt-5">
            <button type="button" onClick={() => onChange(deplacer(liste, i, -1))} disabled={i === 0} aria-label={`Monter : ${nom} ${i + 1}`} className="p-2 text-black/50 hover:text-black disabled:opacity-20"><ArrowUp size={15} /></button>
            <button type="button" onClick={() => onChange(deplacer(liste, i, 1))} disabled={i === liste.length - 1} aria-label={`Descendre : ${nom} ${i + 1}`} className="p-2 text-black/50 hover:text-black disabled:opacity-20"><ArrowDown size={15} /></button>
            <button type="button" onClick={() => onChange(liste.filter((_, j) => j !== i))} aria-label={`Retirer : ${nom} ${i + 1}`} className="p-2 text-black/50 hover:text-red-600"><Trash2 size={15} /></button>
          </div>
        </div>
      ))}
      {liste.length < max && (
        <button type="button" onClick={() => onChange([...liste, { ...vide }])} className="mt-2 inline-flex items-center gap-1.5 rounded-[12px] border border-dashed px-4 py-2.5 text-sm font-semibold" style={{ borderColor: VERT, color: VERT }}>
          <Plus size={14} /> Ajouter une {nom}
        </button>
      )}
    </div>
  );
}

// ── Les blocs les plus riches ───────────────────────────────────────────────

interface PropsBloc { page: PageParcours; maj: (p: Partial<PageParcours>) => void }

function Entete({ page, maj, nom, cours, erreur }: PropsBloc & { nom: string; cours: boolean; erreur: (m: string) => void }) {
  const [envoi, setEnvoi] = useState(false);
  const fichier = useRef<HTMLInputElement>(null);
  const envoyer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setEnvoi(true);
    try {
      const fd = new FormData();
      const image = await alleger(f);
      fd.append("file", image, image === f ? f.name : "photo.jpg");
      const r = await fetch("/api/direction/offres/photo", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "La photo n'a pas pu être envoyée");
      maj({ photo: d.url });
    } catch (err) { erreur(err instanceof Error ? err.message : "La photo n'a pas pu être envoyée"); }
    finally { setEnvoi(false); if (fichier.current) fichier.current.value = ""; }
  };
  return (
    <>
      <Carte titre="Photo et accroche" sous={cours ? "Le haut de la page, et la vignette dans la liste des cours et ateliers." : "Le haut de la page, et l'affiche du parcours sur l'accueil."}>
        <div className="space-y-4">
          <div className="relative aspect-[16/7] overflow-hidden rounded-[16px] bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.photo} alt="" className="h-full w-full object-cover" style={{ objectPosition: page.cadrage }} />
            <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 30%, rgba(8,16,13,0.8))" }} />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <p className="text-2xl font-semibold">{nom}{page.sousTitre.trim() && `, ${page.sousTitre.trim()}`}</p>
              <p className="mt-1 text-sm text-white/85">{page.accroche}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input ref={fichier} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={envoyer} />
            <button type="button" onClick={() => fichier.current?.click()} disabled={envoi} className={boutonSecondaire}><ImagePlus size={14} /> {envoi ? "Envoi…" : "Changer la photo"}</button>
            <label className="flex items-center gap-2 text-sm text-black/70">Partie à garder visible
              <select className={`${champ} !w-auto`} value={page.cadrage} onChange={(e) => maj({ cadrage: e.target.value })}>
                {CADRAGES.map((c) => <option key={c.valeur} value={c.valeur}>{c.label}</option>)}
              </select></label>
          </div>
          <Ligne label="Accroche" value={page.accroche} max={300} placeholder="Une phrase qui donne envie" onChange={(accroche) => maj({ accroche })} />
          <Ligne label={`Complément du titre (facultatif) : « ${nom}, … »`} value={page.sousTitre} max={60} placeholder="ex. la troupe" onChange={(sousTitre) => maj({ sousTitre })} />
        </div>
      </Carte>
      {!cours && <Carte titre="Dans le comparatif des parcours" sous="Quatre lignes pour aider les familles à choisir. Âges, jours et prix s'ajoutent tout seuls.">
        <div className="grid gap-4 md:grid-cols-2">
          {([["cree", "Ce que tu crées"], ["rythme", "Le rythme"], ["disciplines", "Les disciplines"], ["final", "En fin d'année"]] as const).map(([k, label]) => (
            <Zone key={k} label={label} value={page.comparatif[k]} max={200} onChange={(v) => maj({ comparatif: { ...page.comparatif, [k]: v } })} />
          ))}
        </div>
      </Carte>}
    </>
  );
}

function Presentation({ page, maj }: PropsBloc) {
  return (
    <Carte titre={BLOCS.presentation.label} sous={BLOCS.presentation.aide}>
      <div className="space-y-4">
        <Ligne label="Titre" value={page.titrePresentation} max={120} onChange={(titrePresentation) => maj({ titrePresentation })} />
        <Zone label="Texte" rows={5} value={page.presentation} max={5000} onChange={(presentation) => maj({ presentation })} />
        <div>
          <p className={etiquette}>Chiffres clés (6 maximum)</p>
          <Liste nom="ligne" liste={page.chiffres} max={6} vide={{ valeur: "", label: "" }} onChange={(chiffres) => maj({ chiffres })}
            rendu={(c, m) => (
              <div className="grid grid-cols-[110px_1fr] gap-3">
                <Ligne label="Chiffre" value={c.valeur} max={12} placeholder="2h" onChange={(valeur) => m({ valeur })} />
                <Ligne label="Ce qu'il veut dire" value={c.label} max={120} placeholder="de cours par semaine" onChange={(label) => m({ label })} />
              </div>
            )} />
        </div>
      </div>
    </Carte>
  );
}

function Programme({ page, maj, couleur }: PropsBloc & { couleur: string }) {
  const [scolaire, setScolaire] = useState(page.versionAffichee);
  const [rang, setRang] = useState(0);
  const version = page.versions.find((v) => v.scolaire === scolaire) ?? page.versions[0];
  const n = Math.min(rang, version.annees.length - 1);
  const annee = version.annees[n];
  const derniere = page.versions[page.versions.length - 1];
  const suivante = scolaireSuivante(derniere.scolaire);

  const majAnnees = (annees: AnneeProgramme[]) => maj({ versions: page.versions.map((v) => (v === version ? { ...v, annees } : v)) });
  const majAnnee = (p: Partial<AnneeProgramme>) => majAnnees(version.annees.map((a, i) => (i === n ? { ...a, ...p } : a)));

  return (
    <Carte titre={`Le programme sur ${version.annees.length} an${version.annees.length > 1 ? "s" : ""}`} sous={BLOCS.programme.aide}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-black/70">Programme de
            <select className={`${champ} !w-auto`} value={version.scolaire} onChange={(e) => { setScolaire(e.target.value); setRang(0); }}>
              {page.versions.map((v) => <option key={v.scolaire} value={v.scolaire}>{v.scolaire}{v.scolaire === page.versionAffichee ? " (sur le site)" : ""}</option>)}
            </select></label>
          {version.scolaire !== page.versionAffichee && <>
            <button type="button" className={boutonSecondaire} onClick={() => maj({ versionAffichee: version.scolaire })}>Montrer cette version sur le site</button>
            <button type="button" className="text-sm text-black/60 underline-offset-4 hover:text-red-600 hover:underline"
              onClick={() => { if (confirm(`Supprimer le programme de ${version.scolaire} ?`)) { maj({ versions: page.versions.filter((v) => v !== version) }); setScolaire(page.versionAffichee); setRang(0); } }}>Supprimer</button>
          </>}
          <button type="button" className="text-sm font-semibold underline-offset-4 hover:underline" style={{ color: VERT }}
            onClick={() => { maj({ versions: [...page.versions, { scolaire: suivante, annees: structuredClone(derniere.annees) }] }); setScolaire(suivante); setRang(0); }}>
            Préparer {suivante}
          </button>
        </div>
        {version.scolaire !== page.versionAffichee && <p className="text-sm text-black/60">Copie de travail : le site continue de montrer le programme de {page.versionAffichee}.</p>}

        <Zone label="Phrase d'introduction" value={page.programmeIntro} max={600} onChange={(programmeIntro) => maj({ programmeIntro })} />

        <div className="flex flex-wrap gap-2">
          {version.annees.map((a, i) => {
            const on = i === n;
            return (
              <button key={i} type="button" onClick={() => setRang(i)} aria-pressed={on} className="min-w-[110px] flex-1 rounded-[14px] border px-3 py-2.5 text-sm font-semibold transition"
                style={on ? { background: couleur, borderColor: couleur, color: "white" } : { borderColor: "rgba(0,0,0,0.15)", background: "white" }}>
                Année {i + 1}<span className="block text-xs font-normal">{anneeEcrite(a) ? "Sur la page" : "À écrire"}</span>
              </button>
            );
          })}
          {version.annees.length < ANNEES_MAX && (
            <button type="button" aria-label="Ajouter une année" onClick={() => { majAnnees([...version.annees, anneeVide()]); setRang(version.annees.length); }}
              className="rounded-[14px] border border-dashed border-black/25 px-4 text-black/60 hover:text-black"><Plus size={16} /></button>
          )}
        </div>

        <Zone label="Objectif de l'année" value={annee.objectif} max={400} placeholder="Ce que l'élève sait faire à la fin de l'année" onChange={(objectif) => majAnnee({ objectif })} />
        <div>
          <p className="text-sm font-semibold text-black">Objectifs par matière{n > 0 && <span className="font-normal text-black/60"> (facultatif)</span>}</p>
          <div className="mt-3">
            <Liste key={`${version.scolaire}-${n}`} nom="matière" liste={annee.matieres} max={15} vide={{ nom: "", quand: "", objectif: "" }} onChange={(matieres) => majAnnee({ matieres })}
              rendu={(m, set) => (
                <div className="grid gap-3 md:grid-cols-[1fr_1.6fr]">
                  <div className="space-y-3">
                    <Ligne label="Matière" value={m.nom} max={80} onChange={(nom) => set({ nom })} />
                    <Ligne label="Quand" value={m.quand} max={80} placeholder="ex. Janvier et février" onChange={(quand) => set({ quand })} />
                  </div>
                  <Zone label="Objectif" rows={4} value={m.objectif} max={400} onChange={(objectif) => set({ objectif })} />
                </div>
              )} />
          </div>
          {n > 0 && annee.matieres.length === 0 && version.annees[n - 1].matieres.length > 0 && (
            <button type="button" className="ml-3 text-sm font-semibold underline-offset-4 hover:underline" style={{ color: VERT }}
              onClick={() => majAnnee({ matieres: version.annees[n - 1].matieres.map((m) => ({ nom: m.nom, quand: m.quand, objectif: "" })) })}>
              Reprendre les matières de l&apos;année {n}
            </button>
          )}
        </div>
        <Ligne label="Projet de fin d'année" value={annee.projet} max={300} placeholder="Concert, spectacle, enregistrement…" onChange={(projet) => majAnnee({ projet })} />
        {version.annees.length > 1 && n === version.annees.length - 1 && (
          <button type="button" className="text-sm text-black/60 underline-offset-4 hover:text-red-600 hover:underline"
            onClick={() => { if (!anneeEcrite(annee) || confirm(`Retirer l'année ${n + 1} et son contenu ?`)) { majAnnees(version.annees.slice(0, -1)); setRang(n - 1); } }}>
            Retirer l&apos;année {n + 1}
          </button>
        )}
      </div>
    </Carte>
  );
}