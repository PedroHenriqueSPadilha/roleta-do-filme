import { IMG, tmdb } from '@/lib/tmdb';
import type { Pessoa } from '@/lib/tipos';

interface TmdbPessoa {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  popularity: number;
  known_for?: { title?: string; name?: string; media_type: string }[];
}

const FUNCOES: Record<string, string> = { Acting: 'Atuação', Directing: 'Direção' };

// Sugestões para o campo "Com quem": atores, atrizes e diretores.
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 60);
  if (q.length < 2) return Response.json({ pessoas: [] });
  try {
    const data = await tmdb<{ results: TmdbPessoa[] }>('/search/person', { query: q, language: 'pt-BR', include_adult: 'false' }, 86400);
    const pessoas: Pessoa[] = data.results
      .filter((p) => FUNCOES[p.known_for_department])
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        nome: p.name,
        foto: p.profile_path ? `${IMG}/w185${p.profile_path}` : null,
        funcao: FUNCOES[p.known_for_department],
        conhecidoPor: (p.known_for ?? [])
          .filter((k) => k.media_type === 'movie')
          .map((k) => k.title ?? k.name)
          .filter(Boolean)
          .slice(0, 2)
          .join(', '),
      }));
    return Response.json({ pessoas });
  } catch {
    return Response.json({ pessoas: [] }, { status: 502 });
  }
}
