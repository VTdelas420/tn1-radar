/**
 * The best one, if it comes within `patience` (in ms); past it, or if it fails, the other. `light` is only asked for
 * when it is needed, and the best one goes on coming.
 */
export function bestInTime<T>(best: Promise<T>, light: () => Promise<T>, patience: number): Promise<T> {
  return new Promise((done, fail) => {
    const wait = setTimeout(() => light().then(done, () => best.then(done, fail)), patience);
    best.then(
      (it) => {
        clearTimeout(wait);
        done(it);
      },
      () => {
        clearTimeout(wait);
        light().then(done, fail);
      }
    );
  });
}
