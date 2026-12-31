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
    updated="31/12/2026"
    onBack={onBack}
    sections={[
      ['Quem cuida dos seus dados', responsible, contact],
      ['Sem conta', 'Dá para ver os discos e o mapa sem entrar e sem dizer quem você é.'],
      [
        'Quando você entra',
        'O login é feito pelo Google, que nos passa seu nome, seu e-mail e o endereço da sua foto. Usamos isso só para reconhecer a sua conta.',
        'Guardamos também os CDs que você escaneou, para eles aparecerem em qualquer celular. Só você e a equipe da TN1 veem essa lista.',
      ],
      [
        'O que os artistas mandam',
        'Quem tem um disco vê o recado e a música que aquele artista deixou na cidade. Por isso guardamos, junto dos seus CDs, de quais artistas eles são. O artista não vê quem você é.',
        'A música deixada na cidade só abre no lugar. Para mostrar quanto falta, o app pede sua localização, usa só na hora, dentro do seu celular, e não guarda nem envia. Fica guardado só que você resgatou aquela música. O que você já viu fica marcado apenas no seu aparelho.',
        'O botão Como chegar abre o Google Maps, e o link de um recado abre outro site. Lá valem as regras deles.',
      ],
      [
        'Quando você compra',
        'Pedimos nome, WhatsApp, cidade e o lugar da entrega. Servem para conferir o Pix, combinar a entrega e resolver problemas com a compra. Só você e a equipe da TN1 veem o pedido. O artista vê apenas quantos CDs dele foram para cada cidade, sem saber quem comprou.',
        'O Pix é feito no aplicativo do seu banco. Não recebemos senha nem dados da sua conta por aqui, mas o nome de quem pagou aparece no nosso extrato.',
      ],
      ['Quando você compra em mãos', 'Na compra direto com o artista não pedimos nenhum dado seu. Fica só o registro da venda, com o disco, a cópia, a data e o valor.'],
      ['Se você é artista da TN1', 'O que você põe no perfil é público: foto, nome, de onde você é, bio e links. As faixas que você deixa abertas também. Você muda ou apaga quando quiser, e a equipe também pode corrigir.', 'Guardamos o e-mail do Google que a equipe liberou e as vendas em mãos que você fez. Só a equipe e você veem.', 'Guardamos também o que você manda: recados e as músicas com a capa e o lugar. Quem tem um disco seu vê, e a equipe também. Você tira quando quiser, mas a música que alguém já resgatou continua com essa pessoa.'],
      ['Quando você denuncia', 'Guardamos o que você escreveu e o código da sua conta, para a equipe avaliar.'],
      [
        'Câmera',
        'O scanner usa a câmera só para ler o código do CD, dentro do seu celular. Nenhuma imagem é enviada ou guardada.',
      ],
      [
        'Com quem os dados ficam',
        'O login e o banco de dados são do Firebase, um serviço do Google, e podem ficar em computadores fora do Brasil. O desenho do mapa vem do OpenFreeMap e, em alguns aparelhos, do OpenStreetMap, que recebem o endereço de internet do seu aparelho, como qualquer site que você abre.',
        'Não vendemos dados, não mostramos anúncios e não medimos o que você faz no app.',
      ],
      ['No seu celular', 'O app guarda no navegador o necessário para manter você conectado e para não baixar de novo as músicas dos seus CDs.', 'Seus CDs se gastam no app conforme você ouve, como um CD de verdade. Para isso, seu celular guarda quanto tempo você ouviu cada disco. Isso fica só nele: nem a TN1 nem o artista recebem.'],
      [
        'Por quanto tempo',
        'Os dados ficam enquanto você tiver a conta. Para apagar, abra o perfil e toque em Apagar minha conta.',
        'Ao apagar, seu login, sua lista de discos, as músicas que você resgatou, seu nome, seu WhatsApp e o lugar da entrega somem. Da compra ficam só o disco, a cidade, a data, o valor e um código, porque precisamos prestar contas das vendas. Uma denúncia que você tenha feito também fica, sem seu nome, até a equipe resolver. Com um pedido pago e ainda não entregue, a conta só pode ser apagada depois da entrega.',
        'Se você é artista, seu perfil e tudo o que mandou somem junto com a conta, até as músicas que já resgataram.',
      ],
      [
        'Seus direitos',
        'Pela Lei Geral de Proteção de Dados, você pode pedir para ver, corrigir ou apagar seus dados e saber como são usados. Se não resolvermos, você pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).',
      ],
    ]}
  />
);
