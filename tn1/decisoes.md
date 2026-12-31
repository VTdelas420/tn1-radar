# Decisões de produto

Registro das decisões tomadas, com o motivo. A mais recente fica em cima.

## 31/12/2026 (água e descanso)

- **O reflexo passa por trás do CD** (pedido do usuário): pela lateral transparente vê-se na água o disco de trás.
- **A ida para o descanso é lenta e sem arrancada** (pedido do usuário): some primeiro o que está no pé da tela e por último o nome; no computador o disco leva uns 3 segundos até o centro. A volta continua na hora.
- **A capa não perde mais nitidez por um engasgo:** só num aparelho mesmo lento, pouco, e volta sozinha.

## 31/12/2026 (som sem compressão)

- **Quem tem o CD ouve sem compressão, em FLAC; quem está conhecendo ouve a versão leve** (Passo 5, aprovado pelo usuário na demonstração). *Motivo:* o app não pode soar pior que o disco que a pessoa comprou.
- **O texto é "Som sem compressão, igual ao CD"**, só enquanto isso está mesmo tocando. Nunca "melhor que o Spotify". Só vale com o WAV do artista: MP3 convertido não ganha qualidade, então *1999.* fica na versão leve até o WAV chegar.
- **Ninguém espera pela qualidade:** se a versão pesada demora mais de 4 segundos, toca a leve, e a pesada fica guardada no celular para a próxima vez. O mesmo se o aparelho não toca FLAC ou pede para economizar internet.
- **Conta (medida):** Braxília 43 MB, Subterrâneo 36 MB, Pirâmide 156 MB. O banco grátis guarda 1 GB e entrega 10 GB por mês: cabem uns 10 discos, e umas 60 pessoas baixando um disco pesado como o Pirâmide ou 230 baixando o Braxília, a cada mês. Depois da primeira vez a música fica no celular. Sem plano pago.
- **Fora do site:** o endereço das músicas do site é aberto, então a versão sem compressão só vai pelo banco, com a trava de quem tem o disco. Começa a valer para as pessoas quando a fase de teste fechar.
- **A barra das cidades do mapa tem o vidro do rodapé** (pedido do usuário), sem bolha: ali nada fica escolhido.

## 31/12/2026 (tirar o plástico)

- **O código certo leva direto ao disco, ainda no plástico** (Passo 4, aprovado pelo usuário na demonstração). A pessoa puxa a fita azul de um lado ao outro, o plástico se abre em dois e sai; há também "Abrir sem puxar". Depois aparecem "Braxília é seu", "Cópia 7 de 35" e Ouvir; em seguida o trailer e, depois dele, a música. *Motivo:* abrir um CD novo é um momento, e só acontece uma vez por disco. O disco já é da pessoa antes do gesto: fechar no meio não perde nada, e na volta ele está aberto. Quem pede menos movimento no aparelho, ou não tem 3D, vê o disco já aberto.
- **O número da cópia fica sempre embaixo do nome do disco.**
- **No rodapé, o Mapa vem primeiro, à esquerda, e Discos à direita** (pedido do usuário). A bolha vai para Discos sempre que a tela é a de um disco, venha a pessoa de onde vier.
- **savita se escreve em caixa baixa** em todas as telas (pedido do usuário). No banco, a chave segue `Savita`.

## 31/12/2026 (as faixas sempre à vista, e o app abre no mapa)

- **Discos é uma tela só** (pedido do usuário): o CD é sempre o do player, sobre a água, e as faixas do disco da frente ficam embaixo dele o tempo todo. Nada abre nem fecha; puxar passa o CD e as faixas junto, e tocar no CD o vira. *Motivo:* "para não ter esses 2 espaços". Troca a lista só com caixinhas, a seta que voltava a ela e a decisão de não ter água na lista.
- **O mapa é a página principal**, a que abre com o app (pedido do usuário). O endereço `/` é o mapa e o de Discos é `/discos`; os links de disco, artista, evento e do QR code continuam iguais. O logo do topo leva ao mapa.

## 31/12/2026 (Loja e Meus discos viram uma área só: Discos)

- **Uma área só, "Discos"** (pedido do usuário, em `para-o-code-loja-e-player.md`; Passo 1 de 5, visto na demonstração, com o sim dele para seguir). O rodapé fica com Discos, Mapa e, para a equipe, Gestão. *Motivo:* ninguém compra o CD de um artista que nunca ouviu, então comprar e ouvir têm que ser o mesmo lugar; o que muda é só se o disco já é da pessoa.
- **A ordem:** primeiro os discos da pessoa, depois os outros, na ordem sorteada. ~~A lista só tem as caixinhas, sem botão embaixo, e tocar no CD da frente abre o disco.~~ Os da pessoa têm um lugar cada; os outros, um lugar por artista.
- ~~Com o disco aberto, a seta do topo e o Voltar do celular levam à lista, no mesmo disco.~~ Puxar passa ao vizinho e tocar no CD vira a caixinha. O que não é da pessoa mostra Comprar no lugar da barra e os nomes das faixas.
- **Endereços:** ~~a lista é `/`~~ e o disco é `/disco/<nome>`; `/meus-discos` leva à lista, e os links já mandados continuam abrindo.
- **O disco lacrado toca** (Passo 2, programado e ainda sem o sim dele na demonstração): cada faixa aberta tem um ▶ no lugar do número; a fechada tem um cadeado e "só no CD", e tocar nela só faz o botão Comprar acender devagar. Nada começa sozinho, e o player pula as fechadas e para na última aberta. O disco que já está no Spotify fica todo aberto. *Motivo:* sem ouvir, ninguém compra o CD de um artista que não conhece.
- **O artista escolhe o que fica aberto** (Passo 3, programado e ainda sem o sim dele na demonstração), em "O que fica aberto", na Área do artista; a equipe também pode. Pode deixar nenhuma faixa aberta. No dia em que o disco sai no Spotify, todas abrem sozinhas. A faixa bônus é opcional, é uma das que já estão no CD, e só toca para quem tem o CD, sempre. A trava vale no banco, não só na tela. *Motivo:* a música é do artista, e ele sabe qual faixa apresenta o disco.
- **O CD lacrado tem um adesivo com nome, artista e preço** (pedido do usuário), no canto de baixo, à direita, **na cor da capa** (palavra do usuário; antes era azul). O app lê o tom mais forte da capa e escurece o bastante para a letra branca ser lida; capa sem cor ganha um cinza. Esgotado, sai o preço.
- **Quem comprou e ainda não recebeu** vê o andamento do pedido no lugar de Comprar; entregue, o botão vira "Escanear o meu CD".
- **Saíram:** a tela "Nenhum disco ainda", o convite para entrar embaixo dos discos (continua no Perfil) e "Ouvir" e o texto só no verso do CD (agora ficam no disco aberto, depois das faixas).

## 31/12/2026 (a Loja nova, aprovada e programada; no site desde 31/12)

