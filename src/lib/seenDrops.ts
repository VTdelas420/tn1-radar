/** What this person already saw from the artists. Only on this phone: nobody else knows. */
const KEY = 'tn1-vistos';

export function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}

export function keepSeen(ids: string[]): void {
  try {
    // Old ones leave: they are long out of the screens
    localStorage.setItem(KEY, JSON.stringify(ids.slice(-500)));
  } catch {
    /* private window: the sign simply shows again next time */
  }
}
