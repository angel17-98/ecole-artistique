"use client";
// app/components/Reveal.tsx
// Fait apparaître son contenu quand on arrive dessus en défilant. Les effets sont
// dans vitrine.css. effet="suite" : chaque enfant direct arrive l'un après l'autre.

import { useEffect, useRef, useState } from "react";
import "./vitrine.css";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: 0 | 1 | 2 | 3;
  effet?: "monte" | "gauche" | "droite" | "zoom" | "suite";
};

const EFFETS = {
  monte: "reveal-up",
  gauche: "reveal-up reveal-gauche",
  droite: "reveal-up reveal-droite",
  zoom: "reveal-up reveal-zoom",
  suite: "reveal-suite",
};

export default function Reveal({ children, className = "", delay = 0, effet = "monte" }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`${EFFETS[effet]} ${visible ? "is-visible" : ""} ${delay ? `reveal-delay-${delay}` : ""} ${className}`}>
      {children}
    </div>
  );
}