- **A palavra-chave do app é Água** (palavra do usuário): o app tem que acalmar, ser suave, com tudo fluido e tranquilo, e com a natureza nos espaços vazios (luz, água, movimento lento). Na prática: telas e janelas emergem e afundam devagar, sem quique nem corte seco (`.rise` e `.lights-out` em `src/index.css`); o vazio é de propósito, para dar lugar ao disco. Quem pede menos movimento no aparelho vê só a luz mudar.
- **Todos os artistas aparecem por igual na Loja, e a navegação é simples** (palavra do usuário): cai o tamanho sorteado, e a banquinha em pilhas não ficou ("acho que ainda não é isso"). ~~Proposta: `prototipos/loja/agua.html`~~ (o usuário gostou da fluidez, mas não da disposição). Os CDs boiam na água preta; um CD por artista, todos do mesmo tamanho e numa tela só, sem rolar, sem busca e sem pilha. O lugar é sorteado a cada vez que se abre o app, e o disco de cima também, para quem tem mais de um. Tocar faz o CD subir; puxar para o lado mostra os outros do artista. Medido com 50 CDs de 18 artistas: cada um fica com 89 px de largura no celular. Com mais artistas que isso, será preciso outra solução.
- **Na Loja, um CD na frente e os outros lá no fundo, no preto** (palavra do usuário: "desse jeito eu gostei, passando de um pro outro e vendo outro lá no fundo"; aprovada e já no app; protótipo em `prototipos/loja/frente.html`). Recusados, não recriar: a roda vista de fora e a água na Loja ("tá muita coisa, tem que ser mais minimalista e objetivo"). O fundo é todo preto; ali a água fica só no jeito de se mover, suave. Um lugar por artista, em volta sem começo nem fim, e a loja abre num artista sorteado. Aparecem só o da frente, a ponta dos dois do lado e os do fundo; o resto espera no escuro. Serve igual para 4 ou 50 CDs. Quem tem mais de um disco ganha um texto pequeno ("Outro disco", "Mais 3 discos") que troca o CD da frente. A ordem é sorteada de novo quando a pessoa sai do app por mais de um minuto. Na Loja saiu o "Já tenho este CD", porque Escanear já está no topo; na página do disco ele continua. Com dezenas de discos diferentes, a memória do celular pode pesar: medir antes de passar de uns 20.
- **Na Loja, só o CD e o botão de comprar ficam acesos** (pedido do usuário: "muita coisa disputando atenção"): saíram da vista o título "Loja", o preço solto e o link do Spotify. O preço foi para dentro do botão ("Comprar · R$ 25"), nome e artista ficam no centro, embaixo do CD, e ouvir, a promessa da música no mapa e o texto do disco só aparecem ao virar o CD. O logo, o escanear, o perfil e o rodapé continuam no lugar, sem brilho. *Motivo:* uma coisa acesa por vez, menos escolhas, e dar o detalhe só a quem procura.
- **O botão de comprar da Loja é do vidro da barra de baixo** (palavra do usuário): mesma altura e mesmo desenho, da largura do CD, com a borda acesa. Recusados, não recriar na Loja: o azul cheio ("não está combinando") e o acrílico com a cor da capa ("tá paia"). No resto do app o botão principal continua azul.
- **A Loja tem lupa** (pedido do usuário), no topo, só nessa tela: procura pelo nome do artista ou do disco, sem precisar de acento. Ao abrir, a Loja apaga e aparecem todos, com a capa, de A a Z pelo artista. Escolher traz o CD para a frente; o que a pessoa já tem só aparece pelo nome e abre em Meus discos.
- **As rugas do plástico são sorteadas,** diferentes em cada CD e em cada lado, para não se repetirem (palavra do usuário). Enquanto o app está aberto, cada CD fica com as suas.
- ~~**A roda**~~ (trocada pela de cima; `prototipos/loja/roda.html`): os CDs ficam em pé sobre a água preta, em roda, e o meio é só água. *Motivo:* numa roda não há primeiro nem último lugar, como numa roda de rima. Uma gota cai no meio, a onda chega em todos ao mesmo tempo e todos sobem juntos de dentro da água. A corrente gira a roda devagar (e o dedo também), então ninguém fica dono de um lugar. Tocar num CD faz a pessoa descer até a água, na frente dele, com o reflexo e os outros da roda ao fundo; puxar para o lado traz o próximo artista; "Mais discos" afunda o CD e sobe outro do mesmo artista. A diferença de tamanho entre o CD da frente e o do fundo é de no máximo 10%. Funciona bem até uns 12 artistas no celular; com 18, as capas ficam com uns 55 px, e em celular pequeno os nomes se encostam.
- **Cinco mudanças no app, feitas** (pedido do usuário; no site desde 31/12): Escanear no topo deixou de ser azul; a conta só é pedida na hora do Pix; a compra já vem com Retirada marcada; o mapa no toque não tem + e −; o fundo apaga quando abre uma janela.
- **E menos coisas disputando atenção:** na Loja, só Comprar brilha, e "Já tenho este CD" virou texto; no Pix, no celular, copiar vem primeiro e o QR code espera ser pedido; copiou, a luz passa para o próximo passo; no mapa, com um CD aberto, o topo recua; na janela do evento saiu o "Fechar" azul. A cidade continua na compra, mesmo na retirada, porque é ela que mostra ao artista de onde compram.
- **Na Loja, o CD está lacrado** (feito): novo, com o plástico, porque os CDs vão sair lacrados. Ainda não programado: depois de pago ele aparece fechado em Meus discos, e a pessoa puxa a fita azul e rasga o lacre quando o CD chega e ela digita o código. *Motivo:* ideia aprovada pelo usuário; faz par com o CD que envelhece. Protótipo em `prototipos/loja/index.html`.
- **Uma música por disco fica aberta na Loja** (ainda não programada), escolhida pelo artista e tocada na contracapa. As outras continuam só para quem tem o CD.
- **Compra curta:** quem busca no ponto (sem frete) só preenche nome e WhatsApp, com o disco à vista.
- **Divisão do trabalho:** o usuário cuida da Loja e o Arbage, da página do artista.
- ~~**A Loja é uma banquinha**~~ (em revisão, ver acima; escolhida entre três, `prototipos/loja/geral.html`): os CDs lacrados ficam soltos numa mesa preta, com a etiqueta azul de nome e preço colada no plástico. Dá para arrastar, e tocar põe o CD na mão, com preço e Comprar. O título "Loja" apaga enquanto o CD está na mão (o usuário gostou muito). *Motivo:* é como o CD de artista independente se vende, depois do show.
- **A mesa é sorteada a cada vez que se abre o app** (palavra do usuário: "para ninguém ter vantagem"): a ordem, o lugar, a inclinação e ~~o tamanho~~ de cada CD, como se alguém tivesse jogado os CDs na mesa, com fileiras de um só. O lançamento não tem mais lugar garantido. O primeiro lugar é sorteado por artista, então ter mais discos não dá mais chance. Enquanto a pessoa usa a Loja, a mesa não muda; ela é sorteada de novo quando a pessoa sai. A etiqueta de um CD nunca fica coberta por outro.
- ~~**Com muitos CDs, a banquinha vira pilhas**~~ (trocado, ver acima; `prototipos/loja/mesa.html`, proposta de 31/12, ainda sem o sim): até 12, todos soltos; passou disso, os CDs de um mesmo artista formam uma pilha, que se espalha no toque, e aparece a lupa. A luz só corre no primeiro CD da mesa e no que está na mão: em todos, a rolagem caía de 60 para 20 a 33 quadros por segundo neste computador.
- **Princípios de três aulas de design valem para o app todo** (pedido do usuário; uxpeak e Jeff Johnson): uma coisa acesa por vez, e o resto apaga; no máximo umas 4 coisas para decidir por tela; o que é parecido fica junto; reconhecer pela capa em vez de lembrar do nome; campo já preenchido com o mais comum; dar antes de pedir (a conta só na hora do Pix); aviso de erro ao lado do que errou; movimento só para chamar o olho, e depois para. **Não usar do vídeo:** medo de perder, contagem regressiva, botão que dá culpa e progresso de mentira. *Motivo:* mais calma, não mais pressa.

## 31/12/2026 (o código libera o disco sozinho, e a gestão abre no lugar)

- **Assim que a pessoa bate o código, o disco vai direto para a biblioteca dela,** sem ninguém da equipe liberar e sem botão para confirmar: vale para o QR code e para o código digitado (na 12ª letra). O artista já está no mapa e não depende disso. *Motivo:* pedido do usuário.
- **O vidro do rodapé vale também na Gestão:** o quadrante ou o item que a pessoa toca cresce, acende e abre a cor na borda, entorta a capa só enquanto chega e a deixa nítida depois (azul escuro de um lado, roxo do outro; laranja e ciano foram testados), e o que está aberto fica aceso. O quadrante também salta. Ali a bolha não desliza de um para o outro (testado e recusado); no rodapé, na Loja e em Meus discos ela continua deslizando. Cantos mais redondos. *Motivo:* pedido do usuário, para deixar em evidência o que está selecionado.
- **Tudo o que se lança fica numa caixa só, "Lançamentos", à direita, e o resto da Gestão se arruma em volta:** no computador ela fica sempre aberta; no celular é uma caixa alta com os três ícones, que abre embaixo. Dentro dela a equipe troca entre Disco, Perfil e Evento, como no mapa se troca entre Artistas e Eventos. "Novo perfil" e "Novo evento" deixaram de ser quadrantes. *Motivo:* pedido do usuário.
- **O Pix vai ser reconhecido e dividido sozinho, sem ninguém conferir** (troca a decisão de 30/12 de conferir à mão). *Motivo:* pedido do usuário. Por enquanto só a demonstração funciona assim, com um Pix de mentira (`autoPix` em `src/lib/sales.ts`); a loja de verdade segue fechada e com a conferência até a ligação ficar pronta. Falta: escolher o serviço, abrir a conta da TN1, cada artista abrir a dele no mesmo serviço, um servidor pequeno que recebe o aviso (o plano grátis do Cloudflare Workers aguenta 100 mil avisos por dia), mudar `firestore.rules` (estoque abaixo de zero, pedido pago sem a equipe) e reescrever os Termos e a Privacidade. Preços lidos em 31/12/2026: Efí, 1,19% por Pix recebido pela API, com conta Efí para cada recebedor (sejaefi.com.br/tarifas e dev.efipay.com.br); Asaas, R$ 0,99 ou R$ 1,99 por Pix, com conta Asaas para cada um (asaas.com/precos-e-taxas). Sugestão do Claude: Efí. A confirmar: de qual parte sai a taxa.
- **O pedido a entregar mostra o endereço, não a divisão do dinheiro** (palavra do usuário); a divisão fica nos encerrados. Por isso a compra passou a pedir o endereço inteiro, e não só bairro ou quadra. **O ponto de retirada voltou** (palavra do usuário): quem compra escolhe Uber Moto ou Retirada. São três por enquanto, escolhidos pelo usuário: Estação Praça do Relógio (Taguatinga), Terminal Ceilândia e Rodoviária do Plano Piloto (`PICKUP_POINTS` em `src/config/sales.ts`). O dia e a hora se combinam pelo WhatsApp.
- **Em A fabricar, a equipe marca quantos CDs já foram fabricados** (palavra do usuário): o número começa no que falta, vai para o estoque, e os pedidos que esperavam passam para Entregar. Ali só aparecem o disco e a quantidade; pessoa, endereço e WhatsApp ficam em Entregar.
- **Sem área de artes para a gráfica em Códigos:** foi feita (baixar capa e contracapa, link da pasta) e retirada no mesmo dia, a pedido do usuário.
- **Encerrados mostra só quantos foram de cada disco** (palavra do usuário); abrir o disco lista os pedidos, e cada pedido abre os detalhes.
- **O código do CD é o caminho da compra** (palavra do usuário; por enquanto só na demonstração): a pessoa digita o código, o app acha a cópia no estoque e mostra o Pix; quando ele cai, o disco entra em Meus discos e a cópia sai do estoque (ou da conta do artista, se estava com ele). Quem já comprou aquele disco na Loja com a mesma conta não paga de novo. Com o estoque em zero, o app não deixa pagar. **Uma venda libera o disco em um aplicativo só** (palavra do usuário): o CD comprado na Loja abre sem novo Pix apenas na conta de quem comprou; em outra conta, mesmo de presente, o app pede o Pix.
- **O disco novo leva capa e contracapa** (a contracapa é opcional e aparece ao virar a caixinha). `firestore.rules` já aceita, falta publicar.
- **Em mãos, a venda começa pelo código digitado, sem câmera:** quem vende digita o código do CD, mostra o Pix, e o código passa a abrir o disco quando o Pix cai. *Motivo:* palavra do usuário (troca o "escanear o CD" de 30/12).
- **As vendas têm a própria caixa, "Vendas", igual à de Lançamentos e no topo, ao lado dela:** Pedidos, Estoque e Códigos. No computador as duas ficam sempre abertas; Na loja, Perfis e Em mãos vêm embaixo e começam fechados. No celular Vendas é uma caixa larga com os três ícones. *Motivo:* pedido do usuário.
- **Privacidade e Termos de compra abrem em outra aba,** não dentro da Gestão. *Motivo:* pedido do usuário.
- **O Estoque mostra onde está cada CD:** dois números grandes lado a lado, no total e em cada disco, "Com a TN1" (prontos, os já pagos e não entregues incluídos) e "Com o artista"; pedidos e a fabricar ficam ao lado do nome. Códigos mostra os mesmos dois números de cada disco: entregar cópias ao artista ali tira do estoque da TN1 o que ela tem livre (o resto foi direto da fábrica; CD já pago não sai), e as que voltam entram de novo. Pedidos tem a mesma forma do Estoque: os números em cima (Entregar, A fabricar, Encerrados) são abas com o vidro, uma lista em cada, e cada pedido é uma linha curta que abre no toque. Só aparece pedido já pago. O CD fica primeiro com quem já pagou, do mais antigo para o mais novo. Ninguém marca isso à mão: quando chega CD da fábrica, a equipe aumenta o número. Com zero no estoque, o disco não está disponível para venda (palavra do usuário; o pedido sem pagar foi feito e retirado em 31/12, porque não é vantajoso). A fabricar só recebe pedido quando duas pessoas pagam o último CD ao mesmo tempo. *Motivo:* pedido do usuário.
- **Dentro de cada caixa da Gestão, o mesmo desenho:** primeiro a coisa, depois a ação; campos juntos num painel com o nome à esquerda; um botão azul por assunto; texto curto. Em Vendas, o estoque se acerta com − e + e um "Salvar estoque" para todos os discos; a Privacidade ali é uma lista que abre por assunto (texto igual ao da página). *Motivo:* pedido do usuário.
- **O Perfil da equipe se chama Gestão,** com uma área da Loja: "Na loja" (todos os discos, cada um com uma chave que põe ou tira da Loja; o que nunca entrou ainda se edita ou apaga ali) e "Lançamentos" (só o disco novo, que é guardado desligado). Um lançamento guardado só a equipe vê; quem tem um disco continua com ele depois que sai da Loja. Disco adicionado por ali ainda não tem músicas no app. *Motivo:* pedido do usuário.
- **Códigos avisa quando não bate com o Estoque:** código livre não quer dizer CD pronto; embaixo dos dois números aparece quantos códigos ainda estão sem CD, ou quantos CDs da TN1 estão sem código. *Motivo:* o usuário viu códigos livres que não estavam com ninguém.
- **Os números batem em todo lugar** (pedido do usuário, conferir a cada mudança): quem comprou na Loja e digita o código já recebeu, então o pedido vira entregue; depois da entrega, o dinheiro só volta se a pessoa devolver o CD nas mesmas condições (palavra do usuário), e aí o CD volta para o estoque (ou para o artista, se era dele), o código fica livre de novo e o disco sai da biblioteca; tiragem com cópia no artista não pode ser apagada.
- **Códigos enxuto:** a lista de códigos de cada tiragem começa fechada; nova tiragem é um + e apagar é uma lixeira, ao lado do nome da tiragem; o + abre o campo ali mesmo. Entreguei e Voltaram ficam, em duas linhas e sem explicação, porque é o único jeito de mudar quantos CDs estão com o artista. *Motivo:* pedido do usuário, a parte de baixo ocupava muito espaço.
- **Na Gestão, tudo abre embaixo do próprio quadrante,** nunca em janela nem em outra tela, como já era em Códigos, e os quadrantes são de vidro como o rodapé. *Motivo:* pedido do usuário.
- **"Liberar de novo" e "Testar resgate" saíram do app publicado;** ficam só na demonstração e no banco local. *Motivo:* um toque tirava o disco de quem comprou.

