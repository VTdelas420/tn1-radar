# TN1: manual para assistentes de código

Lido no começo de toda conversa. Confie nele em vez de reler o projeto inteiro; abra só os arquivos da tarefa. Se o código disser outra coisa, vale o código: corrija este manual.

## O projeto

A TN1 é um coletivo e **gravadora** do DF e Entorno que lança projetos em **mídia física**: "a música que você pode segurar". O disco é a obra e a chave; o mapa é o principal do app, onde ela abre (decisão de 30/12/2026):

1. **Scanner:** o código do CD abre os extras do projeto (informações, vídeos, o artista).
2. **Lojinha:** comprar o CD sem depender de mensagem no Instagram.
3. **Mapa, um só e sem abas:** todos veem os discos da TN1, os pontos de retirada e a curadoria do coletivo. Quem tem um disco vê também o que aquele artista deixa, se ele quiser deixar, incluindo faixas que abrem no lugar.
4. **Perfil:** os CDs que a pessoa tem, com os extras de cada um.

O mapa faz a pessoa voltar e descobrir coisas novas. CD vendido fora do app não tem a parte digital. **2027 é só para os artistas do coletivo**; abrir para outros fica para o fim de 2027 ou 2028.

## Como trabalhar com o usuário

- Responder em português simples, sem jargão. A pessoa decide o produto e não é programadora; costuma ditar, então nomes podem vir trocados ("FAQ" é o FAC, Fundo de Apoio à Cultura do DF).
- Textos do app em português; nomes e comentários no código em inglês.
- Só o Claude é pago. ChatGPT e Gemini são usados na versão grátis, à parte. Não propor serviço pago sem avisar o custo.
- Uma IA por vez edita os arquivos.

## Regras de produto (não quebrar)

1. **O físico vem primeiro**, e o álbum é uma obra inteira, na ordem do artista.
2. **Mais calma, não mais pressa:** sem feed infinito, autoplay infinito, notificação para prender ou pontos. Não é um jogo.
3. **Sem disputa:** sem seguidores, curtidas ou contagem de plays à vista; nada ordenado por popularidade. Avaliações, notas e Top 5 foram retirados: não recriar.
4. **O que aparece para todos no mapa, só o coletivo publica** (`src/lib/team.ts` e `firestore.rules`). O artista com obra na TN1 deixa pontos pela conta dele, sem passar pela equipe, vistos só por quem tem um disco dele; é opcional. Visitante não posta.
5. **O app não toca música** (exceção decidida em 30/12, ainda não programada: a faixa que abre no lugar, para quem tem o disco). O disco leva para o Spotify (`listenUrl`), onde o artista ganha a audição. Player só como opção do artista para quem tem o CD, e só depois do banco real; um trecho curto é possível, se o usuário pedir.
6. **Só DF e Entorno** por enquanto.
7. **Divulgação paga no mapa** ocupa o mesmo espaço das outras. Antes de programar a cobrança, decidir com o usuário como avisar que é paga (ver `tn1/decisoes.md`). A venda é de R$ 25: R$ 20 para o artista e R$ 5 para o coletivo (28/12). Também em aberto: um lançamento ativo por artista (hoje o código aplica).
8. **Um código por cópia de CD, que vale uma vez.**
9. Edição do mês, prêmio, votação e audições **saíram do plano**. Não propor.

## Visual do app

- **Preto, limpo e objetivo:** a simplicidade do [untitled] com a identidade da TN1. Fundo preto, texto quase branco, capas grandes com canto bem arredondado (`rounded-3xl`), logo oficial no topo. Não copiar telas do [untitled].
- As cores têm nome em `src/index.css`: `page`, `panel`, `control`, `line`, `ink`, `muted`, `action` (azul do logo, clareado). Usar esses nomes, não `neutral-*` nem branco solto. QR code fica sempre sobre branco.
- Botão principal azul (`bg-action`), secundário azul escuro (`bg-control`). Uma ação principal por tela. Antes de pôr um botão novo, ver se dá para não pôr.
- Azul Athos (`athos-*`) no mapa e em links. Amarelo ipê (`ipe`) só no Pix. Helvetica.
- Esfera = música; triângulo invertido = evento; luz azul levemente pixelada.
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
| `npm run test:rules` | Regras do banco (equipe, um lançamento ativo); precisa dos emuladores ligados |
| `npm run deploy` | Publica o app com login e as regras do banco. **Só quando o usuário pedir** |
| `npm run deploy:demo` | Antigo, sem login: não usar mais, tira o login de https://tn1-app.web.app. **Só quando o usuário pedir** |

