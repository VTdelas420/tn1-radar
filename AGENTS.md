# TN1: manual para assistentes de código

Lido no começo de toda conversa. Confie nele em vez de reler o projeto inteiro; abra só os arquivos da tarefa. Se o código disser outra coisa, vale o código: corrija este manual.

## O projeto

A TN1 é um coletivo e **gravadora** do DF e Entorno que lança projetos em **mídia física**: "a música que você pode segurar". O disco é o centro, e o app existe em volta dele (decisão de 22/12/2026):

1. **Scanner:** o código do CD abre os extras do projeto (informações, vídeos, o artista).
2. **Lojinha:** comprar o CD sem depender de mensagem no Instagram. Desde 31/12 não é uma tela à parte: Loja e Meus discos são uma área só, **Discos**.
3. **Mapa:** a curadoria do coletivo sobre a cidade e a cena: artistas, lançamentos e eventos, nossos ou não. Quem tem um disco resgata a música que aquele artista deixa pela cidade.
4. **Perfil:** os CDs que a pessoa tem, com os extras de cada um.

O disco é a obra; o mapa é o principal do app, porque faz a pessoa voltar, e é a tela que abre com ele (`/`, 31/12). **2027 é só para os artistas do coletivo**; abrir para outros fica para o fim de 2027 ou 2028.

## Como trabalhar com o usuário

- Responder em português simples, sem jargão. A pessoa decide o produto e não é programadora; costuma ditar, então nomes podem vir trocados ("FAQ" é o FAC, Fundo de Apoio à Cultura do DF).
- Textos do app em português; nomes e comentários no código em inglês.
- Só o Claude é pago. ChatGPT e Gemini são usados na versão grátis, à parte. Não propor serviço pago sem avisar o custo. Uma IA por vez edita os arquivos.

## Regras de produto (não quebrar)

1. **O físico vem primeiro**, e o álbum é uma obra inteira, na ordem do artista.
2. **Mais calma, não mais pressa:** sem feed infinito, autoplay infinito, notificação para prender ou pontos. Não é um jogo.
3. **Sem disputa:** sem seguidores, curtidas ou contagem de plays à vista; nada ordenado por popularidade. Avaliações, notas e Top 5 foram retirados: não recriar.
4. **O que todos veem no mapa, só o coletivo publica.** Vale na tela (`src/lib/team.ts`) e em `firestore.rules`. A exceção: o artista com disco lançado escreve o próprio perfil (foto, nome, de onde é, bio e links; público, sai na hora) e manda, só para quem tem um disco dele, um recado por disco (sai na hora, pode ter link) e **música** num lugar da cidade (só com o sim da equipe). A trava é a marca `users/{uid}/discArtists`. No mapa, dele, só música: não é um Instagram. Visitante não posta.
5. **O código do CD abre o trailer do projeto e, se o artista quiser, o player.** O trailer é para todo CD, abre no primeiro scan e depois fica só na aba Faixas; a música é opcional (só no app, no app e no Spotify, ou sem player). Sem o CD, tocam só as faixas que o artista abriu, sempre inteiras (31/12); o disco que já está no Spotify toca todo e tem o link (`listenUrl`). O player segue a ordem do artista e para no fim do disco. Vídeo e áudio não podem ficar abertos a todos (exceção na fase de teste, desde 29/12: tudo aberto; fechar antes de vender).
6. **Só DF e Entorno** por enquanto.
7. **Divulgação paga no mapa** ocupa o mesmo espaço das outras. Antes de programar a cobrança, decidir com o usuário como avisar que é paga (ver `tn1/decisoes.md`). A venda está decidida (R$ 25, só Pix e só pelo app: R$ 20 do artista e R$ 5 da TN1; o artista paga R$ 10 por CD, no mínimo 35; ver `tn1/decisoes.md`, 28/12). Também em aberto: um lançamento ativo por artista (hoje o código aplica).
8. **Um código por cópia de CD, que vale uma vez.** A cópia que está com o artista só abre depois de vendida no app.
9. Edição do mês, prêmio, votação e audições **saíram do plano**. Não propor.

## Visual do app

