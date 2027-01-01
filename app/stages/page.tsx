// app/stages/page.tsx
// L'ancienne page « Stages & Workshops » (13/11/2026) est remplacée par « Cours et
// ateliers » (01/01/2027). On redirige pour ne casser aucun lien déjà partagé.

import { redirect } from "next/navigation";

export default function StagesPage() {
  redirect("/cours/ateliers?format=stage");
}