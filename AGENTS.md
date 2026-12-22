# TN1: manual para assistentes de código

Lido no começo de toda conversa. Confie nele em vez de reler o projeto inteiro; abra só os arquivos da tarefa. Se o código disser outra coisa, vale o código: corrija este manual.

## O projeto

A TN1 é um coletivo e **gravadora** do DF e Entorno que lança projetos em **mídia física**: "a música que você pode segurar". O disco é o centro, e o app existe em volta dele (decisão de 22/12/2026):

1. **Scanner:** o código do CD abre os extras do projeto (informações, vídeos, o artista).
2. **Lojinha:** comprar o CD sem depender de mensagem no Instagram.
3. **Mapa:** o jornal do coletivo, com artistas, lançamentos, eventos e projetos físicos escolhidos por ele.
4. **Perfil:** os CDs que a pessoa tem, com os extras de cada um.

Tudo no app é apoio à venda e ao disco; o mapa não é o principal. **2027 é só para os artistas do coletivo**; abrir para outros fica para o fim de 2027 ou 2028.

**O código ainda segue a ideia anterior** (mapa aberto a qualquer artista). Ver "Onde paramos".

## Como trabalhar com o usuário

- Responder em português simples, sem jargão. A pessoa decide o produto e não é programadora; costuma ditar, então nomes podem vir trocados ("FAQ" é o FAC, Fundo de Apoio à Cultura do DF).
- Textos do app em português; nomes e comentários no código em inglês.
- Só o Claude é pago. ChatGPT e Gemini são usados na versão grátis, à parte. Não propor serviço pago sem avisar o custo.
- Uma IA por vez edita os arquivos.

## Regras de produto (não quebrar)

1. **O físico vem primeiro**, e o álbum é uma obra inteira, na ordem do artista.
2. **Mais calma, não mais pressa:** sem feed infinito, autoplay infinito, notificação para prender ou pontos. Não é um jogo.
3. **Sem disputa:** sem seguidores, curtidas ou contagem de plays à vista; nada ordenado por popularidade. Estrelas nunca no mapa.
4. **Só o coletivo publica no mapa.** Não criar nada que deixe qualquer pessoa postar.
5. **O artista decide se a música toca no app.** Não supor que ela é sempre aberta nem sempre trancada.
6. **Só DF e Entorno** por enquanto.
7. **Divulgação paga no mapa** ocupa o mesmo espaço das outras. Antes de programar a cobrança, decidir com o usuário como avisar que é paga (ver `tn1/decisoes.md`). Também em aberto: divisão da venda (ponto de partida: 5% para o app), envio do CD, e um lançamento ativo por artista (hoje o código aplica).
8. **Um código por cópia de CD, que vale uma vez.**
9. Edição do mês, prêmio, votação e audições **saíram do plano**. Não propor.

## Visual do app

- Preto, azul Athos (`athos-*`) e Helvetica; as cores ficam em `src/index.css`. Amarelo ipê (`ipe`) só no Pix e nas avaliações.
- Esfera = música; triângulo invertido = evento; luz azul levemente pixelada.
- Os textos **não usam** palavras de ônibus e metrô (parada, estação, linha, rota, partida), mesmo que documentos antigos usem.
- Tem que funcionar no celular; botões com pelo menos 44 px de altura.
- Material do coletivo (slides, cartazes) usa a identidade do TN1: logo com triângulo invertido, azul royal e cinza, janelas de computador antigo.

## Comandos

| Comando | Para quê |
|---|---|
| `npm run dev` | App em localhost:3000. **Com o `.env.local`, aponta para o Firebase real (`tn1-app`)** |
| `npm run emulators` + `npm run dev:emu` | Desenvolver com banco local, sem tocar no real (precisa de Java) |
| `npx vite --port=3001 --mode demo` | Modo demonstração, sem banco |
| `npm run lint` e `npm test` | Tipos e testes; rodar os dois antes de dizer que terminou |
| `npm run test:rules` | Regras de um lançamento ativo; precisa dos emuladores ligados |
| `npm run deploy:demo` | Publica em https://tn1-app.web.app. **Só quando o usuário pedir** |

## Onde fica cada coisa

