import React from 'react';
import { SELLER } from '../config/sales';
import { LegalPage } from './LegalPage';

const responsible = SELLER.legalName
  ? `${SELLER.legalName}, ${SELLER.document}, é responsável pelos seus dados neste app.`
  : 'A TN1, gravadora do Distrito Federal, é responsável pelos seus dados neste app.';
const contact = SELLER.email
  ? `Para qualquer pedido sobre os seus dados, escreva para ${SELLER.email}.`
  : 'Para qualquer pedido sobre os seus dados, fale com a TN1 no Instagram @tn1tn1tn1.';

/** What the app keeps about a person, why, and how to erase it. Change it together with firestore.rules. */
export const PrivacyView: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <LegalPage
    title="Privacidade"
    updated="30/12/2026"
    onBack={onBack}
    sections={[
      ['Quem cuida dos seus dados', responsible, contact],
      ['Sem conta', 'Dá para ver a Loja e o mapa sem entrar e sem dizer quem você é.'],
      [
        'Quando você entra',
        'O login é feito pelo Google, que nos passa seu nome, seu e-mail e o endereço da sua foto. Usamos isso só para reconhecer a sua conta.',
        'Guardamos também os CDs que você escaneou, para eles aparecerem em qualquer celular. Só você e a equipe da TN1 veem essa lista.',
      ],
      [
        'Quando você compra',
        'Pedimos nome, WhatsApp e o lugar da entrega. Servem para conferir o Pix, combinar a entrega e resolver problemas com a compra. Só você e a equipe da TN1 veem o pedido.',
        'O Pix é feito no aplicativo do seu banco. Não recebemos senha nem dados da sua conta por aqui, mas o nome de quem pagou aparece no nosso extrato.',
      ],
      ['Quando você compra em mãos', 'Na compra direto com o artista não pedimos nenhum dado seu. Fica só o registro da venda, com o disco, a cópia, a data e o valor.'],
      ['Se você é artista da TN1', 'Guardamos o e-mail do Google que a equipe liberou para vender em mãos e as vendas que você fez. Só a equipe e você veem.'],
      ['Quando você denuncia', 'Guardamos o que você escreveu e o código da sua conta, para a equipe avaliar.'],
      [
        'Câmera',
        'O scanner usa a câmera só para ler o código do CD, dentro do seu celular. Nenhuma imagem é enviada ou guardada.',
      ],
      [
        'Com quem os dados ficam',
        'O login e o banco de dados são do Firebase, um serviço do Google, e podem ficar em computadores fora do Brasil. O desenho do mapa vem do OpenFreeMap, que recebe o endereço de internet do seu aparelho, como qualquer site que você abre.',
        'Não vendemos dados, não mostramos anúncios e não medimos o que você faz no app.',
      ],
      ['No seu celular', 'O app guarda no navegador o necessário para manter você conectado e para não baixar de novo as músicas dos seus CDs.'],
      [
        'Por quanto tempo',
        'Os dados ficam enquanto você tiver a conta. Para apagar, abra Meus discos e toque em Apagar minha conta.',
        'Ao apagar, seu login, sua lista de discos, seu nome, seu WhatsApp e o lugar da entrega somem. Da compra ficam só o disco, a data, o valor e um código, porque precisamos prestar contas das vendas. Com um pedido pago e ainda não entregue, a conta só pode ser apagada depois da entrega.',
      ],
      [
        'Seus direitos',
        'Pela Lei Geral de Proteção de Dados, você pode pedir para ver, corrigir ou apagar seus dados e saber como são usados. Se não resolvermos, você pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).',
      ],
    ]}
  />
);
