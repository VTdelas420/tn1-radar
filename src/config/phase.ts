/**
 * Test phase (since 29/12): both discs are in everyone's library and the songs go to the site
 * with it, open to anyone. Turn it off before the first CD is sold: from then on the songs come
 * from the database, only for who has the CD (src/lib/songs.ts), and sales can open
 * (src/config/sales.ts). Also read by vite.config.ts.
 */
export const OPEN_TEST: boolean = true;
