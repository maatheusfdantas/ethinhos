import React from 'react';
import { Check, Droplet, Brain } from 'lucide-react';

/**
 * Anéis concêntricos no estilo do Fitness (base v6, aprovada em 19/12/2026).
 * Cada anel é um gradiente cônico recortado por máscara; o valor vai em --p (0 a 100).
 * Os anéis se desenham ao montar porque --p é animável (@property em base-v6.css).
 */
export const ANEIS = [
  { k: 'hab', nome: 'Hábitos', a: 'var(--v6-rg-hab-a)', b: 'var(--v6-rg-hab-b)', Icon: Check },
  { k: 'agua', nome: 'Água', a: 'var(--v6-rg-agua-a)', b: 'var(--v6-rg-agua-b)', Icon: Droplet },
  { k: 'foco', nome: 'Foco', a: 'var(--v6-rg-foco-a)', b: 'var(--v6-rg-foco-b)', Icon: Brain }
];

const limitar = (v) => Math.max(0, Math.min(100, Number(v) || 0));

export function Aneis({ valores = [0, 0, 0], tamanho = 204, espessura = 21, folga = 3, rotulo, className = '' }) {
  const [montado, setMontado] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMontado(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={`v6-rings ${className}`} style={{ width: tamanho, height: tamanho }} role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}>
      {ANEIS.map(({ k, a, b, Icon }, i) => (
        <div
          key={k}
          className="v6-rb"
          style={{ '--in': `${i * (espessura + folga)}px`, '--w': `${espessura}px`, '--a': a, '--b': b, '--p': montado ? limitar(valores[i]).toFixed(1) : 0 }}
        >
          <div className="tr" />
          <div className="pr" />
          <span className="c0">{espessura >= 14 && <Icon size={Math.round(espessura * 0.62)} strokeWidth={3} aria-hidden="true" />}</span>
          <span className="c1" />
        </div>
      ))}
    </div>
  );
}

/** Um anel só (usado na semana: a vitalidade de cada dia). */
export function AnelUnico({ valor = 0, tamanho = 34, espessura = 5, a = 'var(--v6-tint)', b = 'var(--v6-blue)', children }) {
  return (
    <div className="v6-rings" style={{ width: tamanho, height: tamanho }} aria-hidden="true">
      <div className="v6-rb" style={{ '--in': '0px', '--w': `${espessura}px`, '--a': a, '--b': b, '--p': limitar(valor).toFixed(1) }}>
        <div className="tr" />
        <div className="pr" />
        {valor > 0 && <span className="c0" />}
        {valor > 0 && <span className="c1" />}
      </div>
      {children}
    </div>
  );
}