## Onde fica cada coisa

React 19, TypeScript, Vite, Tailwind 4, Leaflet + MapLibre, Firebase. Não há servidor próprio nem biblioteca de rotas: `src/App.tsx` guarda o estado e troca as telas por `activeTab`. O link `/resgatar?codigo=…` abre "Escanear CD".

| Assunto | Arquivos |
|---|---|
| Logo oficial (só no topo) | `Tn1Logo.tsx` |
| Menu (Loja, Mapa); no topo à direita, escanear e perfil (Meus discos) | `TopNav.tsx`; disco e artista usam `PageBar.tsx` (voltar) |
| Início: a Loja | `ShopView.tsx` (só vitrine, sem compra); grade de capas em `DiscGrid.tsx` |
| Quem é da equipe | `src/lib/team.ts`; com banco, é a coleção `admins` |
| Mapa, pinos, busca | `src/components/RegionalMapSearch.tsx` (mais de 1.100 linhas: buscar o trecho, não ler inteiro), `src/utils/pin.ts`, `mapSearch.ts`, `tacticalVectorLayer.ts` |
| Região permitida | `src/config/region.ts` e `inRegion` em `firestore.rules` (mudar os dois juntos) |
| Publicar disco | `NewProjectModal.tsx`, `src/utils/releaseValidation.ts`, `duration.ts` |
| Página do lançamento e do artista | `ProjectDetailView.tsx`, `ArtistPageView.tsx` |
| Um ativo por artista | `src/lib/activeRelease.ts` (banco), `src/utils/activeReleases.ts` (tela) |
| Eventos | `NewEventModal.tsx`, `EventDetailModal.tsx`, `src/types/events.ts` |
| O que o artista deixa no mapa | `src/types/artistDrops.ts` (quem vê), `src/lib/artistDrops.ts` (navegador), `NewDropModal.tsx`, `DropSheet.tsx` |
| CD e códigos | `CdScanView.tsx`, `CdScanner.tsx`, `CdCodesModal.tsx`, `src/lib/cdStore.ts` (navegador), `cdCloud.ts` (conta), `src/utils/cdCodes.ts` |
| Pix | `SupportPixModal.tsx`, `src/utils/pix.ts` |
| Links (Spotify, YouTube…) | `src/utils/listen.ts`; no disco, `listenUrl` e `links` |
| Meus discos e códigos da equipe | `UserProfileView.tsx` |
| Contas e moderação | `src/lib/auth.tsx`, `AccountModals.tsx`, `ModerationPanel.tsx` |
| Ler e gravar no banco | `src/lib/persistence.ts`, `src/lib/firebase.ts`, `firestore.rules`, `storage.rules` |
| Sem banco (navegador) | `src/lib/localReleases.ts`, `src/lib/cdStore.ts` |
| Discos do coletivo | `src/data/tn1Discs.ts` (não há dados de exemplo) |

Os componentes sem pasta indicada ficam em `src/components/`.

## Cuidados

- Nunca mostrar nem gravar no Git o conteúdo do `.env.local`.
- Todo recurso precisa funcionar com e sem Firebase (`isFirebaseEnabled`, `isDemoMode`).
- Mudou um dado salvo no banco? Conferir `firestore.rules` junto.
- **Códigos de CD:** com banco, ficam em `cdCodes` e o disco vai para a conta (`users/{uid}/discs`); as regras garantem que cada código vale uma vez. No modo demonstração ficam só no navegador e não servem para CDs de verdade. Antes de imprimir, definir `VITE_PUBLIC_URL`, que vai dentro do QR code.
- `public/data/` e `package-lock.json` são enormes: não ler inteiros.
- Commit, push e publicação só quando o usuário pedir.

