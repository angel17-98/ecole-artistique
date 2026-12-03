"use client";
// app/plateforme/direction/reglages/ReglagesClient.tsx
// Direction → Réglages (03/12/2026). Un réglage par carte, enregistré à part.

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { DefinitionParametre } from "@/lib/parametres";

const VERT = "rgb(22,92,71)";
const OR = "rgb(185,151,83)";

function Reglage({ def, initial }: { def: DefinitionParametre; initial: number }) {
  const [valeur, setValeur] = useState(String(initial));
  const [enregistre, setEnregistre] = useState(String(initial));
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; txt: string } | null>(null);
  const modifie = valeur !== enregistre;

  const enregistrer = async () => {
    setEnCours(true);
    setMessage(null);
    try {
      const r = await fetch("/api/direction/reglages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cle: def.cle, valeur }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "Enregistrement impossible");
      setEnregistre(String(d.valeur));
      setValeur(String(d.valeur));
      setMessage({ ok: true, txt: "Enregistré" });
    } catch (e) {
      setMessage({ ok: false, txt: e instanceof Error ? e.message : "Erreur" });
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="rounded-[20px] bg-white p-5" style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
      <p className="text-sm font-bold text-black">{def.label}</p>
      <p className="mt-1 text-xs leading-5 text-black/50">{def.aide}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <input
            type="number" inputMode="decimal" min={def.min} max={def.max} step={def.unite === "%" ? 0.5 : 1}
            value={valeur}
            onChange={(e) => { setValeur(e.target.value); setMessage(null); }}
            className="w-24 rounded-[12px] border border-black/10 px-3 py-2 text-sm text-black focus:border-[rgb(22,92,71)]/40 focus:outline-none"
          />
          <span className="text-sm text-black/50">{def.unite}</span>
        </div>
        <button type="button" onClick={enregistrer} disabled={!modifie || enCours}
          className="rounded-full px-4 py-2 text-xs font-semibold text-white disabled:opacity-30" style={{ background: VERT }}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        {message && (
          <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: message.ok ? VERT : "rgb(200,40,40)" }}>
            {message.ok && <CheckCircle2 size={13} />} {message.txt}
          </span>
        )}
      </div>
    </div>
  );
}

export default function ReglagesClient({ definitions, valeurs }: { definitions: DefinitionParametre[]; valeurs: Record<string, number> }) {
  return (
    <div className="min-h-screen bg-[rgb(246,248,246)] px-10 pb-16 lg:px-14" style={{ paddingTop: "calc(88px + 24px)" }}>
      <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: OR }}>Direction</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Réglages</h1>
      <p className="mt-2 max-w-8xl text-sm leading-6 text-black/55">
        Les règles de l'école utilisées par les groupes et les paiements. Un changement s'applique tout de suite aux
        nouvelles demandes, jamais aux montants déjà payés ou aux échéanciers déjà choisis.
      </p>

      <div className="mt-6 grid max-w-8xl gap-4 md:grid-cols-2">
        {definitions.map((d) => <Reglage key={d.cle} def={d} initial={valeurs[d.cle] ?? d.defaut} />)}
      </div>

      <div className="mt-8 max-w-8xl rounded-[20px] p-5 text-xs leading-5 text-black/55" style={{ background: "rgba(185,151,83,0.08)", border: "1px solid rgba(185,151,83,0.2)" }}>
        <p className="font-semibold text-black/70">Et les prix des parcours ?</p>
        <p className="mt-1">
          Ils sont écrits dans le code (<code>lib/tarifs.ts</code>) et sur la page publique des parcours, pour rester identiques
          aux deux endroits. Pour les dates de l'année (périodes, congés, échéances), passe par le{" "}
          <Link href="/plateforme/direction/calendrier" className="font-semibold underline" style={{ color: VERT }}>Calendrier</Link>.
        </p>
      </div>
    </div>
  );
}