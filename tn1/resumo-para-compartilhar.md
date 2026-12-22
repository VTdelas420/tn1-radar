# TN1: resumo do projeto

> Resumo para dar contexto a outra pessoa (ou a outro assistente de código). Atualizado em 22/12/2026. Os detalhes completos estão nos outros arquivos da pasta `tn1/`.

## Em uma frase

**A música que você pode segurar.** A TN1 é uma gravadora de Brasília (DF e Entorno) que lança projetos em mídia física. O app acompanha o disco: scanner, lojinha, jornal da cena e perfil.

## A direção atual (22/12/2026)

**Se algo mais abaixo contradisser esta parte, vale esta parte.** O resto do texto traz o contexto de novembro.

- **O disco é o foco.** Mais para a frente, a gravadora abre para outros artistas lançarem os projetos físicos deles.
- **Scanner:** quem tem o CD abre informações, vídeos e coisas sobre o artista.
- **Lojinha:** comprar o CD pelo app, sem depender de mensagem no Instagram.
- **Mapa:** o jornal do coletivo. Só a equipe publica artistas, lançamentos, eventos e projetos físicos.
- **Perfil:** os CDs da pessoa, com os extras. A música toca no app ou não, conforme o artista.
- **Em aberto:** cobrar para divulgar eventos (ideia: R$ 100), a divisão da venda do CD, quem envia, e o futuro da edição do mês.
- **O que já está programado** ainda segue a ideia anterior (mapa aberto, sem lojinha e sem vídeos).

## Os problemas que queremos resolver

Os dois têm a mesma raiz: **a música vive numa vitrine infinita, disputando atenção, e quem decide o que aparece é o algoritmo ou quem paga.**

1. **O ritmo (o problema principal).** A arte virou conteúdo rápido.
   - O artista precisa alimentar o feed todo dia para não sumir, e não sobra tempo para fazer uma obra que demora para ficar boa.
   - Quem ouve pula de faixa em faixa. O álbum virou um monte de músicas soltas numa playlist, ouvidas pela metade.
   - O mainstream está saturado (no rap isso é muito claro): muito lançamento, pouca coisa que fica.
2. **A visibilidade e a distribuição.**
   - O streaming empurra quem já é grande, paga centavos por play e não sabe onde a música foi feita.
   - No Spotify, todo o dinheiro vai para um "bolo" dividido pelo total de plays: quem só escuta rap do DF paga, na maior parte, os artistas mais tocados do mundo.
   - Existe até pagar para aparecer (o "Discovery Mode") e um mínimo de mil plays por faixa para receber.
   - Resultado: o artista independente fica invisível na própria cidade.

**A resposta:** uma vitrine que acaba, que gira e que é igual para todos, organizada pelo lugar. E levar a música da tela para o mundo real (o CD, as audições, o sound system).

## Por que o CD

A mídia física devolve o tempo à música. Um CD é feito para durar, tem começo, meio e fim, e pede que alguém pare para ouvir. Quem compra guarda, mostra para os amigos e volta nele. Muita gente já está voltando para o vinil e o CD, e o TN1 quer estar à frente disso.

**Regra atual: ouvir é de graça, ter é de quem tem o CD.** Qualquer pessoa ouve no app, sem anúncio e sem assinatura. Quem tem o CD coloca o disco na estante, baixa as faixas, ouve sem internet e ganha extras (cópia numerada, instrumentais, faixa comentada etc.).

## Princípios (o filtro para qualquer funcionalidade)