## 30/12/2026 (o vidro no resto do app)

- **A Loja, Meus discos e o Perfil usam o mesmo vidro do rodapé:** painéis azul-noite de cantos bem arredondados e a bolha transparente, que desliza até o que a pessoa toca e fica na faixa que está tocando. *Motivo:* pedido do usuário.
- **Recusado, não recriar:** bolinhas ou contador para dizer em que disco a pessoa está. O disco seguinte já aparece na beirada. *Motivo:* pedido do usuário, ao ver na tela.
- **Sem desfoque nesses painéis:** o fundo é preto, não há o que desfocar, e pesaria no computador do usuário.

## 30/12/2026 (o rodapé flutuante e o mapa em 3D)

- **As áreas do app ficam num rodapé flutuante de vidro: Loja, Mapa e Meus discos.** Meus discos se separou do perfil, que ficou com a conta, os pedidos, a Área do artista e as ferramentas da equipe. O menu de três riscos saiu. *Motivo:* pedido do usuário, a partir da foto de um app premiado (Red Dot 2026).
- **A caixinha de seleção do rodapé é vidro transparente de verdade:** borda que pega luz, meio limpo e uma lente que entorta os ícones quando passa de uma área para outra. *Motivo:* pedido do usuário. O arco-íris na borda é bem leve e só aparece no movimento; forte, fugia do azul do app. Em 30/12 o mesmo vidro foi para o seletor Artistas e Eventos do mapa, com a lupa na mesma peça, e a logo do topo ganhou um brilho azul leve (pedidos do usuário).
- **Uma cor só:** fundo desfocado, sem borda de luz e sem cinza; a pílula não tem cor e o ícone da área aberta acende em azul, com um movimento bem sutil. *Motivo:* o usuário testou uma cor por área e achou a troca muito ruim.
- **Recusados, não recriar:** aparelho em 3D para a seção do artista, caixote de discos, parede de loja, artista embaixo do CD na Loja, anel de CD no botão. *Motivo:* cara de IA. A Loja continua só loja.
- **O mapa tem duas seções, Artistas e Eventos, num seletor ao lado da busca.** Artistas saiu do rodapé. *Motivo:* escolha do usuário; é o mesmo mapa visto de dois jeitos, e o rodapé fica mais leve.
- **O mapa é em 3D, com as mesmas cores:** de longe, reto e com o norte para cima; ao chegar perto, a câmera tomba e os prédios reais (OpenStreetMap, de graça) sobem do chão. Tocar num pino leva até a rua. *Motivo:* o usuário pediu um "tempero a mais", mantendo cor e intenção.
- **De longe, o mapa é visto de cima, quase preto, com as divisas dos estados tracejadas, como no Google Maps, e o que está fora do DF mais apagado. As cidades acendem no formato real, e o mapa só inclina perto da rua.** Aparecem só os nomes das cidades principais e das que têm CD, e as ruas menores ficam fracas. Artistas, Eventos e busca ficam numa linha no topo; o zoom, perto do polegar. *Motivo:* o usuário testou várias formas de destacar o DF em relevo e em perspectiva e preferiu voltar ao mapa de cima com o tracejado. **Recusados, não recriar:** DF em alto relevo (degrau, bloco, chão puxado ou imagem), mapa inclinado de longe, DF sozinho sem o resto do mapa, contorno ou muro azul no DF, chão azul claro, terreno realista com morros, bolhas de luz nas cidades.
- **No mapa, uma caixinha sobe em cima do ícone do mapa com o nome da cidade e setas para os lados:** passa só pelas cidades que têm artista (ou evento, na outra seção), porque navegar por cidade vazia não serve para nada. Sem nenhuma, a caixinha não aparece. Some enquanto a busca está aberta. *Motivo:* pedido do usuário, para andar de cidade em cidade.
- **Ao tocar na lupa do mapa, a caixa inteira vira vidro de uma vez,** com a linha azul do campo como borda desse vidro, e só depois a lupa aparece no canto esquerdo. Ao fechar, tudo volta de uma vez. Na busca, os artistas vêm antes dos bairros. *Motivo:* pedidos do usuário (30/12). Trocados: a lente que levava a lupa até o outro lado e o vidro que crescia a partir da lupa, também no fechar (recusado, com as bolhas).
- **Trocar entre Artistas e Eventos enquadra só onde eles estão,** sem abrir o mapa inteiro; a vista completa fica para quando houver na região toda. Asa Sul e Asa Norte contam como lugares separados nas setinhas. De longe, dois ou mais eventos no mesmo lugar viram um ponto só, com o número (artistas, a partir de oito), e tocar nele leva até lá. *Motivo:* pedido do usuário (30/12).
- **As setinhas das cidades descem até onde o artista está, com a cidade em 3D e os prédios à vista** (30/12, pedido do usuário). A câmera para quase o mais longe possível em que os prédios ainda aparecem de pé (10% mais perto que esse mínimo).
- **De longe, o mapa enquadra o DF e as cidades das pontas (Águas Lindas, Luziânia, Formosa e Planaltina de Goiás), todas com folga e longe dos botões, sem degradê nas bordas.** O zoom para aí e só dá para arrastar um pouco além. Recusados: degradê em volta de cada cidade, preso à tela, quadrado e no desenho do DF; no fim o usuário preferiu sem. Se entrar artista ou evento numa cidade mais longe (Cristalina, Cocalzinho…), o mapa se abre sozinho até ela. No celular, que é em pé, cabe a altura toda e o resto aparece puxando para o lado. O tracejado das divisas é azul, fininho, e some conforme o zoom chega perto. *Motivo:* pedidos do usuário no mesmo dia; terminar só no quadrado do DF deixava o Entorno de fora.
- **A música continua em todas as telas (31/12)** e também com o celular bloqueado ou em outro app, com os controles na tela do celular, como numa plataforma de música. Olhar outro CD não para a música: ela só troca quando a pessoa toca algo daquele outro. Fora do disco que está tocando, uma barrinha de vidro acima do rodapé mostra a música e leva de volta ao disco. Continua na ordem do artista e termina no fim do disco. O trailer faz a música esperar. *Motivo:* pedido do usuário.
- **Espelho d'água (31/12):** em Meus discos, a caixinha fica em pé sobre uma água preta e quieta, como os espelhos d'água de Brasília, e a capa se reflete nela. O reflexo acende até o ponto da música; na pausa ele apaga e o que já tocou fica só um pouco mais claro. A água não tem beira: o reflexo nasce do pé da caixinha e segue o giro dela (o fio de luz na beira foi tirado a pedido, estragava a borda infinita). O som sai do pé da caixinha em ondas calmas. **A água é só da música (a pedido):** puxar para o lado em qualquer ponto dela, até na beira da tela e embaixo do nome, anda na música, com o tempo escrito enquanto o dedo puxa; um toque pausa ou continua; dois toques rápidos passam para a próxima faixa. Trocar de CD é só puxando na altura dos CDs. Quando a faixa vira, a luz recua pela água como uma maré, sem apagar de repente. As luzes têm as cores da capa, e a cor chega com a música: o que ainda não tocou se reflete quase em preto e branco. **No computador (a pedido, com o player do [untitled] de referência):** os CDs ficam à esquerda, sobre a água, e o nome e as faixas à direita. **A tela se recolhe (no computador, o disco também desliza para o centro, com o nome da música, e volta para a esquerda ao mexer):** 7 segundos ouvindo sem mexer, somem os botões e a lista, a água se abre e fica só o disco com o nome da música; qualquer toque traz tudo de volta, e esse primeiro toque não aperta nada. *Motivo:* o usuário pediu algo fino, suave, gostoso de mexer e bonito de postar, viu três fotos e escolheu esta ("muito foda"). A capa é a única coisa na tela: nada novo foi desenhado. Troca o palco de linhas em cima da barra (cópia em `prototipos/palco/`). Recusados, não recriar: disco deitado para girar com o dedo ("tá demais"), azul aceso, cubos em 3D, caixa de vidro em volta, bolinha, linhas em picos. Não escolhidas: luz em volta da caixinha e um fio só (`prototipos/fotos/`).
- **Player numa peça só (31/12):** no disco, o botão de tocar mora num vão no meio da barra, entre Faixas e Informações, sem contorno nem luz: só o símbolo branco no vidro (a esfera e a luz azul atrás dele foram testadas e recusadas). Entre a água e a barra, no mesmo eixo, o projeto e o artista lado a lado, no centro. Nas outras telas, a música entra no próprio rodapé (Loja, Mapa e Meus discos): um vidro só, que cresce para recebê-la, com um fio de luz entre os dois que mostra quanto já tocou. *Motivo:* o usuário pediu mais limpo e tudo como uma peça só.
- **O CD envelhece com o tempo de escuta (31/12):** em Meus discos, a caixinha e o encarte se gastam conforme a pessoa ouve aquele disco. 1 hora: primeiros riscos; umas 25: a foto começa a desbotar, sempre de leve; por volta de 100: desbotada, com bordas gastas e as primeiras rachaduras; 300: bem velho, com rasgos pequenos na capa e nas bordas da contracapa, por onde se vê o disco; 1.000: detonado, e não piora mais. A conta: os discos têm uns 16 minutos, então ouvir um por dia dá cerca de 100 horas por ano. Virar a caixinha gasta muito pouco; só o tempo passar não gasta. **Cada CD tem um passado sorteado** (cor do desbotado, lugar e tamanho dos rasgos, canto dobrado, tipo de risco), que nunca muda. A marca redonda do disco no papel fica, bem leve; manchas de copo e de água e rachadura em forma de estrela foram recusadas pelo usuário em 31/12. Dá para comparar os próprios discos: o mais gasto é o mais ouvido. Sem número, aviso ou ponto, e ninguém vê os dos outros; na Loja o CD é sempre novo. *Motivo:* o streaming é igual para todos; o disco é da pessoa. Ideia do Claude; horas de escuta, estágios, desbotado e estilos são do usuário.
- **As marcas ficam só no celular,** porque a Privacidade promete não medir o que a pessoa faz. Quem troca de celular recomeça com o CD novo. Guardar na conta é uma decisão em aberto.
- **A luz nos CDs é suave, a mesma em todos os discos.** *Motivo:* a contracapa branca do *1999.* estourava e as letras sumiam; o usuário viu a luz mais fraca nela e preferiu assim para todos.
- **O disco de savita se chama *1999.*, com o ponto** (antes, 1999mxtp). O link é `/disco/1999`; o antigo leva a ele. *Motivo:* pedido do usuário.
- **O acrílico dos CDs é todo transparente,** sem a bandeja preta: dá para ver através dele, com a dobradiça, o anel, a roda de dentes e os fechos de uma caixinha de verdade, na medida: 142 × 125 × 10 mm, encarte de 120 × 120 e contracapa de 138 × 118. Capa nova: seguir essas proporções. Vale na Loja, em Meus discos, na página do artista e no mapa. *Motivo:* pedido do usuário, com a foto de uma caixinha vazia.
- **A caixinha do mapa é a mesma da Loja** (cantos retos, acrílico, reflexo), com o nome do artista e do disco na lombada; ela balança, acompanha o movimento do mapa e dá um pulo ao toque. O balanço é forte e o reflexo, fraco (ajuste do usuário). *Motivo:* pedido do usuário; a anterior tinha laterais feias e cantos arredondados que não pareciam um CD.
- **De longe, eventos de cidades vizinhas ficam juntos, um ao lado do outro, com o nome do lugar e a quantidade; ao aproximar, eles se separam. O pé de cada caixinha fica sempre no endereço exato, em qualquer zoom; só a caixinha vai para formar o monte** e mostra o nome do local. Tocar no monte separa; tocar numa caixinha abre. *Motivo:* pedido do usuário (31/12).
- **No mapa, o artista é a caixinha de acrílico do CD atual, pequena, sobre o encaixe do CD (a roda com dentes que prende o disco) deitado no chão;** evento é uma caixinha de acrílico com a data e a hora sobre o disco (31/12; a de hoje acende em azul). Recusados: pirâmide e ingresso de papel claro, que não tinha a cara do projeto. *Motivo:* o usuário pediu o encaixe do CD no lugar da capa solta e uma ligação melhor com o mapa; substitui a esfera.
- **O Memorial JK ganhou o prédio branco atrás da estátua (31/12).** A Catedral cresceu, porque o usuário a achou pequena. Posições do OpenStreetMap. **Recusada, não recriar:** a barragem do Descoberto, o Museu Nacional e o Teatro Nacional, que o usuário pediu, viu e mandou tirar porque a execução não ficou boa. *Motivo:* pedido do usuário.
- **A música que o artista deixa na cidade aparece na seção Artistas,** com o rosto dele num círculo, só para quem pode ver.
- **A conferir com a equipe:** este mapa tem seções, escreve os bairros de perto e põe o nome embaixo de cada pino. Troca três decisões do mesmo dia ("o mapa é um só, sem abas" e "só os nomes das regiões", abaixo).

