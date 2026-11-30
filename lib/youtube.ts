// Carrega a API de player do YouTube uma vez só, sob demanda.

export interface YTPlayer {
  destroy(): void;
  playVideo(): void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      host?: string;
      videoId: string;
      width?: string;
      height?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let carregando: Promise<YTNamespace> | null = null;

export function carregarYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (carregando) return carregando;
  carregando = new Promise((ok, falha) => {
    const anterior = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      anterior?.();
      if (window.YT) ok(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      carregando = null;
      falha(new Error('YouTube indisponível'));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

// Erros em que o dono do vídeo não deixa tocar fora do YouTube (ou o vídeo sumiu).
export const ERROS_SEM_EMBED = new Set([2, 5, 100, 101, 150, 153]);
