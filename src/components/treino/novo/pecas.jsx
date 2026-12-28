import React, { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronLeft } from 'lucide-react';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import { MUSCLES } from '../musculos';
import { COSTAS, FRENTE } from './dados/corpo-dados';
import { fmt } from './metricas';
import { ouvirTema, temaAtual } from './tema';
import { ehFoto } from './fichaApp';

const ARQ = import.meta.glob('./fotos/*.webp', { eager: true, query: '?url', import: 'default' });
/** Fotos de uso livre, com autoria em fotos/CREDITOS.txt. O segundo valor é o ponto que não pode ser cortado. */
const FOCO = { pernas: '46% 34%', costas: '44% 34%', bracos: '70% 40%', calma: '50% 55%' };
/** O mesmo ponto nas fichas, que são largas e baixas no computador. */
const FOCO_F = { pernas: '46% 30%', costas: '40% 19%', bracos: '80% 30%', calma: '50% 45%' };
const CENAS = Object.fromEntries(['pernas', 'costas', 'bracos', 'calma', 'forca', 'macro', 'pilha', 'descanso'].map((k) => [k, [ARQ[`./fotos/${k}-l.webp`], ARQ[`./fotos/${k}-r.webp`]]]));
export const PORTA = 'pernas';
/** Título em dois tons: a última palavra acesa, o resto mais baixo. */
export const DoisTons = ({ t }) => { const p = t.trim().split(' '), fim = p.pop(); return p.length ? <><span className="baixo">{p.join(' ')} </span>{fim}</> : fim; };
/** Um traço fino por série, agrupado por exercício. */
export const Series = ({ itens }) => <div className="tracos" aria-hidden="true">{itens.map((x) => <span key={x.id}>{Array.from({ length: x.series }, (_, i) => <i key={i} />)}</span>)}</div>;
export const semMov = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Faixas que rolam de lado abrem no fim, onde está o mais novo. */
export const noFim = (e) => { if (e && !e.dataset.ok) { e.dataset.ok = 1; e.scrollLeft = e.scrollWidth; } };
/** Foto da ficha: uma das nossas ou a que a pessoa enviou. No celular usa o corte em pé. */
export const Cena = ({ mod, className = '', retrato, larga }) => { const sua = ehFoto(mod), k = CENAS[mod] ? mod : PORTA, foco = !sua && FOCO[k]; return <div className={`cena ${foco || sua ? 'foto' : ''} ${className}`} aria-hidden="true" style={foco ? { '--foco': foco, '--foco-f': FOCO_F[k] } : undefined}><picture>{!sua && !retrato && <source media="(min-width: 760px)" srcSet={CENAS[k][0]} />}<img src={sua ? mod : CENAS[k][larga ? 0 : 1]} alt="" /></picture></div>; };

export const Principal = ({ children, className = '', ...p }) => <GlassButton material="tinted" size="lg" iconPosition="start" className={`bg-[var(--tint)] text-[var(--tint-l)] disabled:bg-[var(--sup2)] disabled:text-[var(--sec)] ${className}`} {...p}>{children}</GlassButton>;
export const Claro = ({ children, className = '', ...p }) => <GlassButton size="lg" iconPosition="start" className={className} {...p}>{children}</GlassButton>;
export const Calmo = ({ children, className = '', ...p }) => <GlassButton material="tinted" size="lg" iconPosition="start" className={`bg-[color-mix(in_srgb,var(--label)_6%,var(--sup))] text-[var(--label)] ${className}`} {...p}>{children}</GlassButton>;
/** O kit guarda a cor do texto da aba: ao trocar o tema, as abas nascem de novo para ler a cor certa. */
export const Abas = ({ rotulo, ...p }) => { const tema = useSyncExternalStore(ouvirTema, temaAtual); return <div className="abas"><GlassTabs key={tema} aria-label={rotulo} size="lg" {...p} /></div>; };
export const Voltar = ({ children, onClick }) => <GlassButton size="md" iconPosition="start" icon={<ChevronLeft />} onClick={onClick} className="!pl-3">{children}</GlassButton>;

