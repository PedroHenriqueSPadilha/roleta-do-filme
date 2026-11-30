// Filtros da roleta. Os números são os gêneros do TMDB; "|" quer dizer "ou".
export interface Clima {
  id: string;
  nome: string;
  generos?: string;
  semGeneros?: string;
}

// Gêneros da roleta, com os números de gênero do TMDB ("|" quer dizer "ou").
// "semGeneros" tira o que costuma estragar o pedido (comédia que é terror, ação que é desenho);
// marcando os dois juntos, nada sai (ver combinarClimas).
// "Me surpreenda" vem primeiro e marcado: de começo, o sorteio é aleatório mesmo.
export const CLIMAS: Clima[] = [
  { id: 'surpresa', nome: 'Me surpreenda' },
  { id: 'comedia', nome: 'Comédia', generos: '35', semGeneros: '27' },
  { id: 'acao', nome: 'Ação', generos: '28', semGeneros: '27|16|10751' },
  { id: 'aventura', nome: 'Aventura', generos: '12', semGeneros: '27' },
  { id: 'romance', nome: 'Romance', generos: '10749', semGeneros: '27' },
  { id: 'drama', nome: 'Drama', generos: '18', semGeneros: '27' },
  { id: 'suspense', nome: 'Suspense', generos: '53|9648', semGeneros: '27|35|16|10751' },
  { id: 'terror', nome: 'Terror', generos: '27', semGeneros: '16|10751' },
  { id: 'ficcao', nome: 'Ficção científica', generos: '878', semGeneros: '27' },
  { id: 'fantasia', nome: 'Fantasia', generos: '14', semGeneros: '27' },
  { id: 'animacao', nome: 'Animação', generos: '16' },
  { id: 'familia', nome: 'Família', generos: '10751', semGeneros: '27|53' },
  { id: 'crime', nome: 'Crime', generos: '80', semGeneros: '16|10751' },
  { id: 'documentario', nome: 'Documentário', generos: '99' },
];

// Junta vários climas numa busca só: entra filme de qualquer um deles ("ou"),
// e só fica de fora o gênero que todos os climas marcados excluem e nenhum pede.
// Ex.: comédia + suspense = comédia, thriller ou mistério, sem terror.
export function combinarClimas(ids: string[]): { generos?: string; semGeneros?: string; nomes: string[] } {
  const escolhidos = CLIMAS.filter((c) => ids.includes(c.id) && c.generos);
  if (!escolhidos.length) return { nomes: [] };
  const pede = new Set(escolhidos.flatMap((c) => c.generos!.split('|')));
  const listas = escolhidos.map((c) => new Set((c.semGeneros ?? '').split('|').filter(Boolean)));
  const fora = [...listas[0]].filter((g) => listas.every((l) => l.has(g)) && !pede.has(g));
  return {
    generos: [...pede].join('|'),
    semGeneros: fora.length ? fora.join('|') : undefined,
    nomes: escolhidos.map((c) => c.nome),
  };
}

// Quais dos climas marcados o filme sorteado atende (vai no "Por que ele?").
export function climasDoFilme(ids: string[], generosDoFilme: number[]): string[] {
  return CLIMAS.filter((c) => ids.includes(c.id) && c.generos?.split('|').some((g) => generosDoFilme.includes(Number(g)))).map((c) => c.nome);
}

// Lê "leve,suspense" da URL: só ids conhecidos, e "Me surpreenda" sozinho quando nada vale.
export function lerClimas(texto: string | null): string[] {
  const ids = (texto ?? '').split(',').filter((id) => CLIMAS.some((c) => c.id === id && c.generos));
  return ids.length ? [...new Set(ids)] : ['surpresa'];
}

export interface Duracao {
  id: string;
  nome: string;
  max?: number; // minutos
}

export const DURACOES: Duracao[] = [
  { id: 'curto', nome: 'Até 1h40', max: 100 },
  { id: 'medio', nome: 'Até 2h', max: 120 },
  { id: 'livre', nome: 'Tanto faz' },
];

// ---------- filtros opcionais ("Mais filtros") ----------

export interface Estilo {
  id: string;
  nome: string;
  ordem: string; // sort_by do TMDB
  votosMin: number;
  votosMax?: number;
  notaMin: number;
  paginas: number; // de quantas páginas do resultado o sorteio pode sair
}

export const ESTILOS: Estilo[] = [
  { id: 'populares', nome: 'Populares', ordem: 'popularity.desc', votosMin: 150, notaMin: 6.2, paginas: 12 },
  { id: 'avaliados', nome: 'Mais bem avaliados', ordem: 'vote_average.desc', votosMin: 1500, notaMin: 7.3, paginas: 5 },
  { id: 'joias', nome: 'Joias escondidas', ordem: 'vote_average.desc', votosMin: 200, votosMax: 1500, notaMin: 7, paginas: 8 },
  { id: 'qualquer', nome: 'Qualquer um', ordem: 'popularity.desc', votosMin: 50, notaMin: 5.5, paginas: 40 },
];

export interface Epoca {
  id: string;
  nome: string;
  de?: string; // AAAA-MM-DD
  ate?: string;
}

export function epocas(hoje = new Date()): Epoca[] {
  const ano = hoje.getFullYear();
  return [
    { id: 'qualquer', nome: 'Qualquer época' },
    { id: 'recentes', nome: 'Recentes', de: `${ano - 3}-01-01` },
    { id: 'anos2000', nome: 'Anos 2000 e 2010', de: '2000-01-01', ate: '2019-12-31' },
    { id: 'classicos', nome: 'Clássicos', ate: '1999-12-31' },
  ];
}
