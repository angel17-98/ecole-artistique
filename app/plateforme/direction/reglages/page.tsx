// app/plateforme/direction/reglages/page.tsx
// Direction → Réglages (03/12/2026) : capacité des groupes, acompte, réductions.
// L'accès est réservé à la direction par app/plateforme/direction/layout.tsx.

import { lireParametres, PARAMETRES } from "@/lib/parametres";
import ReglagesClient from "./ReglagesClient";

export const dynamic = "force-dynamic";

export default async function ReglagesPage() {
  const valeurs = await lireParametres();
  return <ReglagesClient definitions={PARAMETRES} valeurs={valeurs} />;
}