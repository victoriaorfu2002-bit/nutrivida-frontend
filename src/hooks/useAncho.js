import { useEffect, useState } from 'react';

export function useAncho(inicial = 0) {
  const [elemento, setElemento] = useState(null);
  const [ancho, setAncho] = useState(inicial);

  useEffect(() => {
    if (!elemento || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada.contentRect.width > 0) {
        setAncho(Math.round(entrada.contentRect.width));
      }
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [elemento]);

  return [setElemento, ancho];
}
