'use client';

import { useEffect, useRef, useState } from 'react';
import { horas } from '@/lib/formato';
import type { FilmeSorteado } from '@/lib/tipos';
import { carregarYouTube, ERROS_SEM_EMBED, type YTPlayer } from '@/lib/youtube';

interface Props {
  filme: FilmeSorteado;
  onFechar: () => void;
}

const youtube = (key: string) => `https://www.youtube.com/watch?v=${key}`;

// Trailer tocando dentro do site, com o fundo do filme e a escolha do áudio.
// O player é o da API do YouTube: assim dá para saber quando o dono do vídeo não deixa
// tocar fora do YouTube e passar sozinho para o próximo idioma.
export function TrailerModal({ filme, onFechar }: Props) {
  const { trailers } = filme;
  const caixa = useRef<HTMLDialogElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const [escolhido, setEscolhido] = useState(0);
  const [bloqueados, setBloqueados] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const fechar = useRef(onFechar);
  fechar.current = onFechar;
  const trailer = trailers[escolhido] ?? trailers[0];
  const semVideo = trailers.every((t) => bloqueados.includes(t.key));

  useEffect(() => {
    const d = caixa.current;
    if (!d) return;
    d.showModal();
    const raiz = document.documentElement;
    const antes = raiz.style.overflow;
    raiz.style.overflow = 'hidden'; // a página de trás não rola com o modal aberto
    // Sem ouvir o evento "close": ele chega depois, numa tarefa à parte, e fecharia o modal recém-aberto.
    return () => {
      raiz.style.overflow = antes;
      if (d.open) d.close();
    };
  }, []);

  // Um player novo a cada troca de idioma.
  useEffect(() => {
    if (!trailer || bloqueados.includes(trailer.key)) return;
    let player: YTPlayer | null = null;
    let vivo = true;
    setCarregando(true);
    carregarYouTube()
      .then((YT) => {
        const area = palco.current;
        if (!vivo || !area) return;
        area.replaceChildren();
        const alvo = document.createElement('div');
        area.appendChild(alvo);
        player = new YT.Player(alvo, {
          host: 'https://www.youtube-nocookie.com',
          videoId: trailer.key,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            hl: 'pt-BR',
            cc_lang_pref: 'pt',
            cc_load_policy: trailer.idioma === 'pt' ? 0 : 1,
          },
          events: {
            onReady: (e) => {
              if (!vivo) return;
              setCarregando(false);
              e.target.playVideo();
            },
            onError: (e) => {
              if (!vivo || !ERROS_SEM_EMBED.has(e.data)) return;
              setCarregando(false);
              setBloqueados((b) => (b.includes(trailer.key) ? b : [...b, trailer.key]));
            },
          },
        });
      })
      .catch(() => {
        if (vivo) setBloqueados((b) => [...b, trailer.key]);
      });
    return () => {
      vivo = false;
      player?.destroy();
    };
  }, [trailer, bloqueados]);

  // Vídeo que não toca fora do YouTube: pula para o próximo idioma que toque.
  useEffect(() => {
    if (!trailer || !bloqueados.includes(trailer.key)) return;
    const proximo = trailers.findIndex((t) => !bloqueados.includes(t.key));
    if (proximo >= 0) {
      setAviso(`O trailer "${trailer.rotulo}" só toca no próprio YouTube. Coloquei "${trailers[proximo].rotulo}" no lugar.`);
      setEscolhido(proximo);
    }
  }, [trailer, trailers, bloqueados]);

  function escolher(i: number) {
    const t = trailers[i];
    if (bloqueados.includes(t.key)) {
      window.open(youtube(t.key), '_blank', 'noopener');
      return;
    }
    setAviso(null);
    setEscolhido(i);
  }

  if (!trailer) return null;
  const meta = [filme.ano, horas(filme.duracao), filme.generos.slice(0, 2).join(' · ')].filter(Boolean).join('  ·  ');

  return (
    <dialog
      ref={caixa}
      className="trailer-modal"
      aria-labelledby="trailer-titulo"
      onCancel={(e) => {
        e.preventDefault(); // Esc
        fechar.current();
      }}
    >
      {filme.fundo && <div className="trailer-fundo" style={{ backgroundImage: `url(${filme.fundo})` }} aria-hidden="true" />}
      <div className="trailer-veu" onClick={() => fechar.current()} aria-hidden="true" />

      <div className="trailer-cartao">
        <header className="trailer-topo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="trailer-poster" src={filme.poster} alt="" width={46} height={69} />
          <div className="trailer-titulo">
            <span className="trailer-selo">
              <span className="play" aria-hidden="true" />
              Trailer
            </span>
            <h3 id="trailer-titulo">{filme.titulo}</h3>
            {meta && <p>{meta}</p>}
          </div>
          <button type="button" className="trailer-fechar" aria-label="Fechar trailer" onClick={() => fechar.current()}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="trailer-player">
          <div ref={palco} className="trailer-iframe" />
          {carregando && !semVideo && (
            <div className="trailer-carregando" aria-label="Carregando o trailer">
              <span />
            </div>
          )}
          {semVideo && (
            <div className="trailer-sem-video">
              <p>Esse trailer só toca no próprio YouTube.</p>
              <a className="botao" href={youtube(trailer.key)} target="_blank" rel="noreferrer">
                Assistir no YouTube
              </a>
            </div>
          )}
        </div>

        <footer className="trailer-pe">
          <div className="trailer-audio">
            <span className="trailer-rotulo">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              Áudio
            </span>
            <div className="trailer-segmentos" role="radiogroup" aria-label="Áudio do trailer">
              {trailers.map((t, i) => {
                const bloqueado = bloqueados.includes(t.key);
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="radio"
                    aria-checked={i === escolhido && !bloqueado}
                    className={`${i === escolhido && !bloqueado ? 'ativo' : ''}${bloqueado ? ' bloqueado' : ''}`}
                    onClick={() => escolher(i)}
                    title={bloqueado ? 'Só toca no YouTube: abre numa aba nova' : t.nome}
                  >
                    {t.rotulo}
                    {bloqueado && <span aria-hidden="true"> ↗</span>}
                  </button>
                );
              })}
            </div>
          </div>
          <a className="trailer-yt" href={youtube(trailer.key)} target="_blank" rel="noreferrer">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="4.5" fill="#ff3b30" />
              <path d="M10 9l5 3-5 3z" fill="#fff" />
            </svg>
            Abrir no YouTube
          </a>
        </footer>

        {(aviso || trailer.idioma !== 'pt') && (
          <p className="trailer-nota">
            {aviso ?? 'Quer legenda? Use o botão CC do player, quando o vídeo tiver. Na engrenagem dá para traduzir para o português.'}
          </p>
        )}
      </div>
    </dialog>
  );
}
