import { useEffect, useState } from 'react';
import { allowsMotion, subscribeReducedMotion } from './motion';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(!allowsMotion());
  useEffect(() => subscribeReducedMotion(setReduced), []);
  return reduced;
}
