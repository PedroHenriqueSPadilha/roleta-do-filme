// Formato das respostas das rotas /api, usado pela tela.
export interface Provedor {
  id: number;
  nome: string;
  logo: string;
}

export interface FilmeSorteado {
  id: number;
  titulo: string;
  ano: string;
  duracao: number | null;
  nota: number;
  votos: number;
  sinopse: string;
  poster: string;
  fundo: string | null;
  generos: string[];
  ondeAssistir: Provedor[];
  linkOnde: string | null;
  trailer: string | null;
}

export interface Sorteio {
  filme: FilmeSorteado;
  posters: string[]; // os outros pôsteres que passam na roleta
}

export interface Destaque {
  id: number;
  titulo: string;
  poster: string;
  fundo: string;
}

export interface Pessoa {
  id: number;
  nome: string;
  foto: string | null;
  funcao: string;
  conhecidoPor: string;
}