- **A palavra-chave é Água** (31/12, palavra do usuário): o app acalma. Tudo suave e fluido, sem quique nem corte seco (`.rise`, `.lights-out`), com espaço vazio de propósito. **Interativo, mas limpo e objetivo** (29/12): as coisas se pegam, arrastam e respondem à mão, sem enfeite nem botão a mais. Uma coisa acesa por vez: ao abrir algo, o resto apaga; umas 4 escolhas por tela; campo já preenchido com o mais comum; pedir a conta só quando precisa (31/12, `tn1/decisoes.md`). Nunca medo de perder nem contagem regressiva.
- **Preto, limpo e objetivo:** a simplicidade do [untitled] com a identidade da TN1. Fundo preto, texto quase branco, capas grandes com canto bem arredondado (`rounded-3xl`), logo oficial no topo. Não copiar telas do [untitled].
- As cores têm nome em `src/index.css`: `page`, `panel`, `control`, `line`, `ink`, `muted`, `action` (azul do logo, clareado). Usar esses nomes, não `neutral-*` nem branco solto. QR code fica sempre sobre branco.
- **Vidro do rodapé em todo o app** (30/12): painel `glass-panel`, lista ou grade de coisas que se tocam em `GlassGroup.tsx` (a bolha só desliza na escolha, nunca atrás do mouse, e fica no que toca agora; na Gestão ela não desliza, cresce no item), escolha entre duas em `GlassBar.tsx`. Sem desfoque sobre o preto, para não pesar. Sem contador nem bolinhas de discos.
- Botão principal azul (`glass-action`; o de comprar é do vidro do rodapé, `shop-buy`), secundário de vidro (`glass-button`); fora de Discos, do Perfil e das telas da equipe (quadrantes em `tile`, o que abre em `tile-inside`, janela em `glass-sheet`) ainda há `bg-action` e `bg-control`. Uma ação principal por tela. Antes de pôr um botão novo, ver se dá para não pôr.
- Azul Athos (`athos-*`) no mapa e em links. Amarelo ipê (`ipe`) só no botão do Pix. Helvetica.
- No mapa grande, a caixinha do CD = artista, a caixinha com a data = evento e o rosto num círculo = música que o artista deixou. Luz azul levemente pixelada.
- Os textos **não usam** palavras de ônibus e metrô (parada, estação, linha, rota, partida), mesmo que documentos antigos usem.
- Tem que funcionar no celular; botões com pelo menos 44 px de altura.
- Material do coletivo (slides, cartazes) usa a identidade do TN1: logo com triângulo invertido, azul royal e cinza, janelas de computador antigo.

## Comandos

| Comando | Para quê |
|---|---|
| `npm run dev` | App em localhost:3000. **Com o `.env.local`, aponta para o Firebase real (`tn1-app`)** |
| `npm run emulators` + `npm run dev:emu` | Desenvolver com banco local, sem tocar no real (precisa de Java) |
| `npx vite --port=3001 --mode demo` | Modo demonstração, sem banco. Abrir com `?equipe=1` mostra as ferramentas da equipe neste navegador (`?equipe=0` esconde) |
| `npm run lint` e `npm test` | Tipos e testes; rodar os dois antes de dizer que terminou |
| `npm run test:rules` | Regras do banco (códigos, pedidos, acessos); precisa dos emuladores ligados |
| `npm run songs -- <disco>` | Prepara as músicas de um disco: a leve, a sem compressão (só se o original for WAV) e as ondas da água (só no Windows) |
| `npm run deploy` | Publica o app com login e as regras do banco. **Só quando o usuário pedir** |
| `npm run build:demo` | Monta sem login, só para conferir. Nunca publicar. O `npm run build` se recusa sem o `.env.local` |

## Onde fica cada coisa

React 19, TypeScript, Vite, Tailwind 4, MapLibre, Firebase. Não há servidor próprio nem biblioteca de rotas: cada tela tem um endereço (`src/utils/routes.ts`, `src/lib/useRoute.ts`), então o Voltar do celular volta uma tela, e `src/App.tsx` mostra a tela do endereço. Para trocar de tela, usar `go` e `back`. O link `/resgatar?codigo=…` abre "Escanear CD".

