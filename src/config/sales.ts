/**
 * What the shop needs to sell. Everything here is shown to buyers (the law asks an online shop
 * to say who is selling). Sales stay closed until every field is filled and the test phase is over.
 */
export interface Seller {
  /** The Pix key that receives every sale: the artist's part is passed on afterwards */
  pixKey: string;
  /** Name and city of that account, as the bank shows them */
  pixName: string;
  pixCity: string;
  /** Who sells, with CPF or CNPJ and address */
  legalName: string;
  document: string;
  address: string;
  email: string;
  /** With area code, only digits: 61999999999 */
  whatsapp: string;
  /** Days to hand over the CD, counted from the payment */
  deliveryDays: number;
}

export const SELLER: Seller = {
  pixKey: '',
  pixName: '',
  pixCity: '',
  legalName: '',
  document: '',
  address: '',
  email: '',
  whatsapp: '',
  deliveryDays: 0,
};

/** How a CD bought in the app reaches the person, the first one already chosen; only in DF + Entorno (tn1/decisoes.md, 30/12). */
export const DELIVERY = [
  { id: 'retirada', label: 'Retirada', about: 'Grátis. Você busca o CD no ponto, no dia combinado.' },
  { id: 'uber', label: 'Uber Moto', about: 'A corrida é por sua conta, combinada antes.' },
] as const;

/** Where a CD can be picked up, as "Name, city" (tn1/decisoes.md, 31/12). With none, the shop only offers the delivery. */
export const PICKUP_POINTS: string[] = [
  'Estação Praça do Relógio, Taguatinga, DF',
  'Terminal Ceilândia, Ceilândia, DF',
  'Rodoviária do Plano Piloto, Brasília, DF',
];

export type DeliveryId = (typeof DELIVERY)[number]['id'];

export const isSellerComplete = (seller: Seller): boolean => Object.values(seller).every(Boolean);
