# Estado atual do app (20/11/2026)

> **A direção mudou em 22/12/2026** (ver `decisoes.md`). Este documento descreve o que está programado hoje, que ainda segue a ideia anterior: qualquer artista publica no mapa e qualquer conta cadastra eventos. Ainda não existem a lojinha, os vídeos e extras do disco, nem a publicação só pelo coletivo.

Código no GitHub: `VTdelas420/tn1-radar`, branch `feat/regiao-df-entorno`.
Demonstração: https://tn1-app.web.app (sem banco: o que se publica fica só no navegador da pessoa).

Desde 20/11/2026 o app volta a ser o TN1 Radar (o mapa), agora com o CD dentro (ver `decisoes.md`). A edição do mês, o prêmio e as audições ainda não entram no app: dependem de investimento e vão para o projeto do FAC.

## O CD dentro do radar

Ainda **sem banco de dados**: lançamentos publicados, códigos e CDs resgatados ficam guardados no navegador onde foram feitos. Agora eles não somem ao recarregar a página.

- **Ao publicar um lançamento**, o artista escolhe "Só digital", "Tenho CD" (os CDs já estão prontos) ou "Quero CD" (ainda vai fazer), e quantos CDs. Ao publicar, o app gera um código para cada CD.
- **Códigos do CD** (abre sozinho depois de publicar, e fica em Perfil > Meus Projetos): imprimir os códigos com QR code, baixar a lista para a gráfica, gerar outra tiragem, ver quais códigos já foram usados, testar o resgate e liberar um código de novo (para testes).
- **Escanear CD** (no menu de cima): ler o QR code pela câmera, ler de uma foto ou digitar o código. O link do QR code abre essa tela direto. Avisa quando o código não existe, quando já foi usado e quando a pessoa já tem o disco (nesse caso o código não é gasto).
- **Quem resgata** fica com o disco na biblioteca ("Você tem o CD, cópia 3 de 100") e pode baixar as faixas na página do lançamento.
- **Na página de um lançamento com CD** aparece "Tem CD" ou "CD a caminho", com o botão "Tenho o CD".

### Como testar

1. Rodar `npm run dev` e abrir http://localhost:3000 no computador.
2. Publicar > Novo lançamento. Subir a capa e as faixas, escolher "Tenho CD" ou "Quero CD" e quantos CDs. Publicar.
3. A tela com os códigos abre sozinha. Clicar em "Testar resgate" num código, ou ir em "Escanear CD" e digitar o código.
4. O disco aparece em Perfil > Minha Biblioteca, com "Você tem o CD".

O celular não enxerga o que foi publicado no computador, até o banco ser ligado. A câmera só abre em https ou no localhost; fora disso, o "Ler de uma foto" e o digitar funcionam.

## O mapa (TN1 Radar)

### Mapa

- Mapa vetorial preto e azul, limitado ao DF e Entorno; o resto do Brasil aparece apagado.
- Só nomes de bairros, sem ruas nem quadras; prédios como contornos planos.
- **Esfera = música (a parada do artista), triângulo invertido = evento (a estação)**, com luz azul levemente pixelada, onda, flutuação e luz e sombra no chão. A organização das telas é inspirada no DF no Ponto e no metrô de Brasília.
- **A parada do artista:** ao tocar no pino abre "Linhas desta parada", com todos os lançamentos do artista, do mais novo para o mais antigo. O número de catálogo é o número da linha.
- **A estação (evento):** ao tocar no pino abre "Próximas partidas" (as próximas datas, com AGORA quando está acontecendo) e "Linhas que param aqui" (o line-up; o nome de um artista do mapa leva até a parada dele).
- **A rota do disco:** na página do lançamento, as faixas aparecem como as paradas de uma linha, em ordem; a que está tocando fica acesa e o tocador mostra a próxima parada.
- A música tocando fica maior e pulsa no ritmo.
- Filtro Tudo / Música / Eventos, modo **AGORA** e gaveta de filtros (hoje, 7 dias, gratuitos, pagos, músicas recentes).
- **Busca** de lugares, artistas, músicas e eventos: escolher um resultado leva o mapa até o pino.
- Cartão do pino que **expande dentro do mapa** (a parada do artista com as linhas, Pix, biblioteca; no evento: flyer, data, line-up, ingresso).
- **Um lançamento ativo por artista** no mapa; os anteriores ficam na página do artista.

### Música

- Artistas publicam lançamentos com capa, faixas e local; publicar exige estar no DF ou Entorno (localização do aparelho).
- Ouvir é livre; apoio pelo Pix direto para a chave do artista, com QR Code.
- Biblioteca (sem download), avaliações, salvos.

### Eventos

- Qualquer conta cadastra batalhas, bailes, shows, saraus: data, local, entrada, ingresso, line-up, flyer.
- Eventos únicos ou que se repetem (toda semana, a cada 15 dias), que somem do mapa quando acabam.

### Pessoas

- Login com Google ou e-mail; perfil de ouvinte ou artista.
- Página pública do artista com bio, cidade, links, apoio e histórico de lançamentos; na própria página, editar e apagar eventos.
- Denúncias e painel de moderação.

## Segurança e testes

- Regras do banco conferem região, datas, links e um lançamento ativo por artista.
- 45 testes automáticos (`npm test`) e 9 cenários contra o banco local (`npm run test:rules`).

## Ainda não está ligado

- O banco real (login com Google e e-mail, regras publicadas, administrador).
- O armazenamento de arquivos (capas, áudios, flyers).
- Por isso o link de demonstração não guarda nada para os outros verem.
