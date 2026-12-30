// app/components/Panneau.tsx
// Une section du site public (30/12/2026), avec sa propre ambiance prise dans les
// tons de Crea'Star : crème, vert sauge, doré clair, vert nuit, vert émeraude.
// À l'intérieur, on utilise les variables --texte, --doux (texte secondaire),
// --trait, --accent et --carte : un même contenu reste lisible partout.

import "./vitrine.css";

export type Ton = "clair" | "sauge" | "or" | "nuit" | "vert";

const sombre = {
  "--texte": "white", "--doux": "rgba(255,255,255,0.84)", "--trait": "rgba(255,255,255,0.26)", "--accent": "rgb(227,201,143)",
  "--carte": "rgba(255,255,255,0.1)", "--carte-texte": "white",
};
const lumineux = {
  "--texte": "rgb(16,16,16)", "--doux": "rgba(16,16,16,0.72)", "--trait": "rgba(16,16,16,0.16)", "--accent": "rgb(22,92,71)",
  "--carte": "white", "--carte-texte": "rgb(16,16,16)",
};
const FONDS: Record<Ton, string> = {
  clair: "rgb(250,247,241)", sauge: "rgb(222,234,226)", or: "rgb(244,234,212)", nuit: "rgb(11,34,26)", vert: "rgb(22,92,71)",
};

/** Les couleurs d'une ambiance, à poser en style sur une section ou une carte */
export function ambiance(ton: Ton): React.CSSProperties {
  const variables = { ...(ton === "nuit" || ton === "vert" ? sombre : lumineux), "--fond": FONDS[ton] };
  // Fond et texte sont écrits ici, pas seulement dans la feuille de style
  return { ...variables, background: FONDS[ton], color: variables["--texte"] } as React.CSSProperties;
}

export default function Panneau({ ton, id, className = "", children }: {
  ton: Ton; id?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <section id={id} className={`panneau relative scroll-mt-16 ${className}`} style={ambiance(ton)}>
      <div className="site-shell-wide px-6 pb-28 pt-20 md:px-10 lg:px-14 lg:pb-40 lg:pt-28">{children}</div>
    </section>
  );
}