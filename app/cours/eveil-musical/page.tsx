// app/cours/eveil-musical/page.tsx
// L'éveil musical se gère maintenant dans Direction → Parcours, cours et ateliers
// (01/01/2027) : on redirige vers sa page, ou vers la liste s'il n'est pas affiché.

import { redirect } from "next/navigation";
import { coursPublics } from "@/lib/parcours-public";

export const dynamic = "force-dynamic";

export default async function EveilMusicalPage() {
  const visible = (await coursPublics()).some((c) => c.slug === "eveil-musical");
  redirect(visible ? "/cours/ateliers/eveil-musical" : "/cours/ateliers");
}