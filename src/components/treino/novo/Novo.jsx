import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Copy, Pencil, Play, Plus } from 'lucide-react';
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast';
import { normalizeFicha } from '../../espacos/FichaEditor';
import { temaAtual, ouvirTema } from './tema';
import { AvisoDaFila } from '../AvisoDaFila';
import { loadBiblioteca } from '../bibliotecaApi';
import * as fila from '../filaTreino';
import { treinoApi } from '../treinoApi';
import '../../../styles/treino.css';
import './estilo.css';
import { base, registraServidor, SEML } from './exercicios';
import { copia, daAtribuicao, diasDe, feitasNaSemana, novaFicha, ocorrencias, paraApp, paraTela } from './fichaApp';
import { proxima } from './fichas';
import { segunda, topo } from './metricas';
import { conteudoDe, deServidor, diferencas, extraDe, refDe, sincroniza } from './ponte';
import { comHist, continuaTudo, feitasDe, fimDe, pausaTudo } from './sessao';
import { diaSem } from './util';
import { Abas, Cena, Claro, DoisTons, noFim, PORTA, Principal, Voltar } from './pecas';
import { curta, Diario, Hoje, Progresso } from './Inicio';
import { Confirma, Editar, mesaNova, Montar, Pilha, resumoDe, Soltas } from './Treinos';
import { CorpoDaFicha, Fora, Lista, Notas } from './Ficha';
import Telemetria from './Telemetria';
import { EmAndamento, Fazer } from './Fazer';
import { Aparencia, Fundo, useAparencia } from './Fundo';

const SECOES = [['hoje', 'Hoje'], ['fichas', 'Fichas'], ['progresso', 'Progresso'], ['diario', 'Diário']], LIMITE = 100;
const avisa = (t, volta) => { toast.dismiss(); toast(t, volta ? { action: { label: 'Desfazer', onAction: volta } } : undefined); };
/** O treino aberto como a tela o vê (passo do aquecimento, valores na mão, tempos) fica no aparelho, por conta. */
const CHAVE = 'ethos_treino_tela_';
const lido = (conta) => { try { const s = JSON.parse(localStorage.getItem(CHAVE + conta)); return s?.v === 1 && Array.isArray(s.itens) ? s : null; } catch { return null; } };
const guarda = (conta, s) => { try { if (s) localStorage.setItem(CHAVE + conta, JSON.stringify(s)); else localStorage.removeItem(CHAVE + conta); } catch { /* sem espaço: vale só nesta visita */ } };

/** Histórico do servidor, treino aberto e fichas do profissional. */
function useServidor(conta) {
  const naFila = useSyncExternalStore(fila.assinar, fila.situacao), [serv, setServ] = useState({ l: [], pronto: false, erro: '' }), [prof, setProf] = useState([]), [, relido] = useState(0);
  const le = useCallback(async () => {
    const desde = fila.marca();
    treinoApi.atribuidos().then((r) => setProf(r.atribuidos || []), () => {});
    try {
      const [h, o] = await Promise.all([treinoApi.historico(LIMITE, true), treinoApi.aberta()]);
      setServ({ l: h.sessions || [], pronto: true, erro: '' }); fila.conferir(o.session || null, desde);
    } catch (e) { setServ((a) => ({ ...a, pronto: true, erro: a.l.length ? '' : e?.code === 'treino_indisponivel' ? 'O histórico de treinos ainda não está disponível.' : 'Não foi possível carregar os seus treinos agora. Confira a conexão.' })); }
  }, []);
  useEffect(() => { fila.usarConta(conta); if (conta) le(); }, [conta, le]);
  useEffect(() => { loadBiblioteca().then((l) => { registraServidor(l); relido((n) => n + 1); }, () => {}); }, []);
  const vistos = useRef(naFila.enviados); useEffect(() => { if (vistos.current !== naFila.enviados) { vistos.current = naFila.enviados; le(); } }, [naFila.enviados, le]);
  const guardaAqui = useCallback((s) => setServ((a) => ({ ...a, l: [s, ...a.l.filter((x) => x.id !== s.id)] })), []);
  const todos = useMemo(() => { const m = new Map(); [...serv.l, ...naFila.fechadas].forEach((s) => { if (s.status !== 'em_andamento') m.set(s.id, s); }); return [...m.values()].map(deServidor).sort((a, b) => a.quando - b.quando); }, [serv.l, naFila.fechadas]);
  return { naFila, serv, prof, todos, le, guardaAqui };
}

