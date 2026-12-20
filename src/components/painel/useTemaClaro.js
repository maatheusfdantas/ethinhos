import { useEffect, useState } from 'react';

// Acompanha o tema atual (atributo data-theme no <html>): claro quando não é "dark"
const lerClaro = () => typeof document !== 'undefined' && document.documentElement.dataset.theme !== 'dark';

export function useTemaClaro() {
  const [claro, setClaro] = useState(lerClaro);
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return undefined;
    const obs = new MutationObserver(() => setClaro(lerClaro()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);
  return claro;
}
