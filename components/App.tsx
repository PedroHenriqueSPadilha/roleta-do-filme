'use client';

import { useEffect, useRef, useState } from 'react';
import { CLIMAS, DURACOES } from '@/lib/climas';
import type { Provedor, Sorteio } from '@/lib/tipos';
import { type Gesture, type Mood, Narrador } from './Bit';
import { Resultado } from './Resultado';
import { Roleta } from './Roleta';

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
  { text: 'Roda, roda, roda... Pipoca já está no micro-ondas?', mood: 'happy', gesture: 'cheer' },
];

export function App() {
  const [provedores, setProvedores] = useState<Provedor[]>([]);
  const [erroProvedores, setErroProvedores] = useState(false);
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [clima, setClima] = useState('leve');
  const [duracao, setDuracao] = useState('livre');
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
  }, []);

  function alternar(id: number) {
    const novos = selecionados.includes(id) ? selecionados.filter((v) => v !== id) : [...selecionados, id];
    setSelecionados(novos);
    localStorage.setItem(CHAVE, JSON.stringify(novos));
    if (!jaOrientou.current && novos.length > 0 && fase === 'escolha') {
      jaOrientou.current = true;
      setFala({ text: 'Boa! Agora escolhe o clima e quanto tempo você tem. Depois é só girar.', mood: 'happy', gesture: 'point' });
    }
  }

  async function girar() {
    if (!selecionados.length || fase === 'buscando' || fase === 'girando') return;
    setFase('buscando');
    setFala({ text: 'Procurando filmes nos seus streamings...', mood: 'thinking', gesture: 'think' });
    const params = new URLSearchParams({ provedores: selecionados.join(','), clima, duracao });
    try {
      const r = await fetch(`/api/sortear?${params}`);
      if (r.status === 404) {
        setFase(sorteio ? 'resultado' : 'escolha');
        setFala({ text: 'Não achei nada com esse filtro nos seus streamings. Tenta outro clima ou mais tempo.', mood: 'sad', gesture: 'shrug' });
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      const novo: Sorteio = await r.json();
      setSorteio(novo);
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
    setTimeout(() => resultado.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 300);
  }

  const ocupado = fase === 'buscando' || fase === 'girando';

  return (
    <div className="app">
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

      <main className="palco">
        <aside className="painel">
          <h1>Chega de passar 40 minutos escolhendo.</h1>
          <p className="painel-sub">Marque onde você assina, escolha o clima e deixe a roleta decidir.</p>

          <section>
            <h2>
              <span>1</span> Onde você assina?
            </h2>
            {erroProvedores && <p className="aviso">Não consegui carregar os streamings. Recarregue a página.</p>}
            <div className="provedores">
              {provedores.length === 0 && !erroProvedores
                ? Array.from({ length: 8 }, (_, i) => <div key={i} className="provedor esqueleto" />)
                : provedores.map((p) => {
                    const ativo = selecionados.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`provedor${ativo ? ' ativo' : ''}`}
                        onClick={() => alternar(p.id)}
                        aria-pressed={ativo}
                        title={p.nome}
                        disabled={ocupado}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.logo} alt="" width={44} height={44} />
                        <span>{p.nome}</span>
                      </button>
                    );
                  })}
            </div>
          </section>

          <section>
            <h2>
              <span>2</span> Qual o clima?
            </h2>
            <div className="chips">
              {CLIMAS.map((c) => (
                <button key={c.id} type="button" className={`chip${clima === c.id ? ' ativo' : ''}`} onClick={() => setClima(c.id)} disabled={ocupado}>
                  {c.nome}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2>
              <span>3</span> Quanto tempo você tem?
            </h2>
            <div className="chips">
              {DURACOES.map((d) => (
                <button key={d.id} type="button" className={`chip${duracao === d.id ? ' ativo' : ''}`} onClick={() => setDuracao(d.id)} disabled={ocupado}>
                  {d.nome}
                </button>
              ))}
            </div>
          </section>

          <button type="button" className="girar" onClick={girar} disabled={!selecionados.length || ocupado}>
            {fase === 'buscando' ? 'Procurando...' : fase === 'girando' ? 'Girando...' : sorteio ? 'Girar de novo' : 'Girar a roleta'}
          </button>
          {!selecionados.length && <p className="dica">Marque pelo menos um streaming.</p>}
        </aside>

        <section className="cena">
          <Narrador text={fala.text} mood={fala.mood} gesture={fala.gesture} />

          {sorteio && (fase === 'girando' || fase === 'resultado') ? (
            <Roleta key={giro} posters={sorteio.posters} vencedor={sorteio.filme.poster} onFim={parou} />
          ) : (
            <div className="roleta roleta-vazia" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} className="roleta-poster fantasma" />
              ))}
            </div>
          )}

          <div ref={resultado}>{sorteio && fase === 'resultado' && <Resultado filme={sorteio.filme} />}</div>
        </section>
      </main>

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
