import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

/**
 * Céu e "linha do agora" da base v6 (aprovada em 19/12/2026).
 * A luz do Painel acompanha a hora da pessoa; a linha do agora é o caminho do sol,
 * com os compromissos de hoje marcados nela. Só entram compromissos reais com horário.
 */

const CEUS = {
  dawn: { sky1: '#0F1233', sky2: '#2C2452', sky3: '#7C4B6F', sky4: '#E9A27C', glow: '#FFB27F', 'glow-a': 0.55, stars: 0, r1: '#2A2040', r2: '#1A1530', r3: '#0E0C1C', rim: '#FFC9A6' },
  day: { sky1: '#061533', sky2: '#0E356D', sky3: '#2A63A6', sky4: '#7DA9DA', glow: '#FFF1C9', 'glow-a': 0.42, stars: 0, r1: '#1A3050', r2: '#11213A', r3: '#091322', rim: '#CFE3FF' },
  dusk: { sky1: '#090D29', sky2: '#24235C', sky3: '#6A3D77', sky4: '#E98A5A', glow: '#FF9E61', 'glow-a': 0.6, stars: 0.18, r1: '#27193A', r2: '#18112A', r3: '#0C0918', rim: '#FFB48A' },
  night: { sky1: '#020309', sky2: '#060A1E', sky3: '#0E1535', sky4: '#252B5A', glow: '#AFC0FF', 'glow-a': 0.2, stars: 1, r1: '#111733', r2: '#0A0E22', r3: '#05070F', rim: '#7D8CD6' },
  // tema claro: o mesmo dia em tons lavanda claros, para o texto escuro continuar legível
  'l-dawn': { sky1: '#BAC0F0', sky2: '#D4CCF3', sky3: '#F2D5E4', sky4: '#FBE4D6', glow: '#FFD7B5', 'glow-a': 0.6, stars: 0, r1: '#DCD5EE', r2: '#D2CAE9', r3: '#C8C0E4', rim: '#FFFFFF' },
  'l-day': { sky1: '#A9C3F2', sky2: '#C4D6F6', sky3: '#DCE6F9', sky4: '#EDF1FB', glow: '#FFFFFF', 'glow-a': 0.55, stars: 0, r1: '#D5DCEF', r2: '#CBD3EB', r3: '#C1CAE6', rim: '#FFFFFF' },
  'l-dusk': { sky1: '#B5B7EE', sky2: '#CEC4F0', sky3: '#EDCADC', sky4: '#F9D8C7', glow: '#FFC9A2', 'glow-a': 0.55, stars: 0, r1: '#D8CFEC', r2: '#CDC4E7', r3: '#C2B9E2', rim: '#FFF4EC' },
  'l-night': { sky1: '#B3B4E8', sky2: '#C7C5EE', sky3: '#D9D6F2', sky4: '#E7E5F6', glow: '#F0F1FF', 'glow-a': 0.4, stars: 0, r1: '#CFCDEA', r2: '#C5C3E5', r3: '#BBB9DF', rim: '#FFFFFF' }
};

/** Período do céu pela hora (decimal). */
export const periodoDoCeu = (t) => (t < 5 ? 'night' : t < 9 ? 'dawn' : t < 16 ? 'day' : t < 19.5 ? 'dusk' : 'night');

/** Atmosfera escolhida em Personalizar (manhã, tarde, noite) para o céu correspondente. */
export const periodoDaAtmosfera = (atmo, t) =>
  atmo === 'morning' ? 'dawn' : atmo === 'afternoon' ? 'day' : atmo === 'night' ? 'night' : periodoDoCeu(t);