/** O treino aberto. As séries moram na fila; aqui fica o resto da tela, e cada mudança de série vai para a fila. */
function useAberto(conta, naFila, hist, fichaDe) {
  const ref = useRef(null), dono = useRef(null), [aberto, setAberto] = useState(null), ses = naFila.atual;
  const poe = useCallback((s) => { ref.current = s; setAberto(s); guarda(conta, s); }, [conta]);
  useEffect(() => {
    if (dono.current !== conta) { dono.current = conta; ref.current = lido(conta); }
    if (!ses) { if (ref.current) poe(null); else setAberto(null); return; }
    const s = sincroniza(ref.current, ses, hist, Date.now(), fichaDe(refDe(ses)));
    if (s !== ref.current) poe(s); else setAberto(s);
  }, [conta, ses, hist, fichaDe, poe]);
  useEffect(() => { if (ref.current) { const s = comHist(ref.current, hist); if (s !== ref.current) poe(s); } }, [hist, poe]);
  const muda = useCallback((f) => {
    const a = ref.current, b = a && f(a); if (!b || b === a) return; poe(b);
    const s = fila.situacao().atual; if (s?.id !== a.sid) return;
    for (const d of diferencas(a, b)) fila[d.faz](s, d.corpo).catch((e) => avisa(e.message));
  }, [poe]);
  const pausa = useCallback((sim) => { const a = ref.current, s = fila.situacao().atual; if (!a || s?.id !== a.sid) return; poe(sim ? pausaTudo(a, Date.now()) : continuaTudo(a, Date.now())); fila.pausa(s, sim).catch((e) => avisa(e.message)); }, [poe]);
  return { aberto, muda, pausa };
}

/**
 * Treino (tela nova): Hoje, Fichas, Progresso, Diário, editor e o treino passo a passo.
 * Usa as mesmas fichas, a mesma fila e o mesmo servidor da tela antiga: dá para voltar para ela sem perder nada.
 */