## 30/12/2026 (o app no celular e nas lojas)

- **Primeiro, o site instalável:** "Instalar o app", no fim do perfil, põe o ícone da TN1 no celular. *Motivo:* é grátis e não depende de loja.
- **Recomendação, ainda não decidida:** depois das vendas prontas, Play Store (US$ 25, uma vez; conta pessoal pede 12 pessoas testando por 14 dias) e, por último, App Store (US$ 99 por ano).
- **Cuidado na App Store:** a regra 3.1.1 proíbe liberar conteúdo com código ou QR code; há exceções para música já comprada (3.1.3) e produto físico (3.1.4), e quem decide é a Apple. Também pede outra opção de login além do Google (4.8) e não aceita um site só embrulhado (4.2).

## 30/12/2026 (a Área do artista)

- **O artista preenche o próprio perfil:** foto, nome, de onde é, bio e até 5 links. Sai na hora, e a equipe pode corrigir. *Motivo:* pedido do usuário, ao dar o acesso aos artistas. Troca "a página do artista é montada pela equipe" (abaixo).
- **O nome que o artista escolhe só muda o que aparece na tela.** Discos, códigos, pedidos e músicas continuam ligados pelo nome que está no disco.
- **Um acesso só, "Acesso de artista", em Vendas:** liberar o e-mail do Google dá tudo de uma vez (perfil, recado, música no mapa e venda em mãos), num lugar só do menu. *Motivo:* palavra do usuário.
- **A gestão mora numa aba só (31/12):** o Perfil é o quarto ícone do rodapé e só aparece para a equipe, com artistas (alterar e adicionar perfil), vendas, códigos dos CDs, eventos e denúncias. O "Acesso de artista" saiu de Vendas e foi para lá. Para os outros, o perfil (conta e pedidos) segue no topo. *Motivo:* palavra do usuário.

## 30/12/2026 (o recado fica no disco, a música fica na cidade)

Programado em 30/12, ainda fora do site. Troca parte da decisão "o disco é a chave" (abaixo).

- **No mapa, o artista só deixa música:** uma faixa ou um projeto inteiro, com capa, contracapa (se quiser) e nome. A contracapa só aparece para quem resgatou. Quem tem o disco vai até o lugar e resgata. *Motivo (palavra do usuário):* para música vale a pena ir até um local; ir só para ver um vídeo, não. E "não pode virar um Instagram", com o artista deixando qualquer coisa.
- **O que a pessoa resgata fica em Meus discos para sempre,** mesmo que o artista tire do mapa. Só sai se a equipe esconder ou se o artista apagar a conta.
- **O recado fica no disco,** um por vez: o novo troca o anterior, e sai na hora, sem a equipe.
- **Não há aba de clipes.** Chegou a ser feita e saiu no mesmo dia: confundia com o vídeo do disco. O artista divulga um clipe com um link no recado, que abre com um toque. *Motivo:* palavra do usuário.
- **A página do artista tem foto, de onde ele é, bio, links e os discos.** Nada de feed. *Motivo:* pedido do usuário.
- **Os pinos do mapa não têm sombra:** nem a mancha embaixo, nem o escurecido em volta. *Motivo:* pedido do usuário.
- **A Loja só mostra os discos que a pessoa ainda não tem.** Os que ela já tem ficam em Meus discos. *Motivo:* dar espaço aos outros; pedido do usuário.
- **Na página do artista, os discos aparecem nas caixinhas em 3D.** Com mais de um lançamento, ficam em fileiras de 3. Tocar no disco leva a Meus discos, se a pessoa tem o CD, ou à Loja, se não tem. De uma página para a outra o CD é o mesmo objeto: ele desliza até o lugar novo (o zoom foi testado e recusado). A luz dos CDs ali sai do nome do artista, e não do logo. O nome do artista em Meus discos abre essa página. *Motivo:* pedido do usuário.
- **O vídeo do disco se chama trailer.** Aparece no primeiro escaneamento e, depois, só na aba Faixas.
- **Só a música espera o sim da equipe,** em Vendas, porque leva gente a um lugar de verdade.
- **O aviso é só dentro do app:** um ponto no perfil quando há algo novo. Notificação no celular fica para depois, porque pede um servidor: ver o custo antes.
- **A aba Projeto passou a se chamar Informações,** e é onde ficam os créditos de cada disco, como no *1999.* *Motivo:* pedido do usuário.
- **No mapa ficam escritos só os nomes das regiões** (Recanto das Emas, Gama…). Saíram os bairros e setores e o nome embaixo de cada disco; a busca ainda acha os bairros. No menu, o ícone fica azul só na página aberta. *Motivo:* pedido do usuário.
- **Sem encontros e sem mensagens,** nem resposta do fã. *Motivo:* palavra do usuário.
- **Na fase de teste, todo mundo vê e resgata,** mesmo sem o disco. Fechar junto com as músicas, antes de vender.
- **O ponto de retirada saiu do app,** por enquanto. A entrega é só por Uber Moto.
- **As regiões que o artista vê vêm só das compras pelo app,** somadas por cidade, sem nome de ninguém.