1. **O físico vem primeiro.** O CD é a obra; o digital é a extensão dele.
2. **O álbum é uma obra inteira**, na ordem que o artista escolheu, com a história de como foi feito.
3. **Devagar é melhor que rápido.** Sem feed infinito, sem notificações para prender, sem recompensa por quantidade, sem autoplay infinito.
4. **O artista é dono e ganha de verdade.** Ele decide o preço e recebe a venda. O TN1 não fica com parte da venda.
5. **Igualdade de espaço.** Ninguém compra destaque, e nada é ordenado por seguidores, plays ou vendas. **Sem curtidas, seguidores ou contagem de plays à vista.**
6. **A cultura local vem primeiro.** Começa pela cena do DF e Entorno, e a cena viva (batalhas, bailes, saraus, shows) faz parte da música.

Toda ideia nova passa por duas perguntas:

- Ela faz a pessoa ouvir **com mais calma ou com mais pressa**? Se for com mais pressa, fica de fora.
- Ela **parte do disco físico**? Se não, espera.

**O que o TN1 não é:** não é mais um streaming (sem catálogo infinito nem playlist automática), não é rede social de influência (sem seguidores, curtidas, destaque pago), e não é intermediário que fica com o dinheiro do artista. Também **não é um jogo**: a ideia de competição entre regiões, pontos e temporadas foi testada e descartada.

## O que o app é hoje: TN1 Radar, com o CD dentro

Demonstração: https://tn1-app.web.app (sem banco ainda: o que se publica fica só no navegador).

**O mapa**

- Mapa vetorial preto e azul, limitado ao DF e Entorno; o resto do Brasil aparece apagado, "em breve".
- **Esfera = música, triângulo invertido = evento**, com uma luz azul levemente pixelada.
- **Um lançamento ativo por artista.** Ao publicar outro, o anterior vai para o arquivo da página do artista. Todo artista ocupa o mesmo espaço.
- Busca que leva ao pino, modo **AGORA** e filtros só objetivos (data, gratuito/pago), nunca popularidade.
- O cartão do pino expande dentro do mapa, para a exploração não ser interrompida.
- A organização das telas é inspirada no DF no Ponto e no metrô de Brasília (o artista com os lançamentos do mais novo para o mais antigo, o evento com as próximas datas e o line-up, as faixas em ordem), mas **os textos não usam palavras de ônibus e metrô**.

**Música e artistas**

- Só publica quem está no DF ou Entorno, conferido pela localização do aparelho na hora de publicar (a localização não é guardada).
- Ouvir não exige conta; publicar, avaliar e denunciar exigem.
- Apoio pelo **Pix direto para a chave do artista**, sem taxa.
- Página pública do artista com bio, cidade, links, apoio e histórico.
- A nota com estrelas fica só na página do lançamento, nunca no mapa (lá ela virava um ranking disfarçado).

**Eventos**

- Qualquer conta cadastra batalhas, bailes, shows e saraus (quem organiza costuma ser coletivo ou o próprio lugar).
- Eventos únicos ou que se repetem, que somem do mapa quando acabam.

**O CD**

- Ao publicar, o artista escolhe "Só digital", "Tenho CD" ou "Quero CD", e quantos.
- O app gera **um código por cópia, que vale uma vez** (com um código igual para todos, uma foto do encarte liberaria o disco para qualquer um). Dá para imprimir os códigos com QR code e baixar a lista para a gráfica.
- **Escanear CD:** câmera, foto ou digitar. Quem resgata fica com "Você tem o CD, cópia 3 de 100" na biblioteca.

**Pessoas e segurança:** login com Google ou e-mail, perfil de ouvinte ou artista, denúncias e painel de moderação. As regras do banco conferem região, datas, links e um lançamento ativo por artista.

## A ideia maior (fora do app por enquanto): a edição do mês

Depende de financiamento (FAC-DF, editais, patrocínio). Ainda não está no app.

