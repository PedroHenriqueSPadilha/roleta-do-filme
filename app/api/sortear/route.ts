import { climasDoFilme, combinarClimas, DURACOES, ESTILOS, epocas, lerClimas } from '@/lib/climas';
import { IMG, tmdb, TmdbError, type TmdbMovie, type TmdbMovieDetails } from '@/lib/tmdb';
import type { FilmeSorteado, Provedor, Sorteio } from '@/lib/tipos';
import { escolherTrailers } from '@/lib/trailers';

const NOMES: Record<string, string> = {
  'Amazon Prime Video': 'Prime Video',
  'Disney Plus': 'Disney+',
  'Paramount Plus': 'Paramount+',
  'Apple TV': 'Apple TV+',
  'Claro video': 'Claro Video',
};

export const dynamic = 'force-dynamic';

function embaralhar<T>(lista: T[]): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const provedores = (url.searchParams.get('provedores') ?? '')
    .split(',')
    .map((v) => Number(v))
    .filter((v) => Number.isInteger(v) && v > 0)
    .slice(0, 20);
  if (!provedores.length) {
    return Response.json({ erro: 'Escolha pelo menos um streaming.' }, { status: 400 });
  }
  const idsClimas = lerClimas(url.searchParams.get('clima'));
  const clima = combinarClimas(idsClimas);
  const duracao = DURACOES.find((d) => d.id === url.searchParams.get('duracao')) ?? DURACOES[DURACOES.length - 1];
  const estilo = ESTILOS.find((e) => e.id === url.searchParams.get('estilo')) ?? ESTILOS[0];
  const epoca = epocas().find((e) => e.id === url.searchParams.get('epoca'));
  const pessoa = Number(url.searchParams.get('pessoa'));
  const comPessoa = Number.isInteger(pessoa) && pessoa > 0;
  const nacional = url.searchParams.get('nacional') === '1';

  // Filmografia de uma pessoa e filme brasileiro têm bem menos votos: o piso desce para não zerar a busca.
  const votosMin = comPessoa || nacional ? Math.min(estilo.votosMin, estilo.id === 'avaliados' ? 300 : 40) : estilo.votosMin;

  const filtro = {
    watch_region: 'BR',
    with_watch_providers: provedores.join('|'),
    with_watch_monetization_types: 'flatrate',
    with_genres: clima.generos,
    without_genres: clima.semGeneros,
    'with_runtime.gte': 60,
    'with_runtime.lte': duracao.max,
    'vote_count.gte': votosMin,
    'vote_count.lte': estilo.votosMax,
    'vote_average.gte': estilo.notaMin,
    'primary_release_date.gte': epoca?.de,
    'primary_release_date.lte': epoca?.ate,
    with_people: comPessoa ? pessoa : undefined,
    with_origin_country: nacional ? 'BR' : undefined,
    include_adult: 'false',
    language: 'pt-BR',
    sort_by: estilo.ordem,
  };

  try {
    type Pagina = { results: TmdbMovie[]; total_pages: number };
    const primeira = await tmdb<Pagina>('/discover/movie', { ...filtro, page: 1 });
    if (!primeira.results.length) {
      return Response.json({ erro: 'nada' }, { status: 404 });
    }
    const pagina = 1 + Math.floor(Math.random() * Math.min(primeira.total_pages, estilo.paginas, 500));
    const lista = pagina === 1 ? primeira : await tmdb<Pagina>('/discover/movie', { ...filtro, page: pagina });
    const candidatos = lista.results.filter((f) => f.poster_path);
    if (!candidatos.length) return Response.json({ erro: 'nada' }, { status: 404 });

    const escolhido = candidatos[Math.floor(Math.random() * candidatos.length)];
    // O idioma original entra na busca de vídeos: dá para ouvir o trailer como foi feito.
    const original = escolhido.original_language ?? 'en';
    const d = await tmdb<TmdbMovieDetails>(`/movie/${escolhido.id}`, {
      language: 'pt-BR',
      append_to_response: 'watch/providers,videos',
      include_video_language: [...new Set(['pt-BR', original, 'en'])].join(','),
    });

    let sinopse = d.overview;
    if (!sinopse) {
      const en = await tmdb<TmdbMovie>(`/movie/${escolhido.id}`, { language: 'en-US' });
      sinopse = en.overview;
    }

    const br = d['watch/providers']?.results?.BR;
    const ondeAssistir: Provedor[] = (br?.flatrate ?? [])
      .filter((p) => provedores.includes(p.provider_id))
      .map((p) => ({ id: p.provider_id, nome: NOMES[p.provider_name] ?? p.provider_name, logo: `${IMG}/w92${p.logo_path}` }));


    const filme: FilmeSorteado = {
      id: d.id,
      titulo: d.title,
      ano: (d.release_date ?? '').slice(0, 4),
      duracao: d.runtime,
      nota: Math.round(d.vote_average * 10) / 10,
      votos: d.vote_count,
      sinopse: sinopse || 'Sem sinopse disponível.',
      poster: `${IMG}/w500${d.poster_path}`,
      fundo: d.backdrop_path ? `${IMG}/w1280${d.backdrop_path}` : null,
      generos: d.genres.map((g) => g.name),
      ondeAssistir,
      linkOnde: br?.link ?? null,
      climas: climasDoFilme(idsClimas, d.genres.map((g) => g.id)),
      trailers: escolherTrailers(d.videos?.results ?? [], d.original_language, d.release_date),
    };

    const posters = embaralhar(candidatos.filter((f) => f.id !== escolhido.id)).map((f) => `${IMG}/w342${f.poster_path}`);
    const resposta: Sorteio = { filme, posters };
    return Response.json(resposta);
  } catch (e) {
    const status = e instanceof TmdbError ? e.status : 500;
    console.error('[sortear]', e instanceof Error ? e.message : e);
    return Response.json({ erro: 'Não foi possível buscar os filmes agora.' }, { status: status === 401 ? 500 : 502 });
  }
}
