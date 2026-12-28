import React, { useEffect, useRef, useState } from 'react';
import { Check, FastForward, Pause, Play, SkipForward, Square, Undo2 } from 'lucide-react';
import { relogio } from './metricas';
import { Calmo, CorpoPerto, Principal } from './pecas';
import { Folha } from './Treinos';
import { Anel2, liga, toca, Topo, useAgora, useFoco } from './Tempo';
import * as P from './preparo';

const dura = (x) => (x.leve ? 'leve' : relogio(x.seg)), dito = (x) => (x.leve ? `${x.leve} ${x.un}` : x.seg % 60 ? relogio(x.seg) : `${x.seg / 60} min`);
/** Aquecimento ou final, um passo por vez, na mesma tela das séries.  */
export function TelaPassos({ s, muda, sair, sai, total, encerra, pausar }) {
  const vivo = useAgora(), agora = s.paradaEm ?? vivo, x = P.atual(s), g = P.grupo(s), l = s[g], anda = s.pIni !== null, f = P.falta(s, agora), n = l.find((y, i) => i !== s.pas && !y.ok), [erro, setErro] = useState(null), [folha, setFolha] = useState(false), chave = `${s.fase}${s.pas}`, pri = useFoco(chave), faixa = useRef(null);
  const dois = P.segundoLado(s, agora), lado = useRef(dois), aq = s.fase === 'aquece', longo = x.seg > 120, m = longo ? 60 : 15;
  useEffect(() => { if (dois && !lado.current && anda) toca([740, 740]); lado.current = dois; }, [dois, anda]);
  useEffect(() => { if (!erro) return undefined; const t = setTimeout(() => setErro(null), 7000); return () => clearTimeout(t); }, [erro]);
  useEffect(() => { const r = faixa.current, e = r?.children[s.pas]; if (e) r.scrollLeft = e.offsetLeft - (r.clientWidth - e.clientWidth) / 2; }, [s.pas]); // o passo de agora fica à vista
  const com = (txt, fn) => { const a0 = s; muda(fn); setErro({ txt, f: () => muda(() => a0) }); }, titulo = aq ? 'Aquecimento' : 'Final';
  const vai = () => { liga(); muda((a) => (x.leve ? P.pronto(a, Date.now(), sai) : a.pIni === null ? P.inicia(a, Date.now()) : P.para(a, Date.now()))); };
  return <div className={`fazer passos p-${s.fase}`}>
    <section className="fz-foto"><Topo s={s} sair={sair} total={total(s, agora)} passo={[s.pas + 1, l.length]} abrir={() => setFolha(true)} oQue={`${titulo}, passo`} />
      <CorpoPerto key={chave} principais={x.mus[0]} apoio={x.mus[1]} />
      <div className="fz-n"><p>{x.sobre || titulo}</p><h1>{x.nome}</h1><p className="fz-como">{x.como}</p></div></section>
    <div className="fz-c"><section className="cartao fz-card"><ol className="fz-s" ref={faixa} aria-label={`Passos: ${titulo.toLowerCase()}`}>{l.map((y, i) => <li key={i} className={i === s.pas ? 'ag' : y.ok ? 'ok' : ''} aria-current={i === s.pas ? 'step' : undefined} aria-label={`${y.nome}, ${dito(y)}${y.ok ? (y.feito ? ', feito' : ', pulado') : ''}`}><small>{y.feito ? <Check /> : null}{i + 1}</small>{y.ok && !y.feito ? 'pulado' : dura(y)}</li>)}</ol>
      <p className="sr-only" role="status">{erro?.txt}</p><p className="sr-only" aria-live="polite">{`${titulo}. ${x.nome}, ${dito(x)}${dois ? '. Troque de lado' : ''}`}</p>
      <div className="fz-m">{x.leve ? <p className="p-leve"><b>{x.leve}</b><span>{x.un}</span></p> : <Anel2 parte={f / (x.seg * 1000)} valor={relogio(Math.ceil(f / 1000))} sob={!anda ? (x.fez ? 'em pausa' : 'duração') : x.lados ? (dois ? 'lado 2' : 'lado 1') : 'faltam'} rotulo={`Faltam ${Math.ceil(f / 1000)} segundos`} passo={longo ? ['Tirar 1 minuto', 'Pôr mais 1 minuto', '−1', '+1'] : ['Tirar 15 segundos', 'Pôr mais 15 segundos', '−15', '+15']} menos={() => muda((a) => P.ajusta(a, -m, Date.now()))} mais={() => muda((a) => P.ajusta(a, m, Date.now()))} />}</div>
      <p className="fz-u">{dois && anda ? <b>Troque de lado</b> : n ? <>Depois: <b>{n.nome.replace(/^Alongamento de /, 'alongar ')}{n.leve ? ', leve' : ''}</b></> : aq ? <>Depois: <b>as séries</b></> : <b>Último passo</b>}</p>
      <div className="fz-b" ref={pri}><Principal className="largo" icon={x.leve ? <Check /> : anda ? <Pause /> : <Play />} onClick={vai}>{x.leve ? 'Pronto' : anda ? 'Pausar' : x.fez ? 'Continuar' : 'Começar'}</Principal></div></section>
      <div className="fz-a"><button onClick={() => { liga(); com('Passo pulado', (a) => P.pula(a, Date.now(), sai)); }}><SkipForward />Pular</button>{erro ? <button className="volta-a" aria-label={`Desfazer: ${erro.txt}`} onClick={() => { erro.f(); setErro(null); }}><Undo2 />Desfazer</button> : <button onClick={() => muda((a) => P.tudo(a, Date.now(), sai))}><FastForward />{aq ? 'Ir para as séries' : 'Ir para o resumo'}</button>}</div></div>
    {folha && <Folha titulo={titulo} fechar={() => setFolha(false)}><ListaPassos s={s} g={g} ir={(i) => { muda((a) => P.irPasso(P.para(a, Date.now()), g, i, Date.now())); setFolha(false); }} /><div className="folha-f"><Calmo className="largo" icon={<Square />} onClick={() => { setFolha(false); encerra(); }}>Encerrar treino</Calmo><Calmo className="largo" icon={<Pause />} onClick={() => { setFolha(false); pausar(); }}>Pausar treino</Calmo></div></Folha>}</div>;
}
/** Passos em lista. Quem já fez fica marcado; o pulado pode ser feito. */
export const ListaPassos = ({ s, g, ir }) => <ol className="fz-l">{s[g].map((x, i) => { const on = P.emPasso(s) && P.grupo(s) === g && s.pas === i; return <li key={i}><button aria-current={on ? 'step' : undefined} disabled={x.feito || on} onClick={() => ir(i)}><i className={x.feito ? 'ok' : ''}>{x.feito ? <Check /> : i + 1}</i><span><b>{x.nome}</b><small>{x.ok && !x.feito ? 'pulado. ' : ''}{dito(x)}</small></span><em>{on ? 'agora' : x.feito ? 'feito' : 'fazer já'}</em></button></li>; })}</ol>;
/** O relógio dos passos vale em qualquer tela: avisa no fim de cada um. */
export function usePassos(s, muda, agora, passa, dormiu) {
  useEffect(() => { if (dormiu || !P.venceu(s, agora)) return; const r = passa(s, Date.now()); toca(P.emPasso(r) ? [660, 880] : [880, 660, 880]); muda((a) => passa(a, Date.now())); }, [agora, s, muda, passa, dormiu]);
}
export const resumoPasso = (s, agora) => { const x = P.atual(s); return { nome: x.leve ? `${x.nome}, leve` : x.nome, texto: s.pIni !== null ? `faltam ${relogio(Math.ceil(P.falta(s, agora) / 1000))}` : s.fase === 'aquece' ? 'no aquecimento' : 'no final' }; };
/** O que foi feito antes e depois, no resumo e no registro. */
export const Preparo = ({ r }) => { const l = [...(r.antes || []), ...(r.depois || [])]; return l.length ? <section className="cartao"><h2>{!r.depois ? 'Aquecimento' : !r.antes ? 'Final' : 'Aquecimento e final'}</h2><ul className="prep">{l.map((x, i) => <li key={i}><b>{x.nome}</b><span>{x.seg === null ? 'feita' : relogio(x.seg)}</span></li>)}</ul></section> : null; };
