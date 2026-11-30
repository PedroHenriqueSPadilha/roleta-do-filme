import { IMG, tmdb, type TmdbMovie } from '@/lib/tmdb';
import type { Destaque } from '@/lib/tipos';

// Filmes em alta na semana: enfeitam a roleta antes do primeiro giro.
export async function GET() {
  try {
    const data = await tmdb<{ results: TmdbMovie[] }>('/trending/movie/week', { language: 'pt-BR' }, 21600);
    const destaques: Destaque[] = data.results
      .filter((f) => f.poster_path && f.backdrop_path)
      .slice(0, 20)
      .map((f) => ({ id: f.id, titulo: f.title, poster: `${IMG}/w342${f.poster_path}`, fundo: `${IMG}/w1280${f.backdrop_path}` }));
    return Response.json({ destaques });
  } catch {
    return Response.json({ destaques: [] });
  }
}
