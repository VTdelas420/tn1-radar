# Estado atual do app (15/11/2026)

Código no GitHub: `VTdelas420/tn1-radar`, branch `feat/regiao-df-entorno`.
Demonstração: https://tn1-app.web.app (sem banco: o que se publica fica só no navegador da pessoa).

## Mapa

- Mapa vetorial preto e azul, limitado ao DF e Entorno; o resto do Brasil aparece apagado.
- Só nomes de bairros, sem ruas nem quadras; prédios como contornos planos.
- **Esfera = música, triângulo invertido = evento**, com luz azul levemente pixelada, onda, flutuação e luz e sombra no chão.
- A música tocando fica maior e pulsa no ritmo.
- Filtro Tudo / Música / Eventos, modo **AGORA** e gaveta de filtros (hoje, 7 dias, gratuitos, pagos, músicas recentes).
- **Busca** de lugares, artistas, músicas e eventos: escolher um resultado leva o mapa até o pino.
- Cartão do pino que **expande dentro do mapa** (faixas, descrição, Pix, biblioteca; flyer, data, line-up, ingresso).
- **Um lançamento ativo por artista** no mapa; os anteriores ficam na página do artista.

## Música

- Artistas publicam lançamentos com capa, faixas e local; publicar exige estar no DF ou Entorno (localização do aparelho).
- Ouvir é livre; apoio pelo Pix direto para a chave do artista, com QR Code.
- Biblioteca (sem download), avaliações, salvos.

## Eventos

- Qualquer conta cadastra batalhas, bailes, shows, saraus: data, local, entrada, ingresso, line-up, flyer.
- Eventos únicos ou que se repetem (toda semana, a cada 15 dias), que somem do mapa quando acabam.

## Pessoas

- Login com Google ou e-mail; perfil de ouvinte ou artista.
- Página pública do artista com bio, cidade, links, apoio e histórico de lançamentos; na própria página, editar e apagar eventos.
- Denúncias e painel de moderação.

## Segurança e testes

- Regras do banco conferem região, datas, links e um lançamento ativo por artista.
- 38 testes automáticos (`npm test`) e 9 cenários contra o banco local (`npm run test:rules`).

## Ainda não está ligado

- O banco real (login com Google e e-mail, regras publicadas, administrador).
- O armazenamento de arquivos (capas, áudios, flyers).
- Por isso o link de demonstração não guarda nada para os outros verem.