- **O mapa é aberto** a qualquer artista, de graça. Sem isso o TN1 vira um clubinho fechado.
- **Todo mês, 3 obras do mapa entram na edição.** Ganham um **prêmio igual para todas** (meta de 3 salários mínimos, piso de 2), 100 CDs prensados (a venda fica com o artista), uma **audição presencial no sound system do TN1** e um mês na capa do app.
- **O artista recebe por obra, não por play.** Pagar por play concentra o dinheiro em quem já é grande e estimula fraude com robôs.
- **Só concorre a obra ativa no mapa**, e ela tem que ser exclusiva do TN1. O incentivo é fazer uma obra boa e atemporal, não quantidade.
- **As 3 vagas vêm de três portas, cada uma protegendo contra a falha da outra:**
  1. **voto do público** (só vota quem ouviu a obra inteira, uma conta por celular, sem parcial);
  2. **sorteio** (para quem não tem seguidores nem contatos; proposta: pela Loteria Federal);
  3. **comissão** de três artistas da cena, rotativa, que equilibra a edição.
- Começa só no DF por 3 meses; depois, 2 vagas são do DF e 1 de fora, com rodízio pelas regiões do Brasil.
- As obras são escolhidas uns dois meses antes da audição, para o CD estar pronto.
- O sound system é inspirado nos sound systems jamaicanos (os dubplates: música nova e exclusiva tocada primeiro para a cena ouvir junto).
- **O TN1 vai ser uma associação sem fins lucrativos**, para a plataforma ser dos artistas e ninguém poder vendê-la para quem mude as regras.
- Piloto de 6 edições orçado em uns R$ 190 mil. Para não depender só do edital: ingresso das audições, apoiadores mensais, patrocínio local como selo (nunca anúncio) e aluguel do sound system.

## Estratégia contra o streaming

Não dá para vencer o streaming no jogo dele (catálogo mundial, algoritmo). Dá para vencer onde ele é fraco: **o lugar, o espaço igual, a venda direta, os eventos ao vivo e o ouvinte como parte da cena.** A ideia central: **criar mais valor na cultura local do que o streaming cria com a cultura externa.**

Caminho região por região: **complementar** (descobrir a cena local) → **preferir** (o TN1 vira o primeiro app que a pessoa abre) → **substituir**. Cada região só entra quando tiver artistas e público suficientes.

Números de uso servem para avaliar o app e **nunca aparecem no mapa nem ordenam artistas.**

## Ideias que ficaram pelo caminho (e por quê)

- **Só entra no app quem comprou o CD:** trocada por "ouvir é de graça, ter é de quem tem o CD", porque a arte precisa chegar ao máximo de pessoas.
- **Assinatura dividida só entre os artistas que a pessoa escuta** (modelo centrado no ouvinte): superada pelo prêmio por obra, mas a análise do Spotify continua valendo.
- **O jogo** (competição entre regiões, pontos de "sinal"): recompensar quantidade e disputa não combina com o foco no ritmo.
- **Desbloquear outros estados comprando da cena local** (R$ 20 por estado vizinho): em aberto; a proposta atual é não travar a escuta de nenhuma região.
- **Pinos em forma de ponto de ônibus e estação de metrô:** testados e descartados no mesmo dia.

## Identidade visual

Preto, **azul Athos** (dos azulejos do Athos Bulcão em Brasília), Helvetica. O **amarelo ipê** só aparece no Pix e nas avaliações.

## Stack técnica

- React 19 + TypeScript + Vite, Tailwind.
- Mapa: MapLibre GL com OpenFreeMap; bairros do DF e Entorno vindos do OpenStreetMap e do IBGE.
- Firebase (Firestore + Storage + Hosting), com modo emulador para desenvolvimento.
- QR code: `qrcode` para gerar, `jsqr` para ler.
- Testes: `npm test` (unitários) e `npm run test:rules` (regras do banco no emulador).

## O que falta (em ordem)

1. Ligar o banco real, guardar arquivos e criar a conta da equipe.
2. Resgate do código no servidor, página do disco com extras e discos na conta da pessoa.
3. A lojinha: regras da venda, vitrine, pagamento e pedidos.
4. Trocar o mapa aberto pela curadoria do coletivo.
