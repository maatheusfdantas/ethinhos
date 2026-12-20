import { useEffect } from 'react';

// Ícone em alto relevo (aprovado pelo usuário em 19/12/2026, protótipo prototipos/icones-relevo).
// O símbolo sai do fundo com luz em cima à esquerda e sombra macia. O relevo é um filtro SVG
// único na página, então funciona com qualquer cor de fundo e de símbolo.

export const FILTRO_RELEVO_ID = 'ethos-relevo';

const FILTRO = `
<filter id="${FILTRO_RELEVO_ID}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation=".85" result="alt"/>
  <feDiffuseLighting in="alt" surfaceScale="1.6" diffuseConstant="1" lighting-color="#fff" result="dif0">
    <feDistantLight azimuth="225" elevation="30"/>
  </feDiffuseLighting>
  <feComponentTransfer in="dif0" result="dif">
    <feFuncR type="linear" slope=".5" intercept=".25"/><feFuncG type="linear" slope=".5" intercept=".25"/><feFuncB type="linear" slope=".5" intercept=".25"/>
  </feComponentTransfer>
  <feComposite in="dif" in2="SourceAlpha" operator="in" result="difIn"/>
  <feBlend in="difIn" in2="SourceGraphic" mode="hard-light" result="sombreado"/>
  <feSpecularLighting in="alt" surfaceScale="1.6" specularConstant=".38" specularExponent="10" lighting-color="#fff" result="esp">
    <feDistantLight azimuth="225" elevation="42"/>
  </feSpecularLighting>
  <feComposite in="esp" in2="SourceAlpha" operator="in" result="espIn"/>
  <feComposite in="espIn" in2="sombreado" operator="arithmetic" k2=".5" k3="1" result="aceso"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="sb"/>
  <feOffset in="sb" dx=".85" dy="1.45" result="so"/>
  <feFlood flood-color="#000" flood-opacity=".26"/>
  <feComposite in2="so" operator="in" result="sombra"/>
  <feMerge><feMergeNode in="sombra"/><feMergeNode in="aceso"/></feMerge>
</filter>`;

/** Coloca o filtro do relevo uma única vez no documento. */
export function garantirFiltroRelevo() {
  if (typeof document === 'undefined' || document.getElementById(FILTRO_RELEVO_ID)) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('data-ethos-relevo', '');
  svg.style.position = 'absolute';
  svg.innerHTML = `<defs>${FILTRO}</defs>`;
  document.body.appendChild(svg);
}

/** Cores salvas no hábito: o fundo já existia (color); o símbolo é opcional (symbolColor). */
export function coresDoHabito(h, padrao = 'var(--rx-m-habitos)') {
  return {
    cor: h?.color || h?.periodConfig?.color || padrao,
    corSimbolo: h?.symbolColor || h?.periodConfig?.symbolColor || undefined
  };
}

// Valor salvo quando a pessoa quer o símbolo na cor do fundo (só relevo)
export const SIMBOLO_DO_FUNDO = 'fundo';
const COR_DO_FUNDO = 'color-mix(in oklab, var(--c), #fff 12%)';

/** Opções da cor do símbolo. null = branco, o padrão (pedido do usuário em 19/12/2026). */
export const CORES_SIMBOLO = [
  { hex: SIMBOLO_DO_FUNDO, label: 'Igual ao fundo' },
  { hex: null, label: 'Branco' },
  { hex: '#1C1C22', label: 'Preto' },
  { hex: '#7C5CFF', label: 'Roxo' },
  { hex: '#2563EB', label: 'Azul' },
  { hex: '#16A34A', label: 'Verde' },
  { hex: '#EA580C', label: 'Laranja' },
  { hex: '#DB2777', label: 'Rosa' }
];

export function IconeRelevo({ icon: Icon, cor, corSimbolo, tamanho = 40, className = '', traco }) {
  useEffect(() => { garantirFiltroRelevo(); }, []);
  const style = { '--c': cor || 'var(--rx-violet)', '--s': `${tamanho}px` };
  if (corSimbolo) style['--sc'] = corSimbolo === SIMBOLO_DO_FUNDO ? COR_DO_FUNDO : corSimbolo;
  return (
    <span className={`ic-relevo ${className}`.trim()} style={style} aria-hidden="true" data-testid="icone-relevo">
      <svg className="ic-relevo-svg" viewBox="0 0 24 24" focusable="false">
        <g filter={`url(#${FILTRO_RELEVO_ID})`}>
          <Icon
            size={24}
            strokeWidth={traco ?? (tamanho < 34 ? 3.1 : 3)}
            style={{ color: 'var(--sc, #fff)' }}
          />
        </g>
      </svg>
    </span>
  );
}

/** Fileira para escolher a cor do símbolo (usada ao criar e ao editar hábito). */
export function SeletorCorSimbolo({ valor, onChange }) {
  // hábitos salvos com '#FFFFFF' contam como o padrão branco
  const atual = !valor || valor.toUpperCase() === '#FFFFFF' ? null : valor.toLowerCase();
  return (
    <div className="cr-colors ic-relevo-cores" role="group" aria-label="Cor do símbolo">
      {CORES_SIMBOLO.map((c) => (c.hex === SIMBOLO_DO_FUNDO ? (
        <button
          key="fundo"
          type="button"
          className="ic-relevo-auto"
          aria-pressed={atual === SIMBOLO_DO_FUNDO}
          onClick={() => onChange(c.hex)}
        >
          {c.label}
        </button>
      ) : (
        <button
          key={c.label}
          type="button"
          className="cr-color-dot"
          style={{ '--c': c.hex || '#FFFFFF' }}
          aria-label={`Símbolo ${c.label}`}
          aria-pressed={atual === (c.hex ? c.hex.toLowerCase() : null)}
          title={c.label}
          onClick={() => onChange(c.hex)}
        />
      )))}
    </div>
  );
}
