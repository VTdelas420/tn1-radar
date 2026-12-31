# Estado atual do app (30/12/2026)

Código no GitHub: `VTdelas420/tn1-radar`, branch `feat/regiao-df-entorno`.
Demonstração: https://tn1-app.web.app (versão antiga até a próxima publicação).

## As telas

Fundo preto, logo da TN1, capas grandes e poucos botões, no espírito do [untitled]. O app abre no **mapa**. O rodapé flutuante tem **Mapa e Discos**. No topo ficam sempre o botão de **escanear** e o **perfil** (a conta, os pedidos e, para artistas e equipe, as ferramentas).

- **Discos:** um CD na frente, em 3D, sobre a água (no plástico, se não é da pessoa), a ponta dos vizinhos e, embaixo, o nome, o artista e as faixas, sempre à vista. Primeiro vêm os da pessoa, depois os outros, em ordem sorteada, sem fim. Puxar passa; tocar vira a caixinha. No que não é da pessoa, Comprar já traz o preço, as faixas abertas tocam e as outras têm cadeado; quais ficam abertas o artista escolhe na área dele. A compra pede nome, WhatsApp e lugar; a conta, só na hora do Pix. Está fechada até os dados de quem vende estarem completos.
- **Escanear CD:** câmera, foto ou código digitado. Avisa quando o código não existe, já foi usado, ou quando a pessoa já tem o disco (o código não é gasto). O código certo leva ao disco no plástico: puxar a fita azul abre, e depois vêm "é seu", a cópia, Ouvir e o trailer.
- **O disco que é da pessoa:** embaixo do CD ficam o player, as faixas, o vídeo do artista, o número da cópia e os links. Com o banco ligado, os discos ficam na conta e aparecem em qualquer celular; no modo demonstração, só neste navegador.
- **Página do artista:** foto, nome, de onde é, bio, links e discos. O artista preenche na Área do artista; a equipe corrige pelo lápis na página.
- **Mapa:** em 3D, ocupa a tela toda. Tem busca, aproximar, afastar, setas para passar pelas cidades e o seletor Artistas ou Eventos. Caixinha do CD = artista, pirâmide invertida = evento, rosto num círculo = música que o artista deixou. Tocar no pino leva a câmera até os prédios e abre um cartão; tocar no cartão abre a página. Limitado ao DF e Entorno.

- **Área do artista**, no perfil (só artistas liberados): perfil, recado, música no mapa e venda em mãos.
- **Vender em mãos** (na Área do artista): escanear o CD, mostrar o Pix e entregar. O código da cópia só abre depois disso.
- **Pedido:** Pix, andamento e contato. **Privacidade** e **Termos de compra** ficam no fim do perfil, com Apagar minha conta.

## Ferramentas da equipe

Sem banco, abrir o app uma vez com `?equipe=1` no fim do endereço (`?equipe=0` esconde).

- **Vendas**, no perfil: conferir o Pix, marcar a entrega, repassar ao artista e pôr o estoque.
- **Acesso de artista**, no Perfil da equipe, em "Novo perfil": liberar o e-mail do Google de cada artista, que passa a ter a Área do artista. **Cópias com o artista**, nos códigos do disco: marcar as que foram entregues a ele.
- **Novo evento**, no perfil: nome, data, hora, lugar e link, sem dizer quem publicou. Editar e Apagar ficam no cartão do evento.
- **Códigos dos CDs**, no perfil: gerar uma tiragem, imprimir com QR code, baixar a lista para a gráfica, testar o resgate e liberar um código de novo.
- **Denúncias**, no perfil, só com o banco ligado.

## Como testar

1. Rodar `npx vite --port=3001 --mode demo` e abrir http://localhost:3001/?equipe=1.
2. No perfil, abrir os códigos do Braxília, gerar 2 e clicar em "Testar resgate".
3. O disco aparece em Discos, com o número da cópia.

A câmera só abre em https ou no localhost; fora disso, ler de uma foto e digitar funcionam.

## Segurança e testes

- As regras do banco conferem equipe, região, datas, links, códigos, preço e andamento dos pedidos, e quem pode ouvir cada disco.
- Testes automáticos: `npm test`. Regras contra o banco local: `npm run test:rules`.

## Ainda não está ligado

- A conta da equipe no banco real (o login com Google já está no site). Até lá, estoque, pedidos, códigos e resgates ficam só no navegador onde foram feitos.
