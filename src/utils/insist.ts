/** Asks again when a read fails: a hiccup of the connection is not an answer. `otherwise` only after the last try. */
export async function insist<T>(read: () => Promise<T>, otherwise: T, waits = [500, 1500, 3000]): Promise<T> {
  for (const wait of waits) {
    try {
      return await read();
    } catch (err) {
      console.warn('A leitura falhou, tentando de novo:', err);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  return read().catch(() => otherwise);
}
