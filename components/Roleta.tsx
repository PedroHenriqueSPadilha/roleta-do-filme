'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const CARD = 170; // largura do pôster na faixa
const GAP = 18;
const DURACAO = 5200; // ms

// Começa rápido e desacelera devagar, como uma roleta de verdade.
function desacelerar(t: number): number {
  return 1 - (1 - t) ** 4;
}

// Faixa de pôsteres que corre e desacelera até parar no filme sorteado.
// A animação é feita por código (e não por CSS) para a gravação do vídeo controlar o tempo.
export function Roleta({ posters, vencedor, onFim }: { posters: string[]; vencedor: string; onFim: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const faixa = useRef<HTMLDivElement>(null);
  const [parou, setParou] = useState(false);
  const fim = useRef(onFim);
  fim.current = onFim;

  // Faixa longa o bastante para girar: repete os pôsteres e põe o vencedor perto do fim.
  const [itens] = useState(() => {
    const base = posters.length ? posters : [vencedor];
    const lista: string[] = [];
    while (lista.length < 42) lista.push(...base);
    const alvo = lista.length - 6;
    lista[alvo] = vencedor;
    return { lista, alvo };
  });

  useLayoutEffect(() => {
    const largura = caixa.current?.clientWidth ?? 1000;
    const destino = -(itens.alvo * (CARD + GAP)) + largura / 2 - CARD / 2;
    let raf = 0;
    let inicio = 0;
    let acabou = false;
    const passo = (agora: number) => {
      if (!inicio) inicio = agora;
      const t = Math.min(1, (agora - inicio) / DURACAO);
      if (faixa.current) faixa.current.style.transform = `translateX(${destino * desacelerar(t)}px)`;
      if (t < 1) {
        raf = requestAnimationFrame(passo);
      } else if (!acabou) {
        acabou = true;
        setParou(true);
        fim.current();
      }
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [itens]);

  // Pré-carrega os pôsteres para a faixa não girar com buracos.
  useEffect(() => {
    for (const src of new Set(itens.lista)) {
      const img = new Image();
      img.src = src;
    }
  }, [itens]);

  return (
    <div className="roleta" ref={caixa}>
      <div className="roleta-marcador" aria-hidden="true" />
      <div className="roleta-faixa" ref={faixa} style={{ gap: GAP }}>
        {itens.lista.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={src}
            alt=""
            width={CARD}
            height={CARD * 1.5}
            className={`roleta-poster${parou && i === itens.alvo ? ' vencedor' : ''}`}
            draggable={false}
          />
        ))}
      </div>
    </div>
  );
}
