import type { TmdbVideo } from './tmdb';
import type { Trailer } from './tipos';

// Escolhe um trailer por idioma (e por versão dublada ou legendada), para a pessoa escolher o áudio.

const nomesIdioma = new Intl.DisplayNames(['pt-BR'], { type: 'language' });

export function nomeDoIdioma(codigo: string): string {
  if (codigo === 'cn') return 'Cantonês'; // o TMDB usa "cn" para cantonês
  let nome = codigo;
  try {
    nome = nomesIdioma.of(codigo) ?? codigo;
  } catch {
    // código fora do padrão: mostra como veio
  }
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

type Versao = 'dublado' | 'legendado' | '';

function versao(nome: string): Versao {
  if (/dublad|\bdub\b|dubbed/i.test(nome)) return 'dublado';
  if (/legendad|subtitled|\bsubs?\b|legendas/i.test(nome)) return 'legendado';
  return '';
}

// Nota de cada vídeo: trailer vale mais que teaser, oficial mais que de fã,
// e o lançado perto da estreia mais que o de relançamento ou de DVD.
function nota(v: TmdbVideo, anoEstreia: number): number {
  let n = v.type === 'Trailer' ? 100 : 0;
  if (v.official) n += 20;
  if (/trailer oficial|official trailer|trailer$/i.test(v.name.trim())) n += 5;
  // aviso de celular no cinema, comercial de TV, relançamento, versão de Blu-ray...
  if (/policy|spot|comercial|imax|4k|blu-?ray|dvd|anivers|anniversary|re-?release|relan/i.test(v.name)) n -= 40;
  const ano = Number(v.published_at?.slice(0, 4));
  if (anoEstreia && ano) n -= Math.min(60, Math.abs(ano - anoEstreia) * 15);
  return n;
}

export function escolherTrailers(videos: TmdbVideo[], idiomaOriginal = 'en', estreia = ''): Trailer[] {
  const anoEstreia = Number(estreia?.slice(0, 4)) || 0;
  let lista = videos.filter((v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));

  // Português: se houver do Brasil, o de Portugal sai.
  const temBR = lista.some((v) => v.iso_639_1 === 'pt' && v.iso_3166_1 === 'BR');
  if (temBR) lista = lista.filter((v) => !(v.iso_639_1 === 'pt' && v.iso_3166_1 !== 'BR'));

  const grupos = new Map<string, TmdbVideo>();
  for (const v of lista) {
    const chave = `${v.iso_639_1}|${versao(v.name)}`;
    const atual = grupos.get(chave);
    if (!atual || nota(v, anoEstreia) > nota(atual, anoEstreia)) grupos.set(chave, v);
  }

  // Quando o idioma tem versão dublada ou legendada, o vídeo sem rótulo sai: não dá para saber o que se ouve nele.
  for (const chave of [...grupos.keys()]) {
    const [idioma, tipo] = chave.split('|');
    if (!tipo && (grupos.has(`${idioma}|dublado`) || grupos.has(`${idioma}|legendado`))) grupos.delete(chave);
  }

  const ordem = (idioma: string) => (idioma === 'pt' ? 0 : idioma === idiomaOriginal ? 1 : idioma === 'en' ? 2 : 3);
  const ordemVersao: Record<Versao, number> = { dublado: 0, legendado: 1, '': 2 };

  return [...grupos.entries()]
    .map(([chave, v]) => ({ v, idioma: v.iso_639_1, versao: chave.split('|')[1] as Versao }))
    .sort((a, b) => ordem(a.idioma) - ordem(b.idioma) || ordemVersao[a.versao] - ordemVersao[b.versao])
    .slice(0, 6)
    .map(({ v, idioma, versao: tipo }) => ({ key: v.key, rotulo: rotular(v, idioma, tipo, idiomaOriginal), idioma, nome: v.name }));
}

// "Dublado (português)", "Legendado (português)", "Original (japonês)", "Inglês"...
function rotular(v: TmdbVideo, idioma: string, tipo: Versao, idiomaOriginal: string): string {
  const nome = idioma === 'pt' && v.iso_3166_1 === 'PT' ? 'português de Portugal' : nomeDoIdioma(idioma).toLowerCase();
  if (idioma === 'pt' && tipo) return `${tipo === 'dublado' ? 'Dublado' : 'Legendado'} (${nome})`;
  if (idioma === idiomaOriginal && !tipo) return `Original (${nome})`;
  const comMaiuscula = nome.charAt(0).toUpperCase() + nome.slice(1);
  return tipo ? `${comMaiuscula} (${tipo})` : comMaiuscula;
}
