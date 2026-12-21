import { useEffect, useRef } from 'react';

/**
 * Fecha um diálogo com a tecla Esc (auditoria de 21/12/2026).
 * `fechar` recebe o evento; passe `ativo = false` quando o diálogo não estiver aberto.
 * Respeita quem já tratou a tecla antes (por exemplo, um seletor aberto dentro do diálogo).
 */
export function useFecharComEsc(ativo, fechar) {
  const ref = useRef(fechar);
  ref.current = fechar;
  useEffect(() => {
    if (!ativo) return undefined;
    const aoTeclar = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      // Esc dentro de uma lista ou menu aberto fecha só a lista.
      if (e.target?.closest?.('[role="listbox"], [role="menu"], [aria-expanded="true"]')) return;
      ref.current?.(e);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [ativo]);
}
