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
