// Grava o vídeo da Roleta do Filme para o LinkedIn, com a narração da Pipoca.
//
// Precisa do site rodando em produção local:  npm run build && npx next start -p 3456
// e das frases da narração em video/frases (frases.json + 1.wav ... 6.wav).
//
//   node scripts/gravar-video.mjs
//
// Saída: video/quadros/*.jpg (30 por segundo) e video/tempos.json (quando cada frase entra).
// Quem junta imagem e áudio num .mp4 é o scripts/montar-video.py.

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

// ---------- 2. abre o site em modo de gravação ----------

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
await page.route('**/api/sortear*', (route) => route.fulfill({ json: sorteio }));
await page.goto(`${BASE}/?video=1`);
await page.waitForSelector('.logo:not(.esqueleto)');
await page.waitForFunction(() => document.querySelectorAll('.carta img').length > 5 && [...document.querySelectorAll('.carta img')].slice(0, 6).every((i) => i.complete));
await page.waitForTimeout(1500);

// cursor de mentira, para quem assiste ver onde se clica
await page.addStyleTag({
  content: `
  #cursor-video { position: fixed; left: 0; top: 0; z-index: 99999; pointer-events: none; width: 30px; height: 30px;
    transform: translate(1120px, 600px); transition: transform 0.6s cubic-bezier(0.3, 0.7, 0.2, 1); filter: drop-shadow(0 4px 8px rgba(0,0,0,.5)); }
  #cursor-video::after { content: ''; position: absolute; left: -14px; top: -14px; width: 28px; height: 28px; border-radius: 50%;
    border: 3px solid #fff; opacity: 0; transform: scale(0.4); }
  #cursor-video.clique::after { animation: clique-video 0.45s ease-out; }
  @keyframes clique-video { from { opacity: 0.9; transform: scale(0.4); } to { opacity: 0; transform: scale(1.4); } }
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
  c.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 11-6.5 1.2L16 21l-3 1.4-3.5-6.8L4 20z" fill="#fff" stroke="#15171c" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
});

// ---------- 3. grava a tela (screencast do Chrome) ----------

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
const ESTADO = [
  ['happy', 'wave'],
  ['thinking', 'think'],
  ['happy', 'point'],
  ['surprised', 'cheer'],
  ['happy', 'cheer'],
  ['happy', 'wave'],
];
async function falar(n) {
  const f = frases[n - 1];
  const [mood, gesture] = ESTADO[n - 1];
  tempos.push({ arquivo: f.arquivo, t: agora() });
  await page.evaluate(([texto, m, g, ms]) => window.__falar?.(texto, m, g, ms), [f.texto, mood, gesture, Math.round(f.duracao * 900)]);
}

async function mirar(seletor, texto) {
  const alvo = texto ? page.locator(seletor, { hasText: texto }).first() : page.locator(seletor).first();
  const box = await alvo.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(([x, y]) => {
    document.getElementById('cursor-video').style.transform = `translate(${x - 4}px, ${y - 2}px)`;
  }, [x, y]);
  return { x, y };
}
async function clicar(seletor, texto) {
  const { x, y } = await mirar(seletor, texto);
  await page.waitForTimeout(650);
  await page.evaluate(() => {
    const c = document.getElementById('cursor-video');
    c.classList.remove('clique');
    void c.offsetWidth;
    c.classList.add('clique');
  });
  await page.mouse.click(x, y);
}

await em(0.6);
await falar(1); // Oi, gente! Eu sou a Pipoca.
await em(3.3);
await falar(2); // Sabe quando você passa mais tempo escolhendo o filme...
await em(3.4);
await clicar('.logo[aria-label="Netflix"]');
await em(4.5);
await clicar('.logo[aria-label="Prime Video"]');
await em(5.5);
await clicar('.logo[aria-label="Disney+"]');
await em(8.2);
await falar(3); // Pois é. Deixa comigo.
await em(8.3);
await clicar('.genero', 'Comédia');
await em(9.1);
await clicar('.genero', 'Aventura');
await em(10.0);
await clicar('.girar');
await page.waitForTimeout(250);
await falar(4); // Gira, gira, gira...
await page.waitForSelector('.carta.vencedor', { timeout: 15000 });
await falar(5); // E saiu!
await page.waitForSelector('.resultado', { timeout: 5000 });
const revelou = agora();
await em(revelou + 0.8);
await falar(6); // Bora assistir?
await em(revelou + 1.3);
await mirar('.resultado .botao', 'Ver trailer');
await em(revelou + 3.4);

// tela final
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
const fimVideo = agora() + 4.5;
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
