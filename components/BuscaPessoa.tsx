'use client';

import { useEffect, useRef, useState } from 'react';
import type { Pessoa } from '@/lib/tipos';

function Rosto({ pessoa, tamanho }: { pessoa: Pessoa; tamanho: number }) {
  if (pessoa.foto) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="rosto" src={pessoa.foto} alt="" width={tamanho} height={tamanho} />;
  }
  const iniciais = pessoa.nome
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <span className="rosto rosto-vazio" style={{ width: tamanho, height: tamanho }}>
      {iniciais}
    </span>
  );
}

// Campo "Com quem": busca ator, atriz ou diretor com sugestões enquanto digita.
export function BuscaPessoa({ pessoa, onEscolher, desativado }: { pessoa: Pessoa | null; onEscolher: (p: Pessoa | null) => void; desativado: boolean }) {
  const [texto, setTexto] = useState('');
  const [sugestoes, setSugestoes] = useState<Pessoa[]>([]);
  const [aberto, setAberto] = useState(false);
  const [marcado, setMarcado] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const q = texto.trim();
    if (q.length < 2) {
      setSugestoes([]);
      return;
    }
    const controle = new AbortController();
    const espera = setTimeout(() => {
      setBuscando(true);
      fetch(`/api/pessoas?q=${encodeURIComponent(q)}`, { signal: controle.signal })
        .then((r) => r.json())
        .then((d: { pessoas: Pessoa[] }) => {
          setSugestoes(d.pessoas);
          setMarcado(0);
        })
        .catch(() => undefined)
        .finally(() => setBuscando(false));
    }, 300);
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [texto]);

  const mostrar = !pessoa && aberto && texto.trim().length >= 2;

  // A lista fica dentro do painel, que pode rolar: garante que as sugestões apareçam inteiras.
  useEffect(() => {
    if (mostrar && sugestoes.length) lista.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [mostrar, sugestoes]);

  function escolher(p: Pessoa) {
    onEscolher(p);
    setTexto('');
    setSugestoes([]);
    setAberto(false);
  }

  if (pessoa) {
    return (
      <div className="pessoa-escolhida">
        <Rosto pessoa={pessoa} tamanho={34} />
        <span className="pessoa-texto">
          <strong>{pessoa.nome}</strong>
          <small>{pessoa.funcao}</small>
        </span>
        <button
          type="button"
          aria-label={`Tirar ${pessoa.nome}`}
          onClick={() => {
            onEscolher(null);
            setTimeout(() => campo.current?.focus(), 0);
          }}
          disabled={desativado}
        >
          ×
        </button>
      </div>
    );
  }


  return (
    <div className="busca-pessoa">
      <input
        ref={campo}
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Ex.: Adam Sandler, Fernanda Torres..."
        value={texto}
        disabled={desativado}
        onChange={(e) => {
          setTexto(e.target.value);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 150)}
        onKeyDown={(e) => {
          if (!sugestoes.length) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setMarcado((m) => (m + 1) % sugestoes.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setMarcado((m) => (m - 1 + sugestoes.length) % sugestoes.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            escolher(sugestoes[marcado]);
          } else if (e.key === 'Escape') {
            setAberto(false);
          }
        }}
        role="combobox"
        aria-expanded={mostrar}
        aria-autocomplete="list"
        aria-controls="sugestoes-pessoa"
      />
      {mostrar && (
        <ul ref={lista} className="sugestoes" id="sugestoes-pessoa" role="listbox">
          {buscando && !sugestoes.length && <li className="sugestao-vazia">Procurando...</li>}
          {!buscando && !sugestoes.length && <li className="sugestao-vazia">Ninguém encontrado com esse nome.</li>}
          {sugestoes.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === marcado}
              className={i === marcado ? 'marcado' : ''}
              onMouseDown={(e) => {
                e.preventDefault();
                escolher(p);
              }}
              onMouseEnter={() => setMarcado(i)}
            >
              <Rosto pessoa={p} tamanho={38} />
              <span className="pessoa-texto">
                <strong>{p.nome}</strong>
                <small>
                  {p.funcao}
                  {p.conhecidoPor ? ` · ${p.conhecidoPor}` : ''}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
