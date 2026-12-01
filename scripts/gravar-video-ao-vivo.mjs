// Gravação AO VIVO: abre uma janela do site, a pessoa clica no próprio ritmo e a tela é gravada.
// A Pipoca fala cada frase da narração quando o clique certo acontece:
//   1 e 2 logo no começo, 3 quando marca um gênero, 4 quando gira, 5 quando sai o filme, 6 nos detalhes.
// O mouse de verdade aparece no vídeo (um cursor desenhado segue o ponteiro).
//
//   node scripts/gravar-video-ao-vivo.mjs      (site em produção local na 3456, como no outro roteiro)
//
// Saída igual à do gravar-video.mjs; depois é só rodar o scripts/montar-video.py.

import { chromium } from 'playwright';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3456';
const FPS = 30;
const frases = JSON.parse(await readFile('video/frases/frases.json', 'utf8')).frases;
const foto = await readFile(process.env.FOTO ?? '../pouso-neural/video/autor.jpg').catch(() => null);

// ---------- 1. escolhe um sorteio bonito para o vídeo ----------

const provedores = (await (await fetch(`${BASE}/api/provedores`)).json()).provedores;
const id = (nome) => provedores.find((p) => p.nome === nome)?.id;
const ids = ['Netflix', 'Prime Video', 'Disney+'].map(id).filter(Boolean);
const filtro = new URLSearchParams({ provedores: ids.sort((a, b) => a - b).join(','), clima: 'aventura,comedia', duracao: 'livre', estilo: 'populares', epoca: 'qualquer' });

let sorteio = null;
for (let i = 0; i < 80 && !sorteio; i++) {
  const r = await fetch(`${BASE}/api/sortear?${filtro}`);
  if (!r.ok) continue;
  const s = await r.json();
  const f = s.filme;
  // atende os dois gêneros marcados no vídeo, para o "Por que ele?" mostrar os dois
  const doisGeneros = f.climas?.length === 2;
  if (doisGeneros && f.fundo && f.nota >= 7 && f.votos >= 3000 && f.trailers.length && f.titulo.length <= 26 && s.posters.length >= 12) sorteio = s;
}
if (!sorteio) throw new Error('não achei um sorteio bom para o vídeo');
console.log('Filme do vídeo:', sorteio.filme.titulo, sorteio.filme.ano, sorteio.filme.nota);

// ---------- 2. abre a janela ----------

const browser = await chromium.launch({ headless: false, args: ['--window-size=1300,860'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })).newPage();
// Ao vivo o sorteio é de verdade, para o filme bater com o que a pessoa marcou.
// FIXO=1 usa o sorteio escolhido acima (filme bonito garantido, mas pode não bater com os cliques).
if (process.env.FIXO) await page.route('**/api/sortear*', (route) => route.fulfill({ json: sorteio }));
await page.goto(`${BASE}/?video=1`);
await page.waitForSelector('.logo:not(.esqueleto)');
await page.waitForFunction(() => [...document.querySelectorAll('.carta img')].slice(0, 6).every((i) => i.complete));

