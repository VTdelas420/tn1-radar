import React from 'react';
import { PICKUP_POINTS } from '../config/sales';
import { deliveryLabel } from '../utils/orders';
import { salesReady, seller } from '../lib/sales';
import { formatPhone } from '../utils/orders';
import { TN1_SHARE_BRL, formatBrl } from '../utils/monetization';
import { LegalPage } from './LegalPage';

const who = salesReady
  ? [
      `${seller.legalName}, ${seller.document}.`,
      `${seller.address}. E-mail ${seller.email}, WhatsApp ${formatPhone(seller.whatsapp)}.`,
    ]
  : ['As vendas ainda não abriram. Quando abrirem, o nome, o documento, o endereço e o contato de quem vende aparecem aqui.'];

/** Terms of sale: who sells, how to pay, deliver, give up and get the money back. */
export const TermsView: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <LegalPage
    title="Termos de compra"
    updated="30/12/2026"
    onBack={onBack}
    sections={[
      ['Quem vende', ...who],
      [
        'O que você compra',
        'Um CD físico, na caixa de acrílico, com encarte e contracapa. Dentro vem um código que abre os extras do disco no app. O código vale uma vez e guarda o disco na conta de quem escanear.',
      ],
      [
        'Preço e pagamento',
        `O preço é o que aparece no pedido, e o pagamento é só por Pix, para a conta da TN1. De cada CD, ${formatBrl(TN1_SHARE_BRL)} ficam com a TN1 e o resto é do artista.`,
        'Uma pessoa da equipe confere cada Pix. O CD só é seu depois dessa conferência. Se as cópias acabarem antes, devolvemos o valor inteiro.',
      ],
      [
        'Entrega',
        `Entregamos no Distrito Federal e Entorno. A entrega é por ${deliveryLabel('uber')}, e a corrida é por conta de quem compra, com o valor combinado antes.${PICKUP_POINTS.length ? ' Também dá para buscar em um ponto de retirada, escolhido na compra, sem pagar corrida.' : ''}`,
        seller.deliveryDays > 0
          ? `Combinamos o dia e o lugar pelo WhatsApp. A entrega acontece em até ${seller.deliveryDays} dias depois do Pix confirmado. Se passar disso, você pode desistir e receber o dinheiro de volta.`
          : 'Combinamos o dia e o lugar pelo WhatsApp. O prazo aparece aqui quando as vendas abrirem.',
      ],
      ['Venda em mãos', 'O artista também pode vender o CD pessoalmente, com o Pix gerado no app. O valor cai na conta da TN1 e valem as mesmas regras. O código desse CD só abre os extras depois que a venda é feita no app.'],
      [
        'Desistência',
        'Você pode desistir em até 7 dias depois de receber o CD, sem explicar o motivo (Código de Defesa do Consumidor, artigo 49). Devolva o CD e nós devolvemos por Pix tudo o que você pagou, incluindo a entrega.',
      ],
      ['CD com defeito', 'Se o CD não tocar ou o código não funcionar, avise em até 90 dias. Trocamos por outro ou devolvemos o dinheiro.'],
      ['As músicas', 'Comprar o CD não dá direito de copiar, vender ou publicar as músicas. Elas continuam sendo do artista.'],
      [
        'O que o artista manda depois',
        'Quem tem o disco vê o recado do artista e pode resgatar a música que ele deixar na cidade. Isso é escolha de cada artista: pode mudar, sair do mapa ou não existir, e não faz parte do preço do CD.',
        'A música que você resgata fica com os seus discos mesmo depois de sair do mapa. Ela só sai se a equipe precisar tirar por algum problema ou se o artista apagar a conta dele.',
        'Ninguém precisa ir a lugar nenhum. Se for, prefira ir de dia e cuide da sua segurança. A equipe pode esconder o que for impróprio.',
      ],
    ]}
  />
);
