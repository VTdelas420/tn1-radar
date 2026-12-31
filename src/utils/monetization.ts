/** What TN1 keeps of each CD sold; the rest is the artist's (tn1/decisoes.md, 28/12). */
export const TN1_SHARE_BRL = 5;

/** How the price of one CD is divided. */
export function splitSale(priceBrl: number): { artistBrl: number; tn1Brl: number } {
  const tn1Brl = Math.min(TN1_SHARE_BRL, priceBrl);
  return { tn1Brl, artistBrl: Math.round((priceBrl - tn1Brl) * 100) / 100 };
}

export function formatBrl(amount: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount);
}

/** "R$ 25": without the cents when there are none, where the price has to be read at a glance */
export function shortBrl(amount: number): string {
  return Number.isInteger(amount) ? formatBrl(amount).replace(/,00$/, '') : formatBrl(amount);
}
