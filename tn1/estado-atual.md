# Estado atual do app (22/12/2026)

Código no GitHub: `VTdelas420/tn1-radar`, branch `feat/regiao-df-entorno`.
Demonstração: https://tn1-app.web.app (versão antiga até a próxima publicação).

## As telas

Fundo preto, logo da TN1, capas grandes e poucos botões, no espírito do [untitled]. O menu (três riscos) tem **Loja e Mapa**. No topo ficam sempre o botão de **escanear** e o **perfil** (Meus discos e a conta).

- **Loja:** as capas dos discos com CD. É vitrine: ainda não vende.
- **Página do disco:** capa que vira, "Ouvir no Spotify" (só quando há link), "Já tenho este CD" e um texto curto. O que está vazio não aparece.
- **Escanear CD:** câmera, foto ou código digitado. Avisa quando o código não existe, já foi usado, ou quando a pessoa já tem o disco (o código não é gasto).
- **Meus discos:** a estante dos CDs da pessoa. Com o banco ligado, ficam na conta dela e aparecem em qualquer celular; no modo demonstração, só neste navegador. Tocar na capa mostra os links do projeto; sem links, não abre nada.
- **Página do artista:** nome, bio, links, Pix (se houver chave), discos e próximos eventos.
- **Mapa:** ocupa a tela toda. Tem busca, aproximar, afastar e os pinos. Esfera = disco, triângulo invertido = evento. Tocar no pino abre um cartão; tocar no cartão abre a página. Limitado ao DF e Entorno.

O app **não toca música**.

## Ferramentas da equipe

Sem banco, abrir o app uma vez com `?equipe=1` no fim do endereço (`?equipe=0` esconde).

- **Novo disco** e **Novo evento**, no menu. O formulário não inventa nenhum texto.
- **Códigos dos CDs**, no fim de Meus discos: gerar uma tiragem, imprimir com QR code, baixar a lista para a gráfica, testar o resgate e liberar um código de novo.
- **Denúncias**, no menu, só com o banco ligado.

## Como testar

1. Rodar `npx vite --port=3001 --mode demo` e abrir http://localhost:3001/?equipe=1.
2. Em Meus discos, abrir os códigos do Braxília, gerar 2 e clicar em "Testar resgate".
3. O disco aparece em Meus discos, com o número da cópia.

A câmera só abre em https ou no localhost; fora disso, ler de uma foto e digitar funcionam.

## Segurança e testes

- As regras do banco conferem equipe, região, datas, links e um lançamento ativo por artista.
- Testes automáticos: `npm test`. Regras contra o banco local: `npm run test:rules`.

## Ainda não está ligado

- Ligar no site o banco real (o login já está programado e testado; falta ativar no painel do Firebase, publicar as regras e criar a conta da equipe) e o armazenamento de imagens. Até lá, discos publicados, códigos e resgates ficam só no navegador onde foram feitos.