## 30/12/2026 (a luz sai do logo)

- **A luz que bate nos CDs sai do logo da TN1, no canto de cima da tela.** Uma lâmpada só, com caimento natural, e bordas de acrílico com espessura. *Motivo:* ideia do usuário; a TN1 é a luz, e a caixinha continua sendo do artista.
- **O logo fica parado, só aceso.** *Motivo:* testado mexendo com o celular, chamava atenção demais. Também recusados: o desenho do logo refletido na capa e os feixes riscados (artificiais).

## 30/12/2026 (o disco é a chave, o mapa é onde ela abre)

Em parte trocado no mesmo dia: ver "o recado fica no disco, a música fica na cidade".

- **O disco é a obra; o mapa é o principal do app.** *Motivo:* o mapa faz as pessoas voltarem e descobrirem coisas novas. Substitui "o mapa não é o principal" (22/12).
- **O mapa é um só para todos, sem abas, e cresce com os discos.** Todos veem os CDs da TN1 e o que o coletivo coloca. Quem tem um disco de um artista vê também a música que ele deixa.
- ~~O artista deixa coisas no mapa pela conta dele, sem passar pela equipe. Quem lançou algo pela TN1 é liberado. *Motivo:* é o contato permanente dele com quem comprou, e é o que faz valer a pena vender pelo app. Troca "só a equipe publica no mapa" nessa parte; a curadoria que todos veem continua com a equipe.~~ (trocado em 30/12)
- **É opcional.** O artista não é obrigado; é uma forma de divulgação.
- **O ponto é do artista, e não de um disco:** mostra a foto de perfil dele, sem a capa, e não precisa ter ligação com o CD comprado.
- **Quem não comprou não vê nem um sinal** de que o artista deixou algo.
- ~~A frase do disco: "Com este disco, você vê no mapa o que o Malcher deixa pela cidade." É o extra do CD, além das faixas, dos vídeos e da bio. Aparece só nos discos de artistas que já deixaram algo.~~ (trocado em 30/12)
- **O artista pode deixar uma faixa num lugar,** que abre quando a pessoa com o disco vai até lá.
- ~~Os pontos de retirada aparecem no mapa, para todos.~~ (trocado em 30/12)
- **O artista vê em que regiões vendeu mais,** para decidir onde fazer show.

## 30/12/2026 (o mapa é a nossa curadoria da cidade)

- **Um evento no mapa não precisa ser nosso.** O mapa é a curadoria do coletivo sobre a cidade e a cena. Só a equipe publica.
- **O evento mostra só nome, data, hora, lugar e link.** *Motivo (palavra do usuário):* não precisa aparecer nome de usuário nem nada. Saíram organizador, estilo, preço, flyer, atrações e descrição; o link leva ao resto.
- **"Criar perfil" saiu.** Só servia para assinar eventos. Qualquer pessoa da equipe edita e apaga qualquer evento, no próprio cartão.
- ~~A página do artista (foto, texto e links) é montada pela equipe, com o que ele manda na ficha.~~ (trocado em 30/12: ele mesmo preenche)

## 30/12/2026 (o artista vende em mãos, pelo QR code)

- **O artista também vende o próprio CD, em mãos, pelo app.** Só artistas com disco lançado veem "Vender em mãos". *Motivo (palavra do usuário):* deixar a venda só com a TN1 tira do artista a experiência de fazer o corre dele.
- **A venda é controlada pelo QR code de cada cópia.** A equipe marca as cópias entregues ao artista e elas ficam travadas. O artista escaneia a cópia, mostra o Pix, e só aí o código dela abre os extras. *Motivo (palavra do usuário):* vendido por fora é só um CD; pelo app tem a parte digital, e isso precisa compensar.
- **O dinheiro é igual ao das outras vendas:** Pix na conta da TN1, dividido em R$ 20 e R$ 5.
- **O código abre na hora em que o artista confirma que viu o comprovante,** antes de a equipe conferir o Pix. *Motivo:* quem compra abre o disco ali, com o artista. Se o Pix não caiu, a equipe cancela e o código trava de novo, se ninguém o usou. (Escolha do Claude, a confirmar.)
- ~~Entrega no começo: ponto de retirada e Uber Moto. Evento e metrô saíram; quem quer em mãos compra do artista.~~ (trocado em 30/12)

## 30/12/2026 (compra, privacidade e fim do Novo disco)

- **Não há mais Pix direto para o artista: toda compra é dividida.** Palavra do usuário. O Pix cai inteiro na conta da TN1, cada pedido guarda a divisão (R$ 20 e R$ 5) e a equipe repassa a parte do artista depois da entrega. Sem servidor nem intermediário, a divisão não cai sozinha na hora.
- **A tela "Novo disco" saiu: os discos são publicados pelo Claude,** a partir de `tn1/ficha-do-disco.md`. *Motivo:* palavra do usuário; e o envio de arquivos pedia o plano pago.
- **O banco fica no plano grátis para tudo:** login, pedidos, estoque, códigos, músicas (em pedaços) e flyer dos eventos (dentro do próprio evento).
- **A equipe confere cada Pix à mão.** *Motivo:* o Pix grátis não avisa o app. O aviso automático pede um intermediário, com taxa por venda, e um servidor. O CD só sai do estoque nessa conferência: se dois pagarem a última cópia, um recebe o dinheiro de volta.
- **Só dá para comprar com conta,** e um pedido aberto por disco de cada vez.
- **Faixas e Projeto lado a lado em Meus discos,** como no protótipo aprovado em 29/12; ~~abrir Projeto gira a caixinha~~ (30/12: o CD só se mexe pela mão da pessoa).
- **As vendas só abrem quando a fase de teste acabar e os dados de quem vende estiverem completos** (`src/config`).
- **A confirmar com o usuário:** prazo de entrega, os pontos de retirada, corrida do Uber Moto paga por quem compra e os textos de termos e privacidade.

## 30/12/2026 (correções da revisão)

- **O artista de um disco é o nome escrito nele, não a conta que publicou.** *Motivo:* a equipe publica por todos; antes, dois artistas publicados pela mesma conta se misturavam, e o Pix de apoio podia ir para quem publicou. O Pix só aparece quando a conta tem o mesmo nome do artista.
- **Os códigos do CD só são criados depois que o disco foi salvo.** *Motivo:* não imprimir código de um disco que não existe.
- **Cada disco e artista tem o próprio link,** com nome e capa no WhatsApp para os discos que vêm no app.

## 29/12/2026 (Meus discos: a caixinha de acrílico)

- **A Loja mostra os CDs como em Meus discos:** a caixinha em 3D, um disco por vez, com preço e Comprar embaixo. A página do disco (aberta pelo mapa e pelo artista) usa a mesma caixinha. *Motivo:* pedido do usuário; a pessoa pega o CD na mão antes de comprar. Substitui a grade de capas.
- **Fase de teste: Braxília e Pirâmide ficam abertos para todos que entram no site, com as músicas tocando, sem código.** *Motivo:* o usuário quer que as pessoas vejam como vai funcionar. A regra "a música toca só para quem tem o CD" continua valendo para quando as vendas abrirem; fechar antes disso. O usuário confirmou que está tudo certo com os artistas (29/12).
- **Meus discos é a caixinha de acrílico em 3D, no preto do app, com o disco da frente embaixo dela.** Aprovado e levado para o app. *Motivo:* o usuário gostou muito do acrílico e achou o aparelho de som "muita coisa" e fora do minimalismo. Funciona com 2 e com 30 discos. **Os itens abaixo sobre aparelho, túnel, visor de tela inteira e fenda foram trocados por este.**
- **O ponto da música é um visor pequeno de rádio dos anos 2000:** barras em blocos que sobem com o som, com um pontinho que cai devagar, em degradê que nasce do preto do fundo, passa pelo azul do logo e chega quase ao branco. As próprias barras mostram onde a música está: acesas no que já tocou, apagadas no que falta, com passagem suave. Sem fileira de duração, nem branca nem azul, porque estragava o visor: antes de tocar ele fica apagado, e ao pausar as barras descem e somem aos poucos. *Motivo:* o usuário quis trazer o princípio do rádio, bem minimalista, e pediu "como os rádios 2000 em vez de só uma linha".
- **A palavra-chave do app é "interativo", mas limpo e objetivo.** *Motivo:* foi o movimento que mais chamou a atenção do usuário nas referências.
- **Em Meus discos, a tela inteira é o aparelho de som dos anos 2000, e a pessoa está dentro dele.** *Motivo:* palavra do usuário; um aparelho desenhado no meio da tela preta parecia só uma imagem. As paredes de luz azul reagem à música e o fundo não tem fim.
- **O principal é o movimento:** a profundidade que acompanha a inclinação do celular ou o mouse. *Motivo:* o usuário chamou de "perfeito" e "o principal". Não mudar sem ele pedir.
- **Sem moldura e sem botão de volume.** O logo fica como impresso no vidro da tela, com um reflexo que passa por ele. O círculo em volta do CD é o disco inteiro, com um arco para cada faixa. *Motivo:* mais minimalista, mais objetivo e mais leve.
- **No computador, o CD gira inclinado no túnel de luz,** com a arte impressa e sem reflexo das luzes nele. *Motivo:* o usuário gostou no computador, mas achou o reflexo ruim. A arte é a capa, só até existir a arte do rótulo.
- **No celular em pé, o player é o visor de um rádio de carro dos anos 2000, sem CD girando:** o disco entra por uma fenda e o visor acende, com as barras em blocos, as linhas pontilhadas em perspectiva, "CD-01" com o tempo e um arco de teclas com um ponteiro vermelho, que se puxa para andar na música. *Motivo:* no celular o usuário não gostou do túnel nem do CD flutuando; pediu algo mais analógico, posicionado e "bem fiel às referências" (fotos do Kenwood DPX-6021M). Versões trocadas: `versao-tunel.html` e `versao-palco.html`.
- **Faixas e Projeto estão aprovados ("perfeito"):** não mudar.
- **A caixinha que passou fica deitada à frente, à vista,** e um toque a traz de volta. *Motivo:* no celular o usuário não conseguia voltar do *Pirâmide* para o *Braxília*.
- **O caminho é o mesmo:** a pessoa escolhe o CD na caixinha; ele sai do acrílico, entra no aparelho e gira à vista, com o nome e o tempo da faixa. Os botões mostram as informações do projeto. *Motivo:* palavra do usuário, a partir da foto de um Aiwa NSX-S778; e funciona com 2 ou com 30 discos.
- ~~Discos parados e um leitor que se arrasta, como no BeoSound 9000.~~ Trocado no mesmo dia pela ideia acima (guardado em `prototipos/leitor/`).
- ~~Aparelho na base da tela, cortado na metade.~~ Trocado no mesmo dia pela tela inteira (guardado em `prototipos/aparelho/versao-objeto.html`; com moldura e botão, em `versao-moldura.html`).
- ~~Em teste: só a caixinha de acrílico em 3D.~~ Aprovado no mesmo dia (primeiro item).

