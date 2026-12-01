'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { preconnect } from 'react-dom';
import { precarregar } from '@/lib/precarregar';
import { CLIMAS, DURACOES, ESTILOS, epocas } from '@/lib/climas';
import type { Destaque, Pessoa, Provedor, Sorteio } from '@/lib/tipos';
import { IconeGirar } from './IconeGirar';
import { Logo } from './Logo';
import { type Gesture, type Mood, Narrador } from './Pipoca';
import { BuscaPessoa } from './BuscaPessoa';
import { Fundo } from './Fundo';
import { Resultado } from './Resultado';
import { montarGiro, Roleta } from './Roleta';

type Fase = 'escolha' | 'buscando' | 'girando' | 'resultado';

interface Fala {
  text: string;
  mood: Mood;
  gesture: Gesture;
  duracao?: number; // ms para digitar o balão (no vídeo, o tempo da frase falada)
}

declare global {
  interface Window {
    // Só no modo de gravação do vídeo (?video): o roteiro manda a Pipoca falar.
    __falar?: (text: string, mood: Mood, gesture: Gesture, duracao?: number) => void;
  }
}

const CHAVE = 'roleta.provedores';

// Nome curto embaixo do logo, para caber no quadradinho.
const NOME_CURTO: Record<string, string> = {
  'Prime Video': 'Prime',
  'Apple TV+': 'Apple TV',
  'Claro Video': 'Claro',
  'Paramount+': 'Paramount',
};

const FRASES_GIRO: Fala[] = [
  { text: 'Girando... deixa comigo!', mood: 'surprised', gesture: 'cheer' },
  { text: 'Vamos ver o que o destino escolheu para hoje...', mood: 'thinking', gesture: 'think' },
  { text: 'Roda, roda, roda... Já estou estourando de ansiedade!', mood: 'happy', gesture: 'cheer' },
];

// Tempo com o pôster escolhido em destaque antes de abrir os detalhes.
const PAUSA_REVELAR = 1100;

// O elemento cabe inteiro na tela?
function inteiroNaTela(el: HTMLElement | null): boolean {
  if (!el) return true;
  const r = el.getBoundingClientRect();
  return r.top >= 0 && r.bottom <= innerHeight;
}

