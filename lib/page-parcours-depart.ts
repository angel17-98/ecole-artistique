// lib/page-parcours-depart.ts
// Contenu de départ des pages de parcours (30/12/2026). Il sert UNIQUEMENT tant
// qu'une page n'a pas été publiée depuis Direction → Parcours & groupes → Page
// publique. Ensuite, tout vient de là : inutile de modifier ce fichier.

import { anneeVide, normaliserPage, PREMIERE_ANNEE_SCOLAIRE, TYPES_BLOC, type PageParcours, type TypeBloc } from "@/lib/page-parcours";

const blocs = (...caches: TypeBloc[]) => TYPES_BLOC.map((type) => ({ type, visible: !caches.includes(type) }));
const INTRO_ANNEES = "Tout le monde commence en année 1. À partir de septembre 2028, une audition permettra d'entrer directement en année 2.";

const DEPART: Record<string, Partial<PageParcours>> = {
  "full-artist": {
    blocs: blocs("etapes", "video"),
    accroche: "Ta musique, tes chansons, ta façon d'être sur scène.",
    photo: "/programmes/full-artist.jpg",
    cadrage: "center top",
    titrePresentation: "Tu crées ton identité d'artiste",
    presentation:
      "Le parcours de celles et ceux qui veulent construire leur identité artistique : trouver leur voix, écrire et composer leur musique, l'enregistrer en studio et la défendre sur scène.",
    chiffres: [
      { valeur: "2h", label: "de cours par semaine, dont 1h de chant" },
      { valeur: "+ 2h", label: "de travail collectif toutes les deux semaines" },
      { valeur: "2", label: "artistes invités par an" },
      { valeur: "1", label: "concert monté par le groupe" },
    ],
    programmeIntro: INTRO_ANNEES,
    versions: [{
      scolaire: PREMIERE_ANNEE_SCOLAIRE,
      annees: [{
        objectif: "",
        matieres: [
          { nom: "Chant", quand: "Toute l'année", objectif: "Le fil rouge : 1h chaque semaine, pour trouver ta voix et la faire progresser." },
          { nom: "Écriture & composition", quand: "Septembre à décembre", objectif: "Tu écris tes textes et tes mélodies. Les meilleures idées deviennent déjà des chansons du concert." },
          { nom: "Théâtre, impro & expression corporelle", quand: "Janvier et février", objectif: "Jouer, oser, se sentir bien quand on te regarde. Du mouvement, pas de la danse technique." },
          { nom: "Expression scénique", quand: "Mars à mai", objectif: "Présence, regard, intention : tout converge vers le concert de fin d'année." },
        ],
        projet: "Un concert monté par le groupe, avec vos propres chansons",
      }, anneeVide(), anneeVide(), anneeVide()],
    }],
    experiences: [
      { nom: "Le studio d'enregistrement", texte: "Chaque année, le groupe enregistre son hymne.", statut: "compris" },
      { nom: "Deux artistes invités par an", texte: "Des artistes et des professionnels du métier partagent leur expérience avec le groupe.", statut: "compris" },
    ],
    prixNote: "Studio d'enregistrement et artistes invités compris",
    comparatif: {
      cree: "Ta musique et ton univers d'artiste",
      rythme: "1h de chant + 1h d'une autre discipline, et 2h de travail collectif toutes les deux semaines",
      disciplines: "Chant, écriture & composition, théâtre & expression corporelle, expression scénique",
      final: "Un vrai concert, avec tes propres tableaux",
    },
  },

  "comedie-musicale": {
    blocs: blocs("etapes", "experiences", "video"),
    accroche: "Le texte, l'histoire, la mise en scène, puis l'interprétation.",
    photo: "/programmes/comedie-musicale.jpg",
    cadrage: "center top",
    titrePresentation: "Tu crées ta comédie musicale",
    presentation:
      "Le parcours de celles et ceux qui veulent créer leur propre comédie musicale : inventer l'histoire avec le groupe, l'écrire, la mettre en scène, puis la jouer en chantant et en dansant.",
    chiffres: [
      { valeur: "2h", label: "de cours par semaine" },
      { valeur: "4", label: "disciplines en alternance" },
      { valeur: "+ 2h", label: "de travail collectif toutes les deux semaines" },
      { valeur: "1", label: "comédie musicale écrite et jouée par le groupe" },
    ],
    programmeIntro: INTRO_ANNEES,
    versions: [{
      scolaire: PREMIERE_ANNEE_SCOLAIRE,
      annees: [{
        objectif: "",
        matieres: [
          { nom: "Chant", quand: "Une semaine sur deux", objectif: "Tu travailles ta voix, seul·e et avec le groupe." },
          { nom: "Écriture & mise en scène", quand: "Une semaine sur deux", objectif: "Tu écris les scènes et tu construis les personnages avec le groupe." },
          { nom: "Danse", quand: "Une semaine sur deux", objectif: "Les chorégraphies de la pièce, et ce qu'il faut pour chanter en bougeant." },
          { nom: "Théâtre", quand: "Une semaine sur deux", objectif: "Tenir un rôle, écouter tes partenaires, faire passer une émotion." },
          { nom: "Coaching scénique et répétitions", quand: "En fin d'année", objectif: "L'écriture laisse la place aux répétitions, jusqu'à la première." },
        ],
        projet: "Votre comédie musicale, jouée devant un public",
      }, anneeVide(), anneeVide(), anneeVide()],
    }],
    optionTexte: "Le studio d'enregistrement et les deux interventions d'artistes invités du Full Artist, pour enregistrer les chansons de ta comédie musicale. Places limitées.",
    comparatif: {
      cree: "Une comédie musicale : le texte, l'histoire, les rôles",
      rythme: "2h par semaine en alternance, et 2h de travail collectif toutes les deux semaines",
      disciplines: "Chant, danse, théâtre, écriture & mise en scène, coaching scénique",
      final: "Ta comédie musicale, jouée devant un public",
    },
  },

  "stage-dancer": {
    blocs: blocs("programme", "experiences", "video"),
    sousTitre: "la troupe",
    accroche: "Tu danses pour des artistes, sur de vrais projets, jusqu'à la scène.",
    photo: "/hero-studio-9.jpg",
    titrePresentation: "Le métier de danseur de troupe, de l'intérieur",
    presentation:
      "Ici, pas de cours de technique. Tu viens avec un bon niveau et tu apprends à travailler comme les danseurs qui accompagnent les chanteurs en concert : comprendre une chanson, créer à plusieurs, t'adapter et répéter jusqu'au spectacle.",
    chiffres: [
      { valeur: "1h30", label: "par semaine, le même jour que le Full Artist" },
      { valeur: "20", label: "danseurs et danseuses maximum par groupe" },
      { valeur: "1", label: "concert avec les Full Artist" },
    ],
    etapesTitre: "Comment naît un projet",
    etapes: [
      { titre: "Une chanson arrive", texte: "Un élève Full Artist présente son titre et ce qu'il veut raconter." },
      { titre: "La troupe crée", texte: "Vous imaginez la chorégraphie ensemble, dans le style du morceau." },
      { titre: "On répète avec l'artiste", texte: "Placements, regards, énergie : la danse sert la chanson." },
      { titre: "Vous montez sur scène", texte: "En fin d'année, la troupe danse au concert, devant un public." },
    ],
    comparatif: {
      cree: "Les chorégraphies des projets des Full Artist",
      rythme: "1h30 de danse et de création par semaine",
      disciplines: "Danse, tous styles, et chorégraphie",
      final: "Le concert, avec les Full Artist",
    },
  },
};