| Assunto | Arquivos |
|---|---|
| Logo oficial (só no topo) | `Tn1Logo.tsx` |
| Rodapé flutuante de vidro (Mapa, Discos e, só para a equipe, Gestão) e o seletor Artistas e Eventos do mapa | `AreaDock.tsx`; o vidro dos dois é `GlassBar.tsx`, com a lente em `src/lib/dockLens.ts` e `.glass-bar` e `.dock` em `src/index.css`; não há menu de três riscos. Nas listas e nos quadrantes, a bolha que segue o dedo é `GlassGroup.tsx` (`data-glass` em cada item; `src/lib/glassBubble.ts`), e o que ela entorta, `src/lib/glassBend.ts`. O topo (logo, escanear e, para quem não é da equipe, perfil) é `TopNav.tsx`; em Discos o logo fica no meio e a lupa à esquerda (a seta de voltar, quando se veio do mapa ou do artista); o artista usa `PageBar.tsx` |
| Discos (`/discos`; `/meus-discos` leva a ela) | `DiscsView.tsx`: uma tela só, nada abre nem fecha: as caixinhas sobre a água, em volta e sem fim (`CaseStage.tsx` com `places`), e embaixo as faixas do disco da frente, sempre à vista. Quais e em que ordem: `src/lib/discList.ts` (primeiro os da pessoa, um lugar para cada; depois os outros, um lugar por artista, em ordem sorteada a cada vez que se abre o app: `shopOrder.ts`, `src/lib/shopDraw.ts`, `caseRow.ts`). O que não é da pessoa está no plástico, com rugas sorteadas e o adesivo com nome, artista e preço, na cor da capa (`src/lib/seal.ts`, `src/utils/stickerColour.ts`). O topo e o rodapé ficam apagados (`data-calm`); a lupa é `DiscSearch.tsx`. Para testar, só no computador: `/discos?lacrados=2` (os dois últimos deixam de ser da pessoa), `?loja=50`, `?estante=30` |
| Quem é da equipe | `src/lib/team.ts`; com banco, é a coleção `admins` |
| Mapa, pinos, busca | `src/components/RegionalMapSearch.tsx` (seções Artistas e Eventos), em 3D com MapLibre: visual em `src/utils/cityMapStyle.ts`, réplicas 3D dos pontos turísticos, sem nome, em `landmarks.ts` (lugar e tamanho) e `src/lib/landmarkLayer.ts` (forma), pinos em `pin3d.ts` (a caixinha em 3D em `src/lib/pinCases.ts` e `discCase.ts`; o acrílico, todo transparente, em `clearCase.ts`), busca em `mapSearch.ts`, setas das cidades em `CityStepper.tsx` e `cityTour.ts`. O mapinha dos formulários (evento e música) é o mesmo mapa, em `PinDropMiniMap.tsx`; as ruas dos dois vêm de `tacticalVectorLayer.ts` |
| Região permitida | `src/config/region.ts` e `inRegion` em `firestore.rules` (mudar os dois juntos) |
| Publicar disco | Sem tela: o usuário manda a ficha (`tn1/ficha-do-disco.md`) e o disco entra em `tn1Discs.ts` e `discNames.ts` |
| Página do artista | `ArtistPageView.tsx` (foto, nome, de onde é, bio e links: o que o artista salvou, em `artistProfiles`, ou então `src/data/artists.ts`; na tela usar `shownName(nome)`, porque o nome do disco é a chave e não muda; tocar no CD abre o disco; a luz sai do nome; com mais discos, fileiras de 3 em `CaseRows.tsx`, que se testa com `?estante=7`); `DiscCover.tsx` é a capa simples, para aparelho sem 3D |
| Um ativo por artista no mapa (pelo nome do artista) | `src/utils/activeReleases.ts` |
| Nome e foto do link de um disco no WhatsApp | `src/data/discNames.ts`, `public/links/<slug>.jpg` (600 × 600) e `discLinks` em `vite.config.ts`; só para discos que vêm no app |
| Eventos (só nome, data, hora, lugar e link; sem dono) | `NewEventModal.tsx`, `EventDetailModal.tsx`, `src/types/events.ts` |
| CD e códigos | `CdScanView.tsx` (o código certo leva direto ao disco, no plástico: `NewDisc.tsx` embaixo do CD, `fresh` em `App.tsx`, a fita e o plástico que se abre em `src/lib/unwrap.ts`; para repetir, só no computador: `/disco/braxilia?plastico=1`), `CdScanner.tsx`, `CdCodes.tsx`, `src/lib/cdStore.ts` (navegador), `cdCloud.ts` (conta), `src/utils/cdCodes.ts` |
| Compra | `CheckoutView.tsx`, `OrderView.tsx` (Pix e andamento), `SalesView.tsx` (equipe), `src/config/sales.ts` (dados de quem vende; entrega só por Uber Moto), `src/lib/sales.ts`, `ordersStore.ts` (navegador), `ordersCloud.ts` (banco), `src/utils/orders.ts`, `pix.ts` |
| Venda em mãos | `HandSaleView.tsx`, `SellersSection.tsx`, `ArtistCopies.tsx`, `src/lib/sellersCloud.ts`; a trava da cópia é `withArtist` e `saleId` em `cdCodes` |
| Privacidade, termos, apagar conta | `PrivacyView.tsx`, `TermsView.tsx`, `AccountPanel.tsx`; mudou o que se guarda, mudar o texto junto |
| Fase de teste e músicas só para donos | `src/config/phase.ts`; `src/lib/songs.ts`, `songsCloud.ts`, `DiscSongs.tsx` (envio pela equipe) |
| Vídeo do artista e player (de quem tem o CD) | `VideoWindow.tsx` (o trailer); o som é um só para o app inteiro, em `src/lib/player.ts` (segue em todas as telas e com o celular bloqueado), com `DiscPlayer.tsx` no disco e `MiniPlayer.tsx` fora dele, no mesmo vidro do rodapé (`.foot`; o que fica no pé das telas sobe com `--mini`); o espelho d'água em `src/lib/water.ts` (desenhado na cena das caixinhas) e `WaterLine.tsx` (o dedo e o som), com `src/utils/songBars.ts` e `coverLight.ts` (as cores da capa); a tela que se recolhe em `src/lib/useQuiet.ts` (`.quiet` some); `src/utils/discExtras.ts`; no disco, `artistVideo`, `player` e `tracks[].audio` |
| O que o artista manda | `ForFansView.tsx` (a Área do artista: perfil em `ArtistProfileForm.tsx` (foto em `PhotoFrame.tsx`) e `src/lib/artistProfiles.ts`, recado, música no mapa, venda em mãos, regiões), `SentByArtists.tsx` (aprovação, em Vendas), `DropSheet.tsx` (resgatar no lugar), `OwnedDisc.tsx` (recado no disco), `src/types/artistDrops.ts`, `src/lib/dropsStore.ts` (navegador), `dropsCloud.ts` (banco), `seenDrops.ts` (o sinal de novo); testes em `scripts/test-artist-map.ts` |
| Links (Spotify, YouTube…) | `src/utils/listen.ts`; no disco, `listenUrl` e `links` |
| Perfil (`/perfil`): conta e pedidos para todos; o artista vê também a área dele, e a equipe, a gestão em quadrantes de vidro (artistas, vendas, códigos, eventos, denúncias), cada um abrindo embaixo dele, nunca em janela; para a equipe a tela se chama "Gestão" | `UserProfileView.tsx`, `TeamTools.tsx`; a caixa Lançamentos, à direita, troca entre Disco, Perfil e Evento, e a Vendas, à esquerda, entre Pedidos, Estoque (`StockControl.tsx`: na loja, com artistas, pedidos, a fabricar) e Códigos (`TopicBox.tsx`); painel de campos e chave das caixas: `BoxParts.tsx`; o que está na Loja e os discos a lançar: `ShopTools.tsx`, `src/types/releases.ts`, `src/lib/releasesStore.ts` (coleções `releases` e `shop/state`) |
| O que vem embaixo do CD (`/disco/<nome>` é a mesma tela, naquele disco) | `OpenDisc.tsx`; puxar passa ao vizinho (com `/disco/…`, o endereço acompanha). Se é da pessoa, `OwnedDisc.tsx`, com Faixas e Informações (`DiscProject.tsx`, onde ficam os créditos); se não é, `SealedDisc.tsx`, com Comprar (ou o andamento do pedido) no lugar da barra; as faixas abertas tocam e as outras têm cadeado (`songsBeforeBuying` em `src/utils/discExtras.ts`; a escolha do artista é `OpenSongsForm.tsx`, `src/utils/openSongs.ts`, `src/lib/discOpenings.ts` e a coleção `discOpen`, que é também a trava em `firestore.rules`; disco já no Spotify é todo aberto, menos a faixa bônus); compartilhar e denunciar em `DiscFoot.tsx`; as caixinhas em `CaseStage.tsx`, a cena 3D (Three.js, carregada à parte) em `src/lib/caseScene.ts`, o CD que desliza de uma página para a outra em `caseFlight.ts` e `useCases.ts`, a luz que sai do logo do topo em `src/lib/logoLight.ts` e o fim de `src/index.css`; o CD que envelhece com a escuta em `src/utils/caseMarks.ts`, `markPicture.ts` (acrílico), `agedPaper.ts` (papel; rasgos em `src/utils/paperTears.ts`) e `wear.ts` (horas, só no celular; ver com `?horas=10,100,300,1000&sorte=2`) |
| Contas e moderação | `src/lib/auth.tsx`, `AccountModals.tsx`, `ModerationPanel.tsx`; instalar no celular: `src/lib/install.ts`, `public/manifest.webmanifest`, `public/icones/` (sem service worker, de propósito: o site abre sempre na versão nova) |
| Ler e gravar no banco | `src/lib/persistence.ts`, `src/lib/firebase.ts`, `firestore.rules` (não usar o Storage: é pago) |
| Sem banco (navegador) | `src/lib/cdStore.ts`, `ordersStore.ts` |
| Discos do coletivo | `src/data/tn1Discs.ts` (não há dados de exemplo) |