## Onde paramos (22/12/2026)

- **Telas refeitas do zero em 22/12,** a partir de imagens do [untitled] mandadas pelo usuário. Saíram player, salvos, filtros do mapa e todos os discos e eventos de exemplo. Imagens em `telas-atuais/`.
- **Já programado:** Loja (vitrine), página do disco, scanner, códigos de CD, Meus discos, conta do visitante (guarda os discos), página do artista, mapa com discos e eventos, Pix, denúncias.
- **Ainda não existe:** compra na Loja, editar um disco já publicado, foto do artista.
- **Primeiro disco real:** *Braxília*, do Arbage (`src/data/tn1Discs.ts`). Já tem Spotify, YouTube Music e YouTube. Faltam texto, créditos, data exata, vídeos, bio, preço e quantidade de cópias: não inventar. Cópias do áudio em `material/` (fora do Git), sem uso no app.
- **Segundo disco:** *Pirâmide*, do Malcher (2025). Fica em Samambaia; a lista de faixas não é necessária. Faltam links, créditos, preço e se os CDs já existem.
- **Preço de R$ 20 e botão Comprar são só vitrine** (`TEST_PRICE_BRL`, em `tn1Discs.ts`): tocar avisa que as vendas ainda não abriram. Trocar pelo preço real antes de vender.
- **Teste em Meus discos:** o Braxília aparece para todo mundo sem código (`LIBRARY_SAMPLE_ID`, em `tn1Discs.ts`). Tirar antes de vender CDs.
- **Meus discos é só a estante:** o CD escaneado aparece lá, e tocar na capa abre só os links do projeto (`LinksSheet.tsx`: Spotify, YouTube e outros). Sem links, não abre nada. O encarte de folhear foi feito e recusado em 22/12 ("brega"): não recriar. Se algo mais entrar ali, será a música, opcional por artista e só para quem tem o CD; isso depende do banco real, para o áudio não ficar aberto a todos.
- **O login com Google está no site** (22/12, `npm run deploy`, com as regras do banco). E-mail e senha seguem desligados no Firebase; quando o usuário ligar, trocar `EMAIL_LOGIN` em `AccountModals.tsx`. Falta criar `admins/{uid}` da equipe no painel, para gerar códigos e publicar.
- **Perfis:** o visitante só tem a conta com os discos, sem página; a página do artista é montada pela equipe.
- **O que o artista deixa no mapa (30/12): só no modo demonstração,** com foto, vídeo (link) e recado, por enquanto publicado pela equipe (vai passar para a conta do artista). Aparece para quem tem um disco dele. **Falta o banco:** a trava em `firestore.rules`, a conta do artista e o envio de imagens; com Firebase ligado, a função fica desligada. Ainda não foi visto no mapa de verdade nem passou por `npm run lint` completo.
- **Decidido em 30/12, ainda não programado:** faixa do lugar, pontos de retirada do CD e regiões dos fãs para o artista (`tn1/decisoes.md`).
- **O que fazer agora, passo a passo: `tn1/para-o-code.md`.** Ler antes de programar.
- **Git:** trabalho na branch `feat/regiao-df-entorno`; a principal é `main`.

## Documentos (abrir só se a tarefa pedir)

- `tn1/decisoes.md`: decisões com data e motivo. A mais recente vale; itens riscados foram trocados.
- `tn1/estado-atual.md`: funções do app em detalhe e como testar.
- `tn1/proximos-passos.md`: lista do que falta.
- `tn1/manifesto.md`: princípios.
- `tn1/piloto-df.md`: arquivado (edição do mês e prêmio); não usar como plano.
- `tn1/prompt-visual.md`: arquivado (o visual já foi escolhido).
- `tn1/satelite-hub.md`: ideias ainda não aprovadas.
- `tn1/resumo-para-compartilhar.md`: resumo para colar no ChatGPT ou no Gemini.

## Ao terminar uma tarefa

Se algo importante mudou, atualizar "Onde paramos" (trocar o texto, não acumular histórico; o histórico está no Git). Decisão nova de produto entra em `tn1/decisoes.md`, com data e motivo. Manter este arquivo com menos de 130 linhas.