export function App() {
  // Abre a conexão com o servidor de imagens do TMDB logo de cara.
  preconnect('https://image.tmdb.org');

  const [provedores, setProvedores] = useState<Provedor[]>([]);
  const [erroProvedores, setErroProvedores] = useState(false);
  const [destaques, setDestaques] = useState<Destaque[]>([]);
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [climas, setClimas] = useState<string[]>(['surpresa']);
  const [duracao, setDuracao] = useState('livre');
  const [estilo, setEstilo] = useState('populares');
  const [epoca, setEpoca] = useState('qualquer');
  const [pessoa, setPessoa] = useState<Pessoa | null>(null);
  const [nacional, setNacional] = useState(false);
  const [maisAberto, setMaisAberto] = useState(false);
  const [motivosGiro, setMotivosGiro] = useState<string[]>([]);
  const [fase, setFase] = useState<Fase>('escolha');
  const [sorteio, setSorteio] = useState<Sorteio | null>(null);
  const [giro, setGiro] = useState(0);
  const [fala, setFala] = useState<Fala>({
    text: 'Oi, eu sou a Pipoca! Marca os streamings que você assina que eu escolho o filme de hoje.',
    mood: 'happy',
    gesture: 'wave',
  });
  const [revelado, setRevelado] = useState(false);
  const jaOrientou = useRef(false);
  const modoVideo = useRef(false);

  // Fala da Pipoca. No vídeo quem fala é o roteiro (com a narração gravada), então o site fica quieto.
  function dizer(f: Fala) {
    if (!modoVideo.current) setFala(f);
  }

  useEffect(() => {
    if (!new URLSearchParams(location.search).has('video')) return;
    modoVideo.current = true;
    setFala({ text: '', mood: 'happy', gesture: 'explain' });
    window.__falar = (text, mood, gesture, duracao) => setFala({ text, mood, gesture, duracao });
    return () => {
      delete window.__falar;
    };
  }, []);
  const narrador = useRef<HTMLDivElement>(null);
  const palco = useRef<HTMLElement>(null);
  const giroAtual = useRef(0);

  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
      if (Array.isArray(salvo)) setSelecionados(salvo.filter((v) => typeof v === 'number'));
    } catch {
      // preferência corrompida: começa vazio
    }
    fetch('/api/provedores')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { provedores: Provedor[] }) => setProvedores(d.provedores))
      .catch(() => setErroProvedores(true));
    fetch('/api/destaques')
      .then((r) => r.json())
      .then(async (d: { destaques: Destaque[] }) => {
        // Os pôsteres que aparecem de cara entram já carregados.
        // A roleta parada começa mostrando os primeiros e os últimos da lista.
        await precarregar(
          [...d.destaques.slice(0, 6), ...d.destaques.slice(-5)].map((x) => x.poster),
          2500,
        );
        setDestaques(d.destaques);
        precarregar(d.destaques.map((x) => x.poster), 8000);
      })
      .catch(() => undefined);
  }, []);

  // Telas menores: ao girar, mostra a Pipoca e a roleta; ao revelar, desce até os detalhes.
  // Quando tudo cabe na mesma tela, nada rola.
  // Rola só depois de a tela se redesenhar: feita no clique, a rolagem suave era cancelada.
  useEffect(() => {
    if (fase !== 'girando') return;
    const id = requestAnimationFrame(() => {
      if (inteiroNaTela(palco.current)) return;
      const alvo = narrador.current ?? palco.current;
      if (alvo) window.scrollTo({ top: Math.max(0, scrollY + alvo.getBoundingClientRect().top - 8), behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [fase, giro]);

  useEffect(() => {
    if (!revelado) return;
    const id = requestAnimationFrame(() => {
      const el = palco.current;
      if (!el || inteiroNaTela(el)) return;
      window.scrollTo({ top: Math.max(0, scrollY + el.getBoundingClientRect().top - 8), behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [revelado]);

  const faixaGiro = useMemo(() => (sorteio ? montarGiro(sorteio.posters, sorteio.filme.poster) : null), [sorteio]);
  const faixaParada = useMemo(() => destaques.map((d) => d.poster), [destaques]);
  const fundo = revelado && sorteio ? sorteio.filme.fundo : destaques[0]?.fundo ?? null;

  function alternar(id: number) {
    const novos = selecionados.includes(id) ? selecionados.filter((v) => v !== id) : [...selecionados, id];
    setSelecionados(novos);
    localStorage.setItem(CHAVE, JSON.stringify(novos));
    if (!jaOrientou.current && novos.length > 0 && fase === 'escolha') {
      jaOrientou.current = true;
      dizer({ text: 'Boa! Se quiser, escolhe o gênero e o tempo. Ou gira direto que eu te surpreendo!', mood: 'happy', gesture: 'point' });
    }
  }

  // Filtros atuais como texto: identifica se o sorteio guardado ainda vale.
  const params = new URLSearchParams({
    provedores: [...selecionados].sort((a, b) => a - b).join(','),
    clima: [...climas].sort().join(','),
    duracao,
    estilo,
    epoca,
  });
  if (pessoa) params.set('pessoa', String(pessoa.id));
  if (nacional) params.set('nacional', '1');
  const chave = params.toString();

  // Próximo sorteio já buscado, com as imagens carregadas: o giro começa na hora.
  const pronto = useRef<{ chave: string; sorteio: Promise<Sorteio | 404 | null> } | null>(null);

  function buscarSorteio(q: string): Promise<Sorteio | 404 | null> {
    return fetch(`/api/sortear?${q}`)
      .then(async (r) => {
        if (r.status === 404) return 404 as const;
        if (!r.ok) return null;
        const novo: Sorteio = await r.json();
        // A roleta só gira com todos os pôsteres já na memória: sem quadro vazio passando.
        await precarregar([novo.filme.poster, ...novo.posters]);
        if (novo.filme.fundo) precarregar([novo.filme.fundo], 8000);
        return novo;
      })
      .catch(() => null);
  }

  useEffect(() => {
    if (!selecionados.length || fase === 'buscando') return;
    if (pronto.current?.chave === chave) return;
    const espera = setTimeout(() => {
      pronto.current = { chave, sorteio: buscarSorteio(chave) };
    }, 500);
    return () => clearTimeout(espera);
  }, [chave, fase, selecionados.length]);

  async function girar() {
    if (!selecionados.length || fase === 'buscando' || fase === 'girando') return;
    setFase('buscando');
    dizer({ text: 'Procurando filmes nos seus streamings...', mood: 'thinking', gesture: 'think' });
    const guardado = pronto.current?.chave === chave ? pronto.current.sorteio : null;
    pronto.current = null;
    try {
      const resposta = await (guardado ?? buscarSorteio(chave));
      if (resposta === 404) {
        setFase(sorteio ? 'resultado' : 'escolha');
        dizer({
          text: extras.length
            ? `Não achei nada com essa combinação nos seus streamings. Tenta tirar um dos filtros extras (${extras.join(', ')}).`
            : climas.length > 1
              ? 'Não achei nada com esses gêneros nos seus streamings. Tenta marcar outros ou ter mais tempo.'
              : 'Não achei nada com esse filtro nos seus streamings. Tenta outro gênero ou mais tempo.',
          mood: 'sad',
          gesture: 'shrug',
        });
        return;
      }
      if (!resposta) throw new Error('falha no sorteio');
      const novo = resposta;
      setSorteio(novo);
      setRevelado(false);
      giroAtual.current += 1;
      setMotivosGiro([...novo.filme.climas, duracao !== 'livre' ? nomeDuracao : '', ...extras].filter(Boolean));
      setGiro((g) => g + 1);
      setFase('girando');
      dizer(FRASES_GIRO[Math.floor(Math.random() * FRASES_GIRO.length)]);
    } catch {
      setFase(sorteio ? 'resultado' : 'escolha');
      dizer({ text: 'Não consegui falar com o catálogo agora. Tenta de novo em instantes.', mood: 'sad', gesture: 'shrug' });
    }
  }

  function parou() {
    if (!sorteio) return;
    setFase('resultado');
    const { titulo, ondeAssistir } = sorteio.filme;
    const onde = ondeAssistir.map((p) => p.nome);
    const lugar = onde.length > 1 ? `${onde.slice(0, -1).join(', ')} e ${onde[onde.length - 1]}` : onde[0];
    dizer({
      text: lugar ? `Saiu "${titulo}"! Está no ${lugar}. Bora assistir?` : `Saiu "${titulo}"! Veja onde assistir nos detalhes.`,
      mood: 'happy',
      gesture: 'cheer',
    });
    const deste = giroAtual.current;
    setTimeout(() => {
      if (giroAtual.current === deste) setRevelado(true);
    }, PAUSA_REVELAR);
  }

  const ocupado = fase === 'buscando' || fase === 'girando';
  const listaEpocas = epocas();
  const extras = [
    estilo !== 'populares' ? ESTILOS.find((e) => e.id === estilo)?.nome : null,
    epoca !== 'qualquer' ? listaEpocas.find((e) => e.id === epoca)?.nome : null,
    pessoa ? `com ${pessoa.nome}` : null,
    nacional ? 'Brasileiro' : null,
  ].filter((v): v is string => Boolean(v));

  function escolherPessoa(p: Pessoa | null) {
    setPessoa(p);
    if (p) dizer({ text: `Boa! Vou procurar filmes com ${p.nome} nos seus streamings.`, mood: 'happy', gesture: 'point' });
  }

  // Clima aceita mais de um. "Me surpreenda" é sozinho: marcar ele limpa os outros, e vice-versa.
  // Desmarcar o último volta para "Me surpreenda".
  function alternarClima(id: string) {
    if (id === 'surpresa') return setClimas(['surpresa']);
    const sem = climas.filter((c) => c !== 'surpresa');
    const novos = sem.includes(id) ? sem.filter((c) => c !== id) : [...sem, id];
    setClimas(novos.length ? novos : ['surpresa']);
  }
  const nomeDuracao = DURACOES.find((d) => d.id === duracao)?.nome ?? '';
  const mostrarGiro = sorteio && faixaGiro && (fase === 'girando' || fase === 'resultado');

  const rotuloGirar = fase === 'buscando' ? 'Procurando...' : fase === 'girando' ? 'Girando...' : sorteio ? 'Girar de novo' : 'Girar a roleta';

  return (
    <div className="app">
      <Fundo src={fundo} />

      <header className="topo">
        <div className="marca">
          <Logo size={40} />
          Roleta do Filme
        </div>
        <div className="topo-dir">
          <span className="topo-autor">
            Feito por{' '}
            <a href="https://github.com/PedroHenriqueSPadilha" target="_blank" rel="noreferrer">
              Pedro Henrique
            </a>
          </span>
          <a className="topo-link" href="https://github.com/PedroHenriqueSPadilha/roleta-do-filme" target="_blank" rel="noreferrer">
            Código no GitHub
          </a>
        </div>
      </header>

      <main className="tela">
        <div className="lado">
          <div className="lado-narrador" ref={narrador}>
            <Narrador text={fala.text} mood={fala.mood} gesture={fala.gesture} duracao={fala.duracao} />
          </div>

          <section className="painel" aria-label="Escolhas da roleta">
            <div className="painel-rolagem">
              <div className="bloco">
                <div className="bloco-titulo">
                  <span>1</span> Onde você assina?
                  <small>{selecionados.length ? `${selecionados.length} selecionado${selecionados.length > 1 ? 's' : ''}` : 'toque para marcar'}</small>
                </div>
                {erroProvedores && <p className="aviso">Não consegui carregar os streamings. Recarregue a página.</p>}
                <div className="logos">
                  {provedores.length === 0 && !erroProvedores
                    ? Array.from({ length: 12 }, (_, i) => <div key={i} className="logo esqueleto" />)
                    : provedores.map((p) => {
                        const ativo = selecionados.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            className={`logo${ativo ? ' ativo' : ''}`}
                            onClick={() => alternar(p.id)}
                            aria-pressed={ativo}
                            aria-label={p.nome}
                            title={p.nome}
                            disabled={ocupado}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.logo} alt="" width={44} height={44} />
                            <span>{NOME_CURTO[p.nome] ?? p.nome}</span>
                          </button>
                        );
                      })}
                </div>
              </div>

              <div className="bloco">
                <div className="bloco-titulo">
                  <span>2</span> Que tipo de filme?
                  {climas.includes('surpresa') ? (
                    <small>pode marcar mais de um</small>
                  ) : (
                    <>
                      <small>
                        {climas.length} {climas.length === 1 ? 'marcado' : 'marcados'}
                      </small>
                      <button type="button" className="titulo-limpar" onClick={() => setClimas(['surpresa'])} disabled={ocupado}>
                        Limpar
                      </button>
                    </>
                  )}
                </div>
                {/* Linhas justificadas: cada linha estica até a borda, sem cortar nome nenhum. */}
                <div className="generos">
                  {CLIMAS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`genero${climas.includes(c.id) ? ' ativo' : ''}`}
                      onClick={() => alternarClima(c.id)}
                      aria-pressed={climas.includes(c.id)}
                      disabled={ocupado}
                    >
                      {c.id === 'surpresa' && (
                        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                          <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" fill="currentColor" />
                        </svg>
                      )}
                      {c.nome}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bloco">
                <div className="bloco-titulo">
                  <span>3</span> Quanto tempo você tem?
                </div>
                <div className="segmentos" role="radiogroup">
                  {DURACOES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      role="radio"
                      aria-checked={duracao === d.id}
                      className={duracao === d.id ? 'ativo' : ''}
                      onClick={() => setDuracao(d.id)}
                      disabled={ocupado}
                    >
                      {d.nome}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mais">
                <button type="button" className={`mais-botao${maisAberto ? ' aberto' : ''}`} onClick={() => setMaisAberto((v) => !v)} aria-expanded={maisAberto}>
                  <span className="mais-seta" aria-hidden="true" />
                  Mais filtros
                  {extras.length > 0 ? <em>{extras.length}</em> : <small>opcional</small>}
                </button>
                {extras.length > 0 && (
                  <button
                    type="button"
                    className="mais-limpar"
                    onClick={() => {
                      setEstilo('populares');
                      setEpoca('qualquer');
                      setPessoa(null);
                      setNacional(false);
                    }}
                    disabled={ocupado}
                  >
                    Limpar
                  </button>
                )}
                {extras.length > 0 && !maisAberto && <span className="mais-resumo">{extras.join(' · ')}</span>}
              </div>

              {maisAberto && (
                <div className="extras">
                  <div className="bloco">
                    <div className="bloco-titulo">Estilo do sorteio</div>
                    <div className="generos duas">
                      {ESTILOS.map((e) => (
                        <button key={e.id} type="button" className={`genero${estilo === e.id ? ' ativo' : ''}`} onClick={() => setEstilo(e.id)} aria-pressed={estilo === e.id} disabled={ocupado}>
                          {e.nome}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bloco">
                    <div className="bloco-titulo">Época</div>
                    <div className="generos duas">
                      {listaEpocas.map((e) => (
                        <button key={e.id} type="button" className={`genero${epoca === e.id ? ' ativo' : ''}`} onClick={() => setEpoca(e.id)} aria-pressed={epoca === e.id} disabled={ocupado}>
                          {e.nome}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bloco">
                    <div className="bloco-titulo">Com quem?</div>
                    <BuscaPessoa pessoa={pessoa} onEscolher={escolherPessoa} desativado={ocupado} />
                  </div>
                  <div className="bloco">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={nacional}
                      className={`interruptor${nacional ? ' ligado' : ''}`}
                      onClick={() => setNacional((v) => !v)}
                      disabled={ocupado}
                    >
                      <span className="interruptor-trilho" aria-hidden="true">
                        <span />
                      </span>
                      Só filmes brasileiros
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="painel-acao">
              <button type="button" className="girar" onClick={girar} disabled={!selecionados.length || ocupado}>
                <IconeGirar rodando={ocupado} />
                {rotuloGirar}
              </button>
              {!selecionados.length && <p className="dica">Marque pelo menos um streaming.</p>}
            </div>
          </section>
        </div>

        <section className={`palco${revelado ? ' com-resultado' : ''}`} ref={palco} aria-label="Roleta">
          {revelado && sorteio ? (
            <Resultado filme={sorteio.filme} motivos={motivosGiro} onGirar={girar} rotuloGirar={rotuloGirar} ocupado={ocupado} />
          ) : (
            <>
              <div className="palco-titulo">
                <span className="sobretitulo">O que assistir hoje?</span>
                <h1>
                  Deixa que a <em>Pipoca</em> escolhe o filme de hoje.
                </h1>
              </div>
              <div className="palco-roleta">
                {mostrarGiro ? (
                  <Roleta key={giro} itens={faixaGiro.itens} alvo={faixaGiro.alvo} onFim={parou} />
                ) : (
                  <Roleta key="parada" itens={faixaParada} />
                )}
              </div>
            </>
          )}
          <Creditos className="no-palco" />
        </section>
      </main>
      <Creditos className="no-pe" />
    </div>
  );
}

// Crédito exigido pelo TMDB. No desktop fica no pé do palco; no celular, no fim da página.
function Creditos({ className }: { className: string }) {
  return (
    <p className={`creditos ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"
        alt="TMDB"
        width={72}
        height={10}
      />
      Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Onde assistir: JustWatch.
    </p>
  );
}
