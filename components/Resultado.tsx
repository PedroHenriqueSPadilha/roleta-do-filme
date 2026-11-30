'use client';

import { useState } from 'react';
import type { FilmeSorteado } from '@/lib/tipos';
import { horas } from '@/lib/formato';
import { IconeGirar } from './IconeGirar';
import { TrailerModal } from './TrailerModal';

interface Props {
  filme: FilmeSorteado;
  motivos: string[]; // filtros usados no giro
  onGirar: () => void;
  rotuloGirar: string;
  ocupado: boolean;
}

// Cartão do filme sorteado, com cara de pôster de cinema.
export function Resultado({ filme, motivos, onGirar, rotuloGirar, ocupado }: Props) {
  const tempo = horas(filme.duracao);
  const [vendoTrailer, setVendoTrailer] = useState(false);
  return (
    <article className="resultado">
      {filme.fundo && <div className="resultado-fundo" style={{ backgroundImage: `url(${filme.fundo})` }} aria-hidden="true" />}
      <div className="resultado-conteudo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="resultado-poster" src={filme.poster} alt={`Pôster de ${filme.titulo}`} width={260} height={390} />
        <div className="resultado-info">
          <p className="sobretitulo">O filme de hoje é</p>
          <h2>{filme.titulo}</h2>

          <div className="resultado-meta">
            <span className="nota">
              <strong>{filme.nota.toFixed(1).replace('.', ',')}</strong>
              <small>
                TMDB
                <br />
                {filme.votos.toLocaleString('pt-BR')} votos
              </small>
            </span>
            {filme.ano && <span className="pilula">{filme.ano}</span>}
            {tempo && <span className="pilula">{tempo}</span>}
            {filme.generos.slice(0, 3).map((g) => (
              <span key={g} className="pilula">
                {g}
              </span>
            ))}
          </div>

          <p className="resultado-sinopse">{filme.sinopse}</p>

          <div className="resultado-porque">
            <span>Por que ele?</span>
            {motivos.map((m) => (
              <em key={m}>{m}</em>
            ))}
            {filme.ondeAssistir.map((p) => (
              <em key={p.id} className="com-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.logo} alt="" width={22} height={22} />
                {p.nome}
              </em>
            ))}
          </div>

          <div className="resultado-acoes">
            {filme.trailers.length > 0 && (
              <button type="button" className="botao" onClick={() => setVendoTrailer(true)}>
                <span className="play" aria-hidden="true" />
                Ver trailer
              </button>
            )}
            {filme.linkOnde && (
              <a className="botao secundario" href={filme.linkOnde} target="_blank" rel="noreferrer">
                Onde assistir
              </a>
            )}
            <button type="button" className="botao girar-de-novo" onClick={onGirar} disabled={ocupado}>
              <IconeGirar rodando={ocupado} />
              {rotuloGirar}
            </button>
          </div>
        </div>
      </div>
      {vendoTrailer && <TrailerModal filme={filme} onFechar={() => setVendoTrailer(false)} />}
    </article>
  );
}
