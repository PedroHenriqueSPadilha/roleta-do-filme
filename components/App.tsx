'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { preconnect } from 'react-dom';
import { precarregar } from '@/lib/precarregar';
import { CLIMAS, DURACOES, ESTILOS, epocas } from '@/lib/climas';
import type { Destaque, Pessoa, Provedor, Sorteio } from '@/lib/tipos';
import { type Gesture, type Mood, Narrador } from './Bit';
import { BuscaPessoa } from './BuscaPessoa';
import { Fundo } from './Fundo';
import { Resultado } from './Resultado';
import { montarGiro, Roleta } from './Roleta';

type Fase = 'escolha' | 'buscando' | 'girando' | 'resultado';

interface Fala {
  text: string;
  mood: Mood;
  gesture: Gesture;
}

const CHAVE = 'roleta.provedores';

const FRASES_GIRO: Fala[] = [
  { text: 'Girando... deixa comigo!', mood: 'surprised', gesture: 'cheer' },
  { text: 'Vamos ver o que o destino escolheu para hoje...', mood: 'thinking', gesture: 'think' },
  { text: 'Roda, roda, roda... A pipoca já está no micro-ondas?', mood: 'happy', gesture: 'cheer' },
];

export function App() {
  // Abre a conexão com o servidor de imagens do TMDB logo de cara.
  preconnect('https://image.tmdb.org');

  const [provedores, setProvedores] = useState<Provedor[]>([]);
  const [erroProvedores, setErroProvedores] = useState(false);
  const [destaques, setDestaques] = useState<Destaque[]>([]);
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [clima, setClima] = useState('leve');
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
    text: 'Oi, eu sou o Bit! Marca os streamings que você assina que eu escolho o filme de hoje.',
    mood: 'happy',
    gesture: 'wave',
  });
  const jaOrientou = useRef(false);
  const resultado = useRef<HTMLDivElement>(null);
  const palco = useRef<HTMLDivElement>(null);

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

  // Ao girar, traz a roleta para o meio da tela. Rola só depois de a tela se redesenhar:
  // feita no clique, a rolagem suave era cancelada pela troca de texto do Bit.
  useEffect(() => {
    if (fase !== 'buscando') return;
    const id = requestAnimationFrame(() => {
      const el = palco.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top >= 0 && r.bottom <= innerHeight) return;
      window.scrollTo({ top: Math.max(0, scrollY + r.top - (innerHeight - r.height) / 2), behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [fase]);

  const faixaGiro = useMemo(() => (sorteio ? montarGiro(sorteio.posters, sorteio.filme.poster) : null), [sorteio]);
  const faixaParada = useMemo(() => destaques.map((d) => d.poster), [destaques]);
  const fundo = sorteio && fase === 'resultado' ? sorteio.filme.fundo : destaques[0]?.fundo ?? null;

  function alternar(id: number) {
    const novos = selecionados.includes(id) ? selecionados.filter((v) => v !== id) : [...selecionados, id];
    setSelecionados(novos);
    localStorage.setItem(CHAVE, JSON.stringify(novos));
    if (!jaOrientou.current && novos.length > 0 && fase === 'escolha') {
      jaOrientou.current = true;
      setFala({ text: 'Boa! Agora escolhe o clima e quanto tempo você tem. Depois é só girar.', mood: 'happy', gesture: 'point' });
    }
  }

  // Filtros atuais como texto: identifica se o sorteio guardado ainda vale.
  const params = new URLSearchParams({ provedores: [...selecionados].sort((a, b) => a - b).join(','), clima, duracao, estilo, epoca });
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
    setFala({ text: 'Procurando filmes nos seus streamings...', mood: 'thinking', gesture: 'think' });
    const guardado = pronto.current?.chave === chave ? pronto.current.sorteio : null;
    pronto.current = null;
    try {
      const resposta = await (guardado ?? buscarSorteio(chave));
      if (resposta === 404) {
        setFase(sorteio ? 'resultado' : 'escolha');
        setFala({
          text: extras.length
            ? `Não achei nada com essa combinação nos seus streamings. Tenta tirar um dos filtros extras (${extras.join(', ')}).`
            : 'Não achei nada com esse filtro nos seus streamings. Tenta outro clima ou mais tempo.',
          mood: 'sad',
          gesture: 'shrug',
        });
        return;
      }
      if (!resposta) throw new Error('falha no sorteio');
      const novo = resposta;
      setSorteio(novo);
      setMotivosGiro([clima !== 'surpresa' ? nomeClima : '', duracao !== 'livre' ? nomeDuracao : '', ...extras].filter(Boolean));
      setGiro((g) => g + 1);
      setFase('girando');
      setFala(FRASES_GIRO[Math.floor(Math.random() * FRASES_GIRO.length)]);
    } catch {
      setFase(sorteio ? 'resultado' : 'escolha');
      setFala({ text: 'Não consegui falar com o catálogo agora. Tenta de novo em instantes.', mood: 'sad', gesture: 'shrug' });
    }
  }

  function parou() {
    if (!sorteio) return;
    setFase('resultado');
    const { titulo, ondeAssistir } = sorteio.filme;
    const onde = ondeAssistir.map((p) => p.nome);
    const lugar = onde.length > 1 ? `${onde.slice(0, -1).join(', ')} e ${onde[onde.length - 1]}` : onde[0];
    setFala({
      text: lugar ? `Saiu "${titulo}"! Está no ${lugar}. Pipoca pronta?` : `Saiu "${titulo}"! Confira onde assistir aqui embaixo.`,
      mood: 'happy',
      gesture: 'cheer',
    });
    setTimeout(() => resultado.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 1400);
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
    if (p) setFala({ text: `Boa! Vou procurar filmes com ${p.nome} nos seus streamings.`, mood: 'happy', gesture: 'point' });
  }
  const nomeClima = CLIMAS.find((c) => c.id === clima)?.nome ?? '';
  const nomeDuracao = DURACOES.find((d) => d.id === duracao)?.nome ?? '';
  const mostrarGiro = sorteio && faixaGiro && (fase === 'girando' || fase === 'resultado');

  return (
    <div className="app">
      <Fundo src={fundo} />

      <header className="topo">
        <div className="marca">
          <span className="marca-icone" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          Roleta do Filme
        </div>
        <a className="topo-link" href="https://github.com/PedroHenriqueSPadilha/roleta-do-filme" target="_blank" rel="noreferrer">
          Código no GitHub
        </a>
      </header>

      <section className="hero">
        <div className="hero-texto">
          <span className="sobretitulo">O que assistir hoje?</span>
          <h1>
            Deixa que o <em>Bit</em> escolhe o filme de hoje.
          </h1>
          <p>Marque onde você assina, escolha o clima e gire. Só sai filme que está no seu catálogo.</p>
          <Narrador text={fala.text} mood={fala.mood} gesture={fala.gesture} />
        </div>
        <div className="hero-roleta" ref={palco}>
          {mostrarGiro ? (
            <Roleta key={giro} itens={faixaGiro.itens} alvo={faixaGiro.alvo} onFim={parou} />
          ) : (
            <Roleta key="parada" itens={faixaParada} />
          )}
        </div>
      </section>

      <section className="doca" aria-label="Escolhas da roleta">
        <div className="doca-bloco">
          <div className="doca-titulo">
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
                      title={p.nome}
                      disabled={ocupado}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.logo} alt="" width={52} height={52} />
                      <span>{p.nome}</span>
                    </button>
                  );
                })}
          </div>
        </div>

        <div className="doca-linha">
          <div className="doca-bloco">
            <div className="doca-titulo">
              <span>2</span> Qual o clima?
            </div>
            <div className="chips">
              {CLIMAS.map((c) => (
                <button key={c.id} type="button" className={`chip${clima === c.id ? ' ativo' : ''}`} onClick={() => setClima(c.id)} disabled={ocupado}>
                  {c.nome}
                </button>
              ))}
            </div>
          </div>

          <div className="doca-bloco">
            <div className="doca-titulo">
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

          <div className="doca-acao">
            <button type="button" className="girar" onClick={girar} disabled={!selecionados.length || ocupado}>
              <svg className={`girar-icone${ocupado ? ' rodando' : ''}`} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {fase === 'buscando' ? 'Procurando...' : fase === 'girando' ? 'Girando...' : sorteio ? 'Girar de novo' : 'Girar a roleta'}
            </button>
            {!selecionados.length && <p className="dica">Marque pelo menos um streaming.</p>}
          </div>
        </div>

        <div className="mais">
          <button type="button" className={`mais-botao${maisAberto ? ' aberto' : ''}`} onClick={() => setMaisAberto((v) => !v)} aria-expanded={maisAberto}>
            <span className="mais-seta" aria-hidden="true" />
            Mais filtros
            {extras.length > 0 ? <em>{extras.length}</em> : <small>opcional</small>}
          </button>
          {extras.length > 0 && !maisAberto && <span className="mais-resumo">{extras.join(' · ')}</span>}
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
              Limpar filtros
            </button>
          )}
        </div>

        {maisAberto && (
          <div className="extras">
            <div className="doca-bloco">
              <div className="doca-titulo">Estilo do sorteio</div>
              <div className="chips">
                {ESTILOS.map((e) => (
                  <button key={e.id} type="button" className={`chip${estilo === e.id ? ' ativo' : ''}`} onClick={() => setEstilo(e.id)} disabled={ocupado}>
                    {e.nome}
                  </button>
                ))}
              </div>
            </div>
            <div className="doca-bloco">
              <div className="doca-titulo">Época</div>
              <div className="chips">
                {listaEpocas.map((e) => (
                  <button key={e.id} type="button" className={`chip${epoca === e.id ? ' ativo' : ''}`} onClick={() => setEpoca(e.id)} disabled={ocupado}>
                    {e.nome}
                  </button>
                ))}
              </div>
            </div>
            <div className="doca-bloco">
              <div className="doca-titulo">Com quem?</div>
              <BuscaPessoa pessoa={pessoa} onEscolher={escolherPessoa} desativado={ocupado} />
            </div>
            <div className="doca-bloco">
              <div className="doca-titulo">Origem</div>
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
      </section>

      <div ref={resultado} className="resultado-ancora">
        {sorteio && fase === 'resultado' && (
          <Resultado filme={sorteio.filme} motivos={motivosGiro} onGirar={girar} />
        )}
      </div>

      <footer className="rodape">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"
          alt="TMDB"
          width={90}
          height={12}
        />
        <p>
          Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Dados de onde assistir: JustWatch. Feito por{' '}
          <a href="https://github.com/PedroHenriqueSPadilha" target="_blank" rel="noreferrer">
            Pedro Henrique
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
