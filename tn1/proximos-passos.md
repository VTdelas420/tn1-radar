# Próximos passos

Em ordem de prioridade. Desde 18/11/2026 o foco é o CD: o primeiro app serve só para escanear o disco e ouvir o álbum (ver `decisoes.md`). O mapa vem depois.

## 1. O CD e o código do encarte

1. **Decidir o código.** Proposta: um código único por cópia, impresso como QR code e também em letras para digitar. Cada código vale uma vez. *Motivo:* se o código for o mesmo para todos os CDs, uma foto do encarte libera o álbum para qualquer pessoa.
2. **Gerar os códigos de cada tiragem** e entregar a lista para a gráfica imprimir no encarte.
3. **Combinar com a gráfica** onde o código vai (encarte, adesivo ou cartão dentro da caixa) e se ele fica escondido até a compra, por exemplo sob um lacre ou dentro do encarte.

## 2. O app de escanear (o primeiro app)

4. **Ligar o banco real.** Login com Google e e-mail no Firebase, regras publicadas, você como administrador. Já existe no app atual e pode ser reaproveitado.
5. **Guardar arquivos.** Decidir entre o plano pago do Firebase (com cota grátis) e o Cloudinary (grátis) para capas, áudios e encartes.
6. **Escanear o código.** A câmera lê o QR code; digitar o código fica como alternativa.
7. **Resgatar o álbum.** O código é conferido, marcado como usado e o álbum entra na conta da pessoa para sempre.
8. **A estante.** Os discos que a pessoa tem, com a capa de cada um. Sem contagem de plays e sem ranking.
9. **A página do álbum.** As faixas na ordem do artista, o encarte, as letras, os créditos e a história de como o disco foi feito.
10. **Ouvir e baixar.** O álbum toca na ordem; quem tem o CD também pode baixar os arquivos.
11. **Cadastro do álbum (administração).** Uma tela para você subir o álbum, os arquivos e o encarte e gerar os códigos da tiragem.

## 3. Venda dos CDs

12. **Onde o CD é vendido:** nos shows e batalhas, de mão em mão, pelo próprio artista.
13. **Quem paga a tiragem:** patrocínio cultural, editais (por exemplo, o Fundo de Apoio à Cultura do DF) e parcerias com eventos.
14. **Venda pela internet, mais tarde:** escolher um intermediário de pagamento (Mercado Pago, Stripe ou similar) e enviar o CD pelo correio. O TN1 não fica com parte da venda.

## Depois: o mapa e o jogo

Ficam para quando o CD e o app de escanear estiverem dando certo. Tudo o que já foi decidido sobre eles continua em `decisoes.md` e `jogo.md`.

- O mapa da cena do DF e Entorno, com artistas e eventos (já existe em demonstração).
- Links diretos e QR codes para artistas, lançamentos e eventos.
- Rádio TN1 e "Novos esta semana".
- Novas regiões e o desbloqueio de estados vizinhos comprando da cena local.
- O sistema de sinal e a competição entre vizinhos, revistos com a pergunta do manifesto: isso faz a pessoa ouvir com mais calma ou com mais pressa?
