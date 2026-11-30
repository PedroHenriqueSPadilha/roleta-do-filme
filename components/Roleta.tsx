'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const DURACAO = 5600; // ms do giro
const VISIVEIS = 4.6; // quantos pôsteres aparecem de cada lado do centro

// Começa rápido e desacelera devagar, como uma roleta de verdade.
function desacelerar(t: number): number {
  return 1 - (1 - t) ** 4;
}

interface Props {
  itens: string[]; // pôsteres
  alvo?: number; // índice do vencedor; sem alvo, a roleta só passeia devagar
  onFim?: () => void;
}

// Roleta em "coverflow": o pôster do centro em destaque, os dos lados menores e girados.
// A animação é feita por código (e não por CSS) para a gravação do vídeo controlar o tempo.
export function Roleta({ itens, alvo, onFim }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const cartas = useRef<(HTMLDivElement | null)[]>([]);
  const [tam, setTam] = useState({ w: 0, h: 0 });
  const [parou, setParou] = useState(false);
  const fim = useRef(onFim);
  fim.current = onFim;

  // Tamanho do pôster acompanha o espaço disponível (largura e altura).
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setTam({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const largura = tam.w;
  const porAltura = tam.h > 0 ? (tam.h - 44) / 1.5 : Infinity;
  // Na tela estreita o pôster ocupa uma fatia maior da largura.
  const fatia = largura < 600 ? 0.42 : 0.28;
  const W = Math.round(Math.max(110, Math.min(300, largura * fatia, porAltura)));
  const H = Math.round(W * 1.5);

  useEffect(() => {
    if (!largura || !itens.length) return;
    const n = itens.length;
    const girando = alvo !== undefined;
    let raf = 0;
    let inicio = 0;
    let acabou = false;

    const desenhar = (p: number) => {
      for (let i = 0; i < n; i++) {
        const el = cartas.current[i];
        if (!el) continue;
        let d = i - p;
        if (!girando) d = ((((d + n / 2) % n) + n) % n) - n / 2; // passeio em círculo
        const a = Math.abs(d);
        if (a > VISIVEIS + 0.5) {
          el.style.visibility = 'hidden';
          continue;
        }
        const lado = Math.sign(d);
        const x = lado * (a <= 1 ? a * W * 0.8 : W * 0.8 + (a - 1) * W * 0.52);
        const escala = 1 - Math.min(a, 4) * 0.1;
        const giro = -Math.max(-1, Math.min(1, d)) * 32;
        const fundo = -Math.min(a, 4) * 70;
        el.style.visibility = 'visible';
        el.style.transform = `translate(-50%, -50%) translateX(${x}px) translateZ(${fundo}px) rotateY(${giro}deg) scale(${escala})`;
        el.style.zIndex = String(1000 - Math.round(a * 10));
        el.style.opacity = String(Math.max(0, 1 - Math.max(0, a - 3.2) * 0.7));
        el.style.filter = `brightness(${1 - Math.min(a, 3) * 0.17})`;
      }
    };

    const passo = (agora: number) => {
      if (!inicio) inicio = agora;
      const dt = agora - inicio;
      if (girando) {
        const t = Math.min(1, dt / DURACAO);
        desenhar(alvo * desacelerar(t));
        if (t < 1) raf = requestAnimationFrame(passo);
        else if (!acabou) {
          acabou = true;
          setParou(true);
          fim.current?.();
        }
      } else {
        desenhar(dt / 2600); // um pôster a cada 2,6 s
        raf = requestAnimationFrame(passo);
      }
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [itens, alvo, largura, W]);

  return (
    <div className="roleta" ref={caixa}>
      {itens.length === 0
        ? [-2, -1, 0, 1, 2].map((d) => (
            <div
              key={d}
              className="carta esqueleto"
              style={{
                width: W,
                height: H,
                transform: `translate(-50%, -50%) translateX(${d * W * 0.8}px) scale(${1 - Math.abs(d) * 0.1})`,
                zIndex: 10 - Math.abs(d),
              }}
            />
          ))
        : itens.map((src, i) => (
            <div
              key={i}
              ref={(el) => {
                cartas.current[i] = el;
              }}
              className={`carta${parou && i === alvo ? ' vencedor' : ''}`}
              style={{ width: W, height: H, visibility: 'hidden' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" draggable={false} />
            </div>
          ))}
    </div>
  );
}

// Monta a faixa do giro: repete os pôsteres e põe o vencedor perto do fim.
export function montarGiro(posters: string[], vencedor: string): { itens: string[]; alvo: number } {
  const base = posters.length ? posters : [vencedor];
  const itens: string[] = [];
  while (itens.length < 46) itens.push(...base);
  const alvo = itens.length - 6;
  itens[alvo] = vencedor;
  return { itens, alvo };
}