## 28/12/2026 (modelo de venda, versão nova)

Troca a parte de dinheiro da seção "fabricação e venda dos CDs", mais abaixo. Texto completo em https://claude.ai/artifact/W4eaPP77mg5dzdpwC91cyn

- **O artista paga R$ 10 por CD, no mínimo 35: R$ 350 por leva.** A sobra da fabricação é da TN1 (uns R$ 74, com o CD a R$ 7,90). *Motivo:* número redondo, e a TN1 ganha um pouco também na fabricação.
- **De cada venda de R$ 25, R$ 20 são do artista e R$ 5 da TN1.** Ele recupera o dinheiro em 18 vendas e lucra R$ 350 se vender os 35.
- **Toda venda passa pelo app;** ~~o artista divulga e não vende em mãos~~ (trocado em 30/12: vende em mãos, pelo app). A TN1 é a ponte e não garante vender a leva toda, e isso entra no combinado por escrito.
- **Só Pix no início,** com a parte de cada um caindo na hora, se der para dividir sozinho. Cartão fica para depois.
- **Meta: CD a R$ 5.** Hoje a conta dá R$ 7,90.
- **Em aberto:** quem paga a taxa do Pix (a planilha supõe a TN1), divisão automática ou repasse à mão, e o que fazer com os CDs que sobrarem.

## 28/12/2026 (o que o código do CD abre)

- **O app vai ter player, para quem escaneou o CD.** Cada artista escolhe: só no app, no app e no Spotify, ou sem player. *Motivo:* o trabalho do artista é vender o CD dele, e cada um tem uma situação; e o código precisa abrir algo além de links públicos. Reforça a decisão de 22/12, que deixava a música opcional para mais à frente.
- **Todo CD abre um vídeo pessoal do artista,** igual para todos. Depois do vídeo vem o disco, com o player se o artista quiser. *Motivo:* o código sempre abre algo íntimo, que não está em outro lugar, mesmo sem player.
- **O vídeo abre como uma janela mágica:** tela toda preta, o vídeo no meio sem encostar em nada, e só uma seta para seguir. *Motivo:* ficar íntimo.
- **Em discussão:** a música sair primeiro no CD e só um ou dois meses depois no Spotify.
- **CD numerado.** O número já existe no código (cópia 3 de 35); o escrito no disco tem que ser o mesmo.
- **Caixa com vários lançamentos (CDs, livretos, manifestos), talvez por assinatura:** gostamos, mas só quando houver vários artistas e discos.
- **Sem botão de pedido na Loja por enquanto.** *Motivo:* os CDs ainda não estão sendo divulgados; a ideia está sendo trabalhada.

## 28/12/2026 (fabricação e venda dos CDs)

- **A TN1 fabrica, vende pela Loja, embala e envia.** *Motivo:* o artista lança o projeto sem se preocupar com a venda.
- **O artista paga cada leva de 35 CDs** (o que cabe na área da impressão UV), e só faz outra se quiser. ~~Paga só o custo.~~ *Motivo:* ele decide com o dinheiro na mão, e a TN1 não tem prejuízo se não vender.
- **A TN1 fica com R$ 5 por CD, valor fixo, e o resto é do artista** ~~(uns R$ 19,75)~~. *Motivo:* o CD tem que valer a pena para o artista, e a TN1 cresce pela quantidade de projetos.
- **Preço de partida: R$ 25.** O CD custa uns R$ 7,90 para fabricar, com o acrílico a R$ 1.
- ~~**O coletivo faz uma vaquinha de uns R$ 79 na primeira compra.**~~ Com R$ 350 por leva, faltam só uns R$ 5 para os pacotes (R$ 355).
- **Só Pix.** *Motivo:* o cartão cobra quase R$ 1 a mais por CD.
- **Um formato só no início:** CD em caixa de acrílico, com encarte e contracapa. Nada de personalizado por enquanto; um ziplock por fora, como charme, é ideia para depois. *Motivo:* muita variação deixa a produção complexa logo no começo.
- **O objetivo é espalhar a mídia física, não o lucro da TN1.** O CD tem que valer a pena para o artista e render o que as plataformas digitais não pagam. A TN1 fica com pouco por venda, só o bastante para se manter (app, Claude, material), e cresce pela quantidade de projetos. *Motivo:* impactar o máximo de pessoas e virar um centro de fabricação da cena, com CDs e embalagens personalizadas mais para a frente.
- **A venda começa regional, no DF e Entorno:** entrega em evento, no metrô, por Uber Moto e retirada em lugares parceiros (tabacarias e outros pontos que o público frequenta). O correio fica para quem é de outro estado. *Motivo:* o público de início é daqui, e o frete deixaria o CD caro.
- **Os primeiros CDs são do próprio coletivo.** *Motivo:* testar tudo em casa antes de abrir para outros artistas.
- **Em aberto:** confirmar os orçamentos (encarte, contracapa), o imposto e o frete antes de fechar o preço. Contas em https://claude.ai/artifact/MzhAwoK6evhk74MuevoZBj

## 22/12/2026 (menu e perfil)

- **O menu tem só Loja e Mapa; os discos ficam no perfil,** no ícone de pessoa do topo, junto com a conta. *Motivo:* Meus discos aparecia em dois lugares.
- **O visitante tem conta, que guarda os discos dele.** *Motivo:* entrar em qualquer celular e ainda ter os discos. Substitui a ideia, do mesmo dia, de o visitante não ter perfil. Ver a Loja e o mapa continua sem conta; o login só é pedido ao guardar um disco.
- **A Loja mostra preço e botão Comprar, mesmo sem venda.** R$ 20 é provisório (passou para R$ 25 em 28/12). *Motivo:* a pessoa precisa entender que é uma loja. Ao tocar, o app avisa que as vendas ainda não abriram.
- **A página do artista é cadastrada pela equipe.**
- **Cada tela diz onde a pessoa está:** título na Loja e ícone azul na opção atual do menu (o texto "Você está aqui" foi retirado: a cor já basta).

## 22/12/2026 (cor e cápsula)

- **O app é preto,** com o logo oficial e o azul da TN1. *Motivo:* o usuário comparou cinza, preto e azul e preferiu o preto, que combina com o mapa. Substitui o fundo branco.
- **O mapa ocupa a tela toda,** com o disco num cartão embaixo.
- **A tela do disco não tem lista de músicas.** *Motivo:* o app não é player, e a tela parecia demais com o [untitled].
- **Meus discos é só a estante:** o CD escaneado aparece lá, e tocar na capa mostra os links do projeto (Spotify, YouTube e outros). Disco sem links não abre nada. *Motivo:* o foco é o CD, e os links levam para onde o projeto já está. O encarte digital de folhear foi testado e recusado.
- **Música para quem tem o CD: opcional, por artista, mais para a frente.** O artista escolhe entre Spotify, só no app para quem comprou, os dois ou nada. Só dá para fazer direito com o banco ligado, senão o áudio fica aberto a todos.
- **Em aberto:** prévia da música na Loja, além do link do Spotify.

## 22/12/2026 (telas novas)

- **O app não toca mais música.** Cada disco leva para o Spotify. *Motivo:* as pessoas já ouvem lá, e o artista ganha a audição. Substitui "o artista decide se a música do disco toca no app". Um trecho curto continua possível.
- **Telas refeitas do zero, inspiradas no [untitled]:** fundo branco, capas grandes e poucos botões. *Motivo:* o app precisa ser limpo, focado e objetivo, com os discos logo na entrada.
- **O menu é Loja, Meus discos e Mapa.** Escanear fica sempre no topo. O mapa é secundário e perde os filtros e os controles extras.
- **Saem os "Salvos" e todos os discos e eventos de exemplo.** Só aparece o que é real.

## 22/12/2026 (limpeza do app)

- **As avaliações saem do app:** notas, comentários e a aba da estrela. O Top 5 também sai. *Motivo:* o app é apoio ao disco, e nota vira ranking.
- **O app abre na Loja**, com o menu Loja, Escanear, Mapa e Perfil. A Loja é só vitrine até a venda ser combinada.
- **Só a equipe publica** música e eventos, na tela e nas regras do banco.
- **"Biblioteca" vira "Meus discos":** só entra o CD que a pessoa escaneou. Para o resto existe "Salvar".

## 22/12/2026 (mais tarde): primeiro para nós, e o digital como apoio do físico

- **2027 é para os artistas do coletivo.** A TN1 lança os projetos que já estão em produção, com investimento dos próprios artistas. *Motivo:* nós somos artistas, e a TN1 é primeiro para a gente; não é um serviço para os outros.
- **Abrir para artistas de fora fica para o fim de 2027 ou 2028**, quando tudo já estiver funcionando. Aí a TN1 oferece o que aprendeu: a produção do disco, um lugar para vender e o app em volta da obra. *Motivo:* muita gente quer lançar em mídia física, mas não quer arriscar um dinheiro alto sem saber se vende nem ter onde vender.
- **Tudo no app é apoio à venda e à mídia física.** Quem escaneia o disco vê as informações dele, descobre a cena pela curadoria e encontra outros CDs na lojinha. A obra não fica largada no mundo.
- **O mapa não é o principal.** É curadoria do coletivo, com artes da região, artistas, eventos e projetos físicos. *Motivo:* não exclui ninguém; inclui mais, porque o coletivo vai atrás das pessoas e conversa com elas.
- **Entrar no mapa é de graça, e também dá para receber por divulgação.** Quem paga aparece do mesmo jeito que os outros, sem diferença de tamanho ou posição.
- **A meta é o projeto se pagar.** A divisão da venda fica em aberto, porque o dinheiro gira dentro do coletivo. Ponto de partida: 5% para o app (infraestrutura e material), e não para uma pessoa.
- **A edição do mês, o prêmio, o voto e a audição saem do plano.** A ideia é boa, mas para daqui a anos. Substitui as decisões de 18 e 19/11 sobre isso.

