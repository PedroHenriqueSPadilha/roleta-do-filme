import type { FilmeSorteado } from '@/lib/tipos';

function horas(min: number | null): string | null {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`;
}

// Cartão do filme sorteado, com o fundo do próprio filme.
export function Resultado({ filme }: { filme: FilmeSorteado }) {
  const detalhes = [filme.ano, horas(filme.duracao), filme.generos.slice(0, 3).join(', ')].filter(Boolean);
  return (
    <article className="resultado" style={filme.fundo ? { backgroundImage: `url(${filme.fundo})` } : undefined}>
      <div className="resultado-veu">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="resultado-poster" src={filme.poster} alt={`Pôster de ${filme.titulo}`} width={220} height={330} />
        <div className="resultado-info">
          <p className="resultado-rotulo">O filme de hoje é</p>
          <h2>{filme.titulo}</h2>
          <p className="resultado-detalhes">{detalhes.join(' · ')}</p>
          <p className="resultado-nota">
            <strong>{filme.nota.toFixed(1).replace('.', ',')}</strong>
            <span>
              nota no TMDB
              <br />
              {filme.votos.toLocaleString('pt-BR')} votos
            </span>
          </p>
          <p className="resultado-sinopse">{filme.sinopse}</p>
          {filme.ondeAssistir.length > 0 && (
            <div className="resultado-onde">
              <span>Disponível no seu streaming:</span>
              {filme.ondeAssistir.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.logo} alt={p.nome} title={p.nome} width={40} height={40} />
              ))}
            </div>
          )}
          <div className="resultado-acoes">
            {filme.trailer && (
              <a className="botao" href={`https://www.youtube.com/watch?v=${filme.trailer}`} target="_blank" rel="noreferrer">
                Ver trailer
              </a>
            )}
            {filme.linkOnde && (
              <a className="botao secundario" href={filme.linkOnde} target="_blank" rel="noreferrer">
                Onde assistir
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