/** Junta as peças por músculo. O deltoide vem inteiro no desenho e é dividido em porções por recorte. */
function porGrupo(pecas, centro, dentro) {
  const g = {};
  pecas.forEach(([k, d, ang, x]) => {
    if (k !== 'deltoide') { (g[k] ||= []).push({ d, ang }); return; }
    const lado = x > centro ? 1 : -1, corte = (s) => `M${x + 9 * lado - 1.6 * s * lado * -1},280 L${x - 9 * lado - 1.6 * s * lado * -1},420 L${x + 120 * s * lado},420 L${x + 120 * s * lado},280 Z`;
    (g[dentro] ||= []).push({ d, ang, corte: corte(-1), id: `${dentro}${lado}` }); (g.deltoide_lateral ||= []).push({ d, ang: 90, corte: corte(1), id: `lat${lado}` });
  });
  return g;
}
const LADOS = [[FRENTE, '46 88 636 1260', 364, 'deltoide_anterior', 'Corpo de frente'], [COSTAS, '766 88 636 1260', 1084, 'deltoide_posterior', 'Corpo de costas']].map(([l, vb, c, dentro, nome]) => ({ vb, nome, g: porGrupo(l, c, dentro), pele: l.map((p) => p[1]).join(' ') }));
const ANG = Array.from({ length: 12 }, (_, i) => i * 15), FIXO = ['pele', 'outro', 'cabelo'];
function Lado({ l, val, max, foco, aoTocar, mini, vb = l.vb, cls = '' }) {
  const id = useId().replace(/\W/g, '');
  return <svg viewBox={vb} className={`corpo ${mini ? 'mini' : ''} ${cls}`} role={aoTocar ? 'group' : 'img'} aria-label={l.nome}>
    {!mini && <defs>{ANG.map((a) => <pattern key={a} id={`${id}f${a}`} width="5" height="60" patternUnits="userSpaceOnUse" patternTransform={`rotate(${a - 90})`}><path d="M1.2 0V60" className="fib-e" /><path d="M3.7 0V60" className="fib-c" /></pattern>)}<radialGradient id={`${id}luz`} cx=".36" cy=".26" r=".85"><stop offset="0" className="luz-a" /><stop offset=".5" className="luz-b" /><stop offset="1" className="luz-c" /></radialGradient></defs>}
    <path d={l.pele} className="pele-b" />
    {Object.entries(l.g).map(([k, ps]) => { const v = val[k] || 0, n = v ? Math.max(1, Math.ceil((v / max) * 4)) : 0, vivo = aoTocar && MUSCLES[k];
      return <g key={k} data-k={k} className={`mu n${n} ${k === 'pele' || k === 'cabelo' ? k : ''} ${foco === k ? 'foco' : ''}`} {...(vivo ? { role: 'button', tabIndex: 0, 'aria-pressed': foco === k, 'aria-label': `${MUSCLES[k]}: ${v ? fmt(v) + ' séries' : 'sem séries'}`, onClick: () => aoTocar(foco === k ? null : k), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoTocar(foco === k ? null : k); } } } : {})}>
        {ps.map((p, i) => <React.Fragment key={i}>{p.corte && <clipPath id={id + p.id}><path d={p.corte} /></clipPath>}<g clipPath={p.corte ? `url(#${id}${p.id})` : undefined}><path d={p.d} className="base" />{!mini && <>{!FIXO.includes(k) && <path d={p.d} fill={`url(#${id}f${p.ang})`} className="nt" />}<path d={p.d} fill={`url(#${id}luz)`} className="nt" /></>}</g></React.Fragment>)}</g>; })}
  </svg>;
}
/** Corpo inteiro, frente e costas. A cor cresce com as séries; as fibras seguem a direção de cada músculo. */
export function Corpo({ val, foco, aoTocar, max, mini }) { const m = max || Math.max(4, ...Object.values(val)); return <div className={`corpos ${mini ? 'mini' : ''}`}>{LADOS.map((l) => <Lado key={l.nome} l={l} val={val} max={m} foco={foco} aoTocar={aoTocar} mini={mini} />)}</div>; }
/** Aponta no desenho onde fica cada músculo: um ponto, um fio e o nome do lado de fora do corpo. */
export function Etiquetas({ chaves }) {
  const ref = useRef(null), [l, set] = useState([]), ks = chaves.join();
  useLayoutEffect(() => { const cx = ref.current.parentElement, R = cx.getBoundingClientRect(), uso = [[], []]; if (!R.width) return;
    set(ks.split(',').filter(Boolean).flatMap((k) => { let m = null; cx.querySelectorAll('svg.corpo').forEach((s, lado) => s.querySelectorAll(`[data-k="${k}"] .base`).forEach((e) => { const b = e.getBoundingClientRect(), a = b.width * b.height, fora = lado ? b.x : -b.x; if (!m || a > m.a * 1.1 || (lado === m.lado && a > m.a * 0.9 && fora > m.fora)) m = { a, lado, fora, x: ((b.x + b.width / 2 - R.x) / R.width) * 100, y: ((b.y + b.height / 2 - R.y) / R.height) * 100 }; })); if (!m) return [];
      let y = m.y > 26 && m.y < 62 ? (m.y < 42 ? 12 : 68) : m.y; while (uso[m.lado].some((u) => Math.abs(u - y) < 8)) y += 8; uso[m.lado].push(y); return [{ k, ...m, ly: y }]; })); }, [ks]);
  return <div ref={ref} className="etqs" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">{l.map((e) => <path key={e.k} d={`M${e.lado ? 94 : 6},${e.ly} L${e.x},${e.y}`} />)}</svg>{l.map((e) => <React.Fragment key={e.k}><i style={{ left: `${e.x}%`, top: `${e.y}%` }} /><span className={e.lado ? 'dir' : ''} style={{ top: `${e.ly}%` }}>{MUSCLES[e.k]}</span></React.Fragment>)}</div>;
}
/** Luz curva da cor da modalidade, atrás do vidro. */
export function Luz() { const id = useId().replace(/\W/g, ''); return <svg className="luz-c" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".3" stopColor="#dfe9ee" stopOpacity=".75" /><stop offset=".55" className="lz" /><stop offset="1" className="lz" stopOpacity="0" /></linearGradient><linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset=".05" className="lz" stopOpacity="0" /><stop offset=".3" className="lz" /><stop offset=".62" className="lz2" /><stop offset="1" className="lz2" stopOpacity="0" /></linearGradient></defs>
  <g fill="none"><path className="lz-g" d="M420,-80 C880,-30 1130,240 1140,740" stroke={`url(#${id}b)`} strokeWidth="150" /><path className="lz-m" d="M330,-70 C820,0 1080,260 1090,740" stroke={`url(#${id}a)`} strokeWidth="34" /><path className="lz-f" d="M430,-80 C900,-20 1160,240 1172,740" stroke={`url(#${id}a)`} strokeWidth="3" /><path className="lz-m" d="M560,120 C800,170 930,330 940,700" stroke={`url(#${id}b)`} strokeWidth="26" /></g></svg>; }
