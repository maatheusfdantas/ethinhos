import { useEffect, useState } from 'react';
import { diaMinimoAtivo, EVENTO_DIA_MINIMO } from '../domain/pausas';

/** Fase 5: o dia mínimo está ligado hoje? Atualiza quando ele é ligado ou desligado em qualquer tela. */
export function useDiaMinimo(uid, hoje) {
  const [ligado, setLigado] = useState(() => diaMinimoAtivo(uid, hoje));
  useEffect(() => {
    const ler = () => setLigado(diaMinimoAtivo(uid, hoje));
    ler();
    window.addEventListener(EVENTO_DIA_MINIMO, ler);
    window.addEventListener('storage', ler);
    return () => {
      window.removeEventListener(EVENTO_DIA_MINIMO, ler);
      window.removeEventListener('storage', ler);
    };
  }, [uid, hoje]);
  return ligado;
}
