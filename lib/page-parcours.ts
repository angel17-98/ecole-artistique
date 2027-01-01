// lib/page-parcours.ts
// La page publique d'un parcours (30/12/2026) : types, libellés et nettoyage,
// communs au navigateur et au serveur. Le contenu s'écrit dans Direction →
// Parcours & groupes → Page publique et vit dans la table catalogue_pages.

export type TypeBloc = "presentation" | "programme" | "etapes" | "experiences" | "video" | "horaires" | "prix" | "premium" | "questions";
export type StatutExperience = "compris" | "preparation" | "opportunites";

export interface Matiere { nom: string; quand: string; objectif: string }
export interface AnneeProgramme { objectif: string; matieres: Matiere[]; projet: string }
/** Le programme complet du parcours, tel qu'il vaut pour une année scolaire */
export interface VersionProgramme { scolaire: string; annees: AnneeProgramme[] }
export interface Experience { nom: string; texte: string; statut: StatutExperience }

export interface PageParcours {
  /** Ordre et visibilité des blocs. La photo et l'accroche restent toujours en haut. */
  blocs: { type: TypeBloc; visible: boolean }[];
  sousTitre: string;
  accroche: string;
  photo: string;
  cadrage: string;
  titrePresentation: string;
  presentation: string;
  chiffres: { valeur: string; label: string }[];
  programmeIntro: string;
  versions: VersionProgramme[];
  /** Année scolaire de la version montrée sur le site */
  versionAffichee: string;
  etapesTitre: string;
  etapesIntro: string;
  etapes: { titre: string; texte: string }[];
  experiences: Experience[];
  video: string;
  prixNote: string;
  optionTexte: string;
  questions: { question: string; reponse: string }[];
  comparatif: { cree: string; rythme: string; disciplines: string; final: string };
}

export const BLOCS: Record<TypeBloc, { label: string; aide: string }> = {
  presentation: { label: "Présentation", aide: "Ce que l'élève vient chercher, et les chiffres clés." },
  programme:    { label: "Programme par année", aide: "Les objectifs de chaque année. Une année sans contenu n'apparaît pas sur le site." },
  etapes:       { label: "Comment ça se passe", aide: "Des étapes dans l'ordre, par exemple le chemin d'un projet de la troupe." },
  experiences:  { label: "Expériences", aide: "L'étiquette dit aux familles ce qui est sûr et ce qui ne l'est pas encore." },
  video:        { label: "Vidéo", aide: "Colle le lien d'une vidéo YouTube ou Vimeo." },
  horaires:     { label: "Horaires et groupes", aide: "Rempli tout seul avec les groupes ouverts du parcours." },
  prix:         { label: "Prix et inscription", aide: "Le prix, les options et l'état des inscriptions viennent des infos pratiques." },
  premium:      { label: "Statut Premium", aide: "Les avantages du foyer, remplis tout seuls. Les taux des cours et ateliers se changent dans Réglages." },
  questions:    { label: "Questions fréquentes", aide: "Tes questions s'affichent avant les questions communes à tous les parcours (âge, paiement, Bourse…)." },
};
export const TYPES_BLOC = Object.keys(BLOCS) as TypeBloc[];
/** Un cours ou un atelier n'a ni programme sur 4 ans, ni expériences (01/01/2027) */
export const BLOCS_COURS: TypeBloc[] = ["presentation", "etapes", "video", "horaires", "prix", "questions"];

export const STATUTS_EXPERIENCE: Record<StatutExperience, { label: string; couleur: string; fond: string }> = {
  compris:      { label: "Compris cette année", couleur: "rgb(22,92,71)", fond: "rgb(227,240,233)" },
  preparation:  { label: "En préparation", couleur: "rgb(185,151,83)", fond: "rgb(246,237,216)" },
  opportunites: { label: "Selon les opportunités", couleur: "rgb(140,148,140)", fond: "white" },
};

export const CADRAGES = [
  { valeur: "center top", label: "Haut" },
  { valeur: "center", label: "Centre" },
  { valeur: "center bottom", label: "Bas" },
];

export const PHOTO_PAR_DEFAUT = "/home-page-2.jpg";
export const PREMIERE_ANNEE_SCOLAIRE = "2027-2028";
export const ANNEES_MAX = 8;

export const anneeVide = (): AnneeProgramme => ({ objectif: "", matieres: [], projet: "" });
export const anneeEcrite = (a: AnneeProgramme) => !!a.objectif || !!a.projet || a.matieres.some((m) => m.nom && m.objectif);
/** « 2027-2028 » → « 2028-2029 » */
export const scolaireSuivante = (s: string) => { const a = Number(s.slice(0, 4)); return `${a + 1}-${a + 2}`; };
export const versionPublique = (p: PageParcours): VersionProgramme =>
  p.versions.find((v) => v.scolaire === p.versionAffichee) ?? p.versions[0];

