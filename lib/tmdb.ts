// Acesso ao TMDB. Roda só no servidor: o token nunca vai para o navegador.
const BASE = 'https://api.themoviedb.org/3';
export const IMG = 'https://image.tmdb.org/t/p';

export class TmdbError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Params = Record<string, string | number | undefined>;

export async function tmdb<T>(path: string, params: Params = {}, revalidate = 3600): Promise<T> {
  const token = process.env.TMDB_TOKEN;
  if (!token) throw new TmdbError('TMDB_TOKEN não configurado', 500);
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, accept: 'application/json' },
    next: { revalidate },
  });
  if (!res.ok) throw new TmdbError(`TMDB respondeu ${res.status}`, res.status);
  return (await res.json()) as T;
}

export interface TmdbProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
  display_priorities?: Record<string, number>;
}

export interface TmdbMovie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  overview: string;
  original_language?: string;
}

export interface TmdbMovieDetails extends TmdbMovie {
  runtime: number | null;
  genres: { id: number; name: string }[];
  'watch/providers'?: {
    results: Record<string, { link?: string; flatrate?: TmdbProvider[] }>;
  };
  videos?: { results: TmdbVideo[] };
}

export interface TmdbVideo {
  key: string;
  name: string;
  site: string;
  type: string;
  iso_639_1: string;
  iso_3166_1: string;
  official: boolean;
  published_at: string;
}
