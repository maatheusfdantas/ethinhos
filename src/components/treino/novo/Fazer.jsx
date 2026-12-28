import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Droplets, Minus, Pause, Play, Plus, SkipForward, Square, Trophy, Undo2 } from 'lucide-react';
import { MUSCLES } from '../musculos';
import { sugerirHabitoDoTreino } from '../TreinoAtivo';
import { base, comoDe, musDe, nomeDe, novoItem } from './exercicios';
import { anterior, fmt, musculosDe, recordes, relogio, resumo } from './metricas';
import { Calmo, Cena, Claro, Corpo, CorpoPerto, DoisTons, Escala, Principal } from './pecas';
import { Catalogo, Folha } from './Treinos';
import { aoTopo, liga, tempo, toca, Topo, useAcesa, useAgora } from './Tempo';
import * as S from './sessao';
import * as P from './preparo';
import { ListaPassos, Preparo, resumoPasso, TelaPassos, usePassos } from './Passos';

const dizer = (q) => (q.seg ? `${q.seg} s` : q.kg ? `${fmt(q.kg)} kg × ${q.reps}` : `${q.reps} rep`), curto = (q) => (q.seg ? `${q.seg} s` : q.kg ? `${fmt(q.kg)} × ${q.reps}` : `${q.reps}`);
/** Séries iguais viram uma frase só; diferentes ficam em lista, sem quebrar um par no meio. */
const JuntaS = ({ l }) => (l.length > 1 && l.every((q) => curto(q) === curto(l[0])) ? <>{l.length} séries de {l[0].seg ? `${l[0].seg} s` : l[0].reps}{l[0].kg ? ` com ${fmt(l[0].kg)} kg` : ''}</> : l.map((q, i) => <React.Fragment key={i}>{i ? ', ' : ''}<span className="junto">{curto(q)}</span></React.Fragment>));
const lista = (l) => l.map((q, i) => (i ? MUSCLES[q].toLowerCase() : MUSCLES[q])).join(', ').replace(/ \([^)]*\)/g, '').replace(/, ([^,]*)$/, ' e $1');
/** Número grande com menos e mais. Tocar no número deixa digitar. */
export function Valor({ nome, un, v, por, menos, mais, inteiro, casa = 4 }) {
  const [txt, set] = useState(null), digita = (t) => { set(t); const n = parseFloat(t.replace(',', '.')); if (Number.isFinite(n)) por(Math.max(0, Math.min(inteiro ? 999 : 600, inteiro ? Math.round(n) : Math.round(n * casa) / casa))); }; // vale a cada tecla: tocar em Concluir com o teclado aberto não perde o número
  return <div className="valor"><label><input inputMode={inteiro ? 'numeric' : 'decimal'} aria-label={nome} placeholder="–" value={txt ?? (v === null ? '' : fmt(v))} onFocus={(e) => { set(v === null ? '' : fmt(v).replace('.', '')); requestAnimationFrame(() => e.target.select()); }} onChange={(e) => digita(e.target.value.replace(/[^0-9,.]/g, ''))} onBlur={() => set(null)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /><span aria-hidden="true">{un}</span></label><div><button aria-label={`Diminuir ${nome}`} disabled={v === null || v <= (inteiro ? 1 : 0)} onClick={menos}><Minus /></button><button aria-label={`Aumentar ${nome}`} onClick={mais}><Plus /></button></div></div>;
}
const Valores = ({ x, m, por }) => <div className={`valores ${x.seg || !x.carga ? 'um' : ''}`}>{x.seg ? <Valor nome="segundos" un="segundos" inteiro v={m.seg} por={(seg) => por({ seg: Math.max(1, seg) })} menos={() => por({ seg: Math.max(5, m.seg - 5) })} mais={() => por({ seg: m.seg + 5 })} />
  : <>{x.carga && <Valor nome="carga em quilos" un="kg" v={m.kg} por={(kg) => por({ kg })} menos={() => por({ kg: S.passoKg(m.kg, -1) })} mais={() => por({ kg: S.passoKg(m.kg, 1) })} />}<Valor nome="repetições" un="repetições" inteiro v={m.reps} por={(reps) => por({ reps: Math.max(1, reps) })} menos={() => por({ reps: Math.max(1, m.reps - 1) })} mais={() => por({ reps: m.reps + 1 })} /></>}</div>;

function Series({ s, muda }) {
  const x = s.itens[s.at], n = Math.max(x.series, x.feitas.length);
  return <div className="fz-s" role="group" aria-label={`Séries de ${nomeDe(x)}`}>{Array.from({ length: n }, (_, i) => { const q = x.feitas[i], ag = i === x.feitas.length && !s.corr; return q ? <button key={i} aria-pressed={s.corr?.i === i} aria-label={`Série ${i + 1}, ${dizer(q)}. Corrigir`} className="ok" onClick={() => muda((a) => S.corrige(a, i))}><small><Check />{i + 1}</small>{curto(q)}</button> : <span key={i} className={ag ? 'ag' : ''}><small>{i + 1}</small>{ag ? (s.fase === 'pausa' ? 'a seguir' : 'agora') : ''}</span>; })}</div>;
}
/** O anel anda pelo relógio, não por contagem: volta certo mesmo com a tela apagada. */
function Pausa({ s, muda, agora }) {
  const tot = Math.max(1, s.pausaAte - s.pausaIni), f = Math.max(0, s.pausaAte - agora), C = 2 * Math.PI * 92, x = s.itens[s.at], outro = !x.feitas.length;
  return <div className="pausa"><button aria-label="Tirar 15 segundos da pausa" onClick={() => muda((a) => S.maisPausa(a, -15, Date.now()))}>−15</button>
    <div className="pausa-a" role="timer" aria-label={`Faltam ${Math.ceil(f / 1000)} segundos de pausa`}><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" /><circle cx="100" cy="100" r="92" className="on" transform="rotate(-90 100 100)" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(1, f / tot)) }} /></svg><b>{relogio(Math.ceil(f / 1000))}</b><small>{outro ? 'troca' : 'pausa'}</small></div>
    <button aria-label="Pôr mais 15 segundos na pausa" onClick={() => muda((a) => S.maisPausa(a, 15, Date.now()))}>+15</button></div>;
}
function Exercicios({ s, muda, fechar, encerra }) {
  const passo = (g, t) => s[g]?.length > 0 && <section className="fz-g"><h3>{t}</h3><ListaPassos s={s} g={g} ir={(i) => { muda((a) => P.irPasso(a, g, i, Date.now())); fechar(); }} /></section>;
  return <Folha titulo="Exercícios de hoje" fechar={fechar}>{passo('antes', 'Aquecimento')}<ol className="fz-l">{s.itens.map((x, i) => { const ok = !x.pulado && x.feitas.length >= x.series; return <li key={x.aid}><button aria-current={i === s.at ? 'step' : undefined} onClick={() => { if (i !== s.at) muda((a) => S.irPara(a, i, Date.now())); fechar(); }}><i className={ok ? 'ok' : ''}>{ok ? <Check /> : i + 1}</i><span><b>{nomeDe(x)}</b><small>{x.pulado ? 'pulado. ' : ''}{x.feitas.length ? <JuntaS l={x.feitas} /> : `${x.series} × ${x.seg ? `${x.seg} s` : x.reps}`}</small></span><em>{i === s.at ? 'agora' : ok ? 'mais uma' : x.feitas.length || x.pulado ? 'continuar' : 'fazer já'}</em></button></li>; })}</ol>{passo('depois', 'Final')}<div className="folha-f"><Calmo className="largo" icon={<Square />} onClick={encerra}>Encerrar treino</Calmo></div></Folha>;
}

export function Fazer({ s, muda, hist, sair, guardar, descartar, pausar, continuar, onAgua, mlCopo, habitos }) {
  // desfazer fica na linha dos botões: um aviso flutuante cobriria o exercício ou as ações
  const [erro, setErro] = useState(null), avisa = (txt, f) => setErro({ txt, f }); useEffect(() => { if (!erro) return undefined; const t = setTimeout(() => setErro(null), 7000); return () => clearTimeout(t); }, [erro]);
  const vivo = useAgora(), agora = s.paradaEm ?? vivo, [folha, setFolha] = useState(null), [foco, setFoco] = useState(null), fase = useRef(s.fase), x = s.itens[s.at], nome = nomeDe(x), k = x.feitas.length, m = s.corr || s.mao, por = (o) => muda((a) => (a.corr ? S.comCorr(a, o) : S.comMao(a, o))), dormiu = S.parado(s, agora), u = x.ult?.[Math.min(k, x.ult.length - 1)];
  useAcesa(); usePassos(s, muda, agora, S.passa, dormiu);
  useEffect(() => { if (!dormiu && s.fase === 'pausa' && agora >= s.pausaAte) { toca(); muda((a) => S.passa(a, Date.now())); } }, [agora, s, dormiu, muda]);
  // o foco do teclado acompanha a ação principal
  const pri = useRef(null); useEffect(() => { if (fase.current !== s.fase) { fase.current = s.fase; aoTopo(); pri.current?.querySelector('button')?.focus({ preventScroll: true }); } }, [s.fase]);
  if (s.fase === 'fim') return <Fim {...{ s, muda, hist, guardar, descartar, habitos }} />;
  const encerra = () => { setFolha(null); if (S.feitasDe(s)) muda((a) => S.encerrar(P.emPasso(a) ? P.para(a, Date.now()) : a, Date.now())); else descartar(); };
  const dorme = dormiu && <Folha baixa titulo="Ainda está treinando?" fechar={() => muda((a) => S.retomar(a, Date.now()))}><p>Faz {Math.round((agora - s.toque) / 60e3)} minutos que nada foi registrado. Esse tempo não entra na conta.</p><div className="folha-f"><Principal className="largo" onClick={() => muda((a) => S.retomar(a, Date.now()))}>Continuar treino</Principal>{S.feitasDe(s) > 0 && <Calmo className="largo" onClick={() => muda((a) => S.encerrar(a, a.toque))}>Encerrar com o que fiz</Calmo>}</div></Folha>;
  const parado = s.paradaEm && <Folha baixa titulo="Treino pausado" fechar={continuar}><p className="parado"><b>{tempo(agora - s.ini)}</b>O relógio está parado. Nada se perde se você fechar o app.</p><div className="folha-f"><Principal className="largo" icon={<Play />} onClick={continuar}>Continuar treino</Principal><Calmo className="largo" onClick={sair}>Sair da tela</Calmo></div></Folha>;
  if (P.emPasso(s)) return <><TelaPassos {...{ s, muda, sair, encerra, pausar }} sai={S.sai} total={(a, t) => t - a.ini} />{dorme}{parado}</>;
  const feito = () => { liga(); muda((a) => S.concluir(a, Date.now())); }, tot = s.itens.length, conta = s.segura ? Math.floor((agora - s.segura) / 1000) : 0;
  const prox = [...s.itens.slice(s.at + 1), ...s.itens.slice(0, s.at)].find((y) => !y.pulado && y.feitas.length < y.series);
  const troca = (id) => { const n = novoItem(id); muda((a) => S.trocar(a, n.seg || x.seg ? n : { ...n, reps: x.reps, desc: x.plan || n.desc }, hist, Date.now())); setFolha(null); setErro(null); };
  return <div className={`fazer f-${s.fase}`}>
    <section className="fz-foto"><Topo s={s} sair={sair} total={agora - s.ini} passo={[s.at + 1, tot]} abrir={() => setFolha('lista')} oQue="Exercício" />
      <CorpoPerto key={x.id} principais={musDe(x)[0]} apoio={musDe(x)[1]} />
      <div className="fz-n">{s.fase === 'pausa' && !k && <p>Agora vem</p>}<h1>{nome}</h1>{comoDe(x) && <p className="fz-como">{comoDe(x)}.</p>}{musDe(x)[0].length > 0 && <p className="fz-mu"><span><i className="n4" />{lista(musDe(x)[0])}</span>{musDe(x)[1].length > 0 && <span className="ap"><i className="n2" />Ajuda: {lista(musDe(x)[1]).toLowerCase()}</span>}</p>}</div>
      <div className="fz-p" aria-hidden="true">{s.itens.map((y, i) => <i key={i} className={i === s.at ? 'on' : ''}><u style={{ transform: `scaleX(${y.pulado ? 0 : Math.min(1, y.feitas.length / y.series)})` }} /></i>)}</div></section>
    <div className="fz-c"><section className="cartao fz-card"><Series s={s} muda={muda} />
      <p className="sr-only" role="status">{erro?.txt}</p><p className="sr-only" aria-live="polite">{s.fase === 'pausa' ? `Pausa. Depois, ${nome}, série ${k + 1}` : `${nome}, série ${k + 1} de ${Math.max(x.series, k + 1)}`}</p>
      <div className="fz-m">{s.corr ? <Valores x={x} m={m} por={por} /> : s.fase === 'pausa' ? <Pausa s={s} muda={muda} agora={agora} /> : s.segura ? <div className="pausa"><div className="pausa-a segura" role="timer"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" /><circle cx="100" cy="100" r="92" className="on" transform="rotate(-90 100 100)" style={{ strokeDasharray: 578, strokeDashoffset: 578 * (1 - Math.min(1, conta / m.seg)) }} /></svg><b>{relogio(conta)}</b><small>{conta >= m.seg ? 'passou da meta' : `meta ${m.seg} s`}</small></div></div> : <Valores x={x} m={m} por={por} />}</div>
      <p className="fz-u">{s.corr ? `Corrigindo a série ${s.corr.i + 1}` : s.fase === 'pausa' ? <>Depois: série {k + 1}, <b>{dizer({ ...s.mao, seg: x.seg ? s.mao.seg : 0 })}</b></> : x.carga && !m.kg ? 'Sem carga, não soma no peso movido.' : u ? <>Última vez, série {Math.min(k + 1, x.ult.length)}: <b>{dizer(u)}</b></> : 'Primeira vez neste exercício.'}</p>
      {s.fase === 'pausa' && !s.corr && onAgua && <button className="lk fz-l1" onClick={onAgua}><Droplets />Bebi {mlCopo} ml</button>}{s.fase === 'serie' && !s.corr && !x.seg && !x.carga && <button className="lk fz-l1" onClick={() => muda(S.comCarga)}><Plus />Pôr carga</button>}
      <div className="fz-b" ref={pri}>{s.corr ? <div className="fz-2"><Calmo onClick={() => { const a0 = s; muda(S.apagaSerie); avisa('Série apagada', () => muda(() => ({ ...a0, corr: null }))); }}>Apagar série</Calmo><Principal onClick={() => muda(S.guardaCorr)}>Guardar</Principal></div> : s.fase === 'pausa' ? <Principal className="largo" icon={<SkipForward />} onClick={() => { liga(); muda((a) => S.pularPausa(a, Date.now())); }}>Começar já</Principal> : x.seg ? (s.segura ? <Principal className="largo" icon={<Square />} onClick={() => muda((a) => S.concluir(a, Date.now(), Math.max(1, Math.round((Date.now() - a.segura) / 1000))))}>Parar e registrar</Principal> : <Principal className="largo" icon={<Play />} onClick={() => { liga(); muda((a) => ({ ...a, segura: Date.now(), toque: Date.now() })); }}>Começar a contar</Principal>) : <Principal className="largo" icon={<Check />} onClick={feito}>{`Concluir série ${k + 1}`}</Principal>}</div></section>
      <div className="fz-a"><button onClick={() => { setFoco(musDe(x)[0][0] || null); setFolha('troca'); }}><ArrowLeftRight />Trocar</button><button onClick={() => { const a0 = s; muda((a) => S.pular(a, Date.now())); avisa(`${nome} ficou de fora`, () => muda(() => a0)); }}><SkipForward />Pular</button>{erro ? <button className="volta-a" aria-label={`Desfazer: ${erro.txt}`} onClick={() => { erro.f(); setErro(null); }}><Undo2 />Desfazer</button> : <button onClick={pausar}><Pause />Pausar</button>}</div>{prox && <p className="fz-d">Depois vem <b>{nomeDe(prox)}</b>, {prox.series} × {prox.seg ? `${prox.seg} s` : prox.reps}</p>}</div>
    {folha === 'lista' && <Exercicios s={s} muda={muda} fechar={() => setFolha(null)} encerra={encerra} />}
    {folha === 'troca' && <Folha titulo={`Trocar ${nome.toLowerCase()} por`} fechar={() => setFolha(null)}><p className="nota sem">Os marcados já estão no treino de hoje.</p><Catalogo foco={foco} setFoco={setFoco} tem={(id) => s.itens.some((y) => base(y.id) === id)} tocar={(id, on) => !on && troca(id)} /></Folha>}
    {dorme}{parado}</div>;
}
const SENTIU = [['facil', 'Fácil'], ['certo', 'Na medida'], ['dificil', 'Difícil']];
function Fim({ s, muda, hist, guardar, descartar, habitos = [] }) {
  const pend = habitos.filter((h) => !h.completed), [hab, setHab] = useState(() => sugerirHabitoDoTreino(habitos)?.id || null), tit = useRef(null); useEffect(() => { aoTopo(); tit.current?.focus({ preventScroll: true }); }, []);
  const r = S.registro(s); if (!r) return <div className="miolo topo-m"><h1>Nada registrado</h1><p>Você apagou as séries deste treino.</p><div className="acoes"><Principal onClick={() => muda((a) => S.voltaAoTreino(a, Date.now()))}>Voltar ao treino</Principal><Calmo onClick={descartar}>Descartar</Calmo></div></div>;
  const m = resumo(r), ant = anterior(hist, r), a = ant && resumo(ant), rec = recordes(hist, r), fora = s.itens.filter((x) => !x.feitas.length).map((x) => nomeDe(x)), d = a ? m.volume - a.volume : 0, comKg = m.volume > 0, volta = () => muda((x) => S.voltaAoTreino(x, Date.now())), guarda = () => guardar(hab);
  return <><section className="cabeca fim-c"><Cena mod={s.ficha.capa} /><div><span /><div><p>{fora.length ? 'Treino encerrado' : 'Treino completo'}</p><h1 ref={tit} tabIndex={-1}><DoisTons t={s.ficha.nome} /></h1><div className="acoes"><Principal icon={<Check />} onClick={guarda}>Guardar treino</Principal><Claro onClick={volta}>{fora.length ? 'Continuar' : 'Mais uma série'}</Claro></div></div></div></section>
    <div className="miolo"><section className="cartao fim-n"><div><p className="gigante">{comKg ? fmt(m.volume) : m.series}<small>{comKg ? 'kg movidos' : m.series === 1 ? 'série' : 'séries'}</small></p><p>{fora.length ? `Você fez ${s.itens.length - fora.length} de ${s.itens.length} exercícios.` : a && comKg ? (d === 0 ? 'O mesmo peso da última vez.' : `${fmt(Math.abs(d))} kg ${d > 0 ? 'a mais' : 'a menos'} que na última vez.`) : 'Primeiro registro desta ficha. Os próximos vão comparar com ele.'}</p></div><dl>{[[m.min, 'min'], [m.series, m.series === 1 ? 'série' : 'séries'], [m.reps, m.reps === 1 ? 'repetição' : 'repetições']].map(([v, t]) => <div key={t}><dt>{t}</dt><dd>{t === 'min' && !v ? '<1' : fmt(v)}</dd></div>)}</dl></section>
      {rec.length > 0 && <section className="cartao"><h2>{rec.length > 1 ? `${rec.length} recordes de carga` : 'Um recorde de carga'}</h2><ul className="recs">{rec.map((x) => <li key={x.id}><Trophy /><span>{nomeDe(x)}<small>antes, {fmt(x.antes)} kg</small></span><b>{fmt(x.kg)} kg</b></li>)}</ul></section>}
      <section className="cartao"><h2>Como foi?</h2><div className="resps tres-r">{SENTIU.map(([k, n]) => <button key={k} aria-pressed={s.sentiu === k} onClick={() => muda((x) => ({ ...x, sentiu: x.sentiu === k ? null : k }))}>{n}</button>)}</div></section>
      {pend.length > 0 && <section className="cartao"><h2>Marcar um hábito</h2><div className="resps">{pend.map((h) => <button key={h.id} aria-pressed={hab === h.id} onClick={() => setHab(h.id)}>{h.title}</button>)}<button aria-pressed={!hab} onClick={() => setHab(null)}>Nenhum</button></div></section>}
      <section className="cartao"><h2>O que você trabalhou</h2><div className="corpo-duo"><div><Corpo val={musculosDe([r])} /><Escala /></div><ul className="fim-l">{r.itens.map((x) => <li key={x.id}><b>{nomeDe(x)}</b><span><JuntaS l={x.feitas} /></span></li>)}{fora.length > 0 && <li className="fora"><b>Ficou de fora</b><span>{fora.join(', ')}</span></li>}</ul></div></section>
      <Preparo r={r} />
      <div className="fim-a"><Principal icon={<Check />} onClick={guarda}>Guardar treino</Principal><button className="lk" onClick={descartar}>Descartar treino</button></div></div></>;
}
/** O treino aberto acompanha a pessoa pelas outras telas. */
export function EmAndamento({ s, muda, abrir }) {
  const vivo = useAgora(500), agora = s.paradaEm ?? vivo, x = s.itens[s.at], p = s.fase === 'pausa' && agora < s.pausaAte, e = P.emPasso(s) && resumoPasso(s, agora); usePassos(s, muda, agora, S.passa, S.parado(s, agora));
  useEffect(() => { if (s.fase === 'pausa' && agora >= s.pausaAte && !S.parado(s, agora)) { toca(); muda((a) => S.passa(a, Date.now())); } }, [agora, s, muda]);
  return <button className="andando" onClick={abrir}><i className={p ? 'p' : ''} aria-hidden="true" /><span><b>{s.paradaEm ? s.ficha.nome : e ? e.nome : s.fase === 'fim' ? s.ficha.nome : nomeDe(x)}</b><small>{s.paradaEm ? 'Treino pausado' : e ? e.texto : s.fase === 'fim' ? 'Falta guardar o treino' : p ? `pausa, faltam ${relogio(Math.ceil((s.pausaAte - agora) / 1000))}` : `série ${Math.min(x.feitas.length + 1, Math.max(x.series, x.feitas.length + 1))}`}</small></span><em>{s.fase === 'fim' ? 'Ver resumo' : 'Voltar'}</em></button>;
}
