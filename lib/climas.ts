// Filtros da roleta. Os números são os gêneros do TMDB; "|" quer dizer "ou".
export interface Clima {
  id: string;
  nome: string;
  generos?: string;
  semGeneros?: string;
}

export const CLIMAS: Clima[] = [
  { id: 'leve', nome: 'Leve e divertido', generos: '35|10751|16', semGeneros: '27|53' },
  { id: 'suspense', nome: 'Suspense', generos: '53|9648', semGeneros: '27|35|16|10751' },
  { id: 'acao', nome: 'Ação e aventura', generos: '28|12', semGeneros: '27|16|10751' },
  { id: 'emocao', nome: 'Para se emocionar', generos: '18|10749', semGeneros: '27|16' },
  { id: 'terror', nome: 'Terror', generos: '27', semGeneros: '16|10751' },
  { id: 'ficcao', nome: 'Ficção e fantasia', generos: '878|14', semGeneros: '27' },
  { id: 'surpresa', nome: 'Me surpreenda' },
];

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
