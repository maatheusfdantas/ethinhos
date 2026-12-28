import React, { useEffect, useRef, useState } from 'react';

/**
 * Gráfico de barras em SVG (proposta 15): uma série, um eixo, linha de meta opcional e dica ao passar
 * o mouse ou focar pelo teclado. O desenho tem a largura real da tela, para a letra não encolher no cartão estreito.
 * `realce(item, i)` marca as barras principais: elas ficam fortes, com o valor escrito em cima (`unidade`). Item com `total` ganha uma barra apagada atrás. Itens: { rotulo, v (número ou null = sem registro), dica: [título, detalhe] }.
 */
export function Barras({ itens, cor, max, meta, metaTexto, titulo, testId, realce, unidade = '' }) {
  const [ativo, setAtivo] = useState(null);
  const caixa = useRef(null);
  const [W, setW] = useState(560);
  useEffect(() => {
    if (!caixa.current || typeof ResizeObserver === 'undefined') return undefined;
    const o = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w > 0) setW(w); });
    o.observe(caixa.current);
    return () => o.disconnect();
  }, []);
  const H = 210; const pl = 34; const pb = 28; const pt = 22;
  const n = itens.length || 1;
  // Sem máximo fixo, o topo é par (a marca do meio fica inteira: 0, 1, 2 em vez de 0, 1, 1).
  const topo = max || Math.max(2, Math.ceil(Math.max(0, ...itens.map((i) => i.total || i.v || 0)) / 2) * 2);
  const y = (v) => pt + (H - pt - pb) * (1 - Math.min(v, topo) / topo);
  const passo = (W - pl) / n;
  const bw = Math.min(46, Math.max(2, passo * 0.68));
  const marcas = topo % 2 ? [0, topo] : [0, topo / 2, topo];
  const cadaRotulo = Math.ceil(n / Math.max(3, Math.floor((W - pl) / 44)));
  const a = ativo != null ? itens[ativo] : null;
  return (
    <div ref={caixa} className={`an-chart ${realce ? 'com-realce' : ''}`} data-testid={testId} onMouseLeave={() => setAtivo(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={titulo}>
        <g className="grade">{marcas.map((t) => <line key={t} x1={pl} x2={W} y1={y(t)} y2={y(t)} />)}</g>
        <g className="eixo">
          {marcas.map((t) => <text key={t} x={pl - 6} y={y(t) + 4} textAnchor="end">{Math.round(t)}</text>)}
          {itens.map((it, i) => {
            const cx = pl + passo * i + passo / 2;
            const x = cx - bw / 2;
            const v = it.v || 0;
            const yy = y(v); const h = Math.max(0, H - pb - yy); const r = Math.min(9, bw / 2, h);
            const d = h > 0 ? `M${x},${H - pb}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + bw - r}Q${x + bw},${yy} ${x + bw},${yy + r}V${H - pb}Z` : '';
            return (
              <g key={i}>
                {it.total > 0 && <rect className="total" x={x} width={bw} y={y(it.total)} height={H - pb - y(it.total)} rx={Math.min(9, bw / 2)} fill={cor} />}
                {d && <path className={`barra ${ativo === i ? 'on' : ''} ${realce?.(it, i) ? 'forte' : ''}`} d={d} fill={cor} />}
                {d && realce?.(it, i) && <text className="valor" x={cx} y={yy - 7} textAnchor="middle">{it.v}{unidade}</text>}
                {it.v == null && <line className="sem" x1={x} x2={x + bw} y1={H - pb - 1} y2={H - pb - 1} />}
                {i % cadaRotulo === 0 && <text x={cx} y={H - 7} textAnchor="middle">{it.rotulo}</text>}
                <rect className="alvo" x={pl + passo * i} y={pt} width={passo} height={H - pt} tabIndex={0}
                  aria-label={`${it.dica?.[0] || ''}, ${it.dica?.[1] || ''}`}
                  onMouseEnter={() => setAtivo(i)} onFocus={() => setAtivo(i)} onBlur={() => setAtivo(null)} />
              </g>
            );
          })}
        </g>
        {meta != null && meta > 0 && (
          <g className="meta"><line x1={pl} x2={W} y1={y(meta)} y2={y(meta)} /><text x={W} y={y(meta) - 6} textAnchor="end">{metaTexto}</text></g>
        )}
      </svg>
      {a && (
        <div className="an-tip" style={{ left: `${((pl + passo * ativo + passo / 2) / W) * 100}%` }} role="status">
          <b>{a.dica?.[0]}</b>{a.dica?.[1]}
        </div>
      )}
    </div>
  );
}
