# Próximos passos

Em ordem de prioridade. Desde 18/11/2026 o foco é o CD: o primeiro app serve só para escanear o disco e ouvir o álbum (ver `decisoes.md`). O mapa vem depois.

## 1. O CD e o código do encarte

1. ~~**Decidir o código.**~~ Decidido: um código único por cópia, impresso como QR code e também em letras para digitar, que vale uma vez.
2. ~~**Gerar os códigos de cada tiragem.**~~ Pronto na administração: gera a tiragem, imprime com QR code e baixa a lista para a gráfica. Falta definir o endereço público do app (`VITE_PUBLIC_URL`) antes de imprimir de verdade, porque é ele que vai dentro do QR code.
3. **Combinar com a gráfica** onde o código vai (encarte, adesivo ou cartão dentro da caixa) e se ele fica escondido até a compra, por exemplo sob um lacre ou dentro do encarte.

## 2. O app de escanear (o primeiro app)

As telas já existem e funcionam guardando tudo no navegador (ver `estado-atual.md`). Falta levar para a nuvem:

4. **Ligar o banco real.** Login com Google e e-mail no Firebase, regras publicadas, você como administrador. Já existe no app atual e pode ser reaproveitado.
5. **Guardar arquivos.** Decidir entre o plano pago do Firebase (com cota grátis) e o Cloudinary (grátis) para capas, áudios e encartes.
6. **Resgate no servidor.** O código passa de livre para usado numa única operação no servidor, para ninguém conseguir usar o mesmo código duas vezes, nem em dois celulares ao mesmo tempo.
7. **A estante na conta da pessoa**, para o disco aparecer em qualquer celular em que ela entrar.
8. **A administração só para a equipe do TN1.**
9. ~~Escanear, resgatar, estante, página do disco, ouvir e baixar, cadastro do disco.~~ Prontos, guardando no navegador.

## 3. Venda dos CDs

10. **Onde o CD é vendido:** nos shows e batalhas, de mão em mão, pelo próprio artista.
11. **Quem paga a tiragem:** patrocínio cultural, editais (por exemplo, o Fundo de Apoio à Cultura do DF) e parcerias com eventos.
12. **Venda pela internet, mais tarde:** escolher um intermediário de pagamento (Mercado Pago, Stripe ou similar) e enviar o CD pelo correio. O TN1 não fica com parte da venda.

## Depois: o mapa

Fica para quando o CD e o app de escanear estiverem dando certo. O que já foi decidido sobre ele está em `decisoes.md`.

- O mapa da cena do DF e Entorno, com artistas e eventos (já existe em demonstração, em `/mapa`).
- Links diretos e QR codes para artistas, lançamentos e eventos.
- Rádio TN1 e "Novos esta semana".
- Novas regiões. Para abrir uma região diferente da sua, a pessoa investe um certo valor em projetos da própria cena (ponto de partida: R$ 20 por estado vizinho).
