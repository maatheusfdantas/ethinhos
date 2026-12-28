import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { MUSCLES } from '../musculos';
import { musculoCurto, musDe, nomeDe, porMusculo } from './exercicios';
import { descansoDe, fmt, previsto, soma } from './metricas';
import { Corpo, Escala } from './pecas';

export const seg = (s) => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s / 60} min`);
/** Lista só para ler: o que fazer, quanto e a carga da última vez. */
export const Lista = ({ itens, desc, ultima }) => <ol className="exs seco">{itens.map((x) => { const u = ultima?.(x.id), kg = !x.semCarga && (u ? `última ${fmt(u)} kg` : x.kg ? `${fmt(x.kg)} kg` : ''), p = x.semPausa ? 'sem contar pausa' : `pausa ${seg(descansoDe(x, desc))}`; return <li key={x.id}><div className="ex"><span className="ex-n"><b>{nomeDe(x)}</b><small>{musculoCurto(x)}</small></span><span className="ex-v"><b>{x.series} × {x.seg ? `${x.seg} s` : x.reps}</b><small>{kg ? `${kg}, ${p}` : p}</small></span></div></li>; })}</ol>;
/** O que vem antes e depois das séries, e os avisos da ficha. */
export const Fora = ({ l, t }) => (l?.length ? <ol className="exs seco fora" aria-label={t}>{l.map(([n, m]) => <li key={n}><div className="ex"><span className="ex-n"><b>{n}</b><small>{t}</small></span><span className="ex-v"><b>{m} min</b></span></div></li>)}</ol> : null);
export const Notas = ({ l }) => (l?.length ? <ul className="notas">{l.map((n) => <li key={n}>{n}</li>)}</ul> : null);
export const Passo = ({ menos, mais, children, rotulo, min, max }) => <span className="passo"><button onClick={menos} disabled={min} aria-label={`Diminuir ${rotulo}`}><Minus /></button><output aria-live="polite">{children}</output><button onClick={mais} disabled={max} aria-label={`Aumentar ${rotulo}`}><Plus /></button></span>;

/** Descanso geral e entre exercícios. O tempo do treino muda na hora. */
export function Descanso({ itens, desc, setDesc, fora = 0 }) {
  const t = previsto(itens, desc) + fora, auto = desc.geral === null, dif = Object.keys(desc.por).length, media = Math.round(soma(itens, (x) => x.desc) / itens.length / 5) * 5;
  return <section className="desc-b"><header className="lin"><h2>Descanso</h2><p className="tempo"><b>{t}</b> min de treino</p></header>
    <div className="ajuste"><span>Cada exercício com a sua<small>{auto ? 'Mude em cada exercício' : 'Uma pausa só para todos'}</small></span><span className="so-chave"><Switch checked={auto} label="Cada exercício com a sua pausa" onChange={(v) => setDesc({ ...desc, geral: v ? null : media })} /></span></div>
    <div className={`dobra ${auto ? '' : 'on'}`} inert={auto}><div><div className="ajuste"><span>Entre as séries</span><b>{seg(desc.geral ?? media)}</b></div><RangeSlider min={15} max={240} step={15} value={desc.geral ?? media} label="Descanso entre as séries, em segundos" color="#F15A3A" onChange={(v) => setDesc({ ...desc, geral: v })} /></div></div>
    <div className="ajuste"><span>Entre um exercício e outro</span><Passo rotulo="descanso entre exercícios" menos={() => setDesc({ ...desc, entre: desc.entre - 15 })} mais={() => setDesc({ ...desc, entre: desc.entre + 15 })} min={desc.entre <= 15} max={desc.entre >= 300}>{seg(desc.entre)}</Passo></div>
    {dif > 0 && <p className="nota">{dif} {dif > 1 ? 'exercícios têm' : 'exercício tem'} pausa própria, que vence a geral.</p>}</section>;
}
/** Fecha a ficha: corpo inteiro com tudo o que ela trabalha. */
export function CorpoDaFicha({ itens, titulo = 'O que esta ficha trabalha' }) {
  const [foco, setFoco] = useState(null), val = porMusculo(itens);
  const l = Object.entries(val).sort((a, b) => b[1] - a[1]), ex = foco ? itens.filter((x) => musDe(x).flat().includes(foco)) : [];
  return <section className="cartao corpo-ficha"><header><h2>{titulo}</h2><p>{l.length} {l.length === 1 ? 'músculo. Toque nele' : 'músculos. Toque em um'} para ver de onde vem.</p></header><div className="corpo-duo"><div><Corpo val={val} foco={foco} aoTocar={setFoco} /><Escala /></div>
    <ul className="musc">{l.slice(0, 9).map(([k, v]) => <li key={k}><button aria-pressed={foco === k} onClick={() => setFoco(foco === k ? null : k)}><span>{MUSCLES[k]}</span><i><u style={{ transform: `scaleX(${v / l[0][1]})` }} /></i><b>{fmt(v)}</b></button></li>)}</ul></div>
    <p className="nota" aria-live="polite">{foco ? (ex.length ? `${MUSCLES[foco]}: ${ex.map((x) => `${nomeDe(x)} (${musDe(x)[0].includes(foco) ? 'principal' : 'apoio'})`).join(', ')}.` : `${MUSCLES[foco]}: nenhum exercício desta ficha.`) : 'Séries por músculo. Principal conta 1, apoio conta meia. É uma estimativa pelos exercícios.'}</p></section>;
}