Os componentes sem pasta indicada ficam em `src/components/`. Toda janela usa `src/lib/useDialog.ts` (Esc, Tab, foco e fundo que não rola); tela que quebra cai em `ErrorScreen.tsx`; as que nem todos abrem entram com `lazy` em `App.tsx`.

## Cuidados

- Nunca mostrar nem gravar no Git o conteúdo do `.env.local`.
- Todo recurso precisa funcionar com e sem Firebase (`isFirebaseEnabled`, `isDemoMode`).
- Mudou um dado salvo no banco? Conferir `firestore.rules` junto.
- **Códigos de CD:** com banco, ficam em `cdCodes` e o disco vai para a conta (`users/{uid}/discs`); as regras garantem que cada código vale uma vez. No modo demonstração ficam só no navegador e não servem para CDs de verdade. Antes de imprimir, definir `VITE_PUBLIC_URL`, que vai dentro do QR code.
- `public/data/`, `map-source/` e `package-lock.json` são enormes: não ler inteiros. Os contornos do mapa são recortados do Brasil inteiro (`map-source/`) por `node scripts/region-map-data.mjs`. **O computador do usuário é fraco** (vídeo Intel simples): a cena 3D desenha a 30 quadros quando nada se mexe e perde um pouco de nitidez se não der conta, e a recupera sozinha (`src/utils/drawingPace.ts`). Medir antes de pôr mais peso.
- Commit, push e publicação só quando o usuário pedir.

