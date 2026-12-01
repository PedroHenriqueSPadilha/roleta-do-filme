'use client';

import { useEffect, useId, useState } from 'react';

// A Pipoca: um balde de pipoca que escolhe o filme e comenta cada passo.
export type Mood = 'neutral' | 'happy' | 'sad' | 'surprised' | 'thinking';
export type Gesture = 'explain' | 'wave' | 'point' | 'cheer' | 'shrug' | 'think';

const C = {
  creme: '#fff4dc',
  laranja: '#e8552d',
  contorno: '#b9411f',
  pipocaBorda: '#e0a53a',
  dobra: '#efc46a',
  tinta: '#2b2f38',
  sapato: '#3a3340',
  bochecha: '#ff8a9a',
  lingua: '#f2707f',
  lagrima: '#7cc4ff',
};

// Seno do servidor e do navegador diferem na última casa: arredonda para a hidratação bater.
const r = (n: number) => Math.round(n * 100) / 100;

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

// Balde: boca mais larga que o fundo, cantos de baixo bem arredondados.
const TOPO = -26;
const FUNDO = 40;
const MEIO_TOPO = 47;
const MEIO_FUNDO = 37;
const CANTO = 11;
const BALDE = `M ${-MEIO_TOPO} ${TOPO} L ${MEIO_TOPO} ${TOPO} L ${MEIO_FUNDO + 1.2} ${FUNDO - CANTO} Q ${MEIO_FUNDO - 0.2} ${FUNDO} ${MEIO_FUNDO - CANTO} ${FUNDO} L ${-MEIO_FUNDO + CANTO} ${FUNDO} Q ${-MEIO_FUNDO + 0.2} ${FUNDO} ${-MEIO_FUNDO - 1.2} ${FUNDO - CANTO} Z`;

function listras(): string[] {
  const n = 5;
  const lista: string[] = [];
  for (let k = 0; k < n; k += 2) {
    const t0 = -MEIO_TOPO + (k * 2 * MEIO_TOPO) / n - 1;
    const t1 = -MEIO_TOPO + ((k + 1) * 2 * MEIO_TOPO) / n;
    const f0 = -MEIO_FUNDO + (k * 2 * MEIO_FUNDO) / n - 1;
    const f1 = -MEIO_FUNDO + ((k + 1) * 2 * MEIO_FUNDO) / n;
    lista.push(`${r(t0)},${TOPO} ${r(t1)},${TOPO} ${r(f1)},${FUNDO} ${r(f0)},${FUNDO}`);
  }
  return lista;
}
const LISTRAS = listras();

// Montinho de pipoca em cima do balde (de trás para a frente).
const PIPOCAS: [number, number, number][] = [
  [-36, -38, 15],
  [36, -38, 15],
  [-24, -54, 17],
  [24, -54, 17],
  [-8, -68, 18],
  [12, -70, 17],
  [0, -50, 19],
  [-30, -30, 13],
  [30, -30, 13],
  [-14, -36, 15],
  [14, -36, 15],
];
const DOBRAS: [number, number, number][] = [
  [-24, -54, 17],
  [12, -70, 17],
  [36, -38, 15],
  [0, -50, 19],
];

interface ArmPose {
  sh: number; // ombro: 0 = para baixo, positivo = para fora
  el: number; // cotovelo, somado ao ombro
}

