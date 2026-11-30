# Roleta do Filme

Chega de passar 40 minutos escolhendo o que assistir.

Você marca os streamings que assina, escolhe o clima ("leve e divertido", "suspense", "para se emocionar"...) e quanto tempo tem. A roleta gira entre os pôsteres e para num filme que está **no seu catálogo**, no Brasil, com nota, sinopse, trailer e o link de onde assistir.

Quem apresenta é a **Pipoca**, um balde de pipoca animado em SVG que comenta cada passo (`components/Pipoca.tsx`). No computador a página inteira cabe numa tela só; no celular, depois do giro, a tela desce sozinha até os detalhes do filme.

Feito em **Next.js (App Router) e TypeScript**, com os dados do [TMDB](https://www.themoviedb.org/) e de onde assistir do JustWatch.

## Como funciona

- **`/api/provedores`** lista os streamings de assinatura no Brasil, na ordem de destaque do TMDB. Ficam de fora lojas de aluguel e compra e as versões "com anúncios".
- **`/api/sortear`** recebe os streamings, o clima e o tempo, e busca no `discover` do TMDB os filmes disponíveis por assinatura no Brasil (`watch_region=BR`, `with_watch_monetization_types=flatrate`), com nota mínima de 6,2 e pelo menos 150 votos. Sorteia uma página entre as mais populares e um filme dentro dela, e busca os detalhes (duração, gêneros, trailers e onde assistir). Dos vídeos do filme, `lib/trailers.ts` separa um trailer por idioma (dublado, legendado, original), e o trailer toca num modal dentro do site, com a escolha do áudio e legenda em português.
- **O token do TMDB fica só no servidor**: o navegador só conversa com as rotas `/api`.
- **A roleta** é animada por código, desacelerando até parar no filme sorteado.
- **Os streamings escolhidos** ficam salvos no navegador para a próxima visita.

Os climas são combinações de gêneros do TMDB e estão em `lib/climas.ts`.

**Mais filtros (opcionais):**

- **Estilo do sorteio:** Populares, Mais bem avaliados, Joias escondidas (nota alta e poucos votos) e Qualquer um.
- **Época:** Recentes, Anos 2000 e 2010, Clássicos.
- **Com quem:** busca de ator, atriz ou diretor (`/api/pessoas`), que vira `with_people` no sorteio.
- **Só filmes brasileiros:** `with_origin_country=BR`.

Com ator ou só brasileiros, o mínimo de votos cai, senão a busca quase sempre volta vazia. Se nada passar no filtro, a Pipoca diz quais filtros extras estão ligados para você afrouxar.

## Rodar

1. Crie uma chave gratuita em [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) e copie o **API Read Access Token**.
2. Grave em `.env.local`:
   ```
   TMDB_TOKEN=seu_token
   ```
3. Instale e rode:
   ```bash
   npm install
   npm run dev
   ```

## Publicar

Na Vercel: importe o repositório e cadastre a variável de ambiente `TMDB_TOKEN`.

## Créditos

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Dados de onde assistir: JustWatch.
