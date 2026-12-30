# Para o Claude Code: o artista no mapa

Escrito em 30/12/2026 por outra conversa do usuário com o Claude, sobre o que ele decidiu hoje para o mapa. Vale sobre o que estava escrito antes. Decisões e motivos: `decisoes.md`, "30/12/2026 (o disco é a chave, o mapa é onde ela abre)". Apagar este arquivo quando tudo estiver feito.

- **Desenho das telas:** https://claude.ai/artifact/RmeZkYAJBUSv53zKkpjjHQ (privado, da conta do usuário). Lugares, números e textos nele são exemplos.
- **Código de referência:** branch `referencia/mapa-do-artista`, feita sobre a versão de 22/12. **Não juntar:** ela não conhece a compra, a venda em mãos nem os endereços das telas. Aproveitar o que servir. A mudança de `RegionalMapSearch.tsx` ainda encaixa na versão atual. Os testes dela passaram, mas o `lint` completo e o visual no mapa de verdade não foram conferidos.

## Antes de começar

Rodar `git status`, guardar num commit o que ainda não foi enviado e só então `git pull --rebase`.

## O que muda

Hoje só a equipe publica no mapa. Agora:

1. **O mapa é um só, sem abas, e cresce com os discos.** Todos veem os CDs da TN1, os eventos e o que a equipe coloca. Quem tem um disco de um artista vê também tudo o que ele deixou. Quem tem mais discos vê mais pontos.
2. **O artista deixa coisas pela conta dele, sem passar pela equipe.** Quem lançou um disco pela TN1 é liberado. É opcional.
3. **Quem não tem o disco não vê nem um sinal** de que o artista deixou algo naquele lugar.

A curadoria do que todos veem e a página do artista continuam só com a equipe.

## Passo 1: o artista deixa e o fã vê

- **Liberar:** já existe. `sellers/{email}` liga o e-mail do Google ao nome do artista, e `sellsFor(artistName)` confere isso nas regras. Usar a mesma ligação, sem criar outra lista. Em Vendas, o texto "Quem vende em mãos" passa a dizer que libera também o mapa.
- **O que ele deixa, no começo:** recado, link de vídeo e foto. Tudo com título, lugar no mapa (DF e Entorno) e texto opcional.
- **O ponto mostra a foto de perfil do artista,** em círculo, e nunca a capa do disco: o que ele deixa não precisa ter ligação com o CD. A foto vem de `src/data/artists.ts`; sem foto, a inicial do nome.
- **Na tela dele:** "Deixar algo no mapa" no menu, ao lado de "Vender em mãos", com a lista do que já deixou e a opção de tirar.
- **Aviso no formulário:** usar sempre lugar público, nunca a casa de alguém. O texto lembra que só quem tem o disco vê.
- **Fotos:** diminuir no celular antes de enviar e guardar no próprio banco, como já é feito com as músicas (`songsCloud.ts`). Não usar o Storage, que é pago.

### A trava tem que estar em `firestore.rules`

Esconder só na tela não vale. As regras não conseguem procurar "algum disco deste artista" dentro de `users/{uid}/discs`. Proposta: ao resgatar o CD, gravar junto uma marca do artista na conta (por exemplo `users/{uid}/discArtists/{artista}`), aceita só com o código válido na mesma gravação, como já acontece com o disco. Contas que já têm discos precisam ganhar a marca.

- **Ler:** quem tem a marca daquele artista, o próprio artista e a equipe.
- **Criar, mudar e apagar:** só a conta liberada daquele artista. A equipe pode esconder em caso de problema.
- **Apagar a conta:** apagar as marcas também. Atualizar `PrivacyView.tsx` e `TermsView.tsx` com o que passa a ser guardado.

**Testes em `npm run test:rules`:** sem disco não lê; com disco lê; disco de outro artista não serve; um artista não posta no lugar de outro; conta não liberada não posta; ninguém cria a marca sem código válido.

### A frase no disco

> Com este disco, você vê no mapa o que o Malcher deixa pela cidade.

O usuário chamou de perfeita. Aparece na página do disco e na Loja, **só quando aquele artista já deixou algo** (senão seria uma promessa vazia). Precisa de um dado público que diga só "tem algo", sem dizer o quê nem onde. Conferir "o" ou "a" com cada artista.

## Passo 2: a faixa que abre no lugar

- O artista escolhe uma música e um lugar. Quem tem o disco vai até lá e ela abre; depois fica guardada em Meus discos.
- A tela mostra quantos metros faltam. A localização é usada só na hora e não fica guardada.
- O áudio vai para o banco em pedaços, como as outras músicas, com a mesma trava do passo 1.
- Limite conhecido: no navegador, a localização pode ser falsificada. A trava forte é ter o disco; a do lugar é pela experiência.

## Passo 3: pontos de retirada no mapa

Mostrar para todos os pontos de `PICKUP_POINTS` (`src/config/sales.ts`), que hoje são só texto: passam a ter também a posição no mapa. A compra deixa escolher o ponto pelo mapa. Os lugares ainda não foram escolhidos: não inventar.

## Passo 4: onde estão os fãs

O artista vê em que regiões vendeu mais, só em números somados e só dos discos dele, para decidir onde fazer show. Hoje a venda em mãos não guarda nada de quem compra, e deve continuar assim: conferir com o usuário de onde vem a região.

## Perguntar ao usuário

- Na fase de teste (`OPEN_TEST`), todos têm os discos abertos. O que o artista deixa aparece para todos também, ou só para quem tem o CD de verdade? Sugestão: só para quem tem o CD de verdade.
- O fã pode responder ao artista ou só recebe? Sugestão: só recebe no começo.
- Quem não consegue ir ao lugar recebe a faixa depois?
- O app passa a abrir no mapa, em vez da Loja? O usuário disse que o mapa é o principal do app, mas não respondeu a essa pergunta.
- Quais são os e-mails do Google de Arbage, Malcher e Savita.

## Não fazer sem pedido

Publicar o site (`npm run deploy`), mexer no banco real, juntar na `main` ou inventar dados dos artistas e dos discos.