### A conferir antes de cobrar por divulgação

O coletivo prefere não mostrar quem pagou. O Código de Defesa do Consumidor (art. 36) pede que a publicidade seja fácil de identificar como publicidade. Antes da primeira cobrança, decidir como avisar. Proposta: uma marca pequena de "apoio" no cartão, com o mesmo tamanho e posição dos outros.

## 22/12/2026: a TN1 é uma gravadora, e o app acompanha a mídia física

- **A TN1 é uma gravadora que lança projetos em mídia física.** O disco é o foco principal: a arte trazida para o real. Mais para a frente, abre as portas para outros artistas lançarem os projetos físicos deles pela TN1.
- **O app tem quatro partes:**
  1. **Scanner:** quem tem o CD escaneia o código e abre os extras do projeto: informações, vídeos e coisas sobre o artista.
  2. **Lojinha:** comprar o CD pelo app. *Motivo:* hoje, para comprar o CD de um artista underground, a pessoa manda mensagem no Instagram, espera 2 ou 3 dias e perde a vontade.
  3. **Mapa, o jornal do coletivo:** a curadoria do que acontece na cena local, com artistas, lançamentos, eventos e os projetos físicos.
  4. **Perfil:** os CDs que a pessoa já tem, com as informações, os vídeos e, se o artista quiser, a música.
- **O mapa não é aberto: só o coletivo publica nele.** *Motivo:* criar uma experiência ligada ao físico, em vez de um lugar onde qualquer um posta qualquer coisa. Substitui "o mapa é aberto a qualquer artista" (19/11) e "qualquer conta com perfil cadastra eventos" (07/11).
- **O artista decide se a música do disco toca no app ou não.** Substitui "ouvir é de graça" como regra geral (18/11).
- **A lojinha entra no foco do app.** Substitui "venda pela internet, mais tarde".

### Em aberto (22/12)

- ~~**Quem envia o CD comprado.**~~ Decidido em 28/12: a TN1. Seguem em aberto o frete e a retirada em mãos.
- **Quem não tem o CD ouve alguma coisa?** Por exemplo, um trecho antes de comprar.
- **"Um lançamento ativo por artista"** continua valendo com a curadoria?

## 20/11/2026: o app volta a ser o radar, com o CD dentro

- **O app de demonstração volta a ser o TN1 Radar** (mapa, avaliações, perfil e publicar lançamentos), com a área "Escanear CD". *Motivo:* ter algo para mostrar nas conversas e pesquisas com os artistas enquanto as ideias são analisadas.
- **Ao publicar um lançamento, o artista diz se vai ter CD:** "Tenho CD" (já estão prontos) ou "Quero CD" (ainda vai fazer), e quantos. O app gera um código para cada CD.
- **A edição do mês, o prêmio e as audições ficam fora do app por enquanto.** São coisas de fora do app, que precisam de um investimento que ainda não existe; a ideia vai ser discutida e entrar no projeto do FAC.
- **Em teste: o mapa inspirado no DF no Ponto e no metrô de Brasília**, com as cores do TN1. *Motivo:* o pessoal daqui já sabe usar o DF no Ponto; pegar algo da vida real e dar outro propósito.
  - O pino de música é a **parada do artista** e o de evento é a **estação**. ~~Pinos em forma de ponto de ônibus e de estação de metrô~~ testados e descartados no mesmo dia: os pinos continuam com a luz de antes (esfera e triângulo), no mapa e no cartão.
  - **O amarelo ipê fica só no Pix e nas avaliações.**
  - **Os textos do app não usam palavras de ônibus e metrô** (parada, estação, linha, rota, partida). A inspiração fica só no jeito de organizar as telas: o artista com os lançamentos do mais novo para o mais antigo, o evento com as próximas datas e o line-up, as faixas em ordem.
  - Na parada, os lançamentos do artista são as **linhas que passam ali**, do mais novo para o mais antigo. O número de catálogo é o número da linha.
  - Na página do lançamento, as faixas viram a **rota do disco**: cada faixa é uma parada, em ordem, e o tocador mostra a próxima parada.
  - Na estação (evento), as próximas datas são as **próximas partidas** e o line-up são as **linhas que param ali**; o nome de um artista do mapa leva até a parada dele.

## 19/11/2026 (mais tarde): o mapa começa no DF, e uma vaga vai para fora

Detalhes em `piloto-df.md`.

- **Nos 3 primeiros meses, o mapa fica só no DF e Entorno.** Se der certo, abre para o Brasil todo. *Motivo:* focar na cena daqui antes de crescer.
- **Depois que o mapa abrir, quem é de fora do DF e Entorno também concorre.** Das 3 vagas do mês, 2 são para o DF e Entorno e 1 é para fora. *Motivo:* o TN1 não pode ser só para a gente daqui, mas a edição continua com o pé na cena do DF.
- **Obra que só dá para ouvir com o CD pode concorrer, mas não entra no voto do público**, porque o público não consegue ouvir. Ela concorre no sorteio e na comissão. *Motivo:* o artista pode trancar a obra, sabendo que diminui as próprias chances.
- **As 3 vagas: voto do público, sorteio e comissão, nessa ordem.** O voto e o sorteio valem para obras do DF e de fora. Depois que o mapa abrir, sempre tem uma obra de fora: se ela não vier pelo voto nem pelo sorteio, a comissão escolhe uma de fora. Para manter 2 do DF e 1 de fora, se o voto já trouxer uma de fora, o sorteio é só entre as do DF. *Motivo:* cada porta protege contra a falha da outra: o voto aproxima o público, o sorteio dá chance a quem não tem seguidores nem contatos, e a comissão garante o equilíbrio.
- **Nada é escolhido na audição.** As 3 obras de cada edição são escolhidas uns dois meses antes, para o CD e a audição estarem prontos. Por isso o mapa abre uns 3 meses antes da primeira audição. *Motivo:* na audição, tudo já tem que estar certo.
- **Quando a comissão precisar escolher a obra de fora, vale o rodízio pelas regiões do Brasil**, com um convidado da região da vez. A avaliar: quantas obras de fora vão concorrer; com poucas, a comissão pode olhar todas juntas até ter volume.

### Em aberto (19/11, mais tarde)

- ~~**As duas vagas sem voto.**~~ Decidido: uma por sorteio e uma pela comissão.
- ~~**A vaga de fora sem voto.**~~ Substituída: a obra de fora pode vir pelo voto, pelo sorteio ou pela comissão.
- ~~**O rodízio pelas regiões do Brasil.**~~ Decidido: vale o rodízio (ver acima).
- **Como fazer o sorteio sem ninguém controlar.** Proposta: pela Loteria Federal de uma data marcada.
- **Quando o prêmio é pago.** Proposta: no anúncio da obra.
- **A viagem do artista de fora.** Proposta: se tiver dinheiro, o projeto paga a passagem; se não, o artista manda um vídeo, e os CDs dele são vendidos na audição e enviados para ele.
- **O voto vale só para quem está no DF e Entorno?**

## 19/11/2026: o mapa aberto e o prêmio para a obra ativa

Detalhes em `piloto-df.md`.

- **O mapa é aberto a qualquer artista.** Cada um publica uma obra por vez, de graça, com apoio pelo Pix e venda de CD. *Motivo:* sem isso o TN1 vira um clubinho fechado e não muda nada; quem não é escolhido continua tendo espaço.
- **As 3 obras do mês são escolhidas entre as obras do mapa.** A obra já está lançada quando é escolhida, e a audição vira o lançamento do CD e a festa da obra. *Motivo:* ninguém fica esperando para lançar, e a obra ganha vida longa.
- **Só concorre a obra que está ativa no mapa, sem prazo enquanto ela estiver ativa.** *Motivo:* não adianta fazer muitas obras para tentar ganhar; o incentivo é fazer uma obra boa e atemporal e pensar duas vezes antes de trocar.
- **Para concorrer, a obra tem que ser exclusiva do TN1**, fora do Spotify e de qualquer outra plataforma. *Motivo:* trazer os lançamentos para a plataforma.
- **3 obras por mês.**
- **O prêmio tem que dar um respiro ao artista**, não só pagar a obra: pagar as contas e o aluguel por um tempo, somando depois o CD e o Pix.
- **Uma das 3 vagas é por voto do público, no app.** As outras duas são escolhidas de outro jeito, com mais análise. *Motivo:* o voto aproxima o público, mas sozinho favorece quem já tem mais seguidores.
- **Quem está só no mapa faz CD por demanda.**
- **As audições vão ser tocadas no sound system do TN1**, montado com um projeto próprio no FAC, em espaços parceiros e espaços culturais públicos.

### Em aberto (19/11)

- **O prazo da exclusividade.** Proposta: enquanto concorre e por 1 ano depois do prêmio; trechos nas redes, com o link do app, podem.
- ~~**As outras duas vagas.**~~ Passou para o em aberto de 19/11 (mais tarde).
- **As regras do voto.** Proposta: só vota quem ouviu a obra inteira, uma conta por celular, até 3 votos por mês, sem parcial.
- **O valor do prêmio.** Proposta: meta de 3 salários mínimos por obra (R$ 4.863), piso de 2.
- ~~**O mapa abre já para o Brasil todo, ou começa no DF e Entorno.**~~ Decidido mais tarde no mesmo dia: começa no DF e Entorno por 3 meses.

## 18/11/2026 (mais tarde): pagar por obra, numa edição mensal com audição

Detalhes, números e orçamento do piloto em `piloto-df.md`.

