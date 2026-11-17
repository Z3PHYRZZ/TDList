import {useEffect, useState} from 'react';

/**
 * Tracks prefers-reduced-motion. SSR-safe: returns false until mounted.
 * animate-ui has its own reducedMotion handling via AnimateUIProvider;
 * this hook gates custom motion components built on `motion`.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