React 19, TypeScript, Vite, Tailwind 4, Leaflet + MapLibre, Firebase. Não há servidor próprio nem biblioteca de rotas: `src/App.tsx` guarda o estado e troca as telas por `activeTab`. O link `/resgatar?codigo=…` abre "Escanear CD".

| Assunto | Arquivos |
|---|---|
| Mapa, pinos, busca, filtros | `src/components/RegionalMapSearch.tsx` (mais de 2.200 linhas: buscar o trecho, não ler inteiro), `src/utils/pin.ts`, `mapSearch.ts`, `mapFilters.ts`, `tacticalVectorLayer.ts` |
| Região permitida | `src/config/region.ts` e `inRegion` em `firestore.rules` (mudar os dois juntos) |
| Publicar música | `NewProjectModal.tsx`, `src/utils/releaseValidation.ts` |
| Página do lançamento e do artista | `ProjectDetailView.tsx`, `ArtistPageView.tsx` |
| Um ativo por artista | `src/lib/activeRelease.ts` (banco), `src/utils/activeReleases.ts` (tela) |
| Eventos | `NewEventModal.tsx`, `EventDetailModal.tsx`, `src/types/events.ts` |
| CD e códigos | `CdScanView.tsx`, `CdScanner.tsx`, `CdCodesModal.tsx`, `src/lib/cdStore.ts`, `src/utils/cdCodes.ts` |
| Pix | `SupportPixModal.tsx`, `src/utils/pix.ts` |
| Tocador | `AudioPlayerBottomBar.tsx`, `src/utils/audioEngine.ts` |
| Perfil e biblioteca | `UserProfileView.tsx` |
| Contas e moderação | `src/lib/auth.tsx`, `AccountModals.tsx`, `ModerationPanel.tsx` |
| Ler e gravar no banco | `src/lib/persistence.ts`, `src/lib/firebase.ts`, `firestore.rules`, `storage.rules` |
| Sem banco (navegador) | `src/lib/localReleases.ts`, `src/lib/cdStore.ts` |
| Dados de exemplo | `src/data/` |

Os componentes sem pasta indicada ficam em `src/components/`.

## Cuidados

- Nunca mostrar nem gravar no Git o conteúdo do `.env.local`.
- Todo recurso precisa funcionar com e sem Firebase (`isFirebaseEnabled`, `isDemoMode`).
- Mudou um dado salvo no banco? Conferir `firestore.rules` junto.
- **Os códigos de CD ainda ficam só no navegador**, mesmo com Firebase: não servem para CDs de verdade até o resgate ir para o servidor. Antes de imprimir, definir `VITE_PUBLIC_URL`, que vai dentro do QR code.
- `public/data/` e `package-lock.json` são enormes: não ler inteiros.
- Commit, push e publicação só quando o usuário pedir.

## Onde paramos (22/12/2026)

- **Já programado:** mapa com música e eventos, busca, filtros, publicar, página do artista, Pix, perfil, avaliações, moderação, e o CD (gerar códigos, escanear, biblioteca).
- **Não bate com a direção nova:** qualquer artista publica música e qualquer conta cadastra evento (telas e `firestore.rules`).
- **Ainda não existe:** lojinha, vídeos e extras do disco, publicação só pela equipe.
- **Ordem proposta** (`tn1/proximos-passos.md`): banco real e conta da equipe; scanner com resgate no servidor e página do disco; lojinha; mapa com curadoria.
- **Git:** trabalho na branch `feat/regiao-df-entorno`; a principal é `main`.

## Documentos (abrir só se a tarefa pedir)

- `tn1/decisoes.md`: decisões com data e motivo. A mais recente vale; itens riscados foram trocados.
- `tn1/estado-atual.md`: funções do app em detalhe e como testar.
- `tn1/proximos-passos.md`: lista do que falta.
- `tn1/manifesto.md`: princípios.
- `tn1/piloto-df.md`: arquivado (edição do mês e prêmio); não usar como plano.
- `tn1/satelite-hub.md`: ideias ainda não aprovadas.
- `tn1/resumo-para-compartilhar.md`: resumo para colar no ChatGPT ou no Gemini.

## Ao terminar uma tarefa

Se algo importante mudou, atualizar "Onde paramos" (trocar o texto, não acumular histórico; o histórico está no Git). Decisão nova de produto entra em `tn1/decisoes.md`, com data e motivo. Manter este arquivo com menos de 130 linhas.