// cursor de mentira, para quem assiste ver onde se clica
await page.addStyleTag({
  content: `
  #cursor-video { position: fixed; left: 0; top: 0; z-index: 99999; pointer-events: none; width: 22px; height: 22px;
    transform: translate(-100px, -100px); filter: drop-shadow(0 1px 2px rgba(0,0,0,.45)); }
  #cursor-video svg { position: absolute; left: 0; top: 0; }
  #cursor-video .mao { display: none; left: -7px; }
  #cursor-video.sobre .seta { display: none; }
  #cursor-video.sobre .mao { display: block; }
  #cursor-video::after { content: ''; position: absolute; left: -9px; top: -9px; width: 18px; height: 18px; border-radius: 50%;
    background: rgba(255, 255, 255, 0.35); opacity: 0; transform: scale(0.3); }
  #cursor-video.clique::after { animation: clique-video 0.35s ease-out; }
  @keyframes clique-video { from { opacity: 1; transform: scale(0.3); } to { opacity: 0; transform: scale(1.3); } }
  .trailer-player::after { content: ''; position: absolute; inset: 0; z-index: 2; }
  .player-livre .trailer-player::after { display: none; }
  #fim-video { position: fixed; inset: 0; z-index: 99998; display: grid; place-items: center; background: rgba(12, 13, 16, 0.9);
    backdrop-filter: blur(10px); opacity: 0; transition: opacity 0.6s; }
  #fim-video.ver { opacity: 1; }
  #fim-video .fim { display: flex; flex-direction: column; align-items: center; gap: 18px; text-align: center; }
  #fim-video img.icone { width: 110px; height: 110px; }
  #fim-video h2 { font-size: 72px; font-weight: 800; letter-spacing: -1.5px; line-height: 1; }
  #fim-video p { color: #c9ced6; font-size: 26px; }
  #fim-video .link { margin-top: 6px; padding: 12px 26px; border-radius: 999px; background: #e4572e; color: #fff; font-size: 26px; font-weight: 700; }
  #fim-video .chips { display: flex; gap: 10px; margin-top: 4px; }
  #fim-video .chips span { padding: 8px 16px; border-radius: 999px; border: 1px solid rgba(255,255,255,.16); font-size: 18px; font-weight: 600; color: #eef0f3; }
  #fim-video .autor { margin-top: 22px; display: flex; align-items: center; gap: 16px; padding: 14px 26px 14px 14px; border-radius: 20px;
    background: #1c1f26; border: 1px solid rgba(255,255,255,.08); }
  #fim-video .autor img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 3px solid #fff; }
  #fim-video .autor strong { display: block; font-size: 24px; text-align: left; }
  #fim-video .autor small { color: #8a919c; font-size: 17px; }
  `,
});
await page.evaluate(() => {
  const c = document.createElement('div');
  c.id = 'cursor-video';
  // seta e mãozinha no desenho clássico: preto com borda branca, ponta exatamente na posição do mouse
  c.innerHTML =
    '<svg class="seta" viewBox="0 0 16 24" width="15" height="22"><path d="M1 1v19.2l4.6-4.4 2.9 6.9 3-1.3-2.9-6.8h6.4z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>' +
    '<svg class="mao" viewBox="0 0 24 26" width="22" height="24"><path d="M8.5 1.8c1 0 1.8.8 1.8 1.8v7.2l.6-.1c.9-.1 1.7.3 2 .9.9-.3 1.9 0 2.3.8 1-.2 2 .3 2.3 1.2l.9 4.6c.4 2.1-.2 4.3-1.6 5.9l-.8.9H9.2l-4.6-6.4c-.6-.9-.4-2 .4-2.6.8-.6 1.9-.4 2.5.3l.8 1V3.6c0-1 .8-1.8 1.8-1.8z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
});

// Repassa ao player o que a camada do cursor segurou: tira a camada, faz pelo Chrome (chega no iframe) e põe de volta.
// O movimento também vai, de tempos em tempos: é ele que faz o YouTube mostrar a barra de tempo.
let repassando = Promise.resolve();
const repassar = (acao) =>
  (repassando = repassando.then(async () => {
    await page.evaluate(() => document.documentElement.classList.add('player-livre'));
    await acao();
    await page.waitForTimeout(40);
    await page.evaluate(() => document.documentElement.classList.remove('player-livre'));
  }).catch(() => undefined));
