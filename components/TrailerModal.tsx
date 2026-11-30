'use client';

import { useEffect, useRef, useState } from 'react';
import type { Trailer } from '@/lib/tipos';

interface Props {
  titulo: string;
  trailers: Trailer[];
  onFechar: () => void;
}

// Trailer tocando dentro do site, num modal, com a escolha do idioma do áudio.
// Usa <dialog> nativo: prende o foco, fecha no Esc e fica por cima de tudo.
export function TrailerModal({ titulo, trailers, onFechar }: Props) {
  const caixa = useRef<HTMLDialogElement>(null);
  const [escolhido, setEscolhido] = useState(0);
  const trailer = trailers[escolhido] ?? trailers[0];
  // Legenda em português ligada sozinha quando o áudio não é em português.
  const [legenda, setLegenda] = useState(trailer?.idioma !== 'pt');
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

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

  function trocar(i: number) {
    setEscolhido(i);
    setLegenda(trailers[i].idioma !== 'pt');
  }

  if (!trailer) return null;

  const params = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1', hl: 'pt-BR' });
  if (legenda) {
    params.set('cc_load_policy', '1');
    params.set('cc_lang_pref', 'pt');
  }
  const src = `https://www.youtube-nocookie.com/embed/${trailer.key}?${params}`;

  return (
    <dialog
      ref={caixa}
      className="trailer-modal"
      aria-labelledby="trailer-titulo"
      onCancel={(e) => {
        // Esc
        e.preventDefault();
        fechar.current();
      }}
      onClick={(e) => {
        // clique fora do cartão (no fundo escuro) fecha
        if (e.target === e.currentTarget) fechar.current();
      }}
    >
      <div className="trailer-cartao">
        <div className="trailer-topo">
          <h3 id="trailer-titulo">
            <small>Trailer</small>
            {titulo}
          </h3>
          <button type="button" className="trailer-fechar" aria-label="Fechar trailer" onClick={() => fechar.current()}>
            ×
          </button>
        </div>

        <div className="trailer-opcoes">
          {trailers.length > 1 && (
            <div className="trailer-idiomas" role="radiogroup" aria-label="Idioma do áudio">
              {trailers.map((t, i) => (
                <button
                  key={t.key}
                  type="button"
                  role="radio"
                  aria-checked={i === escolhido}
                  className={`chip${i === escolhido ? ' ativo' : ''}`}
                  onClick={() => trocar(i)}
                  title={t.nome}
                >
                  {t.rotulo}
                </button>
              ))}
            </div>
          )}
          {trailers.length === 1 && <span className="trailer-unico">Áudio: {trailer.rotulo}</span>}
          <button
            type="button"
            role="switch"
            aria-checked={legenda}
            className={`interruptor${legenda ? ' ligado' : ''}`}
            onClick={() => setLegenda((v) => !v)}
          >
            <span className="interruptor-trilho" aria-hidden="true">
              <span />
            </span>
            Legenda em português
          </button>
        </div>

        <div className="trailer-player">
          <iframe
            key={src}
            src={src}
            title={`Trailer de ${titulo} (${trailer.rotulo})`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>

        <p className="trailer-rodape">
          A legenda depende de o YouTube ter uma para esse vídeo. Não abriu?{' '}
          <a href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">
            Assistir no YouTube
          </a>
        </p>
      </div>
    </dialog>
  );
}
