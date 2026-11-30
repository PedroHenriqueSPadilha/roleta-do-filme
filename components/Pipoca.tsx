'use client';

import { useEffect, useId, useState } from 'react';

// A Pipoca: um balde de pipoca que escolhe o filme e comenta cada passo.
export type Mood = 'neutral' | 'happy' | 'sad' | 'surprised' | 'thinking';
export type Gesture = 'explain' | 'wave' | 'point' | 'cheer' | 'shrug' | 'think';

const C = {
  creme: '#fff4dc',
  borda: '#e9b44c',
  laranja: '#e4572e',
  aro: '#d24a24',
  tinta: '#2d313a',
  luva: '#ffffff',
  bochecha: '#f28b74',
  lingua: '#f07a6a',
};

// Relógio de animação a ~30 quadros por segundo.
function useTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      if (now - last >= 33) {
        last = now;
        setTick((t) => t + 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return tick;
}

// Balde: a boca é mais larga que o fundo, com listras e cantos de baixo arredondados.
const TOPO = -28;
const FUNDO = 42;
const MEIO_TOPO = 46;
const MEIO_FUNDO = 35.8;
const BALDE = `M ${-MEIO_TOPO} ${TOPO} L ${MEIO_TOPO} ${TOPO} L ${MEIO_FUNDO + 0.6} ${FUNDO - 6} Q ${MEIO_FUNDO - 0.4} ${FUNDO} ${MEIO_FUNDO - 6} ${FUNDO} L ${-MEIO_FUNDO + 6} ${FUNDO} Q ${-MEIO_FUNDO + 0.4} ${FUNDO} ${-MEIO_FUNDO - 0.6} ${FUNDO - 6} Z`;

function listras(): string[] {
  const n = 7;
  const lista: string[] = [];
  for (let k = 0; k < n; k += 2) {
    const t0 = -MEIO_TOPO + (k * 2 * MEIO_TOPO) / n;
    const t1 = -MEIO_TOPO + ((k + 1) * 2 * MEIO_TOPO) / n;
    const f0 = -MEIO_FUNDO + (k * 2 * MEIO_FUNDO) / n;
    const f1 = -MEIO_FUNDO + ((k + 1) * 2 * MEIO_FUNDO) / n;
    lista.push(`${t0},${TOPO} ${t1},${TOPO} ${f1},${FUNDO} ${f0},${FUNDO}`);
  }
  return lista;
}
const LISTRAS = listras();

// Montinho de pipoca em cima do balde (de trás para a frente).
const PIPOCAS: [number, number, number][] = [
  [-34, -42, 17],
  [34, -42, 17],
  [-17, -59, 19],
  [17, -59, 19],
  [0, -71, 19],
  [-20, -40, 16],
  [20, -40, 16],
  [0, -47, 18],
];

interface ArmPose {
  sh: number; // ombro: 0 = para baixo, positivo = para fora
  el: number; // cotovelo, somado ao ombro
}

function armPoses(T: number, gesture: Gesture, talking: boolean): [ArmPose, ArmPose] {
  const idle = (p: number): ArmPose => ({ sh: 0.35 + 0.06 * Math.sin(T * 0.08 + p), el: 0.3 });
  switch (gesture) {
    case 'wave':
      return [idle(0), { sh: 2.25, el: 0.1 + 0.5 * Math.sin(T * 0.45) }];
    case 'point':
      return [idle(0), { sh: 1.5 + 0.05 * Math.sin(T * 0.2), el: 0.05 }];
    case 'cheer':
      return [
        { sh: 2.6 + 0.2 * Math.sin(T * 0.4), el: 0.3 },
        { sh: 2.6 + 0.2 * Math.sin(T * 0.4 + 1.5), el: 0.3 },
      ];
    case 'shrug':
      return [{ sh: 0.9, el: 1.55 }, { sh: 0.9, el: 1.55 }];
    case 'think':
      // coça o topo da pipoca
      return [idle(0), { sh: 2.45, el: 1.05 + 0.22 * Math.sin(T * 0.7) }];
    default:
      if (!talking) return [idle(0), idle(2)];
      return [
        { sh: 0.6 + 0.3 * Math.sin(T * 0.22), el: 1.0 + 0.35 * Math.sin(T * 0.22 + 1) },
        { sh: 0.7 + 0.3 * Math.sin(T * 0.22 + 2.4), el: 1.1 + 0.35 * Math.sin(T * 0.25) },
      ];
  }
}

function Braco({ side, pose }: { side: number; pose: ArmPose }) {
  const x1 = side * 42;
  const y1 = -5;
  const x2 = x1 + side * Math.sin(pose.sh) * 17;
  const y2 = y1 + Math.cos(pose.sh) * 17;
  const a = pose.sh + pose.el;
  const x3 = x2 + side * Math.sin(a) * 15;
  const y3 = y2 + Math.cos(a) * 15;
  // Arredonda: seno do servidor e do navegador diferem na última casa e quebram a hidratação.
  const r = (n: number) => Math.round(n * 100) / 100;
  return (
    <g>
      <path d={`M ${x1} ${y1} Q ${r(x2)} ${r(y2)} ${r(x3)} ${r(y3)}`} fill="none" stroke={C.tinta} strokeWidth={5} strokeLinecap="round" />
      <circle cx={r(x3)} cy={r(y3)} r={7.5} fill={C.luva} stroke={C.tinta} strokeWidth={2.2} />
    </g>
  );
}

function Olhos({ mood, tick }: { mood: Mood; tick: number }) {
  const pisca = tick % 110 < 4 && mood !== 'happy' && mood !== 'surprised';
  return (
    <g>
      {[-11, 11].map((ex) => (
        <g key={ex}>
          {pisca ? (
            <rect x={ex - 5} y={2} width={10} height={2.8} rx={1.4} fill={C.tinta} />
          ) : mood === 'happy' ? (
            <path d={`M ${ex - 5} 5 Q ${ex} -2 ${ex + 5} 5`} fill="none" stroke={C.tinta} strokeWidth={3.2} strokeLinecap="round" />
          ) : mood === 'surprised' ? (
            <>
              <circle cx={ex} cy={2.5} r={6.2} fill={C.tinta} />
              <circle cx={ex + 2} cy={0.2} r={2.1} fill="#fff" />
            </>
          ) : (
            <>
              <ellipse cx={mood === 'thinking' ? ex + 1.8 : ex} cy={mood === 'thinking' ? 1 : 3} rx={4.6} ry={mood === 'sad' ? 4.8 : 5.8} fill={C.tinta} />
              <circle cx={(mood === 'thinking' ? ex + 1.8 : ex) + 1.7} cy={mood === 'thinking' ? -1.2 : 0.8} r={1.8} fill="#fff" />
            </>
          )}
          {mood === 'sad' && !pisca && (
            <line x1={ex - 6} y1={ex < 0 ? -6 : -8.5} x2={ex + 6} y2={ex < 0 ? -8.5 : -6} stroke={C.tinta} strokeWidth={2.2} strokeLinecap="round" />
          )}
        </g>
      ))}
      {mood === 'thinking' && !pisca && (
        <path d="M 6 -8 Q 11 -11 16 -8.5" fill="none" stroke={C.tinta} strokeWidth={2.2} strokeLinecap="round" />
      )}
    </g>
  );
}

function Boca({ mood, talking, tick }: { mood: Mood; talking: boolean; tick: number }) {
  if (talking) {
    const abre = 3 + Math.abs(Math.sin(tick * 0.55)) * 6;
    return (
      <g>
        <rect x={-6.5} y={14} width={13} height={abre} rx={abre / 2} fill={C.tinta} />
        <ellipse cx={0} cy={14 + abre - 1.6} rx={3.6} ry={Math.min(2, abre / 3)} fill={C.lingua} />
      </g>
    );
  }
  switch (mood) {
    case 'happy':
      return (
        <g>
          <path d="M -7 13 Q 0 23 7 13 Z" fill={C.tinta} />
          <ellipse cx={0} cy={18.6} rx={3.2} ry={1.6} fill={C.lingua} />
        </g>
      );
    case 'sad':
      return <path d="M -5 19 Q 0 13.5 5 19" fill="none" stroke={C.tinta} strokeWidth={2.6} strokeLinecap="round" />;
    case 'surprised':
      return <ellipse cx={0} cy={17} rx={3.4} ry={4.4} fill={C.tinta} />;
    case 'thinking':
      return <path d="M -4 17 Q 1 15 5 17.5" fill="none" stroke={C.tinta} strokeWidth={2.6} strokeLinecap="round" />;
    default:
      return <path d="M -5 15 Q 0 19.5 5 15" fill="none" stroke={C.tinta} strokeWidth={2.6} strokeLinecap="round" />;
  }
}

// Pipoca que estoura do balde e cai de volta. Na comemoração, estoura sem parar.
function Estouros({ tick, agitada }: { tick: number; agitada: boolean }) {
  const periodo = agitada ? 24 : 150;
  const voo = 22;
  const graos = [
    { x: -8, vx: -1.1, desvio: 0 },
    { x: 10, vx: 1.2, desvio: agitada ? 8 : 70 },
    { x: 0, vx: 0.3, desvio: agitada ? 16 : 110 },
  ];
  return (
    <g>
      {graos.map((g, i) => {
        const t = (tick + g.desvio) % periodo;
        if (t > voo) return null;
        const s = t / voo;
        const x = g.x + g.vx * t;
        const y = -78 - 34 * 4 * s * (1 - s);
        const giro = t * 18 * Math.sign(g.vx || 1);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${giro})`} opacity={s > 0.85 ? (1 - s) / 0.15 : 1}>
            <circle cx={-3} cy={0} r={4.2} fill={C.creme} stroke={C.borda} strokeWidth={1.4} />
            <circle cx={3} cy={-1} r={4.2} fill={C.creme} stroke={C.borda} strokeWidth={1.4} />
            <circle cx={0} cy={-4} r={4} fill={C.creme} stroke={C.borda} strokeWidth={1.4} />
          </g>
        );
      })}
    </g>
  );
}

export function Pipoca({ mood, gesture, talking, size = 130 }: { mood: Mood; gesture: Gesture; talking: boolean; size?: number }) {
  const T = useTick();
  const pulo = gesture === 'cheer' ? -Math.abs(Math.sin(T * 0.22)) * 12 : 0;
  const respira = Math.sin(T * 0.12) * 2.2;
  const inclina = gesture === 'shrug' ? 5 : gesture === 'think' ? -6 : mood === 'surprised' ? -2 : Math.sin(T * 0.07) * 2.5;
  const [esq, dir] = armPoses(T, gesture, talking);
  const corpo = respira + pulo;
  const clip = `balde-${useId().replace(/:/g, '')}`;

  return (
    <svg
      viewBox="-80 -112 160 200"
      width={(size * 160) / 200}
      height={size}
      role="img"
      aria-label="Pipoca, a mascote da Roleta do Filme"
      style={{ overflow: 'visible' }}
    >
      <ellipse cx={0} cy={80} rx={34 - pulo * 0.8} ry={5} fill="rgba(0,0,0,0.28)" />

      <g transform={`translate(0 ${pulo})`}>
        {/* pernas: o pé fica no chão e a perna estica conforme o corpo sobe */}
        {[-1, 1].map((l) => (
          <g key={l}>
            <path d={`M ${l * 15} ${FUNDO - 2 + respira} L ${l * 17} 70`} stroke={C.tinta} strokeWidth={5} strokeLinecap="round" />
            <ellipse cx={l * 21} cy={73} rx={11} ry={6.5} fill={C.tinta} />
            <ellipse cx={l * 24} cy={71} rx={4} ry={2} fill="rgba(255,255,255,0.35)" />
          </g>
        ))}
      </g>

      <g transform={`translate(0 ${corpo}) rotate(${inclina} 0 40)`}>
        <Estouros tick={T} agitada={gesture === 'cheer' || mood === 'surprised'} />

        <g fill={C.creme} stroke={C.borda} strokeWidth={2.4}>
          {PIPOCAS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} />
          ))}
        </g>
        <circle cx={-6} cy={-80} r={4} fill="rgba(255,255,255,0.8)" />

        <defs>
          <clipPath id={clip}>
            <path d={BALDE} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect x={-60} y={TOPO - 4} width={120} height={80} fill={C.creme} />
          {LISTRAS.map((p) => (
            <polygon key={p} points={p} fill={C.laranja} />
          ))}
          <rect x={-60} y={FUNDO - 9} width={120} height={12} fill="rgba(0,0,0,0.1)" />
        </g>
        <rect x={-52} y={TOPO - 8} width={104} height={14} rx={7} fill={C.creme} stroke={C.aro} strokeWidth={2.6} />

        {/* rótulo com o rosto */}
        <g transform="translate(0 2)">
          <rect x={-27} y={-14} width={54} height={41} rx={18} fill={C.creme} stroke={C.borda} strokeWidth={2.2} />
          <Olhos mood={mood} tick={T} />
          <Boca mood={mood} talking={talking} tick={T} />
          <circle cx={-19} cy={12} r={4.3} fill={C.bochecha} opacity={0.55} />
          <circle cx={19} cy={12} r={4.3} fill={C.bochecha} opacity={0.55} />
        </g>

        <Braco side={-1} pose={esq} />
        <Braco side={1} pose={dir} />
      </g>
    </svg>
  );
}

// Fala da Pipoca: o texto aparece letra a letra, e a boca mexe enquanto digita.
export function Narrador({ text, mood, gesture }: { text: string; mood: Mood; gesture: Gesture }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const id = setInterval(() => {
      setShown((s) => {
        if (s >= text.length) {
          clearInterval(id);
          return s;
        }
        return s + 1;
      });
    }, 22);
    return () => clearInterval(id);
  }, [text]);
  const talking = shown < text.length;

  return (
    <div className="narrador">
      <Pipoca mood={mood} gesture={gesture} talking={talking} />
      <div className="balao">
        <span className="sr-only" aria-live="polite">
          {text}
        </span>
        <span className="balao-fantasma" aria-hidden="true">
          {text}
        </span>
        <span className="balao-texto" aria-hidden="true">
          {text.slice(0, shown)}
        </span>
      </div>
    </div>
  );
}