export const Escala = () => <div className="escala"><span>menos</span>{[1, 2, 3, 4].map((n) => <i key={n} className={`n${n}`} />)}<span>mais séries</span></div>;

export function useLargura() { const ref = useRef(null), [w, set] = useState(0); useLayoutEffect(() => { const o = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width))); o.observe(ref.current); return () => o.disconnect(); }, []); return [ref, w]; }

/**
 * Camadas sobrepostas para comparar: as mais antigas quase somem, a atual é cheia.
 * Passar o mouse, arrastar ou usar as setas lê cada ponto.
 */
export function Camadas({ camadas, eixo, un, rotulo, altura = 240, nomeDe, sel, aoSel, marcas }) {
  const [ref, w] = useLargura(), [p, setP] = useState(null), n = Math.max(...camadas.map((c) => c.v.length)), mx = Math.max(1, ...camadas.flatMap((c) => c.v)) * 1.08, H = altura, X = (i) => (n < 2 ? w / 2 : 8 + (i / (n - 1)) * (w - 16)), Y = (v) => H - (v / mx) * (H - 12);
  const s = sel ?? camadas.length - 1, viva = camadas[s], i = Math.min(p ?? viva.v.length - 1, viva.v.length - 1), antes = camadas[s - 1], le = (e) => { const r = ref.current.getBoundingClientRect(); setP(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - 8) / (r.width - 16)) * (n - 1))))); };
  const linha = (v) => v.map((q, k) => `${k ? 'L' : 'M'}${X(k)},${Y(q)}`).join('');
  return <div className="camadas"><p className="leitura cm-l" aria-live="polite"><span><b>{fmt(viva.v[i])}</b> {un}, {nomeDe(viva)}{p !== null || viva.v.length < n ? `, ${eixo[i]}` : ''}</span>{antes && antes.v[i] !== undefined && <span className="cm-a">{fmt(antes.v[i])} {un}, {nomeDe(antes)}</span>}</p>
    <div ref={ref} className="area" tabIndex={0} role="slider" aria-label={rotulo} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={i} aria-valuetext={`${eixo[i]}: ${fmt(viva.v[i])} ${un}`} onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setP(Math.max(0, Math.min(viva.v.length - 1, i + d))); } }} onPointerDown={le} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && le(e)} onPointerLeave={(e) => e.pointerType === 'mouse' && setP(null)}>
      <svg width={w} height={H + 28} aria-hidden="true">{camadas.map((c, k) => { const o = k === s ? 1 : 0.1 + (k / camadas.length) * 0.38; return <g key={c.ini} style={{ opacity: o }} className={k === s ? 'cm sel' : 'cm'}><path d={`${linha(c.v)}L${X(c.v.length - 1)},${H}L${X(0)},${H}Z`} className="cm-f" /><path d={linha(c.v)} className="cm-t" /></g>; })}<line x1={X(i)} x2={X(i)} y1="0" y2={H} className="guia" /><circle cx={X(i)} cy={Y(viva.v[i])} r="6.5" className="cm-p" />{eixo.map((t, k) => (!marcas || marcas.includes(k)) && <text key={t} x={X(k)} y={H + 21} textAnchor={k === 0 ? 'start' : k === n - 1 ? 'end' : 'middle'} className={k === i ? 'on' : ''}>{t}</text>)}</svg></div>
    {aoSel && <div className="cm-s" ref={noFim} role="group" aria-label="Escolher o treino">{camadas.map((c, k) => <button key={c.ini} aria-pressed={k === s} onClick={() => aoSel(k)}><i style={{ opacity: k === s ? 1 : 0.18 + (k / camadas.length) * 0.5 }} />{nomeDe(c)}</button>)}</div>}</div>;
}
/** Uma barra por semana, sempre a partir do zero. A atual é cheia. */
export function Barras({ v, un, rotulo, altura = 240 }) {
  const [p, setP] = useState(null), n = v.length, i = p ?? n - 1, mx = Math.max(1, ...v.map((x) => x.v));
  return <div><p className="leitura cm-l" aria-live="polite"><span><b>{fmt(v[i].v)}</b> {un}, {v[i].nome}</span></p><div className="barras" style={{ height: altura }} tabIndex={0} role="slider" aria-label={rotulo} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={i} aria-valuetext={`${v[i].nome}: ${fmt(v[i].v)} ${un}`} onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setP(Math.max(0, Math.min(n - 1, i + d))); } }} onPointerLeave={(e) => e.pointerType === 'mouse' && setP(null)}>{v.map((x, k) => <div key={x.ini} className={`${k === i ? 'on' : ''} ${k === n - 1 ? 'at' : ''}`} onPointerEnter={() => setP(k)} onPointerDown={() => setP(k)}><span><i style={{ height: `${(x.v / mx) * 100}%` }} /></span><small>{x.curto}</small></div>)}</div></div>;
}
/** Linha com pontos, um por treino. */
export function Evolucao({ v, texto, un, rotulo, menorMelhor }) {
  const [ref, w] = useLargura(), [p, setP] = useState(null), H = 170, a = Math.min(...v.map((x) => x.v)), b = Math.max(...v.map((x) => x.v)), X = (i) => 10 + (i / Math.max(1, v.length - 1)) * (w - 20), Y = (n) => { const t = (n - a) / (b - a || 1); return 14 + (menorMelhor ? t : 1 - t) * (H - 28); }, i = p ?? v.length - 1, le = (e) => { const r = ref.current.getBoundingClientRect(); setP(Math.max(0, Math.min(v.length - 1, Math.round(((e.clientX - r.left - 10) / (r.width - 20)) * (v.length - 1))))); };
  return <div><p className="leitura cm-l"><span><b>{texto(v[i].v)}</b> {un}, {v[i].q}</span></p><div ref={ref} className="area" tabIndex={0} role="slider" aria-label={rotulo} aria-valuemin={0} aria-valuemax={v.length - 1} aria-valuenow={i} aria-valuetext={`${v[i].q}: ${texto(v[i].v)} ${un}`} onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setP(Math.max(0, Math.min(v.length - 1, i + d))); } }} onPointerDown={le} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && le(e)} onPointerLeave={(e) => e.pointerType === 'mouse' && setP(null)}><svg width={w} height={H} aria-hidden="true"><path d={v.map((x, k) => `${k ? 'L' : 'M'}${X(k)},${Y(x.v)}`).join('')} className="cm-t" />{v.map((x, k) => <circle key={k} cx={X(k)} cy={Y(x.v)} r={k === i ? 7 : 3.5} className="cm-p" style={{ opacity: k === i ? 1 : 0.55 }} />)}</svg></div></div>;
}
/** Anel de progresso com o número no meio. */
export function Anel({ v, de, children }) { const C = 2 * Math.PI * 52; return <div className="anel"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" /><circle cx="60" cy="60" r="52" className="on" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(1, v / Math.max(1, de))) }} transform="rotate(-90 60 60)" /></svg><div>{children}</div></div>; }

/**
 * Arrastar por uma alça. Os destinos têm data-alvo; os cartões, data-flip.
 * O cartão segue o dedo e, ao soltar, todos deslizam do lugar onde estão para o novo.
 */
/** Quem rola a página: a janela, ou a tela cheia por cima dela. */
const rolador = (e) => e?.closest('.tela-cheia') || document.scrollingElement;
export function useArrasto(aoSoltar) {
  const caixa = useRef(null), a = useRef(null), antes = useRef(null), [estado, set] = useState({ id: null, alvo: null }), [, forca] = useState(0);
  const mede = () => { antes.current = Object.fromEntries([...caixa.current.querySelectorAll('[data-flip]')].map((e) => [e.dataset.flip, e.getBoundingClientRect().top])); };
  useLayoutEffect(() => { const m = antes.current; if (!m) return; antes.current = null; if (semMov()) return; caixa.current.querySelectorAll('[data-flip]').forEach((e) => { const d = m[e.dataset.flip] - e.getBoundingClientRect().top; if (Math.abs(d) > 1) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.32,.72,0,1)' }); }); });
  const acha = (y) => { let r = null, m = Infinity; caixa.current.querySelectorAll('[data-alvo]').forEach((e) => { const b = e.getBoundingClientRect(), d = y >= b.top && y <= b.bottom ? 0 : Math.min(Math.abs(y - b.top), Math.abs(y - b.bottom)); if (d < m) { m = d; r = e.dataset.alvo; } }); return r; };
  const alca = (id) => ({
    onPointerDown: (e) => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const el = e.currentTarget.closest('[data-flip]'), cx = el.getBoundingClientRect(); el.style.transformOrigin = `${e.clientX - cx.left}px ${e.clientY - cx.top}px`; const cx0 = rolador(el); a.current = { id, el, cx: cx0, y: e.clientY, s: cx0.scrollTop, ult: e.clientY }; set({ id, alvo: null }); const anda = () => { const c = a.current; if (!c) return; const v = c.ult < 90 ? -9 : c.ult > window.innerHeight - 110 ? 9 : 0; if (v) { c.cx.scrollTop += v; segue(c.ult); } c.raf = requestAnimationFrame(anda); }; const segue = (y) => { const c = a.current; c.ult = y; c.el.style.transform = `translateY(${y - c.y + c.cx.scrollTop - c.s}px) scale(var(--k, 1))`; const alvo = acha(y); set((q) => (q.alvo === alvo ? q : { id, alvo })); }; a.current.segue = segue; a.current.raf = requestAnimationFrame(anda); },
    onPointerMove: (e) => a.current?.segue(e.clientY),
    onPointerUp: () => { const c = a.current; if (!c) return; cancelAnimationFrame(c.raf); a.current = null; const alvo = acha(c.ult), mexeu = Math.abs(c.ult - c.y + c.cx.scrollTop - c.s) > 6; mede(); c.el.style.transform = ''; set({ id: null, alvo: null }); if (mexeu && alvo !== null) aoSoltar(id, alvo); forca((n) => n + 1); },
    onPointerCancel: () => { const c = a.current; if (!c) return; cancelAnimationFrame(c.raf); a.current = null; mede(); c.el.style.transform = ''; set({ id: null, alvo: null }); }
  });
  return { caixa, alca, estado, mede };
}
/** Linha pequena com o último ponto marcado. */
export function Risco({ v, w = 132, h = 44 }) { if (v.length < 2) return null; const a = Math.min(...v), b = Math.max(...v), X = (i) => 4 + (i / (v.length - 1)) * (w - 8), Y = (n) => h - 5 - ((n - a) / (b - a || 1)) * (h - 10); return <svg className="risco" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true"><path d={v.map((n, i) => `${i ? 'L' : 'M'}${X(i)},${Y(n)}`).join('')} /><circle cx={X(v.length - 1)} cy={Y(v.at(-1))} r="4" /></svg>; }
/** O corpo de perto, na região que o exercício trabalha. Principal aceso, apoio mais fraco; o lado sem músculo principal fica apagado. */
const REGIAO = { coxa: [-200, 610, 400, 470], perna: [-190, 900, 380, 450], tronco: [-255, 205, 510, 490] }, COXA = ['quadriceps', 'posteriores', 'gluteos', 'adutores'];
export function CorpoPerto({ principais, apoio }) {
  const val = Object.fromEntries([...apoio.map((k) => [k, 2]), ...principais.map((k) => [k, 4])]), [x, y, w, h] = REGIAO[COXA.includes(principais[0]) ? 'coxa' : principais[0] === 'panturrilhas' ? 'perna' : 'tronco'];
  return <div className="perto" aria-hidden="true">{LADOS.map((l, i) => <Lado key={l.nome} l={l} val={val} max={4} vb={`${(i ? 1084 : 364) + x} ${y} ${w} ${h}`} cls={principais.some((k) => l.g[k]) ? '' : 'longe'} />)}</div>;
}
