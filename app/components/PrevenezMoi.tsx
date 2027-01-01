"use client";
// app/components/PrevenezMoi.tsx
// « Préviens-moi à l'ouverture » (30/12/2026) : quand les inscriptions d'un
// parcours ne sont pas ouvertes. La demande arrive dans Direction → Offres,
// onglet Demandes, comme celles de la page Stages & Workshops.

import { useState } from "react";

const champ = "w-full rounded-[14px] border border-black/12 bg-white px-4 py-3 text-sm text-black placeholder:text-black/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

/** sujet : ce que la direction lit dans ses demandes, ex. « Parcours Full Artist » ou « Éveil musical » */
export default function PrevenezMoi({ sujet, demande = "interet", message }: {
  sujet: string; demande?: "interet" | "inscription";
  /** Ajoute une zone de texte, avec cette question */
  message?: string;
}) {
  const [f, setF] = useState({ prenom: "", nom: "", email: "", telephone: "", age: "", message: "", site_web: "" });
  const [etat, setEtat] = useState<"repos" | "envoi" | "ok">("repos");
  const [erreur, setErreur] = useState<string | null>(null);
  const maj = (cle: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [cle]: e.target.value });

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setEtat("envoi");
    setErreur(null);
    try {
      const r = await fetch("/api/interet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, sujet, typeDemande: demande }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "La demande n'est pas partie. Réessaie dans un instant.");
      setEtat("ok");
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "La demande n'est pas partie. Réessaie dans un instant.");
      setEtat("repos");
    }
  };

  if (etat === "ok") {
    return (
      <p role="status" className="rounded-[16px] bg-primary/8 px-5 py-4 text-sm leading-6 text-primary">
        C&apos;est noté, {f.prenom}. {demande === "inscription" ? "On revient vers toi pour finaliser ton inscription." : message ? "Merci pour ton idée, on te prévient si elle devient un atelier." : "Tu reçois un mail dès que les inscriptions ouvrent."}
      </p>
    );
  }

  return (
    <form onSubmit={envoyer} className="text-left">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <input className={champ} required aria-label="Prénom" placeholder="Prénom" autoComplete="given-name" value={f.prenom} onChange={maj("prenom")} />
        <input className={champ} required aria-label="Nom" placeholder="Nom" autoComplete="family-name" value={f.nom} onChange={maj("nom")} />
      </div>
      <input className={`${champ} mt-2.5`} required type="email" aria-label="Adresse mail" placeholder="Adresse mail" autoComplete="email" value={f.email} onChange={maj("email")} />
      {demande === "inscription" && (
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <input className={champ} type="tel" aria-label="Téléphone" placeholder="Téléphone" autoComplete="tel" value={f.telephone} onChange={maj("telephone")} />
          <input className={champ} aria-label="Âge de la personne qui vient" placeholder="Âge de la personne qui vient" value={f.age} onChange={maj("age")} />
        </div>
      )}
      {message && <textarea className={`${champ} mt-2.5`} required rows={3} aria-label={message} placeholder={message} value={f.message} onChange={maj("message")} />}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={f.site_web} onChange={maj("site_web")} />
      {erreur && <p role="alert" className="mt-2 text-sm text-red-600">{erreur}</p>}
      <button type="submit" disabled={etat === "envoi"} className="mt-3 w-full rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-primary-strong disabled:opacity-50">
        {etat === "envoi" ? "Envoi…" : demande === "inscription" ? "Demander une place" : message ? "Envoyer mon idée" : "Préviens-moi à l'ouverture"}
      </button>
    </form>
  );
}