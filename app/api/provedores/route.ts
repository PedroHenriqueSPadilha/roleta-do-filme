import { IMG, tmdb, TmdbError, type TmdbProvider } from '@/lib/tmdb';
import type { Provedor } from '@/lib/tipos';

// Streamings de assinatura no Brasil, na ordem de destaque do próprio TMDB/JustWatch.
// Ficam de fora as variações "com anúncios", os canais dentro de outra loja
// e as lojas de aluguel e compra, que não são assinatura.
const VARIACAO = /(with ads|com anúncios|channel|canal|store|justwatch|google play|youtube|microsoft|^amazon video$)/i;

// Nomes como o público conhece.
const NOMES: Record<string, string> = {
  'Amazon Prime Video': 'Prime Video',
  'Disney Plus': 'Disney+',
  'Paramount Plus': 'Paramount+',
  'Apple TV': 'Apple TV+',
  'Claro video': 'Claro Video',
};

export async function GET() {
  try {
    const data = await tmdb<{ results: TmdbProvider[] }>('/watch/providers/movie', { watch_region: 'BR', language: 'pt-BR' }, 86400);
    const vistos = new Set<string>();
    const provedores: Provedor[] = data.results
      .filter((p) => !VARIACAO.test(p.provider_name))
      .sort((a, b) => (a.display_priorities?.BR ?? a.display_priority) - (b.display_priorities?.BR ?? b.display_priority))
      .filter((p) => {
        const chave = p.provider_name.toLowerCase();
        if (vistos.has(chave)) return false;
        vistos.add(chave);
        return true;
      })
      .slice(0, 12)
      .map((p) => ({ id: p.provider_id, nome: NOMES[p.provider_name] ?? p.provider_name, logo: `${IMG}/w92${p.logo_path}` }));
    return Response.json({ provedores });
  } catch (e) {
    const status = e instanceof TmdbError ? e.status : 500;
    return Response.json({ erro: 'Não foi possível carregar os streamings.' }, { status: status === 401 ? 500 : 502 });
  }
}