## Onde paramos (31/12/2026)

- **O artista e quem tem o disco (no site desde 30/12):** recado no disco, música no mapa que se resgata no lugar e fica para sempre, sinal de novidade no perfil, aprovação em Vendas e regiões das compras pelo app. **Área do artista (programada em 30/12):** um menu só, com perfil, recado, música no mapa e venda em mãos. Falta liberar os e-mails na Gestão, em Lançamentos, Perfil, e testar o resgate na rua, com um celular. **Já programado:** Loja, compra com Pix, pedidos e estoque da equipe, página do disco, scanner, códigos de CD, Meus discos, conta (com privacidade, termos e apagar), página do artista, mapa com discos e eventos, denúncias.
- **Compra (30/12), pronta e testada, mas fechada:** o Pix cai na conta da TN1 e a equipe confere à mão; não há Pix direto ao artista. Para abrir: preencher `src/config/sales.ts`, enviar as músicas ao banco, pôr em `false` o `OPEN_TEST` (`src/config/phase.ts`) e o `openTest()` (`firestore.rules`), juntos, criar `admins/{uid}` e pôr o estoque em Vendas. Site e regras publicados em 30/12, já com a venda em mãos pelo QR code.
- **Ainda não existe:** aviso automático de Pix ou de pedido novo (a equipe olha Vendas), venda pelo correio. Foto, bio e links dos artistas faltam: cada um preenche na Área do artista.
- **Primeiro disco real:** *Braxília*, do Arbage (`src/data/tn1Discs.ts`). O artista é de Águas Lindas; o disco foi lançado no Guará 2. Já tem Spotify, YouTube Music e YouTube. Faltam texto, créditos, data exata, vídeos, bio, preço e quantidade de cópias: não inventar. Cópias do áudio em `material/` (fora do Git), sem uso no app.
- **Segundo disco:** *Pirâmide*, do Malcher (2025). Fica em Samambaia. Tem 6 faixas (nomes confirmados em 29/12). Faltam links, créditos, preço e se os CDs já existem. **Terceiro disco:** *1999.* (com o ponto; as pastas seguem `1999mxtp`), de savita (sempre em caixa baixa na tela; no banco a chave segue `Savita`), de Águas Lindas de Goiás. **Sai no Spotify em 02/02/2027** (pôr o link nesse dia); as músicas já tocam no site, com o sim do usuário (30/12); 6 faixas e créditos pela contracapa. Faltam links e se os CDs já existem. **Quarto disco:** *Subterrâneo*, de vt2000 (quem usa este projeto também é artista), Guará 2, 15/11/2026, 5 faixas; faltam links, créditos e se os CDs já existem.
- **Fase de teste (29/12):** os quatro discos aparecem para todo mundo sem código e as músicas tocam no site, abertas (`OPEN_TEST`). **Fechar antes de vender.** O plano grátis dá 10 GB por mês no site (umas 150 pessoas ouvindo os quatro discos) e outros 10 GB no banco; passou disso, para até virar o mês.
- **Loja e Meus discos viraram Discos (31/12; os 5 passos do arquivo do usuário `para-o-code-loja-e-player.md`, em Downloads; no site desde 31/12).** Os 5 aprovados. Na demonstração, disco sem escolha abre as duas primeiras, só de exemplo. Na fase de teste os quatro discos são de todos, então o site não mostra nenhum lacrado: decidir com o usuário. **Desde 31/12 a lista e o disco aberto são a mesma tela**, com as faixas sempre à vista, e o app abre no mapa. Recusados, não recriar: abrir e fechar o disco, discos lá no fundo, roda vista de fora, banquinha e pilhas. O usuário cuida dos Discos; o Arbage, da página do artista.
- **O disco aberto (no site desde 29/12, ainda como Meus discos; player no app todo, CD que envelhece desde 31/12; espelho d'água, tudo no site desde 31/12):** as caixinhas de acrílico em 3D (aprovadas): puxar para o lado passa, tocar vira, e a inclinação do celular ou o mouse move tudo (o principal; não mexer nas quantidades). Embaixo, só o disco da frente: projeto e artista lado a lado no centro, a barra Faixas e Informações (com o tocar num vão no meio dela, sem contorno), faixas e vídeo. A caixinha fica sobre uma água preta que a reflete: o reflexo acende até o ponto da música, na água, puxar anda na música, um toque pausa e dois pulam a faixa (trocar de CD, só na altura dos CDs); ouvindo sem mexer, fica só o disco, e tudo sai devagar (o rodapé se apaga por partes: inteiro, o vidro trava a tela). No computador, CDs à esquerda e faixas à direita; no descanso, o disco vai para o centro. Não há mais página separada: o scanner abre esta tela no disco escaneado, com o vídeo do artista na primeira vez. Para testar cheia, só no computador: `/discos?estante=30`. As barras vêm medidas de antes (`npm run songs`), não do som do player: assim a música não para com a tela do iPhone bloqueada nem é baixada duas vezes. A luz sai do logo do topo, que fica parado e aceso (30/12). Recusados, não recriar: logo refletido na capa, feixes riscados, logo que se mexe, leque, prateleira parada, encarte de folhear, CD girando, disco deitado, palco de linhas, tela inteira de rádio. Protótipos antigos em `prototipos/`.
- **Músicas e vídeo no site:** o vídeo do Braxília é um trailer (`src/assets/discos/braxilia/video.mp4`, 6 MB). As músicas ficam em `material/musicas/<disco>/1.m4a…`, fora do Git (o repositório é público), e só entram no site publicado deste computador; quem baixar o código publica sem player. **Som sem compressão (31/12):** quem tem o CD ouve em FLAC (`full` na faixa; `prepareSound` em `src/lib/songs.ts`; no banco, `discSongs/<disco>.full`), e com internet lenta toca a leve. O FLAC nunca vai para o site, que é aberto: na demonstração sai deste computador, e para as pessoas só pelo banco. Tem WAV: *Braxília* (mono: perguntar ao Arbage se é de propósito), *Pirâmide* e *Subterrâneo*; de *1999.* só há MP3. Disco novo: pôr os WAV em `material/<disco>/1 - nome.wav…` e rodar `npm run songs -- <disco>`. O trailer está no repositório público: um vídeo só para donos precisa ir para o banco, como as músicas.
- **O login com Google está no site** (22/12, `npm run deploy`, com as regras do banco). E-mail e senha seguem desligados no Firebase; quando o usuário ligar, trocar `EMAIL_LOGIN` em `AccountModals.tsx`. Falta criar `admins/{uid}` da equipe no painel, para gerar códigos e publicar. O visitante só tem a conta com os discos, sem página; a página do artista ele mesmo preenche, e a equipe pode corrigir.
- **Git:** trabalho na branch `feat/regiao-df-entorno`; a principal é `main`. Do computador do usuário o envio é direto (31/12, palavra dele), sempre com `git fetch` antes; um amigo também manda mudanças, por pull request. As músicas não estão no Git: sem elas o player não aparece, então testar Meus discos com elas antes de publicar. **Mapa em 3D, vidro, acrílico transparente e revisão geral:** no site e na `main` desde 30/12. **Gestão, eventos com a data e discos lançados pelo app (pedido 2, do amigo):** no site desde 31/12. Falta ver num celular de verdade e com um evento cadastrado. **Cópia de segurança** em `D:\TN1\APP\code` (HD externo): o `git push` manda para o GitHub e para lá.

## Documentos (abrir só se a tarefa pedir)

- `tn1/decisoes.md`: decisões com data e motivo. A mais recente vale; itens riscados foram trocados.
- `tn1/estado-atual.md`: funções do app em detalhe e como testar; `tn1/proximos-passos.md`: o que falta.
- `tn1/ficha-do-disco.md`: o que o usuário manda para publicar um CD.
- `tn1/manifesto.md`: princípios; `tn1/psicologia-do-design.md`: regras dos vídeos de design e a lista para conferir antes de mudar uma tela.
- `tn1/piloto-df.md` (edição do mês e prêmio) e `tn1/prompt-visual.md`: arquivados; não usar como plano.
- `tn1/ideias-pesquisa.md` (casos parecidos e venda) e `tn1/satelite-hub.md`: ideias ainda não aprovadas.
- `tn1/resumo-para-compartilhar.md`: resumo para colar no ChatGPT ou no Gemini.

## Ao terminar uma tarefa

Se algo importante mudou, atualizar "Onde paramos" (trocar o texto, não acumular histórico; o histórico está no Git). Decisão nova de produto entra em `tn1/decisoes.md`, com data e motivo. Manter este arquivo com menos de 130 linhas.
