/**
 * Reduce-motion flag. The root layout copies the system setting into this
 * module. Tests set it directly. Default is motion allowed.
 */

let reduced = false;
const listeners = new Set<(value: boolean) => void>();

export function setReducedMotion(value: boolean): void {
  reduced = value;
  listeners.forEach((listener) => listener(value));
}

export function allowsMotion(): boolean {
  return !reduced;
}

export function subscribeReducedMotion(listener: (value: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
