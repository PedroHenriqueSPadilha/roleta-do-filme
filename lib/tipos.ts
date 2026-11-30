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
  trailers: Trailer[]; // um por idioma, na ordem em que aparecem para escolher
  climas: string[]; // climas marcados que o filme atende
}

export interface Trailer {
  key: string; // id do vídeo no YouTube
  rotulo: string; // "Português (dublado)", "Japonês (original)"...
  idioma: string; // código ISO 639-1
  nome: string; // título do vídeo no YouTube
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