// Repris de l'ancienne page Éveil musical (01/01/2027)
DEPART["eveil-musical"] = {
  blocs: blocs("programme", "experiences", "video"),
  accroche: "Découvrir la musique, le rythme et l'expression par le jeu, sans solfège et sans pression.",
  photo: "/offres/eveil-musical.jpg",
  titrePresentation: "Une première aventure artistique",
  presentation: "L'éveil musical installe chez l'enfant un rapport naturel, joyeux et confiant à la musique, au rythme et à l'expression de soi.\n\nTout passe par le jeu, l'imitation et le mouvement. L'enfant écoute, ressent, imite, invente, sans jamais avoir l'impression d'être évalué ou comparé.",
  etapesTitre: "Ce qu'on explore ensemble",
  etapes: [
    { titre: "Écouter", texte: "Percussions corporelles, instruments simples, comptines rythmées : l'enfant explore les sons avec curiosité." },
    { titre: "Bouger", texte: "La musique se ressent dans le corps avant de se comprendre. On travaille le tempo et la coordination en jouant." },
    { titre: "Chanter", texte: "Chansons, rondes, jeux vocaux : chanter ensemble donne confiance et apprend à écouter les autres." },
    { titre: "Créer", texte: "Petites improvisations et mélodies inventées : un espace de liberté, pas un cours de solfège déguisé." },
  ],
  questions: [
    { question: "Mon enfant doit-il savoir lire ?", reponse: "Non. Tout passe par l'oral, le jeu et l'imitation." },
    { question: "Les parents restent-ils pendant le cours ?", reponse: "Cela dépend de l'âge. Pour les plus petits, la présence d'un parent peut être encouragée. On te le précise à l'inscription." },
    { question: "Et après l'éveil musical ?", reponse: "C'est une porte d'entrée naturelle vers un parcours Full Artist ou Comédie musicale, dès l'âge requis." },
  ],
};

/** La page d'un parcours jamais publiée : contenu de départ, sinon ce que dit sa fiche */
export function pageDeDepart(p: { slug: string; accroche: string | null; description: string | null }): PageParcours {
  const d = DEPART[p.slug];
  return normaliserPage({
    ...(d ?? { blocs: blocs("programme", "etapes", "experiences", "video") }),
    // Les textes déjà écrits dans la fiche du parcours passent avant ceux d'ici
    accroche: p.accroche?.trim() || d?.accroche || "",
    presentation: p.description?.trim() || d?.presentation || "",
  });
}