await page.exposeBinding('__cliquePlayer', (_origem, x, y) => repassar(() => page.mouse.click(x, y)));
await page.exposeBinding('__moverPlayer', (_origem, x, y) => repassar(() => page.mouse.move(x, y)));
await page.evaluate(() => {
  const c = document.getElementById('cursor-video');
  document.addEventListener(
    'mousedown',
    (e) => {
      // clique em cima do vídeo: a camada que segura o cursor pega o clique; manda para o player
      if (e.target instanceof Element && e.target.classList.contains('trailer-player')) {
        e.preventDefault();
        window.__cliquePlayer?.(e.clientX, e.clientY);
      }
    },
    true,
  );
  let ultimo = 0;
  document.addEventListener(
    'mousemove',
    (e) => {
      if (!(e.target instanceof Element && e.target.classList.contains('trailer-player'))) return;
      if (performance.now() - ultimo < 250) return;
      ultimo = performance.now();
      window.__moverPlayer?.(e.clientX, e.clientY);
    },
    true,
  );
  document.addEventListener(
    'mousemove',
    (e) => {
      c.style.transform = `translate(${e.clientX - 1}px, ${e.clientY - 1}px)`;
      const alvo = e.target instanceof Element ? e.target.closest('button:not(:disabled), a, [role="radio"], [role="switch"], input') : null;
      c.classList.toggle('sobre', !!alvo);
    },
    true,
  );
  document.addEventListener('mousedown', () => {
    c.classList.remove('clique');
    void c.offsetWidth;
    c.classList.add('clique');
  }, true);
  new MutationObserver(() => {
    const aberto = document.querySelector('dialog[open]');
    const casa = aberto ?? document.body;
    if (c.parentElement !== casa) casa.appendChild(c);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  // contagem antes de gravar
  const aviso = document.createElement('div');
  aviso.id = 'contagem-video';
  aviso.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(10,11,14,.75);color:#fff;font:800 120px system-ui';
  document.body.appendChild(aviso);
});
for (const n of ['3', '2', '1']) {
  await page.evaluate((n) => (document.getElementById('contagem-video').textContent = n), n);
  await page.waitForTimeout(1000);
}
await page.evaluate(() => document.getElementById('contagem-video').remove());

// ---------- 3. grava enquanto a pessoa clica ----------

const cdp = await page.context().newCDPSession(page);
const quadros = [];
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  quadros.push({ t: metadata.timestamp, data });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
const t0 = Date.now() / 1000;
const agora = () => Date.now() / 1000 - t0;
const em = async (t) => {
  const falta = t - agora();
  if (falta > 0) await page.waitForTimeout(falta * 1000);
};

const tempos = [];
// Humor e gesto da Pipoca em cada frase (o número é o do arquivo em video/frases).
const ESTADO = {
  1: ['happy', 'wave'], // Oi, gente! Eu sou a Pipoca.
  2: ['thinking', 'think'], // Sabe quando você passa mais tempo escolhendo o filme...
  3: ['happy', 'point'], // Pois é. Deixa comigo.
  4: ['surprised', 'cheer'], // Gira, gira, gira...
  5: ['happy', 'cheer'], // E saiu!
  6: ['happy', 'wave'], // Bora assistir?
  7: ['happy', 'point'], // Primeiro, marca aí os streamings que você assina.
  8: ['happy', 'point'], // Boa! Agora escolhe o tipo de filme.
  9: ['surprised', 'cheer'], // Hmm, ótima escolha!
  10: ['thinking', 'explain'], // Quer mais? Dá pra filtrar por época e até por ator!
  11: ['happy', 'shrug'], // Tá difícil escolher, né?
  12: ['happy', 'point'], // Agora é só girar!
  13: ['surprised', 'point'], // Olha o trailer! Dá pra ver dublado ou legendado.
  14: ['happy', 'wave'], // O link tá no post. Até a próxima!
};
const frase = (n) => frases.find((f) => f.arquivo === `${n}.wav`);
let livreEm = 0; // uma frase só começa quando a anterior acaba
const ditas = new Set();
const fila = [];
const pedir = (n) => {
  if (frase(n) && !ditas.has(n) && !fila.includes(n)) fila.push(n);
};
async function falar(n) {
  const f = frase(n);
  if (!f || ditas.has(n)) return;
  ditas.add(n);
  const [mood, gesture] = ESTADO[n];
  tempos.push({ arquivo: f.arquivo, t: agora() });
  livreEm = agora() + f.duracao + 0.3;
  await page.evaluate(([texto, m, g, ms]) => window.__falar?.(texto, m, g, ms), [f.texto, mood, gesture, Math.round(f.duracao * 900)]);
}
const estado = () =>
  page.evaluate(() => ({
    streamings: document.querySelectorAll('.logo.ativo').length,
    generos: [...document.querySelectorAll('.genero.ativo')].filter((e) => !e.textContent.includes('surpreenda')).length,
    mais: !!document.querySelector('.extras'),
    girou: !!document.querySelector('.girar')?.textContent.match(/Girando|de novo/),
    girando: document.querySelector('.girar')?.textContent.includes('Girando') ?? false,
    saiu: !!document.querySelector('.carta.vencedor'),
    detalhes: !!document.querySelector('.resultado'),
    trailer: !!document.querySelector('dialog.trailer-modal[open]'),
  }));

// Frase que perdeu o sentido enquanto esperava a vez (ex.: "marca os streamings" depois de marcar).
const vencida = (n, s) =>
  (n === 7 && s.streamings > 0) ||
  (n === 8 && (s.generos > 0 || s.girou)) ||
  ([9, 10, 11, 12].includes(n) && s.girou) ||
  (n === 3 && s.girou);

await em(0.8);
pedir(1);
pedir(2);
pedir(3);
let antes = null;
let mudouEm = 0;
let revelou = 0;
let trailerEm = 0;
let saiuDoTrailer = 0;
const limite = agora() + 240;
while (agora() < limite) {
  const s = await estado();
  const assinatura = JSON.stringify(s);
  if (assinatura !== antes) {
    antes = assinatura;
    mudouEm = agora();
  }
  if (ditas.has(3) && !s.streamings) pedir(7);
  if (s.streamings && !s.generos) pedir(8);
  if (s.generos) pedir(9);
  if (s.mais) pedir(10);
  const calada = agora() - livreEm;
  if (s.streamings && !s.girou && calada > 6 && agora() - mudouEm > 2) pedir(11);
  if (s.streamings && s.generos && !s.girou && calada > 2.5 && agora() - mudouEm > 2.5) pedir(12);
  if (s.girando) {
    fila.length = 0; // girou: o que estava na fila não faz mais sentido
    pedir(4);
  }
  if (s.saiu) pedir(5);
  if (s.detalhes && !revelou) revelou = agora();
  if (revelou && agora() > revelou + 0.8) pedir(6);
  if (s.trailer && !trailerEm) trailerEm = agora();
  if (trailerEm) pedir(13);
  if (trailerEm && !s.trailer && !saiuDoTrailer) saiuDoTrailer = agora();

  // fala a próxima da fila quando a anterior acabou ("E saiu!" fura a fila: é o momento da roleta parar)
  if (s.saiu && !ditas.has(5)) {
    fila.length = 0;
    await falar(5);
  } else if (agora() >= livreEm && fila.length) {
    const n = fila.shift();
    if (!vencida(n, s)) await falar(n);
  }

  // fim: depois dos detalhes (e do trailer, se abriu), quando a Pipoca terminou de falar
  // com o trailer aberto, o vídeo só acaba quando a pessoa fecha o pop-up (e um respiro depois)
  const acabouTrailer = !trailerEm || (saiuDoTrailer && agora() > saiuDoTrailer + 0.8) || agora() > trailerEm + 60;
  if (ditas.has(6) && acabouTrailer && !fila.length && agora() > livreEm + 1.2) break;
  await page.waitForTimeout(80);
}

// tela final (fecha o trailer antes: o <dialog> aberto fica por cima de tudo e esconderia a tela)
await page.evaluate(() => document.querySelector('dialog[open]')?.close());
await page.evaluate((fotoUrl) => {
  const fim = document.createElement('div');
  fim.id = 'fim-video';
  fim.innerHTML = `<div class="fim">
    <img class="icone" src="/icon.svg" alt="">
    <h2>Roleta do Filme</h2>
    <p>O filme de hoje, só entre os streamings que você assina.</p>
    <div class="link">roleta-do-filme.vercel.app</div>
    <div class="chips"><span>Next.js</span><span>TypeScript</span><span>API do TMDB</span></div>
    ${fotoUrl ? `<div class="autor"><img src="${fotoUrl}" alt=""><div><strong>Pedro Henrique</strong><small>Dev Full Stack</small></div></div>` : ''}
  </div>`;
  document.body.appendChild(fim);
  document.getElementById('cursor-video').style.opacity = '0';
  requestAnimationFrame(() => requestAnimationFrame(() => fim.classList.add('ver')));
}, foto ? `data:image/jpeg;base64,${foto.toString('base64')}` : null);
await page.waitForTimeout(500);
await falar(14); // O link tá no post. Até a próxima!
const fimVideo = Math.max(agora() + 4, livreEm + 1.2);
await em(fimVideo);
await cdp.send('Page.stopScreencast');
await browser.close();

// ---------- 4. quadros a 30 por segundo ----------

quadros.sort((a, b) => a.t - b.t);
await rm('video/quadros', { recursive: true, force: true });
await mkdir('video/quadros', { recursive: true });
const total = Math.round(fimVideo * FPS);
let j = 0;
for (let i = 0; i < total; i++) {
  const t = t0 + i / FPS;
  while (j + 1 < quadros.length && quadros[j + 1].t <= t) j++;
  await writeFile(`video/quadros/${String(i).padStart(5, '0')}.jpg`, Buffer.from(quadros[j].data, 'base64'));
}
await writeFile('video/tempos.json', JSON.stringify({ fps: FPS, quadros: total, duracao: total / FPS, falas: tempos }, null, 1));
console.log(`Pronto: ${total} quadros (${(total / FPS).toFixed(1)} s), ${quadros.length} capturados. Falas:`, tempos.map((x) => x.t.toFixed(2)).join(', '));