function sorteio(semente) {
  let s = semente;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const ESTRELAS = (() => {
  const r = sorteio(7);
  return Array.from({ length: 70 }, () => ({ x: r() * 100, y: r() * 300, rad: r() * 0.9 + 0.35, op: r() * 0.6 + 0.25 }));
})();

/** horizonte: altura em px onde a paisagem começa; sem valor, vale a do estilo. */
export function Ceu({ periodo = 'day', claro = false, horizonte = null }) {
  const p = CEUS[(claro ? 'l-' : '') + periodo] || CEUS.day;
  const vars = Object.fromEntries(Object.entries(p).map(([k, v]) => [`--${k}`, v]));
  if (horizonte) vars['--hz'] = `${horizonte}px`;
  return (
    <div className="v6-scene" style={vars} aria-hidden="true">
      <div className="v6-sky" />
      <div className="v6-hz-glow" />
      <div className="v6-sun-glow" />
      <svg className="v6-stars" preserveAspectRatio="none">
        {ESTRELAS.map((s, i) => (
          <circle key={i} cx={`${s.x.toFixed(2)}%`} cy={s.y.toFixed(1)} r={s.rad.toFixed(2)} fill="#fff" opacity={s.op.toFixed(2)} />
        ))}
      </svg>
      <svg className="v6-ridges" viewBox="0 0 1440 380" preserveAspectRatio="none">
        <path d="M0 57.8 C 120 46.7, 214 45.2, 336 54.1 S 566 41.5, 706 51.1 S 936 66, 1066 53.4 S 1306 40, 1440 50.4 L1440 380 L0 380Z" style={{ fill: 'var(--r1)' }} />
        <path d="M0 57.8 C 120 46.7, 214 45.2, 336 54.1 S 566 41.5, 706 51.1 S 936 66, 1066 53.4 S 1306 40, 1440 50.4" fill="none" style={{ stroke: 'var(--rim)' }} strokeOpacity=".35" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d="M0 132 C 150 100, 262 112, 384 132 S 624 88, 784 116 S 1014 154, 1154 122 S 1362 98, 1440 114 L1440 380 L0 380Z" style={{ fill: 'var(--r2)' }} />
        <path d="M0 204 C 182 168, 334 182, 472 200 S 724 156, 904 184 S 1184 220, 1302 192 S 1412 176, 1440 182 L1440 380 L0 380Z" style={{ fill: 'var(--r3)' }} />
      </svg>
      <div className="v6-scene-fade" />
    </div>
  );
}

/* ---------- caminho do sol ---------- */
// Geometria genérica (sem fingir nascer e pôr do sol reais da cidade da pessoa).
const SR = 6;
const SS = 18.5;
const T0 = 5;
const T1 = 24;

export const hhmm = (t) => {
  const tt = ((t % 24) + 24) % 24;
  let h = Math.floor(tt);
  let m = Math.round((tt - h) * 60);
  if (m === 60) { h += 1; m = 0; }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

function geometria(W, H, pad = 10) {
  const hz = H - 42;
  const A = hz - 30;
  const B = A * 0.3;
  const x = (t) => pad + ((Math.max(T0, Math.min(T1, t)) - T0) / (T1 - T0)) * (W - 2 * pad);
  const y = (t) => {
    const tt = Math.max(T0, Math.min(T1, t));
    return tt >= SR && tt <= SS
      ? hz - A * Math.sin((Math.PI * (tt - SR)) / (SS - SR))
      : hz + B * Math.sin((Math.PI * (((tt - SS + 24) % 24))) / (24 - SS + SR));
  };
  return { hz, x, y };
}

const caminho = (g, a, b) => {
  let d = '';
  for (let t = a; t <= b + 1e-6; t += 0.05) d += `${d ? 'L' : 'M'}${g.x(t).toFixed(1)} ${g.y(t).toFixed(1)}`;
  return d;
};

const larguraTexto = (str, tam) => String(str).length * tam * 0.56;

/** Nome do compromisso em até duas linhas de 18 letras; só depois disso entra a reticência. */
export function quebrarNome(titulo, max = 18) {
  const linhas = [''];
  for (const palavra of String(titulo || '').trim().split(/\s+/)) {
    const atual = linhas[linhas.length - 1];
    if (!atual) linhas[linhas.length - 1] = palavra;
    else if (`${atual} ${palavra}`.length <= max) linhas[linhas.length - 1] = `${atual} ${palavra}`;
    else linhas.push(palavra);
  }
  const cabe = linhas.slice(0, 2).map((l) => (l.length > max ? `${l.slice(0, max - 1)}…` : l));
  if (linhas.length > 2 && !cabe[1].endsWith('…')) cabe[1] = `${cabe[1].slice(0, max - 1)}…`;
  return cabe;
}

/**
 * eventos: [{ id, t (hora decimal), titulo, cor, feito }]
 * proximoId: o compromisso que vem a seguir (ganha destaque).
 */
export function LinhaDoAgora({ agora, eventos = [], proximoId = null, onAbrir, rotulo = 'Linha do dia' }) {
  const caixa = useRef(null);
  const [tam, setTam] = useState({ W: 0, H: 0 });

  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return undefined;
    const medir = () => setTam((prev) => (prev.W === el.clientWidth && prev.H === el.clientHeight ? prev : { W: el.clientWidth, H: el.clientHeight }));
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const desenho = useMemo(() => {
    const { W, H } = tam;
    if (!W || !H) return null;
    const g = geometria(W, H);
    const nx = g.x(agora);
    const ny = g.y(agora);
    const dia = agora >= SR && agora <= SS;
    const comRotulos = W >= 520;
    const evitar = [[nx - 13, ny - 13, nx + 13, ny + 13]];
    const vazados = [];
    const bate = (b) => evitar.some((a) => b[0] < a[2] && b[2] > a[0] && b[1] < a[3] && b[3] > a[1]);

    // etiqueta da hora primeiro: os outros rótulos desviam dela e do sol
    let px = nx;
    const perto = eventos.find((e) => Math.abs(g.x(e.t) - nx) < 54 && Math.abs(g.y(e.t) - ny) < 40);
    if (perto) px = nx + (g.x(perto.t) > nx ? -1 : 1) * Math.min(26, 54 - Math.abs(g.x(perto.t) - nx));
    px = Math.max(24, Math.min(W - 24, px));
    const pilula = { px, ly: dia ? ny + 31 : ny - 25 };
    evitar.push([px - 25, pilula.ly - 13, px + 25, pilula.ly + 7]);

    const contas = eventos.map((e) => {
      const ex = g.x(e.t);
      const ey = g.y(e.t);
      const proximo = e.id === proximoId;
      const r = proximo ? 9.5 : 7.5;
      const abaixo = ey > g.hz + 8;
      // fora do topo da curva o nome vai para o lado de fora dela, sem cortar a linha
      const fora = Math.abs(e.t - (SR + SS) / 2) < 1.2 ? 0 : e.t > (SR + SS) / 2 ? 1 : -1;
      const linhas = quebrarNome(e.titulo);
      const extra = (linhas.length - 1) * 15;
      const tm = hhmm(e.t);
      let texto = null;
      if (comRotulos) {
        const w = Math.max(...linhas.map((l) => larguraTexto(l, 13)), larguraTexto(tm, 12));
        if (!abaixo) {
          const lados = [0, 1, -1].map((l) => {
            const base = ey - (l ? 5 : r + 3);
            const x = ex + l * (r + 5);
            const x0 = l === 1 ? x : l === -1 ? x - w : x - w / 2;
            return { b: [x0, base - 31 - extra, x0 + w, base], x, an: l === 1 ? 'start' : l === -1 ? 'end' : 'middle', l };
          });
          const op = [...lados].sort((p, q) => (q.l === fora) - (p.l === fora)).find(({ b, l }) => (l === 0 || l === fora) && b[0] >= -16 && b[2] <= W + 16 && !bate(b));
          if (op) {
            texto = { x: op.x, y1: op.b[3] - 20 - extra, y2: op.b[3] - 5, an: op.an };
            evitar.push(op.b);
            if (op.l !== fora) vazados.push(op.b);
          }
        } else {
          const xr = ex + r + 7;
          const xl = ex - r - 7;
          const R = [xr, ey - 12, xr + w, ey + 16 + extra];
          const L = [xl - w, ey - 12, xl, ey + 16 + extra];
          const lado = R[2] <= W + 16 && !bate(R) ? 'R' : L[0] >= 0 && !bate(L) ? 'L' : null;
          if (lado) {
            texto = { x: lado === 'R' ? xr : xl, y1: ey - 1, y2: ey + 14 + extra, an: lado === 'R' ? 'start' : 'end' };
            const b = lado === 'R' ? R : L;
            evitar.push(b); vazados.push(b);
          }
        }
      }
      return { e, ex, ey, r, proximo, linhas, tm, texto };
    });

    return { W, H, g, nx, ny, dia, pilula, contas, vazados };
  }, [tam, agora, eventos, proximoId]);

  const id = 'v6sp';
  const M = 60;
  return (
    <div className="v6-sunpath" ref={caixa}>
      {desenho && (
        <svg viewBox={`0 0 ${desenho.W} ${desenho.H}`} role="img" aria-label={rotulo}>
          <defs>
            <linearGradient id={`past-${id}`} gradientUnits="userSpaceOnUse" x1={desenho.g.x(T0)} x2={desenho.nx}>
              <stop offset="0" style={{ stopColor: 'var(--v6-sp-a)' }} />
              <stop offset=".72" style={{ stopColor: 'var(--v6-sp-b)' }} />
              <stop offset="1" style={{ stopColor: 'var(--v6-sp-c)' }} />
            </linearGradient>
            <radialGradient id={`sunc-${id}`}><stop offset="0" stopColor="#FFFBEE" /><stop offset=".55" stopColor="#FFE0A6" /><stop offset="1" stopColor="#FFB45E" /></radialGradient>
            <radialGradient id={`sung-${id}`}><stop offset="0" stopColor="#FFC77D" stopOpacity=".5" /><stop offset="1" stopColor="#FFC77D" stopOpacity="0" /></radialGradient>
            <mask id={`cres-${id}`}>
              <circle cx={desenho.nx} cy={desenho.ny} r="9" fill="#fff" />
              <circle cx={desenho.nx + 4.6} cy={desenho.ny - 3.4} r="7.6" fill="#000" />
            </mask>
            <mask id={`knock-${id}`} maskUnits="userSpaceOnUse" x={-M} y={-M} width={desenho.W + 2 * M} height={desenho.H + 2 * M}>
              <rect x={-M} y={-M} width={desenho.W + 2 * M} height={desenho.H + 2 * M} fill="#fff" />
              {desenho.vazados.map((b, i) => (
                <rect key={i} x={(b[0] - 4).toFixed(1)} y={(b[1] - 2).toFixed(1)} width={(b[2] - b[0] + 8).toFixed(1)} height={(b[3] - b[1] + 4).toFixed(1)} rx="5" fill="#000" />
              ))}
            </mask>
          </defs>
          <line x1={desenho.g.x(T0)} x2={desenho.g.x(T1)} y1={desenho.g.hz} y2={desenho.g.hz} style={{ stroke: 'var(--v6-label-4)' }} strokeWidth="1" mask={`url(#knock-${id})`} />
          <path d={caminho(desenho.g, T0, agora)} fill="none" stroke={`url(#past-${id})`} strokeWidth="2.25" strokeLinecap="round" mask={`url(#knock-${id})`} />
          <path d={caminho(desenho.g, agora, T1)} fill="none" style={{ stroke: 'var(--v6-label-3)' }} strokeWidth="1.5" strokeDasharray="1.5 5" strokeLinecap="round" mask={`url(#knock-${id})`} />
          {desenho.dia ? (
            <g>
              <circle cx={desenho.nx} cy={desenho.ny} r="42" fill={`url(#sung-${id})`} />
              <circle cx={desenho.nx} cy={desenho.ny} r="11.5" fill={`url(#sunc-${id})`} />
            </g>
          ) : (
            <g>
              <circle cx={desenho.nx} cy={desenho.ny} r="24" style={{ fill: 'var(--v6-moon-halo)' }} opacity=".12" />
              <circle cx={desenho.nx} cy={desenho.ny} r="9" style={{ fill: 'var(--v6-moon)' }} mask={`url(#cres-${id})`} />
            </g>
          )}
          {desenho.contas.map(({ e, ex, ey, r, proximo, linhas, tm, texto }) => {
            const estado = e.feito ? ', feito' : proximo ? ', a seguir' : '';
            return (
              <g
                key={e.id}
                className="v6-bead"
                tabIndex={0}
                role="button"
                aria-label={`${e.titulo}, ${tm}${estado}`}
                onClick={() => onAbrir?.(e)}
                onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onAbrir?.(e); } }}
                style={{ '--c': e.cor }}
              >
                <title>{`${e.titulo} · ${tm}${e.feito ? ' · feito' : proximo ? ' · a seguir' : ''}`}</title>
                <circle className="hit" cx={ex} cy={ey} r="18" />
                {proximo && <circle cx={ex} cy={ey} r={r + 6} style={{ fill: 'var(--c)' }} opacity=".2" />}
                <circle
                  className="ring-f"
                  cx={ex}
                  cy={ey}
                  r={r}
                  style={{ fill: e.feito ? 'var(--c)' : 'color-mix(in srgb, var(--c) 24%, var(--v6-bead))', stroke: 'var(--c)' }}
                  strokeWidth={e.feito ? 0 : 2}
                />
                {e.feito && <path d={`M${ex - 3.4} ${ey + 0.2}l2.3 2.3 4.6-4.7`} fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />}
                {texto && (
                  <>
                    <text className={`v6-sp-title${e.feito ? ' done' : ''}`} x={texto.x} y={texto.y1} textAnchor={texto.an}>{linhas.map((l, i) => <tspan key={i} x={texto.x} dy={i ? 15 : 0}>{l}</tspan>)}</text>
                    <text className={`v6-sp-time${e.feito ? ' done' : ''}`} x={texto.x} y={texto.y2} textAnchor={texto.an}>{tm}</text>
                  </>
                )}
              </g>
            );
          })}
          <g aria-hidden="true">
            <rect x={desenho.pilula.px - 23} y={desenho.pilula.ly - 12} width="46" height="18" rx="9" fill={desenho.dia ? '#FFE0A6' : '#D5DBFF'} />
            <text className="v6-sp-now" x={desenho.pilula.px} y={desenho.pilula.ly + 1} textAnchor="middle">{hhmm(agora)}</text>
          </g>
        </svg>
      )}
    </div>
  );
}
