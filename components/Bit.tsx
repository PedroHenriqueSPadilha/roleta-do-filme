'use client';

import { useEffect, useState } from 'react';

// O Bit, o mesmo robozinho do Pouso Neural, agora em SVG.
export type Mood = 'neutral' | 'happy' | 'sad' | 'surprised' | 'thinking';
export type Gesture = 'explain' | 'wave' | 'point' | 'cheer' | 'shrug' | 'think';

const C = {
  bg: '#15171c',
  robot: '#eef0f3',
  shade: '#cfd4db',
  metal: '#aab1bc',
  dark: '#2d313a',
  orange: '#e4572e',
  flame: '#f4a259',
  flameCore: '#ffd166',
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

interface ArmPose {
  sh: number; // ombro: 0 = para baixo, positivo = para fora
  el: number; // cotovelo, somado ao ombro
}

function armPoses(T: number, gesture: Gesture, talking: boolean): [ArmPose, ArmPose] {
  const idle = (p: number): ArmPose => ({ sh: 0.3 + 0.06 * Math.sin(T * 0.08 + p), el: 0.25 });
  switch (gesture) {
    case 'wave':
      return [idle(0), { sh: 2.25, el: 0.1 + 0.5 * Math.sin(T * 0.45) }];
    case 'point':
      return [idle(0), { sh: 1.45 + 0.05 * Math.sin(T * 0.2), el: 0.1 }];
    case 'cheer':
      return [
        { sh: 2.65 + 0.2 * Math.sin(T * 0.4), el: 0.25 },
        { sh: 2.65 + 0.2 * Math.sin(T * 0.4 + 1.5), el: 0.25 },
      ];
    case 'shrug':
      return [{ sh: 0.85, el: 1.55 }, { sh: 0.85, el: 1.55 }];
    case 'think':
      return [idle(0), { sh: 0.35, el: 2.55 }];
    default:
      if (!talking) return [idle(0), idle(2)];
      return [
        { sh: 0.5 + 0.3 * Math.sin(T * 0.22), el: 1.0 + 0.35 * Math.sin(T * 0.22 + 1) },
        { sh: 0.6 + 0.3 * Math.sin(T * 0.22 + 2.4), el: 1.1 + 0.35 * Math.sin(T * 0.25) },
      ];
  }
}

function Arm({ side, pose }: { side: number; pose: ArmPose }) {
  const x1 = side * 25;
  const y1 = 6;
  const x2 = x1 + side * Math.sin(pose.sh) * 20;
  const y2 = y1 + Math.cos(pose.sh) * 20;
  const a = pose.sh + pose.el;
  const x3 = x2 + side * Math.sin(a) * 18;
  const y3 = y2 + Math.cos(a) * 18;
  return (
    <g>
      <polyline points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`} fill="none" stroke={C.shade} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x3} cy={y3} r={8} fill={C.robot} stroke={C.shade} strokeWidth={2} />
    </g>
  );
}

function Eyes({ mood, tick }: { mood: Mood; tick: number }) {
  const blink = tick % 120 < 5 && (mood === 'neutral' || mood === 'thinking');
  return (
    <g fill={C.orange} stroke={C.orange}>
      {[-14, 14].map((ex) => (
        <g key={ex}>
          {blink ? (
            <rect x={ex - 7} y={-40} width={14} height={3.5} rx={2} stroke="none" />
          ) : mood === 'happy' ? (
            <path d={`M ${ex - 6.66} -37.16 A 7 7 0 0 1 ${ex + 6.66} -37.16`} fill="none" strokeWidth={4.5} strokeLinecap="round" />
          ) : mood === 'sad' ? (
            <>
              <rect x={ex - 6} y={-42} width={12} height={9} rx={4} stroke="none" />
              <line x1={ex - 8} y1={ex < 0 ? -44 : -47} x2={ex + 8} y2={ex < 0 ? -47 : -44} stroke={C.bg} strokeWidth={3} />
            </>
          ) : mood === 'surprised' ? (
            <circle cx={ex} cy={-38} r={8.5} stroke="none" />
          ) : mood === 'thinking' ? (
            <rect x={ex - 3} y={-50} width={11} height={14} rx={5} stroke="none" />
          ) : (
            <rect x={ex - 6} y={-47} width={12} height={17} rx={6} stroke="none" />
          )}
          {!blink && mood !== 'happy' && (
            <circle cx={ex + 2.5} cy={mood === 'thinking' ? -46 : -42} r={2.3} fill="rgba(255,255,255,0.85)" stroke="none" />
          )}
        </g>
      ))}
    </g>
  );
}

function Mouth({ mood, talking, tick }: { mood: Mood; talking: boolean; tick: number }) {
  if (talking) {
    const open = 4 + Math.abs(Math.sin(tick * 0.55)) * 8;
    return <rect x={-9} y={-15 - open / 2} width={18} height={open} rx={4} fill={C.dark} />;
  }
  switch (mood) {
    case 'happy':
      return <path d="M 6.81 -15.37 A 8 8 0 0 1 -6.81 -15.37" fill="none" stroke={C.dark} strokeWidth={3.5} strokeLinecap="round" />;
    case 'sad':
      return <path d="M -5.66 -12.11 A 7 7 0 0 1 5.66 -12.11" fill="none" stroke={C.dark} strokeWidth={3.5} strokeLinecap="round" />;
    case 'surprised':
      return <circle cx={0} cy={-15} r={5} fill={C.dark} />;
    default:
      return <rect x={-7} y={-16} width={14} height={3.5} rx={2} fill={C.dark} />;
  }
}

export function Bit({ mood, gesture, talking, size = 150 }: { mood: Mood; gesture: Gesture; talking: boolean; size?: number }) {
  const T = useTick();
  const jump = gesture === 'cheer' ? -Math.abs(Math.sin(T * 0.22)) * 16 : 0;
  const bob = Math.sin(T * 0.12) * 4 + jump;
  const tilt = gesture === 'shrug' ? 0.14 : gesture === 'think' ? -0.12 : mood === 'surprised' ? -0.05 : Math.sin(T * 0.07) * 0.05;
  const deg = (r: number) => (r * 180) / Math.PI;
  const fl = 16 + Math.abs(Math.sin(T * 0.9)) * 9 + (gesture === 'cheer' ? 8 : 0);
  const sway = Math.sin(T * 0.2) * 3 + (gesture === 'cheer' ? Math.sin(T * 0.5) * 5 : 0);
  const [left, right] = armPoses(T, gesture, talking);
  const raised = gesture === 'wave' || gesture === 'cheer';

  return (
    <svg viewBox="-75 -125 150 220" width={(size * 150) / 220} height={size} role="img" aria-label="Bit, o robozinho">
      <g transform={`translate(0 ${bob}) rotate(${deg(tilt * 0.4)})`}>
        <polygon points={`-9,46 9,46 0,${46 + fl}`} fill={C.flame} />
        <polygon points={`-4.5,46 4.5,46 0,${46 + fl * 0.55}`} fill={C.flameCore} />
        <rect x={-12} y={38} width={24} height={10} rx={4} fill={C.metal} />

        <rect x={-8} y={-14} width={16} height={12} fill={C.shade} />
        <rect x={-26} y={-6} width={52} height={46} rx={18} fill={C.robot} />
        <rect x={-16} y={4} width={32} height={24} rx={9} fill={C.shade} />
        <circle cx={0} cy={16} r={5.5} fill={talking ? C.orange : '#f0a58f'} />

        {!raised && (
          <>
            <Arm side={-1} pose={left} />
            <Arm side={1} pose={right} />
          </>
        )}

        <g transform={`translate(0 -8) rotate(${deg(tilt)})`}>
          <line x1={0} y1={-64} x2={sway} y2={-80} stroke={C.metal} strokeWidth={4} />
          <circle cx={sway} cy={-86} r={8} fill={C.orange} />
          <rect x={-51} y={-46} width={12} height={26} rx={5} fill={C.metal} />
          <rect x={39} y={-46} width={12} height={26} rx={5} fill={C.metal} />
          <rect x={-42} y={-66} width={84} height={62} rx={26} fill={C.robot} />
          <rect x={-31} y={-56} width={62} height={34} rx={13} fill={C.bg} />
          <Eyes mood={mood} tick={T} />
          <Mouth mood={mood} talking={talking} tick={T} />
          <circle cx={-27} cy={-15} r={6} fill="rgba(228,87,46,0.28)" />
          <circle cx={27} cy={-15} r={6} fill="rgba(228,87,46,0.28)" />
        </g>

        {raised && (
          <>
            <Arm side={-1} pose={left} />
            <Arm side={1} pose={right} />
          </>
        )}
      </g>
    </svg>
  );
}

// Fala do Bit: o texto aparece letra a letra, e a boca mexe enquanto digita.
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
      <Bit mood={mood} gesture={gesture} talking={talking} />
      <div className="balao">
        <span className="sr-only" aria-live="polite">{text}</span>
        <span className="balao-fantasma" aria-hidden="true">{text}</span>
        <span className="balao-texto" aria-hidden="true">{text.slice(0, shown)}</span>
      </div>
    </div>
  );
}