- **Os dois problemas são resolvidos juntos:** o ritmo acelerado e a visibilidade (globalização, grandes gravadoras, quem paga mais aparece mais). A raiz é a mesma: uma vitrine infinita disputando atenção. A resposta é uma vitrine que acaba, que gira e que é igual para todos.
- **O artista recebe por obra, não por play.** Cada obra lançada na edição recebe o mesmo cachê, pago por um fundo (editais, leis de incentivo, patrocínio). Meta: pelo menos um salário mínimo por obra. *Motivo:* pagar por play concentra o dinheiro em quem já é grande e estimula fraude com robôs; o cachê igual é justo, previsível e é o tipo de coisa que os editais financiam. *Atualizada em 19/11: o prêmio tem que dar um respiro ao artista, não só pagar a obra.*
- **Um lançamento por mês, numa audição presencial.** Poucas obras (EP ou álbum) são lançadas juntas, tocadas inteiras na audição, e ficam o mês todo na capa do app. *Motivo:* o ritmo lento dá tempo para fazer a obra e para o público digerir, e quanto menos obras, mais cada uma recebe do mesmo fundo (manifesto, princípio 3). *Atualizada em 19/11: as obras são escolhidas entre as que já estão no mapa, e a audição vira o lançamento do CD.*
- **Ouvir é de graça; ter é de quem tem o CD.** Qualquer pessoa ouve as obras no app, sem anúncio e sem assinatura. Toda obra da edição tem CD, vendido na audição, e o dinheiro da venda fica com o artista. Só quem tem o CD coloca o disco na estante. *Motivo:* a arte precisa chegar ao máximo de pessoas; o CD dá peso à obra e é uma forma de apoiar o artista. Substitui "só entra no app quem comprou um CD" (decidido mais cedo no mesmo dia).
- ~~**Depois do mês, a obra vai para o mapa e o arquivo, para sempre.**~~ Substituída em 19/11: o mapa é aberto a todos, e a obra já está nele antes de ser escolhida.
- **A seleção tem critério, mas não é barreira:** requisitos simples para entrar e uma escolha justa entre quem cumpre. A proposta (comissão rotativa e sorteio) está em `piloto-df.md`. *Atualizada em 19/11: uma das 3 vagas é por voto do público.*
- **O TN1 vai ser uma organização sem fins lucrativos** (associação ou cooperativa) de divulgação e fomento da música. *Motivo:* a plataforma fica sendo dos artistas, ninguém pode vendê-la para quem mude as regras, e ela pode concorrer a editais.
- **O piloto é no DF e Entorno.** Depois, cada região entra com o próprio fundo, de preferência tocada pelos coletivos de lá.
- **Substitui a primeira proposta de modelo de negócio** (assinatura dividida entre os artistas que a pessoa escuta, em `modelo-de-negocio.md`).

### Em aberto (piloto)

- ~~**Quantas obras por mês.**~~ Decidido em 19/11: 3.
- ~~**O valor do cachê.**~~ Passou para o em aberto de 19/11.
- **O que mais o CD dá no app.** Proposta: baixar e ouvir sem internet, extras do artista (faixa comentada, instrumentais), cópia numerada.
- ~~**Lançar só com CD.**~~ Decidido em 19/11: pode, e a obra concorre só nas vagas sem voto.
- ~~**Se a obra da edição pode estar também em outras plataformas.**~~ Decidido em 19/11: para concorrer, a obra é exclusiva do TN1.
- **O desbloqueio de outras regiões investindo na própria cena:** continua? A proposta do piloto é não travar a escuta de nenhuma região.

## 18/11/2026: o foco passa a ser o ritmo, e a porta de entrada é o CD

- **O problema principal é o ritmo do consumo de arte**, e não mais a distribuição. A arte virou conteúdo rápido, e quem cria não tem tempo de fazer algo que demora. A distribuição continua importante, mas vem depois. *Motivo:* o app nasceu da ideia da mídia física, e é ela que responde a esse problema. *Atualizada no mesmo dia: o ritmo e a visibilidade passam a ser resolvidos juntos (ver acima).*
- ~~**Só entra no app quem comprou um CD.**~~ Substituída no mesmo dia: ouvir é de graça, e ter é de quem tem o CD.
- ~~**O primeiro app é só o de escanear o CD e ouvir o álbum.**~~ Substituída no mesmo dia: o app do piloto tem a edição do mês, aberta a todos, e a estante de quem tem o CD.
- **Um código por cópia, que vale uma vez.** Cada CD tem o seu código; quando alguém resgata, o código fica marcado como usado e o álbum vai só para a conta dessa pessoa. *Motivo:* com um código igual para todos, uma foto do encarte liberaria o álbum para qualquer um.
- **O jogo sai do TN1.** Não haverá competição entre regiões, temporadas, metas nem sistema de pontos ("sinal"). *Motivo:* recompensar quantidade e disputa não combina com o foco no ritmo (manifesto, princípio 3). Substitui "o app vai ser reformulado para funcionar como um jogo" (15/11).
- **Do mapa, fica uma regra para quando ele chegar:** para desbloquear uma região diferente da sua (por exemplo, alguém do DF abrir Goiás), a pessoa precisa investir um certo valor em projetos da própria cena. Continuam valendo as decisões de 15/11: só estados vizinhos, a pessoa escolhe qual, e R$ 20 por estado como ponto de partida para testar. *Voltou a ficar em aberto no mesmo dia (ver acima).*
- ~~**O mapa fica para depois.**~~ Substituída no mesmo dia: o mapa vira o arquivo da cena, onde as obras ficam depois do mês de lançamento.

## 15/11/2026: sustentação e o desbloqueio de estados vizinhos

- **O TN1 se sustenta com quatro fontes juntas:** patrocínio cultural e editais; parcerias com eventos; uma taxa pequena e às claras, só para cobrir o custo do pagamento; apoio voluntário ao TN1.
- **Só dá para desbloquear um estado que faz fronteira com uma região já aberta, e a pessoa escolhe qual.** O mapa vai se abrindo a partir de casa.
- ~~**O app vai ser reformulado para funcionar como um jogo.**~~ Substituída em 18/11/2026: o jogo sai do TN1.

## 15/11/2026: desbloquear o Brasil comprando da sua cena

- **Não há assinatura em dinheiro para o TN1.** A pessoa desbloqueia outras regiões do mapa **comprando projetos de artistas da própria região**: quanto mais ela investe na cena local, mais estados ela abre. Ponto de partida para testar: **a cada R$ 20 em projetos da sua região, um estado novo**. *Motivo:* a vontade de conhecer o Brasil vira dinheiro para a cena local (princípios 3 e 4). Substitui a "assinatura nacional" decidida mais cedo no mesmo dia.
- **A sua região é definida pelas duas coisas:** a cidade escolhida no perfil, confirmada pela localização do aparelho (como já acontece para publicar música).
- **Quem compra um projeto recebe as duas coisas:** acesso para sempre no app e download dos arquivos.
- **O artista escolhe o tipo de preço** entre três opções: preço fixo, preço mínimo (a pessoa pode pagar mais) ou "pague quanto quiser" (inclusive zero, em projeto livre).

### Em aberto (desbloqueio)

- ~~**Como o TN1 se sustenta.**~~ Decidido: as quatro fontes juntas (ver acima).
- **O que conta para desbloquear.** Proposta: só compras confirmadas pelo intermediário, de artistas da sua região e que não sejam você. O apoio por Pix direto não conta, porque o app não consegue confirmar.
- **Evitar trapaça.** Dois artistas podem comprar um do outro e devolver o dinheiro para desbloquear de graça. Proposta: um limite de quanto do mesmo artista conta por mês.
- **O desbloqueio é para sempre ou por um período?** Para sempre é mais simples e mais justo com quem já investiu.
- ~~**A ordem dos estados.**~~ Decidido: só estados vizinhos, a pessoa escolhe.

## 15/11/2026: venda, assinatura e rádio

- **Cada artista escolhe como o projeto é oferecido: livre ou trancado.** Livre: qualquer pessoa ouve, e quem quiser compra ou apoia. Trancado: só quem compra ouve o projeto completo. *Motivo:* o artista é dono da própria música (princípio 3).
- **O TN1 não fica com parte da venda.** *Motivo:* o dinheiro da música vai para quem faz.
- ~~**O TN1 vai se sustentar com uma assinatura nacional.**~~ Substituída pelo desbloqueio por compras na cena local (acima).
- **A venda terá um intermediário de pagamento** (Mercado Pago, Stripe ou similar). *Motivo:* só um intermediário confirma o pagamento e libera o projeto ou o download. O Pix direto para a chave do artista continua como forma de apoio.
- **A nota com estrelas sai do cartão do pino no mapa** e fica só na página do lançamento. *Motivo:* no mapa ela funcionava como um ranking disfarçado (princípio 1).
- **Rádio TN1 (a construir):** toca músicas aleatórias do mapa para a pessoa descobrir artistas. Cada artista tem a mesma chance de tocar. *Motivo:* descoberta sem algoritmo de popularidade (princípios 1 e 5).

## 10/11/2026: mapa e navegação

- **Um lançamento ativo por artista no mapa.** Ao publicar um novo, o anterior é arquivado (continua na página do artista). *Motivo:* todo artista ocupa o mesmo espaço; o mapa mostra o que cada um está apresentando agora.
- **Busca que leva ao pino, modo AGORA e filtros por data e entrada.** Os critérios são só objetivos (tempo, preço), nunca popularidade.
- **Painel que expande dentro do mapa**, em vez de abrir outra página. *Motivo:* a exploração não pode ser interrompida.

## 07/11/2026: eventos e página do artista

- **Eventos no mapa como triângulo invertido**; música é a esfera.
- **Qualquer conta com perfil cadastra eventos** (não só artistas), porque quem organiza costuma ser coletivo, produtora ou o lugar.
- **Eventos podem se repetir** (toda semana ou a cada 15 dias) e somem do mapa quando acabam.
- **Página pública do artista** com bio, cidade, links, apoio e todos os lançamentos.

## Fase inicial (outubro e novembro de 2026)

- **Lançamento pelo DF e Entorno imediato** (12 cidades de Goiás). O resto do Brasil aparece apagado, "em breve".
- **Só publica música quem está na região**, conferido pela localização do aparelho no momento de publicar. A localização não é guardada.
- **Sem seguidores, curtidas ou contagem de plays.**
- **Ouvir não exige conta**; publicar, avaliar e denunciar exigem.
- **Apoio pelo Pix direto para a chave do artista**, sem taxa.
- **Identidade visual:** preto, azul Athos (inspirado nos azulejos do Athos Bulcão), Helvetica; pinos com luz azul levemente pixelada.
