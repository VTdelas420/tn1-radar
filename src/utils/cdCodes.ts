/**
 * One-time codes printed in each CD booklet.
 *
 * 12 characters from an alphabet without look-alikes (no 0/O, 1/I/L), shown as
 * XXXX-XXXX-XXXX. 31^12 ≈ 8 × 10^17 possibilities, so guessing one is hopeless.
 */

export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LENGTH = 12;

/** Uniform random code (rejection sampling avoids bias towards the first letters). */
export function generateCode(random: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const limit = 256 - (256 % CODE_ALPHABET.length);
  let out = '';
  while (out.length < CODE_LENGTH) {
    for (const byte of random(new Uint8Array(CODE_LENGTH * 2))) {
      if (byte >= limit) continue;
      out += CODE_ALPHABET[byte % CODE_ALPHABET.length];
      if (out.length === CODE_LENGTH) break;
    }
  }
  return out;
}

/** Generates `count` codes that are not in `taken` and not repeated. */
export function generateUniqueCodes(count: number, taken: Set<string> = new Set()): string[] {
  const codes: string[] = [];
  const seen = new Set(taken);
  while (codes.length < count) {
    const code = generateCode();
    if (seen.has(code)) continue;
    seen.add(code);
    codes.push(code);
  }
  return codes;
}

/** "ABCDEFGHJKMN" → "ABCD-EFGH-JKMN" */
export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

/**
 * Turns whatever was typed or scanned into a code, or null if it can't be one.
 * Accepts the bare code (any case, with or without dashes and spaces) or the
 * link printed in the QR code (…/resgatar?codigo=XXXX-XXXX-XXXX).
 */
export function parseCode(input: string): string | null {
  let raw = input.trim();
  const fromLink = raw.match(/[?&]codigo=([^&#\s]+)/i);
  if (fromLink) raw = decodeURIComponent(fromLink[1]);
  const code = raw.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== CODE_LENGTH) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  return code;
}

/** The link printed in the QR code. Opening it with the phone camera goes straight to redeeming. */
export function redeemLink(code: string, baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/resgatar?codigo=${formatCode(code)}`;
}

/** With the artist and not sold in the app yet: the code does not open the disc. */
export const isLocked = (c: { withArtist?: boolean; saleId?: string }): boolean => Boolean(c.withArtist && !c.saleId);

/** Which copy of the CD the person has, as printed on it */
export const copyText = ({ copy, of }: { copy: number; of: number }) => `Cópia ${copy} de ${of}`;
