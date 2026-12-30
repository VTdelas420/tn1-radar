/**
 * Names of the discs that come with the app. On their own, without the images, because the build
 * (vite.config.ts) also uses them to give each disc's link its picture on WhatsApp:
 * public/links/<slug>.jpg, 600 × 600.
 */
export const DISC_NAMES = {
  braxilia: { slug: 'braxilia', title: 'Braxília', artistName: 'Arbage' },
  piramide: { slug: 'piramide', title: 'Pirâmide', artistName: 'Malcher' },
} as const;