/** Lien YouTube ou Vimeo → adresse du lecteur. null = lien non reconnu. */
export function lecteurVideo(lien: string): string | null {
  const yt = lien.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vi = lien.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+)|\?h=([0-9a-f]+))?/);
  if (vi) { const h = vi[2] ?? vi[3]; return `https://player.vimeo.com/video/${vi[1]}${h ? `?h=${h}` : ""}`; }
  return null;
}

/**
 * Remet un contenu en ordre : champs manquants remplis, textes coupés à une
 * longueur raisonnable, blocs tous présents une seule fois. Utilisé à la lecture
 * comme à l'enregistrement : une page abîmée ne peut pas casser le site.
 * Les espaces de fin sont gardés (sinon on ne pourrait pas taper un mot après l'autre).
 */
export function normaliserPage(brut: unknown): PageParcours {
  const o = (brut && typeof brut === "object" ? brut : {}) as Record<string, any>;
  const t = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
  const l = (v: unknown, max: number): any[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object").slice(0, max) : []);

  // Aucun bloc enregistré : tout est visible. Sinon, un type ajouté plus tard au site arrive caché.
  const neuf = l(o.blocs, 1).length === 0;
  const blocs: PageParcours["blocs"] = [];
  for (const b of l(o.blocs, 30)) {
    if (TYPES_BLOC.includes(b.type) && !blocs.some((x) => x.type === b.type)) blocs.push({ type: b.type, visible: b.visible !== false });
  }
  // « Statut Premium » (01/01/2027) s'ajoute visible, juste après le prix, même sur une page déjà publiée
  if (!neuf && !blocs.some((x) => x.type === "premium")) {
    const i = blocs.findIndex((x) => x.type === "prix");
    blocs.splice(i < 0 ? blocs.length : i + 1, 0, { type: "premium", visible: true });
  }
  for (const type of TYPES_BLOC) if (!blocs.some((x) => x.type === type)) blocs.push({ type, visible: neuf });

  const versions: VersionProgramme[] = [];
  for (const v of l(o.versions, 12)) {
    if (!/^\d{4}-\d{4}$/.test(v.scolaire) || versions.some((x) => x.scolaire === v.scolaire)) continue;
    const annees = l(v.annees, ANNEES_MAX).map((a) => ({
      objectif: t(a.objectif, 400),
      matieres: l(a.matieres, 15).map((m) => ({ nom: t(m.nom, 80), quand: t(m.quand, 80), objectif: t(m.objectif, 400) })),
      projet: t(a.projet, 300),
    }));
    versions.push({ scolaire: v.scolaire, annees: annees.length ? annees : [anneeVide()] });
  }
  if (!versions.length) versions.push({ scolaire: PREMIERE_ANNEE_SCOLAIRE, annees: [anneeVide()] });
  versions.sort((a, b) => a.scolaire.localeCompare(b.scolaire));

  const photo = t(o.photo, 500);
  return {
    blocs,
    sousTitre: t(o.sousTitre, 60),
    accroche: t(o.accroche, 300),
    photo: /^(https:\/\/|\/(?!\/))\S+$/.test(photo) ? photo : PHOTO_PAR_DEFAUT,
    cadrage: CADRAGES.some((c) => c.valeur === o.cadrage) ? o.cadrage : "center",
    titrePresentation: t(o.titrePresentation, 120),
    presentation: t(o.presentation, 5000),
    chiffres: l(o.chiffres, 6).map((c) => ({ valeur: t(c.valeur, 12), label: t(c.label, 120) })),
    programmeIntro: t(o.programmeIntro, 600),
    versions,
    versionAffichee: versions.some((v) => v.scolaire === o.versionAffichee) ? o.versionAffichee : versions[0].scolaire,
    etapesTitre: t(o.etapesTitre, 120),
    etapesIntro: t(o.etapesIntro, 600),
    etapes: l(o.etapes, 8).map((e) => ({ titre: t(e.titre, 100), texte: t(e.texte, 500) })),
    experiences: l(o.experiences, 20).map((e) => ({
      nom: t(e.nom, 100), texte: t(e.texte, 400),
      statut: (e.statut in STATUTS_EXPERIENCE ? e.statut : "opportunites") as StatutExperience,
    })),
    video: t(o.video, 300),
    prixNote: t(o.prixNote, 200),
    optionTexte: t(o.optionTexte, 500),
    questions: l(o.questions, 20).map((q) => ({ question: t(q.question, 200), reponse: t(q.reponse, 1500) })),
    comparatif: {
      cree: t(o.comparatif?.cree, 200), rythme: t(o.comparatif?.rythme, 200),
      disciplines: t(o.comparatif?.disciplines, 200), final: t(o.comparatif?.final, 200),
    },
  };
}