function armPoses(T: number, gesture: Gesture, talking: boolean): [ArmPose, ArmPose] {
  const idle = (p: number): ArmPose => ({ sh: 0.45 + 0.06 * Math.sin(T * 0.08 + p), el: 0.25 });
  switch (gesture) {
    case 'wave':
      return [idle(0), { sh: 2.3, el: 0.15 + 0.5 * Math.sin(T * 0.45) }];
    case 'point':
      return [idle(0), { sh: 1.55 + 0.05 * Math.sin(T * 0.2), el: 0.05 }];
    case 'cheer':
      return [
        { sh: 2.6 + 0.2 * Math.sin(T * 0.4), el: 0.3 },
        { sh: 2.6 + 0.2 * Math.sin(T * 0.4 + 1.5), el: 0.3 },
      ];
    case 'shrug':
      return [{ sh: 0.95, el: 1.5 }, { sh: 0.95, el: 1.5 }];
    case 'think':
      // coça o topo da pipoca
      return [idle(0), { sh: 2.45, el: 1.05 + 0.22 * Math.sin(T * 0.7) }];
    default:
      if (!talking) return [idle(0), idle(2)];
      return [
        { sh: 0.65 + 0.3 * Math.sin(T * 0.22), el: 1.0 + 0.35 * Math.sin(T * 0.22 + 1) },
        { sh: 0.75 + 0.3 * Math.sin(T * 0.22 + 2.4), el: 1.1 + 0.35 * Math.sin(T * 0.25) },
      ];
  }
}

// Braço e perna: traço creme com contorno, ponta arredondada.
function Membro({ d, largura = 6.5 }: { d: string; largura?: number }) {
  return (
    <>
      <path d={d} fill="none" stroke={C.contorno} strokeWidth={largura + 3.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={C.creme} strokeWidth={largura} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Braco({ side, pose }: { side: number; pose: ArmPose }) {
  const x1 = side * 43;
  const y1 = -2;
  const x2 = x1 + side * Math.sin(pose.sh) * 15;
  const y2 = y1 + Math.cos(pose.sh) * 15;
  const a = pose.sh + pose.el;
  const x3 = x2 + side * Math.sin(a) * 14;
  const y3 = y2 + Math.cos(a) * 14;
  return (
    <g>
      <Membro d={`M ${x1} ${y1} L ${r(x2)} ${r(y2)} L ${r(x3)} ${r(y3)}`} />
      <circle cx={r(x3)} cy={r(y3)} r={7} fill={C.creme} stroke={C.contorno} strokeWidth={1.9} />
    </g>
  );
}

function Brilho({ x, y, grande = 2.7 }: { x: number; y: number; grande?: number }) {
  return (
    <>
      <circle cx={x + 2.2} cy={y - 3.4} r={grande} fill="#fff" />
      <circle cx={x - 2} cy={y + 3.6} r={1.3} fill="#fff" />
    </>
  );
}

function Olhos({ mood, tick }: { mood: Mood; tick: number }) {
  const pisca = tick % 110 < 4 && mood !== 'happy' && mood !== 'surprised';
  return (
    <g>
      {[-12.5, 12.5].map((ex) => {
        if (pisca) {
          return <path key={ex} d={`M ${ex - 6} 6 Q ${ex} 10 ${ex + 6} 6`} fill="none" stroke={C.tinta} strokeWidth={2.6} strokeLinecap="round" />;
        }
        if (mood === 'happy') {
          return <path key={ex} d={`M ${ex - 6} 8 Q ${ex} -0.5 ${ex + 6} 8`} fill="none" stroke={C.tinta} strokeWidth={3} strokeLinecap="round" />;
        }
        if (mood === 'surprised') {
          return (
            <g key={ex}>
              <circle cx={ex} cy={5} r={7.6} fill={C.tinta} />
              <Brilho x={ex} y={5} grande={3} />
            </g>
          );
        }
        const cx = mood === 'thinking' ? ex + 1.6 : ex;
        const cy = mood === 'thinking' ? 4.5 : 6;
        return (
          <g key={ex}>
            <ellipse cx={cx} cy={cy} rx={6.4} ry={mood === 'sad' ? 7 : 8} fill={C.tinta} />
            <Brilho x={cx} y={cy} />
            {mood === 'sad' && (
              <line x1={ex - 6} y1={ex < 0 ? -5 : -8} x2={ex + 6} y2={ex < 0 ? -8 : -5} stroke={C.tinta} strokeWidth={2.2} strokeLinecap="round" />
            )}
          </g>
        );
      })}
      {mood === 'thinking' && !pisca && (
        <path d="M 8 -6.5 Q 14 -10 19 -7" fill="none" stroke={C.tinta} strokeWidth={2.2} strokeLinecap="round" />
      )}
      {mood === 'sad' && !pisca && <path d="M -16 14 q -2.4 3.6 0 5 q 2.4 -1.4 0 -5 Z" fill={C.lagrima} />}
    </g>
  );
}

function Boca({ mood, talking, tick }: { mood: Mood; talking: boolean; tick: number }) {
  if (talking) {
    const abre = r(3 + Math.abs(Math.sin(tick * 0.55)) * 5.5);
    return (
      <g>
        <rect x={-5} y={14.5} width={10} height={abre} rx={Math.min(5, abre / 2)} fill={C.tinta} />
        <ellipse cx={0} cy={r(14.5 + abre - 1.4)} rx={2.8} ry={r(Math.min(1.8, abre / 3))} fill={C.lingua} />
      </g>
    );
  }
  switch (mood) {
    case 'happy':
      return (
        <g>
          <path d="M -6.5 14 Q 0 23.5 6.5 14 Z" fill={C.tinta} />
          <ellipse cx={0} cy={19.3} rx={3} ry={1.6} fill={C.lingua} />
        </g>
      );
    case 'sad':
      return <path d="M -4.5 19.5 Q 0 15 4.5 19.5" fill="none" stroke={C.tinta} strokeWidth={2.4} strokeLinecap="round" />;
    case 'surprised':
      return <ellipse cx={0} cy={18} rx={3.2} ry={4} fill={C.tinta} />;
    case 'thinking':
      return <path d="M -4 18 Q 0 16 4.5 18.5" fill="none" stroke={C.tinta} strokeWidth={2.4} strokeLinecap="round" />;
    default:
      return (
        <path d="M -6 16.5 Q -3 20.5 0 16.5 Q 3 20.5 6 16.5" fill="none" stroke={C.tinta} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      );
  }
}

// Pipoca que estoura do balde e cai de volta. Na comemoração, estoura sem parar.
function Estouros({ tick, agitada, gradiente }: { tick: number; agitada: boolean; gradiente: string }) {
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
        const x = r(g.x + g.vx * t);
        const y = r(-84 - 34 * 4 * s * (1 - s));
        const giro = r(t * 18 * Math.sign(g.vx || 1));
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${giro})`} opacity={s > 0.85 ? r((1 - s) / 0.15) : 1}>
            {[
              [-3, 0, 4.4],
              [3, -1, 4.4],
              [0, -4, 4.2],
            ].map(([cx, cy, rr]) => (
              <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={rr} fill={`url(#${gradiente})`} stroke={C.pipocaBorda} strokeWidth={1.4} />
            ))}
          </g>
        );
      })}
    </g>
  );
}

