// lib/questions-parcours.ts
// Questions communes à tous les parcours (30/12/2026). Elles s'affichent après
// les questions propres à chaque parcours, écrites dans son onglet « Page publique ».

import { A_PROPOS } from "@/lib/navigation";

export interface QuestionParcours { question: string; reponse: string; lien?: { href: string; label: string } }
export interface ReglagesPrix { acompte: number; enUneFois: number; menage: number; premium: number }

/** Mène à la page Bourse dès qu'elle existe, à la page Contact en attendant */
export const lienBourse = () =>
  A_PROPOS.flatMap((g) => g.liens).some((l) => l.href === "/bourse" && l.pret)
    ? { href: "/bourse", label: "Découvrir la Bourse Crea'Star" }
    : { href: "/contact", label: "Nous parler de la Bourse Crea'Star" };

export const questionsCommunes = (r: ReglagesPrix): QuestionParcours[] => [
  { question: "L'âge des groupes est-il strict ?", reponse: "Non, il est indicatif. La direction place chacun selon son âge, son niveau et son aisance dans le groupe." },
  { question: "Est-ce que je peux suivre deux parcours ?", reponse: "Oui, si leurs horaires ne se chevauchent pas. Fais une demande par parcours, et on vérifie avec toi que les groupes sont compatibles." },
  { question: "Et si j'arrête en cours d'année ?", reponse: "L'inscription vaut pour toute l'année, parce que chaque élève a sa place dans le projet. Tu peux arrêter à la fin de la 1re ou de la 2e période en nous prévenant par écrit. Après, les rôles sont distribués et l'année est due." },
  { question: "Comment se passe le paiement ?", reponse: `Rien à payer pour envoyer ta demande. Si elle est acceptée, un acompte de ${r.acompte} % réserve ta place. Une fois ton groupe confirmé, tu règles le reste en 4 fois, ou en une fois avec ${r.enUneFois} % de réduction.` },
  { question: "Je n'ai pas les moyens : est-ce que je peux quand même m'inscrire ?", reponse: "Oui, parles-en avec nous. La Bourse Crea'Star soutient les élèves motivés pour qui le prix serait un frein.", lien: lienBourse() },
];

/** Questions communes aux cours et ateliers (01/01/2027) : inscription directe, sans dossier */
export const questionsCours = (r: ReglagesPrix, c: { annuel: boolean; minimum: boolean }): QuestionParcours[] => [
  { question: "Faut-il un dossier ou une audition ?", reponse: "Non. Tu choisis, tu paies en ligne et ta place est réservée." },
  { question: "Comment se passe le paiement ?", reponse: c.annuel
    ? `En ligne, au choix : en une fois avec ${r.enUneFois} % de réduction, ou en 4 fois. Dans ce cas, tu paies le premier quart à l'inscription et les trois autres avant les périodes de cours suivantes.`
    : "En ligne et en une fois, au moment de l'inscription." },
  ...(c.minimum ? [{ question: "Et s'il n'y a pas assez d'inscrits ?", reponse: "Le minimum pour ouvrir et le jour de la décision sont indiqués avec les horaires. Si le minimum n'est pas atteint ce jour-là, on te prévient et on te rembourse en entier." }] : []),
  { question: "Et si je ne peux plus venir ?", reponse: "Une inscription payée n'est pas remboursable. Si ta situation est exceptionnelle, écris à la direction : elle regarde chaque demande.", lien: { href: "/contact", label: "Nous écrire" } },
  { question: "Je n'ai pas les moyens : est-ce que je peux quand même m'inscrire ?", reponse: "Parles-en avec nous avant de t'inscrire : on cherche une solution ensemble.", lien: { href: "/contact", label: "Nous écrire" } },
];