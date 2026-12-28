import React, { useState } from 'react';
import { Check, ListPlus, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { MUSCLES } from '../musculos';
import { Principal } from './pecas';
import { Passo } from './Ficha';
import { Folha } from './Treinos';
import { ALONGA, AQUECE, aquecePadrao, CAMINHA, caminhaPadrao, guarda, ler, sugere } from './pontas';

const curto = (n) => n.replace(/^Alongamento (completo )?(de )?/, '').replace(/^./, (c) => c.toLowerCase());
const Cartao = ({ nome, sub, valor, on, abre, children }) => <li><div className={`ed ${on ? 'on' : ''}`}><div className="ed-c"><button className="ed-a" aria-expanded={on} onClick={abre}><b>{nome}</b><small>{sub}</small></button><button className="ed-r" aria-hidden="true" tabIndex={-1} onClick={abre}><b>{valor}</b> min</button></div><div className="dobra-e" inert={!on}><div>{children}</div></div></div></li>;
/** Escolhas curtas em linha. Um nome que veio da ficha e não está na lista continua valendo. */
const Tipo = ({ rotulo, l, v, por }) => <div className="resps tipo-p" role="group" aria-label={rotulo}>{(l.some(([n]) => n === v) ? l : [[v, v], ...l]).map(([n, c]) => <button key={n} aria-pressed={v === n} onClick={() => por(n)}>{c}</button>)}</div>;
const Min = ({ rotulo, v, por, a, b }) => <div className="tri"><label>Minutos<Passo rotulo={rotulo} menos={() => por(v - 1)} mais={() => por(v + 1)} min={v <= a} max={v >= b}>{v} min</Passo></label></div>;
const Tirar = ({ nome, tirar }) => <button className="lk" aria-label={`Tirar ${nome}`} onClick={tirar}><Trash2 />Tirar</button>;

/** O que vem antes ou depois das séries, nos mesmos cartões dos exercícios. */
export function Ponta({ parte, f, itens, mudar, avisa }) {
  const p = ler(f), [ab, setAb] = useState(null), [folha, setFolha] = useState(false), poe = (o) => mudar(guarda({ ...p, ...o })), abre = (k) => () => setAb(ab === k ? null : k);
  const novo = (k, o) => { poe(o); setAb(k); }, tira = (o, txt) => { const a = guarda(p); poe(o); avisa(txt, () => mudar(a)); };
  if (parte === 'antes') return p.aq ? <ol className="edit-l"><Cartao nome="Aquecimento" sub={`${p.aq.nome}${p.aq.leve ? ' e uma série leve' : ''}`} valor={p.aq.min} on={ab === 'aq'} abre={abre('aq')}>
    <Tipo rotulo="Como aquecer" l={AQUECE} v={p.aq.nome} por={(nome) => poe({ aq: { ...p.aq, nome } })} /><Min rotulo="minutos de aquecimento" v={p.aq.min} por={(min) => poe({ aq: { ...p.aq, min } })} a={2} b={20} />
    <div className="ajuste leve-p"><span>Uma série leve<small>Do primeiro exercício, dentro desse tempo</small></span><span className="so-chave"><Switch checked={p.aq.leve} label="Uma série leve do primeiro exercício" onChange={(leve) => poe({ aq: { ...p.aq, leve } })} /></span></div>
    <div className="ex-ac"><Tirar nome="aquecimento" tirar={() => tira({ aq: null }, 'Aquecimento saiu')} /></div></Cartao></ol>
    : <div className="mais-b sem-m"><button className="lk" onClick={() => novo('aq', { aq: aquecePadrao(itens) })}><Plus />Aquecimento</button></div>;
  const tem = p.fim || p.al.length || p.resp, sug = () => sugere(itens, Math.max(3, p.al.length));
  return <>{tem ? <ol className="edit-l">
    {p.fim && <Cartao nome={p.fim.nome} sub="Para baixar o ritmo" valor={p.fim.min} on={ab === 'fim'} abre={abre('fim')}><Tipo rotulo="Como terminar" l={CAMINHA} v={p.fim.nome} por={(nome) => poe({ fim: { ...p.fim, nome } })} /><Min rotulo="minutos no final" v={p.fim.min} por={(min) => poe({ fim: { ...p.fim, min } })} a={1} b={30} /><div className="ex-ac"><Tirar nome={p.fim.nome.toLowerCase()} tirar={() => tira({ fim: null }, `${p.fim.nome} saiu`)} /></div></Cartao>}
    {p.al.length > 0 && <Cartao nome="Alongar" sub={p.al.map(curto).join(', ')} valor={p.al.length} on={ab === 'al'} abre={abre('al')}><ul className="al-l">{p.al.map((n) => <li key={n}><span>{n}</span><button aria-label={`Tirar ${n}`} onClick={() => tira({ al: p.al.filter((x) => x !== n) }, `${n} saiu`)}><X /></button></li>)}</ul>
      <div className="ex-ac"><button className="lk" onClick={() => setFolha(true)}><ListPlus />Escolher</button><button className="lk" onClick={() => tira({ al: sug() }, 'Alongamentos escolhidos pelos músculos da ficha')}><Sparkles />Sugerir de novo</button><Tirar nome="alongamentos" tirar={() => tira({ al: [] }, 'Alongamentos saíram')} /></div></Cartao>}
    {p.resp > 0 && <Cartao nome="Respirar" sub="Para o corpo acalmar" valor={p.resp} on={ab === 'resp'} abre={abre('resp')}><Min rotulo="minutos respirando" v={p.resp} por={(resp) => poe({ resp })} a={1} b={10} /><div className="ex-ac"><Tirar nome="respiração" tirar={() => tira({ resp: 0 }, 'Respiração saiu')} /></div></Cartao>}</ol> : null}
    {(!p.al.length || !p.resp || !p.fim) && <div className={`mais-b ${tem ? '' : 'sem-m'}`}>{!p.fim && <button className="lk" onClick={() => novo('fim', { fim: caminhaPadrao(itens) })}><Plus />Caminhada</button>}{!p.al.length && <button className="lk" onClick={() => novo('al', { al: sug() })}><Plus />Alongar</button>}{!p.resp && <button className="lk" onClick={() => novo('resp', { resp: 1 })}><Plus />Respirar</button>}</div>}
    {folha && <Folha titulo="Alongamentos" fechar={() => setFolha(false)}><p className="nota sem">Cada um dura 1 minuto.</p><ul className="cat">{ALONGA.map((x) => { const on = p.al.includes(x.nome); return <li key={x.nome}><button aria-pressed={on} onClick={() => poe({ al: on ? p.al.filter((n) => n !== x.nome) : [...p.al, x.nome] })}><span><b>{x.nome}</b><small>{x.mus.map((k) => MUSCLES[k]).join(' e ')}</small></span><i>{on ? <Check /> : <Plus />}</i></button></li>; })}</ul><div className="folha-f"><Principal className="largo" onClick={() => setFolha(false)}>{p.al.length ? `Pronto, ${p.al.length} na ficha` : 'Fechar'}</Principal></div></Folha>}</>;
}