export function Pipoca({ mood, gesture, talking, size = 130 }: { mood: Mood; gesture: Gesture; talking: boolean; size?: number }) {
  const T = useTick();
  const pulo = r(gesture === 'cheer' ? -Math.abs(Math.sin(T * 0.22)) * 12 : 0);
  const respira = r(Math.sin(T * 0.12) * 2);
  const inclina = r(gesture === 'shrug' ? 5 : gesture === 'think' ? -6 : mood === 'surprised' ? -2 : Math.sin(T * 0.07) * 2.5);
  const [esq, dir] = armPoses(T, gesture, talking);
  const corpo = r(respira + pulo);
  const id = useId().replace(/:/g, '');
  const ids = { pipoca: `pip-${id}`, volume: `vol-${id}`, balde: `bal-${id}` };

  return (
    <svg
      viewBox="-80 -112 160 192"
      width={Math.round((size * 160) / 192)}
      height={size}
      role="img"
      aria-label="Pipoca, a mascote da Roleta do Filme"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={ids.pipoca} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fffdf6" />
          <stop offset="0.7" stopColor="#fff1cf" />
          <stop offset="1" stopColor="#fbe2a6" />
        </radialGradient>
        <linearGradient id={ids.volume} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.22" stopColor="#000" stopOpacity="0" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
        <clipPath id={ids.balde}>
          <path d={BALDE} />
        </clipPath>
      </defs>

      <ellipse cx={0} cy={72} rx={r(32 + pulo * 0.8)} ry={5} fill="rgba(0,0,0,0.28)" />

      <g transform={`translate(0 ${pulo})`}>
        {/* pernas curtinhas: o pé fica no chão e a perna estica conforme o corpo respira */}
        {[-1, 1].map((l) => (
          <g key={l}>
            <Membro d={`M ${l * 14} ${FUNDO - 2 + respira} L ${l * 15} 58`} />
            <ellipse cx={l * 18} cy={62} rx={11.5} ry={7.5} fill={C.sapato} />
            <ellipse cx={l * 18 - 3} cy={59.5} rx={4.2} ry={1.9} fill="#fff" opacity={0.35} />
          </g>
        ))}
      </g>

      <g transform={`translate(0 ${corpo}) rotate(${inclina} 0 40)`}>
        <Estouros tick={T} agitada={gesture === 'cheer' || mood === 'surprised'} gradiente={ids.pipoca} />

        {PIPOCAS.map(([x, y, raio], i) => (
          <circle key={i} cx={x} cy={y} r={raio} fill={`url(#${ids.pipoca})`} stroke={C.pipocaBorda} strokeWidth={2.2} />
        ))}
        {DOBRAS.map(([x, y, raio], i) => (
          <path
            key={i}
            d={`M ${r(x - raio * 0.45)} ${r(y + raio * 0.15)} q ${r(raio * 0.25)} ${r(-raio * 0.3)} ${r(raio * 0.5)} 0`}
            fill="none"
            stroke={C.dobra}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        ))}
        <ellipse cx={-12} cy={-76} rx={5} ry={3} fill="#fff" opacity={0.9} transform="rotate(-25 -12 -76)" />
        <circle cx={-30} cy={-60} r={2.2} fill="#fff" opacity={0.8} />

        <g clipPath={`url(#${ids.balde})`}>
          <rect x={-60} y={-30} width={120} height={80} fill={C.creme} />
          {LISTRAS.map((p) => (
            <polygon key={p} points={p} fill={C.laranja} />
          ))}
          <rect x={-60} y={-30} width={120} height={80} fill={`url(#${ids.volume})`} />
          <rect x={-30} y={-26} width={7} height={70} fill="#fff" opacity={0.22} />
        </g>
        <path d={BALDE} fill="none" stroke={C.contorno} strokeWidth={2.2} />
        <rect x={-52} y={-33} width={104} height={13} rx={6.5} fill={C.creme} stroke={C.contorno} strokeWidth={2.2} />
        <rect x={-44} y={-30.5} width={40} height={3} rx={1.5} fill="#fff" opacity={0.9} />

        <ellipse cx={-23} cy={16} rx={6.5} ry={3.8} fill={C.bochecha} opacity={0.6} />
        <ellipse cx={23} cy={16} rx={6.5} ry={3.8} fill={C.bochecha} opacity={0.6} />
        <Olhos mood={mood} tick={T} />
        <Boca mood={mood} talking={talking} tick={T} />

        <Braco side={-1} pose={esq} />
        <Braco side={1} pose={dir} />
      </g>
    </svg>
  );
}

// Fala da Pipoca: o texto aparece letra a letra, e a boca mexe enquanto digita.
export function Narrador({ text, mood, gesture, duracao }: { text: string; mood: Mood; gesture: Gesture; duracao?: number }) {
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
    }, duracao ? Math.max(10, duracao / Math.max(1, text.length)) : 22);
    return () => clearInterval(id);
  }, [text, duracao]);
  const talking = shown < text.length;

  return (
    <div className="narrador">
      <Pipoca mood={mood} gesture={gesture} talking={talking} />
      <div className={`balao${text ? '' : ' vazio'}`}>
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
