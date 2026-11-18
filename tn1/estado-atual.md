# Estado atual do app (18/11/2026)

Código no GitHub: `VTdelas420/tn1-radar`, branch `feat/regiao-df-entorno`.
Demonstração: https://tn1-app.web.app (sem banco: o que se publica fica só no navegador da pessoa).

## O app do CD (o app principal desde 18/11/2026)

Abre no endereço principal (`/`). Ainda **sem banco de dados**: tudo fica guardado no navegador do computador que está rodando o app.

- **Entrada:** sem CD, a pessoa só vê o convite para escanear o código. Não dá para ouvir nada sem ter um disco.
- **Resgate** (`/resgatar`): ler o QR code pela câmera, ler de uma foto ou digitar o código. O link do QR code abre o resgate direto. Avisa quando o código não existe, quando já foi usado e quando a pessoa já tem o disco (nesse caso o código não é gasto).
- **Estante:** os discos da pessoa, com a capa.
- **Página do disco:** capa, número da cópia ("cópia 12 de 100"), faixas na ordem, letra e créditos de cada faixa, encarte em tela cheia, como o disco foi feito, créditos e download (por faixa ou o disco todo).
- **Tocador:** toca o disco na ordem e para no fim. Sem aleatório. Funciona com os controles da tela de bloqueio e do fone.
- **Administração** (`/admin`, link no rodapé): cadastrar o disco (capa, faixas com áudio, letras, créditos, fotos do encarte, história), gerar tiragens com um código por cópia, imprimir os códigos com QR code, baixar a lista para a gráfica (planilha), ver quais códigos já foram usados e liberar um código de novo para testes.

### Como testar

1. Rodar `npm run dev` e abrir http://localhost:3000 no computador.
2. Ir em Administração > Novo disco, subir a capa, as faixas (os arquivos entram na ordem do nome: 01, 02…), as fotos do encarte e as letras. Salvar.
3. Gerar uma tiragem pequena (por exemplo, 5 CDs).
4. Clicar em "Testar resgate" num código, ou ir em "Escanear o meu CD" e digitar o código.

Os discos ficam só no navegador onde foram cadastrados: o celular não enxerga o que foi cadastrado no computador, até o banco ser ligado. A câmera só abre em https ou no localhost; fora disso, o "Ler de uma foto" e o digitar funcionam.

## O mapa (TN1 Radar, para depois)

Continua no app, no endereço `/mapa`.

### Mapa

- Mapa vetorial preto e azul, limitado ao DF e Entorno; o resto do Brasil aparece apagado.
- Só nomes de bairros, sem ruas nem quadras; prédios como contornos planos.
- **Esfera = música, triângulo invertido = evento**, com luz azul levemente pixelada, onda, flutuação e luz e sombra no chão.
- A música tocando fica maior e pulsa no ritmo.
- Filtro Tudo / Música / Eventos, modo **AGORA** e gaveta de filtros (hoje, 7 dias, gratuitos, pagos, músicas recentes).
- **Busca** de lugares, artistas, músicas e eventos: escolher um resultado leva o mapa até o pino.
- Cartão do pino que **expande dentro do mapa** (faixas, descrição, Pix, biblioteca; flyer, data, line-up, ingresso).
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
- 38 testes automáticos (`npm test`) e 9 cenários contra o banco local (`npm run test:rules`).

## Ainda não está ligado

- O banco real (login com Google e e-mail, regras publicadas, administrador).
- O armazenamento de arquivos (capas, áudios, flyers).
- Por isso o link de demonstração não guarda nada para os outros verem.
