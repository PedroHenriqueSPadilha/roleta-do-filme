'use client';

import { useEffect, useState } from 'react';

// Fundo de cinema: a imagem do filme em destaque, desfocada, trocando com fade.
export function Fundo({ src }: { src: string | null }) {
  const [camadas, setCamadas] = useState<string[]>([]);

  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setCamadas((c) => (c[c.length - 1] === src ? c : [...c.slice(-1), src]));
    img.src = src;
  }, [src]);

  return (
    <div className="fundo" aria-hidden="true">
      {camadas.map((c) => (
        <div key={c} className="fundo-img" style={{ backgroundImage: `url(${c})` }} />
      ))}
      <div className="fundo-veu" />
    </div>
  );
}
