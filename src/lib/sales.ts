import { OPEN_TEST } from '../config/phase';
import { SELLER, isSellerComplete, type Seller } from '../config/sales';
import { isDemoMode, isUsingEmulators } from './firebase';

/** In the demo and with the local database the shop works with a made-up seller, so it can be tried. */
export const isTestShop = isDemoMode || isUsingEmulators;

const TEST_SELLER: Seller = {
  pixKey: '00000000-0000-0000-0000-000000000000',
  pixName: 'TESTE NAO PAGUE',
  pixCity: 'BRASILIA',
  legalName: 'Vendedor de teste',
  document: '00.000.000/0000-00',
  address: 'Endereço de teste, Brasília, DF',
  email: 'teste@example.com',
  whatsapp: '61000000000',
  deliveryDays: 7,
};

export const seller = isTestShop ? TEST_SELLER : SELLER;

/** The shop can take orders: the seller's details are there and the music is no longer open to all. */
export const salesReady = isTestShop || (!OPEN_TEST && isSellerComplete(SELLER));

/**
 * The Pix is recognised and divided on its own as it arrives, with nobody checking it. Only the demo
 * works like this for now, with a pretend payment: the real shop needs the bank's service and a small
 * server (tn1/decisoes.md, 31/12). Until both are there, the team checks each Pix.
 */
export const autoPix = isDemoMode;

export const whatsappLink = (text: string): string => `https://wa.me/55${seller.whatsapp}?text=${encodeURIComponent(text)}`;
