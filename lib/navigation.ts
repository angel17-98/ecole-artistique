// lib/navigation.ts
// Liens du menu du site public (18/11/2026), lus par Header.tsx ET Footer.tsx.
//
// Pour ajouter, retirer ou renommer un lien : c'est ici, et nulle part ailleurs.
// Un lien marqué `pret: false` est caché partout (menu, mobile, pied de page)
// tant que sa page n'existe pas : il suffit de passer `pret: true` le jour où
// la page est en ligne. Ça évite les liens morts.

export interface LienNav {
  href: string;
  label: string;
  /** Petite ligne sous le lien dans les menus déroulants (facultatif) */
  description?: string;
  /** false = page pas encore créée → lien caché */
  pret: boolean;
}

export interface GroupeNav {
  /** Titre de la rubrique dans le menu déroulant (facultatif) */
  titre?: string;
  liens: LienNav[];
}

// ─── L'ÉCOLE ────────────────────────────────────────────────────────────────

export const A_PROPOS: GroupeNav[] = [
  {
    titre: "Nous connaître",
    liens: [
      { href: "/a-propos/notre-ecole",  label: "Notre école",          pret: true },
      { href: "/a-propos/notre-equipe", label: "Notre équipe",         pret: true },
      { href: "/actualites",            label: "Actualités",           pret: true },
      { href: "/faq",                   label: "Questions fréquentes", pret: true },
      { href: "/contact",               label: "Contact et accès",     pret: true },
    ],
  },
  {
    titre: "Soutenir les talents",
    liens: [
      { href: "/bourse",      label: "La Bourse Crea'Star",     pret: false },
      { href: "/partenaires", label: "Partenaires et sponsors", pret: false },
    ],
  },
];

// ─── LE MENU (validé par Angélie le 01/01/2027) ──────────────────────────────
// L'école · Parcours Crea'Star · Ateliers et stages · Cours individuels · Location

export interface RubriqueNav {
  label: string;
  /** Page de la rubrique. Sans groupes, c'est un lien direct. */
  href: string;
  groupes: GroupeNav[];
}

/** Un parcours affiché sur le site, lu dans l'espace direction par app/layout.tsx */
export interface ParcoursMenu { slug: string; nom: string; accroche: string | null }

const CALENDRIER: LienNav = { href: "/cours/calendrier", label: "Calendrier des parcours", pret: true };
const AGENDA: LienNav = { href: "/cours/ateliers/agenda", label: "Agenda des ateliers", pret: true };
const LOCATION: LienNav = { href: "/locations", label: "Location", pret: false };

export function menuDuSite(parcours: ParcoursMenu[]): RubriqueNav[] {
  const rubriques: (RubriqueNav & { pret: boolean })[] = [
    { label: "L'école", href: "/a-propos", groupes: A_PROPOS, pret: true },
    {
      label: "Parcours Crea'Star", href: "/cours/parcours", pret: true,
      groupes: [
        { titre: "Les parcours", liens: parcours.map((p) => ({ href: `/cours/parcours/${p.slug}`, label: p.nom, description: p.accroche ?? undefined, pret: true })) },
        {
          titre: "Pour choisir",
          liens: [
            { href: "/cours/parcours", label: "Comparer les parcours", pret: true },
            CALENDRIER,
            { href: "/cours/parcours#premium", label: "Avantages Premium", pret: true },
          ],
        },
      ],
    },
    {
      label: "Ateliers et stages", href: "/cours/ateliers", pret: true,
      groupes: [
        {
          titre: "Par format",
          liens: [
            { href: "/cours/ateliers?format=annee",  label: "À l'année",           description: "Un rendez-vous chaque semaine", pret: true },
            { href: "/cours/ateliers?format=module", label: "En module",           description: "Quelques semaines sur un thème", pret: true },
            { href: "/cours/ateliers?format=stage",  label: "Stages et workshops", description: "Un jour ou une semaine", pret: true },
          ],
        },
        {
          titre: "Pour choisir",
          liens: [
            { href: "/cours/ateliers", label: "Tout voir", pret: true },
            AGENDA,
            { href: "/cours/ateliers#proposer", label: "Proposer un atelier", pret: true },
          ],
        },
      ],
    },
    { label: "Cours individuels", href: "/cours/cours-individuels", groupes: [], pret: true },
    { label: LOCATION.label, href: LOCATION.href, groupes: [], pret: LOCATION.pret },
  ];
  return rubriques.filter((r) => r.pret).map(({ label, href, groupes }) => ({ label, href, groupes: groupesPrets(groupes) }));
}

/** Bouton « S'inscrire » toujours visible : la page où l'on choisit quoi */
export const LIEN_INSCRIPTION = { href: "/inscriptions", label: "S'inscrire" };

// ─── PIED DE PAGE ────────────────────────────────────────────────────────────

export const PIED: GroupeNav[] = [
  {
    titre: "Nos offres",
    liens: [
      { href: "/cours/parcours",          label: "Parcours Crea'Star", pret: true },
      { href: "/cours/ateliers",          label: "Ateliers et stages", pret: true },
      { href: "/cours/cours-individuels", label: "Cours individuels",  pret: true },
      LOCATION,
    ],
  },
  {
    titre: "Infos pratiques",
    liens: [CALENDRIER, AGENDA, { href: "/faq", label: "Questions fréquentes", pret: true }, { href: "/contact", label: "Contact et accès", pret: true }],
  },
  {
    titre: "L'école",
    liens: [
      { href: "/a-propos/notre-ecole",  label: "Notre école",  pret: true },
      { href: "/a-propos/notre-equipe", label: "Notre équipe", pret: true },
      { href: "/actualites",            label: "Actualités",   pret: true },
    ],
  },
  {
    titre: "Soutenir",
    liens: [
      { href: "/bourse",      label: "La Bourse Crea'Star", pret: false },
      { href: "/partenaires", label: "Devenir partenaire",  pret: false },
    ],
  },
];

export const LIENS_LEGAUX: LienNav[] = [
  { href: "/conditions-generales", label: "Conditions générales", pret: false },
  { href: "/confidentialite",      label: "Confidentialité",      pret: false },
  { href: "/mentions-legales",     label: "Mentions légales",     pret: false },
];

// ─── OUTILS ──────────────────────────────────────────────────────────────────

/** Ne garde que les liens prêts, et retire les groupes devenus vides */
export function groupesPrets(groupes: GroupeNav[]): GroupeNav[] {
  return groupes
    .map((g) => ({ ...g, liens: g.liens.filter((l) => l.pret) }))
    .filter((g) => g.liens.length > 0);
}

export function liensPrets(liens: LienNav[]): LienNav[] {
  return liens.filter((l) => l.pret);
}

/** Le lien mène-t-il à la page affichée ? Un lien vers un filtre ou un bloc n'est jamais surligné. */
export function estActif(pathname: string, href: string): boolean {
  return pathname === href;
}

/** La page affichée fait-elle partie de cette rubrique ? */
export function rubriqueActive(pathname: string, r: RubriqueNav): boolean {
  return pathname === r.href || pathname.startsWith(r.href + "/") || r.groupes.some((g) => g.liens.some((l) => pathname === l.href));
}