export default function Novo({ workouts = [], setWorkouts, onCompleteWorkout, user, habitos = [], onConcluirHabito, onAgua, mlCopo = 250, onTelaAntiga }) {
  const conta = user?.id, { naFila, serv, prof, todos, le, guardaAqui } = useServidor(conta), escuro = useSyncExternalStore(ouvirTema, temaAtual) === 'dark';
  const minhas = useMemo(() => workouts.map(paraTela), [workouts]), doProf = useMemo(() => prof.map(daAtribuicao), [prof]), linhas = useMemo(() => ocorrencias(minhas), [minhas]);
  const fichaDe = useCallback((id) => minhas.find((f) => f.id === id) || doProf.find((f) => f.id === id), [minhas, doProf]);
  const hist = useMemo(() => todos.filter((s) => s.itens.length), [todos]), feitas = useMemo(() => feitasNaSemana(linhas, hist, segunda(Date.now()), diaSem), [linhas, hist]);
  const { aberto, muda, pausa } = useAberto(conta, naFila, hist, fichaDe);
  const [secao, setSecao] = useState('hoje'), [pilha, setPilha] = useState([]), t = pilha.at(-1), [mesa, setMesa] = useState([]), [verD, setVerD] = useState({ so: null, ab: {} }), [pergunta, setPergunta] = useState(null), [ocupado, setOcupado] = useState(false), [corEd, setCorEd] = useState(null), hj = diaSem(Date.now());
  const vai = (f) => { toast.dismiss(); flushSync(f); window.scrollTo?.(0, 0); }, tira = (n) => vai(() => setPilha((p) => (p.at(-1)?.n === n ? p.slice(0, -1) : p))), volta = () => vai(() => setPilha((p) => p.slice(0, -1)));
  const ir = (n, o = {}) => vai(() => { if (SECOES.some(([k]) => k === n)) { setSecao(n); setPilha([]); } else setPilha((p) => [...p, { n, ...o }]); });

  // aviso da fila: o treino foi encerrado em outro aparelho
  const visto = useRef(naFila.aviso?.n || 0); useEffect(() => { if (naFila.aviso && naFila.aviso.n !== visto.current) { visto.current = naFila.aviso.n; avisa(naFila.aviso.texto); } }, [naFila.aviso]);
  useEffect(() => { if (t?.n === 'fazer' && !naFila.atual) setPilha((p) => p.filter((x) => x.n !== 'fazer')); }, [t?.n, naFila.atual]);

  const ficha = t?.n === 'ficha' || t?.n === 'editar' ? fichaDe(t.id) : null, sessao = t?.n === 'sessao' ? todos.find((s) => s.id === t.s) : null;
  const daVez = t?.n === 'editar' ? corEd || ficha : t?.n === 'ficha' ? ficha : t?.n === 'sessao' ? sessao && { ...fichaDe(sessao.ficha), semanas: [{ itens: sessao.itens }] } : t?.n === 'fazer' && aberto ? { cor: aberto.ficha.cor, semanas: [{ itens: aberto.itens }] } : null;
  const doDia = linhas.find((f) => f.dia === hj) || proxima(linhas, hj, feitas)?.f, apar = useAparencia(daVez, t ? null : doDia), { mexe, tom: cor, corDe, ponto } = apar;

  const iniciar = async (f) => {
    if (ocupado) return;
    if (aberto) { ir('fazer'); if (aberto.ficha.id !== (f.fid || f.id)) setTimeout(() => avisa(`${aberto.ficha.nome} ainda está aberto. Guarde ou descarte antes.`), 60); return; }
    if (!f.semanas[0].itens.length) { avisa('Esta ficha está sem exercícios'); return; }
    setOcupado(true);
    try {
      const id = f.fid || f.id, r = await fila.iniciar(f.prof ? { name: f.nome, assignmentId: f.atr.id, content: f.atr.content } : { name: f.nome, workoutRef: id, content: conteudoDe(f) });
      ir('fazer'); if (r.resumed && refDe(r.session) !== id) setTimeout(() => avisa(`${r.session.name} já estava aberto e foi retomado.`), 60);
    } catch (e) { avisa(e?.local ? e.message : e?.code === 'treino_indisponivel' ? 'O treino ainda não está disponível. Tente mais tarde.' : 'Não foi possível iniciar o treino. Confira a conexão.'); } finally { setOcupado(false); }
  };
  const finalizar = async (habito) => {
    const s = aberto, ses = fila.situacao().atual; if (!s || ses?.id !== s.sid || ocupado) return; setOcupado(true);
    const fim = fimDe(s), p = fila.finalizar(ses, { endedAt: new Date(fim).toISOString(), elapsedMs: Math.max(0, fim - s.ini), extra: extraDe(s) });
    vai(() => { setSecao('hoje'); setPilha([]); });
    try { const r = await p; guardaAqui(r.session); onCompleteWorkout?.(s.ficha.nome); if (habito) onConcluirHabito?.(habito); setTimeout(() => toast('Treino guardado', { action: { label: 'Ver detalhes', onAction: () => ir('sessao', { s: r.session.id }) } }), 60); } catch (e) { avisa(e.message); } finally { setOcupado(false); }
  };
  const descarta = () => { const n = aberto ? feitasDe(aberto) : 0, faz = () => { setPergunta(null); const ses = fila.situacao().atual; vai(() => setPilha([])); if (ses) fila.descartar(ses).then(() => avisa('Treino descartado'), (e) => avisa(e.message)); }; if (n) setPergunta({ titulo: 'Descartar este treino?', texto: `${n === 1 ? 'A série feita é apagada' : `As ${n} séries feitas são apagadas`} e não dá para recuperar.`, sim: 'Descartar treino', fazer: faz }); else faz(); };

  /** Só os dias mudam: o resto da ficha fica como está guardado agora. */
  const mudarDias = (l) => setWorkouts((prev) => { const a = prev.map(paraTela), b = diasDe(a, l); return prev.map((w, i) => (b[i] === a[i] ? w : { ...w, scheduledDays: b[i].dias.map((d) => (d + 1) % 7) })); });
  const poe = (f) => { const w = paraApp(f); setWorkouts((prev) => (prev.some((x) => x.id === w.id) ? prev.map((x) => (x.id === w.id ? w : x)) : [...prev, w])); };
  const guardaFicha = async (f) => {
    if (f.prof) { try { await treinoApi.editarAtribuido(f.atr.id, normalizeFicha({ ...f.atr.content, exercises: paraApp(f).exercises })); await le(); tira('editar'); setTimeout(() => avisa('Sua cópia foi guardada'), 60); return true; } catch (e) { avisa(e.message); return false; } }
    const faz = () => { poe(f); tira('editar'); setTimeout(() => avisa('Ficha atualizada'), 60); }, agora = workouts.find((w) => w.id === f.id);
    if (!agora || JSON.stringify(agora) === JSON.stringify(f.app)) { faz(); return true; }
    return new Promise((ok) => { setPergunta({ titulo: 'Esta ficha mudou em outro aparelho', texto: 'Guardar agora troca a versão de lá pela que está nesta tela.', sim: 'Guardar a desta tela', fazer: () => { setPergunta(null); faz(); ok(true); }, nao: () => ok(false) }); });
  };
  const apaga = (f) => setPergunta({ titulo: `Excluir ${f.nome}?`, texto: 'A ficha sai da semana e da agenda. Os treinos já feitos continuam no diário.', sim: 'Excluir ficha', fazer: () => { setPergunta(null); vai(() => { setPilha((p) => p.filter((x) => x.id !== f.id)); setWorkouts((prev) => prev.filter((w) => w.id !== f.id)); }); setTimeout(() => avisa(`${f.nome} foi excluída`), 60); } });
  const copiar = (f) => { const c = copia(f); poe(c); vai(() => setPilha([{ n: 'ficha', id: c.id }])); setTimeout(() => avisa('Cópia feita. Escolha os dias dela em Editar.'), 60); };
  const criar = (dia) => { const ocup = linhas.map((f) => f.dia); setMesa([mesaNova(ocup, dia)]); ir('montar'); };
  const guardaMesa = (l) => { setWorkouts((prev) => [...prev, ...l.map((x) => paraApp(novaFicha({ nome: x.nome, dias: [x.dia], desc: x.desc, antes: x.antes, depois: x.depois, semanas: x.semanas })))]); vai(() => { setSecao('fichas'); setPilha([]); }); setTimeout(() => avisa(l.length === 1 ? 'Ficha guardada' : `${l.length} fichas guardadas`), 60); };
  /** A pausa média passou da planejada: a ficha passa a pedir a que a pessoa já faz. */
  const aplicar = (p) => {
    const antes = workouts, novas = minhas.map((f) => { if (!f.semanas[0].itens.some((x) => base(x.id) === p.id)) return null; const por = { ...f.desc.por }, itens = f.semanas[0].itens.map((x) => { if (base(x.id) !== p.id) return x; const v = Math.round(((por[x.id] ?? f.desc.geral ?? x.desc) + p.extra) / 15) * 15; if (por[x.id] !== undefined || f.desc.geral !== null) { por[x.id] = v; return x; } return { ...x, desc: v }; }); return paraApp({ ...f, desc: { ...f.desc, por }, semanas: [{ itens }] }); }).filter(Boolean);
    if (!novas.length) { avisa('Nenhuma ficha sua tem este exercício'); return; }
    setWorkouts((prev) => prev.map((w) => novas.find((n) => n.id === w.id) || w)); avisa('Pausa ajustada na ficha', () => setWorkouts((prev) => prev.map((w) => (novas.some((n) => n.id === w.id) ? antes.find((a) => a.id === w.id) || w : w))));
  };

  const ativas = doProf.filter((f) => f.atr.status === 'ativa'), encerradas = doProf.filter((f) => f.atr.status !== 'ativa'), semDia = minhas.filter((f) => !f.dias.length), zero = !minhas.length && !doProf.length && !todos.length;
  const abrir = (f) => ir('ficha', { id: f.fid || f.id }), editar = (f) => ir('editar', { id: f.fid || f.id });
  const c = { aberto, ocupado, corDe, ponto, mexe, escuro, cor, linhas, fichas: minhas, hist, todos, feitas, ir, iniciar, aplicar, mudar: mudarDias, avisa, abrir, novaNoDia: criar, cheio: serv.l.length >= LIMITE };
  const moldura = (cls, filho) => <div className={`app ${cls}`} data-mod="forca" data-cor={cor || undefined}><Fundo />{filho}</div>;
  const cheia = t?.n === 'fazer' ? aberto && <main key="fazer"><Fazer s={aberto} muda={muda} hist={hist} sair={() => tira('fazer')} guardar={finalizar} descartar={descarta} pausar={() => pausa(true)} continuar={() => pausa(false)} onAgua={onAgua ? () => onAgua() : null} mlCopo={mlCopo} habitos={habitos} /></main>
    : t?.n === 'montar' ? <main key="montar"><Montar volta={() => tira('montar')} mesa={mesa} setMesa={setMesa} ocup={linhas.map((f) => f.dia)} avisa={avisa} guardar={guardaMesa} /></main>
      : t?.n === 'editar' && ficha ? <main key={`e${ficha.id}`}><Editar ficha={ficha} ocup={linhas.filter((f) => f.fid !== ficha.id).map((f) => f.dia)} volta={() => tira('editar')} guardar={guardaFicha} apagar={apaga} copiar={copiar} avisa={avisa} prova={setCorEd} /></main> : null;
  useEffect(() => { if (!cheia) return undefined; const a = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = a; }; }, [Boolean(cheia)]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className={`tn ${aberto && !cheia ? 'tem-aberto' : ''}`}>{moldura(`t-${t && !cheia ? t.n : secao}`, <>
    {(!t || cheia) && <div className={`barra-n ${secao === 'hoje' && !zero ? 'na-foto' : ''}`}>{zero ? <span /> : <nav aria-label="Partes do Treino"><Abas rotulo="Partes do Treino" value={secao} onValueChange={(n) => ir(n)} options={SECOES.map(([value, label]) => ({ value, label }))} /></nav>}<Aparencia escuro={escuro} mexe={mexe} setMexe={apar.setMexe} cor={apar.cor} setCor={apar.setCor} /></div>}
    <main key={t && !cheia ? t.n + (t.id || t.s || '') : secao}>
      {(naFila.conflito || naFila.erro || naFila.guardado) && <div className="fila-n"><AvisoDaFila showToast={avisa} onEncerrada={() => le()} /></div>}
      {t?.n === 'ficha' && ficha ? <Ficha f={ficha} hist={hist} volta={volta} aberto={aberto?.ficha.id === ficha.id} ocupado={ocupado} iniciar={() => iniciar(ficha)} editar={() => editar(ficha)} copiar={() => copiar(ficha)} />
        : t?.n === 'sessao' && sessao ? <><Topo capa={fichaDe(sessao.ficha)?.capa} volta={volta} nome={sessao.nome} sub={new Date(sessao.quando).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} /><div className="miolo"><Telemetria s={sessao} h={hist} /></div></>
          : zero ? <Primeira criar={() => criar()} pronto={serv.pronto} erro={serv.erro} />
            : secao === 'hoje' ? <Hoje {...c} /> : secao === 'progresso' ? <Progresso {...c} /> : secao === 'diario' ? <Diario {...c} ver={verD} setVer={setVerD} />
              : <div className="miolo topo-m"><header className="lin"><div><h1>Suas fichas</h1><p className="nota">Arraste para outro dia. Se já houver uma lá, as duas trocam.</p></div><Principal icon={<Plus />} onClick={() => criar()}>Criar</Principal></header><Pilha corDe={corDe} linhas={linhas} mudar={mudarDias} abrir={abrir} editar={editar} nova={criar} feitas={feitas} avisa={avisa} hoje={hj} />
                {semDia.length > 0 && <section><h2>Sem dia marcado</h2><Soltas l={semDia} corDe={corDe} abrir={abrir} editar={editar} copiar={copiar} /></section>}
                {ativas.length > 0 && <section><h2>Do seu profissional</h2><Soltas l={ativas} corDe={corDe} abrir={abrir} editar={editar} copiar={copiar} /></section>}
                {encerradas.length > 0 && <section><h2>Encerradas pelo profissional</h2><p className="nota">Só para ver ou copiar.</p><Soltas l={encerradas} corDe={corDe} abrir={abrir} copiar={copiar} /></section>}</div>}
      {serv.erro && !zero && <p className="miolo nota">{serv.erro} <button className="lk" onClick={le}>Tentar de novo</button></p>}
      {!t && onTelaAntiga && <p className="antiga"><button className="lk" onClick={onTelaAntiga}>Voltar para a tela antiga do Treino</button></p>}</main></>)}
    {cheia && createPortal(<div className="tn tela-cheia">{moldura(`t-${t.n}`, cheia)}</div>, document.body)}
    {aberto && !cheia && createPortal(<div className="tn solta"><div data-mod="forca" data-cor={cor || undefined}><EmAndamento s={aberto} muda={muda} abrir={() => ir('fazer')} /></div></div>, document.body)}
    {pergunta && createPortal(<div className="tn solta"><div data-mod="forca" data-cor={cor || undefined}><Confirma {...pergunta} fechar={() => { pergunta.nao?.(); setPergunta(null); }} /></div></div>, document.body)}
    <GlassToaster side="bottom" gather={false} align="center" offset={t?.n === 'fazer' ? 6 : (matchMedia('(max-width: 1023px)').matches && !cheia ? 84 : 20) + (t?.n === 'montar' || t?.n === 'editar' ? 68 : 0) + (aberto && !cheia ? 72 : 0)} labels={{ less: 'Mostrar menos', clear: 'Limpar' }} /></div>;
}
const diasPorExtenso = (l) => { const t = [...l].sort().map((d, i) => (i ? SEML[d].toLowerCase() : SEML[d])).join(', '); return t.replace(/, ([^,]*)$/, ' e $1'); };
const Topo = ({ capa, volta, nome, sub, children }) => <section className="cabeca"><Cena mod={capa || PORTA} /><div><Voltar onClick={volta}>Voltar</Voltar><div><h1><DoisTons t={nome} /></h1><p>{sub}</p>{children}</div></div></section>;
const Primeira = ({ criar, pronto, erro }) => <section className="cabeca primeira"><Cena mod={PORTA} /><div><span /><div><h1><DoisTons t="Monte sua semana" /></h1><p>{erro || 'Escolha os exercícios de cada dia. O Ethos cuida do relógio, das pausas e do que você levantou da última vez.'}</p><div className="acoes"><Principal icon={<Plus />} disabled={!pronto} onClick={criar}>Montar minhas fichas</Principal></div></div></div></section>;
function Ficha({ aberto, ocupado, f, hist, volta, iniciar, editar, copiar }) {
  const [v, setV] = useState('ficha'), ss = hist.filter((s) => s.ficha === f.id), [ix, setIx] = useState(ss.length - 1), ult = ss.at(-1), itens = f.semanas[0].itens, fechada = f.prof && f.atr.status !== 'ativa';
  const dias = f.prof ? [f.atr.proName, f.atr.spaceName].filter(Boolean).join(', ') : f.dias.length ? `${diasPorExtenso(f.dias)} às ${f.hora}` : 'Sem dia marcado';
  return <><Topo capa={f.capa} volta={volta} nome={f.nome} sub={`${dias}. ${resumoDe(f)}`}><div className="acoes">{!fechada && <Principal icon={<Play />} disabled={ocupado} onClick={iniciar}>{aberto ? 'Voltar ao treino' : 'Iniciar treino'}</Principal>}{(!f.prof || (f.atr.canEdit && !fechada)) && <Claro icon={<Pencil />} onClick={editar}>Editar</Claro>}{f.prof && <Claro icon={<Copy />} onClick={copiar}>Copiar</Claro>}</div></Topo>
    <div className="miolo"><Abas rotulo="Parte da ficha" value={v} onValueChange={setV} options={[{ value: 'ficha', label: 'Ficha' }, { value: 'tele', label: 'Telemetria' }]} />
      {v === 'ficha' ? <><section>{f.sub && <p className="sub-f">{f.sub}</p>}<Fora l={f.antes} t="Antes das séries" /><Lista itens={itens} desc={f.desc} ultima={(id) => (ult ? topo(ult, base(id)) : 0)} /><Fora l={f.depois} t="No fim" />{f.prof && <Notas l={[fechada ? 'Esta ficha foi encerrada. Copie para continuar com ela por conta própria.' : f.atr.canEdit ? 'Seu profissional liberou a edição da sua cópia.' : 'Só o seu profissional muda esta ficha. Para fazer do seu jeito, copie.']} />}</section>{itens.length > 0 && <CorpoDaFicha itens={itens} titulo="O que este treino trabalha" />}</>
        : ss.length ? <><div className="rolo" ref={noFim} role="group" aria-label="Escolher o dia">{ss.map((s, i) => <button key={s.id} aria-pressed={i === ix} onClick={() => setIx(i)}>{curta(s.quando)}</button>)}</div><Telemetria key={ix} s={ss[ix] || ult} h={hist} /></> : <p className="vazio-t">A telemetria nasce no primeiro treino desta ficha.</p>}</div></>;
}
