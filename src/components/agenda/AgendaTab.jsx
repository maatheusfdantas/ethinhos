import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AbasVidro, BotaoVidro, SelectVidro } from '../rx/Vidro';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Download, Dumbbell, Edit2, Plus, Repeat, Trash2, Video, X } from 'lucide-react';
import { baixarIcs } from '../../utils/ics';
import { treinoApi } from '../treino/treinoApi';
import { useUnsavedGuard } from '../../hooks/useUnsavedGuard';
import { APPLE_SPRINGS, computeReleaseVelocity, projectMomentum, rubberband } from '../../utils/applePhysics';
import '../../styles/espacos.css';
import '../../styles/telas.css';

const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const SEMF = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const LEMBRETES = ['15 min antes', '30 min antes', '1 hora antes', '1 dia antes'];
const CORES = ['#A78BFA', '#60A5FA', '#F5B971', '#F38B8B', '#C4B5FD', '#34D399'];
const DIA = 24 * 60 * 60 * 1000;

export const isoDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Junta compromissos e treinos do dia numa fila só, pelo horário.
 * Compromisso sem horário e "Dia todo" vêm primeiro, como antes; treino sem horário vai para o fim. Empate: compromisso antes do treino.
 */
export function ordenarDia(eventos = [], fichas = []) {
  const chave = (h, padrao) => (h && /^\d{1,2}:\d{2}/.test(h) ? h.padStart(5, '0') : padrao);
  const fila = [
    ...eventos.map((ev, i) => ({ ev, h: ev.allDay ? '00:00' : chave(ev.startTime, ''), o: 0, i })),
    ...fichas.map((w, i) => ({ w, h: chave(w.scheduledTime, '99:99'), o: 1, i })),
  ];
  return fila.sort((a, b) => a.h.localeCompare(b.h) || a.o - b.o || a.i - b.i);
}

/**
 * Treinos feitos (20/12/2026): "ficha|data local" de cada sessão encerrada do histórico.
 * Serve para a Agenda mostrar como feito o treino agendado daquele dia.
 */
export function treinosFeitos(sessions) {
  const out = new Set();
  for (const s of Array.isArray(sessions) ? sessions : []) {
    const quando = Date.parse(s?.endedAt || s?.startedAt || '');
    if (!s?.workoutRef || !Number.isFinite(quando) || s.status === 'em_andamento') continue;
    out.add(`${s.workoutRef}|${isoDia(new Date(quando))}`);
  }
  return out;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Expande eventos que se repetem em volta da data do cursor (mesma regra da Agenda antiga:
 * até 90 dias a partir do início, janela de 45 dias para cada lado, fim por data ou contagem e datas de exceção).
 */
export function expandirRecorrencias(baseList, cursorDate) {
  const expanded = [...baseList];
  const startTime = cursorDate.getTime() - 45 * DIA;
  const endTime = cursorDate.getTime() + 45 * DIA;
  baseList.forEach((ev) => {
    const rep = ev.repeat || ev.repeat_rule;
    if (!rep || rep === 'Nunca' || !ev.date) return;
    const cfg = ev.repeatConfig || {};
    const repeatDays = Array.isArray(cfg.repeatDays) ? cfg.repeatDays : [1, 2, 3, 4, 5];
    const endType = cfg.repeatEndType || 'never';
    const endDateStr = cfg.repeatEndDate || '';
    const maxCount = Number(cfg.repeatCount) || 30;
    const blackout = Array.isArray(cfg.blackoutDates) ? cfg.blackoutDates : [];
    const inicio = new Date(`${ev.date}T12:00:00`);
    let count = 1;
    for (let off = 1; off <= 90; off++) {
      const cur = new Date(inicio.getTime() + off * DIA);
      if (cur.getTime() < startTime) continue;
      if (cur.getTime() > endTime) break;
      const k = isoDia(cur);
      if (endType === 'until_date' && endDateStr && k > endDateStr) break;
      if (endType === 'count' && count >= maxCount) break;
      if (blackout.includes(k)) continue;
      let ok = false;
      if (rep === 'Diário') ok = true;
      else if (rep === 'Semanal') ok = repeatDays.includes(cur.getDay());
      else if (rep === 'Quinzenal') ok = Math.floor(off / 7) % 2 === 0 && repeatDays.includes(cur.getDay());
      else if (rep === 'Mensal') ok = cur.getDate() === inicio.getDate();
      if (ok) {
        count++;
        expanded.push({ ...ev, id: `${ev.id}_rec_${k}`, date: k, endDate: k, isRecurrence: true, originalEventId: ev.id });
      }
    }
  });
  return expanded;
}

const vazio = (dateStr, categoria) => ({ id: null, title: '', date: dateStr, endDate: dateStr, allDay: true, startTime: '09:00', endTime: '10:00', category: categoria, customColor: '', location: '', description: '', reminder: '15 min antes', participantsText: '', participants: [] });

/**
 * Agenda no visual atual do Ethos (proposta 09, aprovada em 21/11/2026). Mesmas props e ações da CalendarTab antiga
 * (que continua no código): mês, semana e dia; criar, editar, concluir e excluir; repetição; eventos dos espaços
 * só leitura; treinos do dia. O botão simulado do Google Agenda não aparece (o código dele continua no repositório).
 */
export function AgendaTab({ user, events = [], setEvents, workouts = [], friends = [], onToggleEvent, onAddEvent, onDeleteEvent, onSwitchTab, showToast, tags = [], spaceEvents = [] }) {
  const hoje = isoDia(new Date());
  const [view, setView] = useState('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [sel, setSel] = useState(hoje);
  const [form, setForm] = useState(null);
  const [inicial, setInicial] = useState('');
  const [apagar, setApagar] = useState(null);
  const reduceMotion = useReducedMotion();
  const drawerRef = useRef(null);
  const drawerX = useMotionValue(0);
  const dragStateRef = useRef({ active: false, pointerId: null, startClientX: 0, startX: 0, samples: [], anim: null });

  useEffect(() => {
    if (!form) return undefined;
    drawerX.set(0);
    const onKey = (e) => {
      if (e.key === 'Escape') fechar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDrawerPointerDown = (e) => {
    if (e.button !== 0 || e.target.closest('button, input, select, textarea, a, label')) return;
    const st = dragStateRef.current;
    st.anim?.stop();
    st.active = true;
    st.pointerId = e.pointerId;
    st.startClientX = e.clientX;
    st.startX = drawerX.get();
    st.samples = [{ pos: e.clientX, t: performance.now() }];
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onDrawerPointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const width = drawerRef.current?.offsetWidth || 480;
    const raw = st.startX + (e.clientX - st.startClientX);
    const nextX = raw < 0 ? rubberband(raw, width, 0.55) : raw;
    drawerX.set(nextX);
    const now = performance.now();
    st.samples.push({ pos: e.clientX, t: now });
    if (st.samples.length > 8) st.samples.shift();
  };

  const onDrawerPointerEnd = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const width = drawerRef.current?.offsetWidth || 480;
    const current = drawerX.get();
    const vx = computeReleaseVelocity(st.samples);
    const projected = current + projectMomentum(vx, 0.992);
    const shouldClose = projected > width * 0.36 && vx >= -120;

    if (shouldClose) {
      if (reduceMotion) {
        fechar();
        return;
      }
      st.anim = animate(drawerX, width, {
        ...APPLE_SPRINGS.drawer,
        velocity: vx,
        onComplete: () => fechar()
      });
    } else {
      const springCfg = Math.abs(vx) > 220 ? APPLE_SPRINGS.momentum : APPLE_SPRINGS.drawer;
      st.anim = animate(drawerX, 0, reduceMotion ? APPLE_SPRINGS.reduced : { ...springCfg, velocity: vx });
    }
  };

  const [feitos, setFeitos] = useState(() => new Set());
  const temFichas = workouts.some((w) => (w.scheduledDays || []).length > 0);
  useEffect(() => {
    if (!user?.id || !temFichas) return undefined;
    let vivo = true;
    treinoApi.historico(60).then((r) => { if (vivo) setFeitos(treinosFeitos(r?.sessions)); }, () => {});
    return () => { vivo = false; };
  }, [user?.id, temFichas]);
  const categorias = useMemo(() => (Array.isArray(tags) ? tags : []).filter((t) => t?.name).map((t, i) => ({ name: t.name, color: t.color || CORES[i % CORES.length] })), [tags]);
  const amigos = useMemo(() => (Array.isArray(friends) ? friends.filter((f) => f.status === 'approved') : []), [friends]);
  const todos = useMemo(() => expandirRecorrencias([...events, ...spaceEvents], cursor), [events, spaceEvents, cursor]);
  const doDia = (k) => todos.filter((e) => e.date === k).sort((a, b) => (a.allDay ? '00:00' : a.startTime || '').localeCompare(b.allDay ? '00:00' : b.startTime || ''));
  const cor = (ev) => ev.customColor || categorias.find((c) => c.name === ev.category)?.color || 'var(--rx-violet)';
  const fichasDo = (d) => workouts.filter((w) => (w.scheduledDays || []).includes(d.getDay()));
  const fichaFeita = (w, k) => feitos.has(`${w.id}|${k}`);
  const hora = (ev) => (ev.allDay ? 'Dia todo' : `${ev.startTime || '09:00'}${ev.endTime ? ` às ${ev.endTime}` : ''}`);
  const original = (ev) => (ev.isRecurrence ? events.find((e) => e.id === ev.originalEventId) || ev : ev);

  /* ---------- Formulário (salvar explícito; sair com alteração pergunta) ---------- */
  const dirty = Boolean(form) && JSON.stringify(form) !== inicial;
  const abrir = (f) => { setInicial(JSON.stringify(f)); setForm(f); };
  const novo = (k) => abrir(vazio(k || (view === 'month' ? sel : isoDia(cursor)), categorias[0]?.name || ''));
  const editar = (ev) => {
    if (ev.readOnly) { showToast?.(`Evento do espaço ${ev.spaceName}, ${ev.startTime} às ${ev.endTime}${ev.location ? `, ${ev.location}` : ''}. Para mudar, fale com o profissional.`); return; }
    const o = original(ev);
    abrir({ ...vazio(o.date, o.category || ''), ...o, allDay: Boolean(o.allDay), participants: Array.isArray(o.participants) ? o.participants : [] });
  };
  const salvar = () => {
    if (!form || !form.title.trim()) return false;
    const semHorario = Boolean(form.allDay);
    const campos = { title: form.title.trim(), date: form.date, endDate: form.endDate || form.date, allDay: semHorario, startTime: semHorario ? '00:00' : (form.startTime || '09:00'), endTime: semHorario ? '23:59' : (form.endTime || '10:00'), category: form.category, customColor: form.customColor, location: (form.location || '').trim(), description: (form.description || '').trim(), reminder: form.reminder, participantsText: (form.participantsText || '').trim(), participants: form.participants };
    if (form.id) {
      const atual = events.find((e) => e.id === form.id) || {};
      const salvo = { ...atual, ...campos, id: form.id };
      setEvents?.((prev) => prev.map((e) => (e.id === form.id ? salvo : e)));
      if (user?.id) fetch(`/api/user/${user.id}/event`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(salvo) }).catch(() => showToast?.('Não foi possível salvar no servidor. Tente de novo.'));
      showToast?.(`${salvo.title} atualizado.`);
    } else {
      const ev = { id: `ev_${Date.now()}`, ...campos, completed: false };
      onAddEvent?.(ev);
      showToast?.(`${ev.title} adicionado à agenda.`);
    }
    setForm(null);
    return true;
  };
  const guard = useUnsavedGuard(dirty, { label: form?.id ? `o evento ${form.title || ''}`.trim() : 'o evento novo', onSave: salvar });
  const fechar = () => guard.confirm(() => setForm(null));

  /* ---------- Ações ---------- */
  const alternar = (ev) => {
    if (ev.readOnly) { showToast?.('Eventos dos espaços não são marcados como concluídos aqui.'); return; }
    if (ev.isRecurrence) { showToast?.('Eventos que se repetem não são marcados dia a dia ainda.'); return; }
    onToggleEvent?.(ev.id, !ev.completed);
    showToast?.(!ev.completed ? `${ev.title} concluído.` : `${ev.title} reaberto.`);
  };
  const pedirExclusao = (ev) => {
    if (ev.readOnly) { showToast?.('Para sair deste evento, recuse ou fale com o profissional do espaço.'); return; }
    setApagar(original(ev));
  };
  const excluir = () => { onDeleteEvent?.(apagar.id); showToast?.(`${apagar.title} removido.`); setApagar(null); };

  /* ---------- Navegação ---------- */
  const navegar = (dir) => setCursor((prev) => {
    const d = new Date(prev);
    if (view === 'day') d.setDate(d.getDate() + dir); else if (view === 'week') d.setDate(d.getDate() + dir * 7); else d.setMonth(d.getMonth() + dir);
    return d;
  });
  const irHoje = () => { setCursor(new Date()); setSel(hoje); };
  const abrirDia = (k) => { setCursor(new Date(`${k}T12:00:00`)); setSel(k); setView('day'); };
  const semana = useMemo(() => {
    const b = new Date(cursor); const k = b.getDay(); b.setDate(b.getDate() + (k === 0 ? -6 : 1 - k));
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(b); d.setDate(b.getDate() + i); return d; });
  }, [cursor]);
  const celulas = useMemo(() => {
    const y = cursor.getFullYear(), m = cursor.getMonth(), off = (new Date(y, m, 1).getDay() + 6) % 7;
    const total = Math.ceil((off + new Date(y, m + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: total }, (_, i) => new Date(y, m, 1 - off + i));
  }, [cursor]);
  const titulo = view === 'month' ? `${cap(MES[cursor.getMonth()])} de ${cursor.getFullYear()}`
    : view === 'week' ? `${semana[0].getDate()}${semana[0].getMonth() === semana[6].getMonth() ? '' : ` de ${MES[semana[0].getMonth()]}`} a ${semana[6].getDate()} de ${MES[semana[6].getMonth()]}`
    : `${cap(MES[cursor.getMonth()])} de ${cursor.getFullYear()}`;

  const pendentesHoje = doDia(hoje).filter((e) => !e.completed && !e.cancelled);
  // Concluídos saem de "Próximos eventos" (auditoria de 21/12/2026).
  const proximos = todos.filter((e) => e.date >= hoje && !e.cancelled && !e.completed).sort((a, b) => `${a.date}${a.startTime || ''}`.localeCompare(`${b.date}${b.startTime || ''}`)).slice(0, 5);

  // Cabeçalho v6 (19/12/2026): data, resumo de hoje e o próximo compromisso com horário.
  // Treinos dos próximos 7 dias, um por ficha: sem eles, quem só tem treino via "Nenhum compromisso" ao lado de um mês cheio.
  const treinosProximos = [];
  for (let i = 0; i < 7 && treinosProximos.length < 2; i++) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const k = isoDia(d);
    for (const w of fichasDo(d)) {
      if (treinosProximos.length >= 2 || fichaFeita(w, k) || treinosProximos.some((x) => x.ref === w.id)) continue;
      treinosProximos.push({ id: `ficha_${w.id}_${k}`, ref: w.id, treino: true, title: w.name, date: k, startTime: w.scheduledTime || '' });
    }
  }
  const adiante = [...proximos, ...treinosProximos].sort((a, b) => `${a.date}${a.startTime || '99'}`.localeCompare(`${b.date}${b.startTime || '99'}`));
  const agoraHm = (() => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; })();
  const hojeAtivos = doDia(hoje).filter((e) => !e.cancelled);
  // Treinos agendados contam no resumo de hoje e aparecem no mês (J05: "Agenda livre" com treino às 18h).
  const treinosHoje = fichasDo(new Date(`${hoje}T12:00:00`));
  const proximoTreinoHoje = treinosHoje.filter((w) => !fichaFeita(w, hoje) && (w.scheduledTime || '') >= agoraHm).sort((a, b) => (a.scheduledTime || '').localeCompare(b.scheduledTime || ''))[0];
  const fichasComoEventos = (d) => fichasDo(d).map((w) => ({ id: `ficha_${w.id}_${isoDia(d)}`, title: w.name, startTime: w.scheduledTime || '', readOnly: true, completed: fichaFeita(w, isoDia(d)), customColor: 'var(--rx-m-treino)', treino: true }));
  const proximoHoje = pendentesHoje.find((e) => !e.allDay && (e.startTime || '') >= agoraHm);
  const proximoDepois = proximos.find((e) => e.date > hoje);
  const dataHoje = (() => { const d = new Date(); return `${cap(SEMF[d.getDay()])}, ${d.getDate()} de ${MES[d.getMonth()]}`; })();
  const quandoProximo = (ev) => { const d = new Date(`${ev.date}T12:00:00`); return `${SEMF[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]}`; };

  const linhas = (k) => {
    const d = new Date(`${k}T12:00:00`);
    const lista = doDia(k);
    const fichas = fichasDo(d);
    if (!lista.length && !fichas.length) return <div className="es-empty"><p>Nada marcado para este dia.</p><button type="button" className="rx-btn ghost tiny" onClick={() => novo(k)}><Plus size={15} aria-hidden="true" />Marcar algo</button></div>;
    // Compromissos e treinos numa só fila, pelo horário (auditoria de 21/12/2026: treino das 18:00 aparecia depois das 20:00).
    const fila = ordenarDia(lista, fichas);
    return (<>
      {fila.map(({ ev, w }) => (ev ? (
        <div key={ev.id} className={`ag-row ${ev.completed || ev.cancelled ? 'done' : ''}`} data-testid="ag-evento">
          <span className="hr">{ev.allDay ? 'Dia todo' : ev.startTime}{!ev.allDay && ev.endTime && <><br /><small className="rx-sub">{ev.endTime}</small></>}</span>
          {ev.readOnly || ev.isRecurrence ? <span aria-hidden="true" /> : <button type="button" className="rx-check" aria-pressed={Boolean(ev.completed)} aria-label={`${ev.completed ? 'Reabrir' : 'Concluir'} ${ev.title}`} onClick={() => alternar(ev)}><Check size={16} strokeWidth={2.6} /></button>}
          <div style={{ minWidth: 0 }}>
            <div className="t">{ev.title}</div>
            <div className="m">
              {ev.category && !ev.readOnly && <span><span className="rx-dot" style={{ '--rx-dot': cor(ev), marginRight: 5 }} aria-hidden="true" />{ev.category}</span>}
              {ev.location && <span>{ev.location}</span>}
              {ev.repeat && ev.repeat !== 'Nunca' && <span><Repeat size={12} /> {ev.repeat}</span>}
              {ev.bufferBefore > 0 && <span>{ev.bufferBefore} min de preparo</span>}
              {ev.meetingUrl && <a className="rx-link" style={{ height: 'auto', padding: 0 }} href={ev.meetingUrl} target="_blank" rel="noreferrer"><Video size={12} /> Entrar na chamada</a>}
              {ev.readOnly && <span>{ev.spaceName}, só leitura</span>}
            </div>
          </div>
          {ev.readOnly ? <span aria-hidden="true" /> : (
            <div className="hb-acts">
              <button type="button" className="step" aria-label={`Editar ${ev.title}`} onClick={() => editar(ev)}><Edit2 size={15} /></button>
              <button type="button" className="del" aria-label={`Excluir ${ev.title}`} onClick={() => pedirExclusao(ev)}><Trash2 size={15} /></button>
            </div>
          )}
        </div>
      ) : (
        <div key={`${w.id}_${k}`} className={`ag-row wo ${fichaFeita(w, k) ? 'done' : ''}`} data-testid="ag-ficha">
          <span className="hr">{w.scheduledTime || 'Treino'}</span><span className="ag-wo-i" aria-hidden="true"><Dumbbell size={16} /></span>
          <div style={{ minWidth: 0 }}><div className="t">{w.name}</div><div className="m">{fichaFeita(w, k) && <span className="ag-feito"><Check size={12} strokeWidth={2.6} /> Treino feito</span>}<span>{w.exercises?.length || 0} {w.exercises?.length === 1 ? 'exercício' : 'exercícios'}</span></div></div>
          <button type="button" className="rx-link" onClick={() => onSwitchTab?.('workouts')}>Abrir treino</button>
        </div>
      )))}
    </>);
  };

  // Mês em blocos (proposta 11): evento com traço da cor, título e horário; com mais de 2, os demais viram pontos.
  const tick = (ev) => <span key={ev.id} className={`ag-tick ${ev.completed || ev.cancelled ? 'done' : ''} ${ev.treino ? 'wo' : ev.readOnly ? 'ro' : ''}`} style={{ '--c': cor(ev) }}><b>{ev.title}</b><small>{ev.allDay ? 'Dia todo' : ev.startTime}</small></span>;
  const DIA_SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  /** O dia em destaque: número grande, nome do dia e o que há nele. É o mesmo no mês (dia escolhido) e na vista do dia. */
  const dia = (k) => {
    const d = new Date(`${k}T12:00:00`);
    return (
      <section className="ag-dia" aria-labelledby="ag-dia-t">
        <h3 className="ag-sel" id="ag-dia-t" aria-label={`${cap(SEMF[d.getDay()])}, ${d.getDate()} de ${MES[d.getMonth()]}`}>
          <span className="n">{d.getDate()}</span>
          <span className="q">{cap(SEMF[d.getDay()])}<small>{k === hoje ? `Hoje, ${MES[d.getMonth()]}` : cap(MES[d.getMonth()])}</small></span>
        </h3>
        {linhas(k)}
      </section>
    );
  };

  return (
    <div className="es ag">
      <header className="hb-v6-head ag-v6-head">
        <div>
          <div className="v6-date">{dataHoje}</div>
          <h1 className="hb-v6-h1">Agenda</h1>
          <p className="v6-lede">
            {hojeAtivos.length > 0
              ? (<><b>{hojeAtivos.length} {hojeAtivos.length === 1 ? 'compromisso' : 'compromissos'}</b>{treinosHoje.length > 0 && <> e <b>{treinosHoje.length} {treinosHoje.length === 1 ? 'treino' : 'treinos'}</b></>} hoje.{proximoHoje ? ` Próximo: ${proximoHoje.title} às ${proximoHoje.startTime}.` : proximoTreinoHoje ? ` Próximo: ${proximoTreinoHoje.name} às ${proximoTreinoHoje.scheduledTime}.` : ''}</>)
              : treinosHoje.length > 0
                ? (<><b>{treinosHoje.length} {treinosHoje.length === 1 ? 'treino' : 'treinos'}</b> hoje.{proximoTreinoHoje ? ` Próximo: ${proximoTreinoHoje.name} às ${proximoTreinoHoje.scheduledTime}.` : ''}</>)
                : (<>Agenda livre hoje.{proximoDepois ? ` Próximo: ${proximoDepois.title}, ${quandoProximo(proximoDepois)}.` : ''}</>)}
          </p>
        </div>
        {/* Fase 5 (decisão do usuário em 20/12/2026): exportar para outras agendas, sem sincronizar */}
        {events.length > 0 && (
          <button
            type="button"
            className="rx-btn ghost ag-ics"
            title="Baixa um arquivo .ics para importar no Google Agenda, na Apple Agenda ou no Outlook"
            onClick={() => { baixarIcs(events); showToast?.(`Arquivo .ics baixado com ${events.length} ${events.length === 1 ? 'compromisso' : 'compromissos'}. Importe na sua agenda.`); }}
          >
            <Download size={16} aria-hidden="true" />Exportar .ics
          </button>
        )}
      </header>
      <div className="ag-stack">
        <aside className="rx-rail ag-top-summary">
          <section className="summary">
            <h2>Próximos eventos</h2>
            {adiante.length === 0 ? <p className="rx-sub">Nenhum compromisso marcado.</p> : (
              <div className="ag-cards">{adiante.map((ev) => {
                const dd = new Date(`${ev.date}T12:00:00`);
                return (
                  <div key={ev.id} className={`ag-card ${ev.readOnly ? 'ro' : ''}`} style={{ '--c': ev.treino ? 'var(--rx-m-treino)' : cor(ev) }} data-testid="ag-proximo">
                    <div className="d">{ev.date === hoje ? 'Hoje' : `${DIA_SEM[dd.getDay()]}, ${dd.getDate()} de ${MES[dd.getMonth()]}`}</div>
                    <div className="t">{ev.title}</div>
                    <div className="m"><i aria-hidden="true" />{ev.treino ? ev.startTime || 'Sem horário' : hora(ev)}<span aria-hidden="true">·</span>{ev.treino ? 'Treino' : ev.readOnly ? ev.spaceName : ev.category || 'Sem categoria'}{ev.location ? `, ${ev.location}` : ''}</div>
                  </div>
                );
              })}</div>
            )}
          </section>
          <section>
            <h2>Categorias</h2>
            {categorias.length === 0 ? <p className="rx-sub">Sem categorias. Crie uma em “Nova categoria” no menu.</p>
              : <div className="es-chips" style={{ marginTop: 10 }}>{categorias.map((c) => <span key={c.name} className="es-chip" style={{ cursor: 'default' }}><span className="rx-dot" style={{ '--rx-dot': c.color }} aria-hidden="true" />{c.name}</span>)}</div>}
          </section>
          <section>
            <h2>Eventos de espaços</h2>
            <p className="rx-sub">Aparecem com contorno e o nome do espaço. Só o profissional pode mudar.</p>
          </section>
        </aside>

        <article className="es-card ag-full-card">
          <div className="ag-bar">
            <div className="ag-nav">
              <button type="button" className="ag-ico" aria-label="Anterior" onClick={() => navegar(-1)}><ChevronLeft size={18} /></button>
              <button type="button" className="rx-btn ghost tiny" onClick={irHoje}>Hoje</button>
              <button type="button" className="ag-ico" aria-label="Próximo" onClick={() => navegar(1)}><ChevronRight size={18} /></button>
              <h2>{titulo}</h2>
            </div>
            <div className="ag-bar-right">
              <AbasVidro rotulo="Visualização" valor={view} aoMudar={setView} opcoes={[{ valor: 'day', rotulo: 'Dia' }, { valor: 'week', rotulo: 'Semana' }, { valor: 'month', rotulo: 'Mês' }]} />
              <BotaoVidro type="button" pequeno className="ag-novo" onClick={() => novo(sel)}><Plus size={15} />Novo evento</BotaoVidro>
            </div>
          </div>

          {view === 'month' && (<div className="ag-mes">
            <div className="ag-month">
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((w) => <div key={w} className="wd">{w}</div>)}
              {celulas.map((d) => {
                const k = isoDia(d);
                const es = [...doDia(k), ...fichasComoEventos(d)].sort((a, b) => (a.allDay ? '00:00' : a.startTime || '').localeCompare(b.allDay ? '00:00' : b.startTime || ''));
                return (
                  <button key={k} type="button" className={`ag-day ${d.getMonth() !== cursor.getMonth() ? 'out' : ''} ${k === hoje ? 'today' : ''}`} aria-pressed={k === sel} onClick={() => setSel(k)} onDoubleClick={() => abrirDia(k)}
                    aria-label={`${d.getDate()} de ${MES[d.getMonth()]}, ${es.length} ${es.length === 1 ? 'evento' : 'eventos'}`}>
                    <span className="n">{d.getDate()}</span>
                    {(es.length > 2 ? es.slice(0, 1) : es).map(tick)}
                    {es.length > 2 && <span className="ag-dots rest" aria-hidden="true">{es.slice(1, 5).map((ev) => <i key={ev.id} style={{ '--c': cor(ev) }} />)}{es.length > 5 && <em>+{es.length - 5}</em>}</span>}
                    {es.length > 0 && <span className="ag-dots all" aria-hidden="true">{es.slice(0, 4).map((ev) => <i key={ev.id} style={{ '--c': cor(ev) }} />)}</span>}
                  </button>
                );
              })}
            </div>
            {dia(sel)}
          </div>)}

          {view === 'week' && (
            <div className="ag-week">
              {semana.map((d) => {
                const k = isoDia(d);
                return (
                  <div key={k} className={`ag-col ${k === hoje ? 'today' : ''}`}>
                    <button type="button" className="h" onClick={() => abrirDia(k)}>{SEM[d.getDay()]}<b>{d.getDate()}</b></button>
                    {ordenarDia(doDia(k), fichasDo(d)).map(({ ev, w }) => (ev
                      ? <button key={ev.id} type="button" className={`ag-ev ${ev.completed || ev.cancelled ? 'done' : ''}`} style={{ '--c': cor(ev) }} onClick={() => abrirDia(k)}>{ev.title}<small>{hora(ev)}{ev.readOnly ? `, ${ev.spaceName}` : ''}</small></button>
                      : <button key={`${w.id}_${k}`} type="button" className={`ag-ev wo ${fichaFeita(w, k) ? 'done' : ''}`} onClick={() => onSwitchTab?.('workouts')}>{w.name}<small>{fichaFeita(w, k) ? 'Treino feito' : `Treino${w.scheduledTime ? `, ${w.scheduledTime}` : ''}`}</small></button>))}
                    <button type="button" className="ag-add" onClick={() => novo(k)}>+ Adicionar</button>
                  </div>
                );
              })}
            </div>
          )}

          {view === 'day' && dia(isoDia(cursor))}
        </article>
      </div>

      <AnimatePresence>
        {form && (
          <motion.div
            className="rx-overlay ag-drawer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.14 : 0.22, ease: 'easeOut' }}
            onClick={fechar}
          >
            <motion.form
              ref={drawerRef}
              className="rx-dialog ag-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ag-f-t"
              style={reduceMotion ? undefined : { x: drawerX }}
              initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={reduceMotion ? APPLE_SPRINGS.reduced : APPLE_SPRINGS.drawer}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => { e.preventDefault(); salvar(); }}
            >
              <div
                className="ag-drawer-grip"
                onPointerDown={onDrawerPointerDown}
                onPointerMove={onDrawerPointerMove}
                onPointerUp={onDrawerPointerEnd}
                onPointerCancel={onDrawerPointerEnd}
              >
                <span className="ag-drawer-handle" aria-hidden="true" title="Arraste para a direita para fechar" />
                <h2 id="ag-f-t" style={{ flex: 1, margin: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{form.id ? 'Editar evento' : 'Novo evento'}<button type="button" className="rx-link" aria-label="Fechar" onClick={fechar}><X size={16} /></button></h2>
              </div>
              {form.repeat && form.repeat !== 'Nunca' && <p>Este evento se repete ({form.repeat}). A alteração vale para todas as datas.</p>}
              <div className="ag-form" style={{ marginTop: 12 }}>
                <div className="es-field full"><label htmlFor="ag-t">Título</label><input id="ag-t" className="es-input" required autoFocus placeholder="Ex.: Reunião de planejamento" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
                <div className="es-field"><label htmlFor="ag-d">Começa</label><div className="ag-dt"><input id="ag-d" type="date" className="es-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value, endDate: form.endDate < e.target.value ? e.target.value : form.endDate })} />{!form.allDay && <input type="time" className="es-input" aria-label="Hora de início" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />}</div></div>
                <div className="es-field"><label htmlFor="ag-e">Termina</label><div className="ag-dt"><input id="ag-e" type="date" className="es-input" min={form.date} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />{!form.allDay && <input type="time" className="es-input" aria-label="Hora de término" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />}</div></div>
                <div className="es-field full">
                  <button type="button" className="es-switch" role="switch" aria-checked={!form.allDay} aria-label="Atribuir horário" onClick={() => setForm({ ...form, allDay: !form.allDay })}><span className="knob" aria-hidden="true" />Atribuir horário</button>
                </div>
                <div className="es-field"><label htmlFor="ag-l">Local <span className="rx-sub">(opcional)</span></label><input id="ag-l" className="es-input" placeholder="Ex.: Sala 204" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
                <div className="es-field"><SelectVidro rotulo="Lembrete" valor={form.reminder} aoMudar={(v) => setForm({ ...form, reminder: v })} opcoes={LEMBRETES} /></div>
                <div className="es-field full"><label htmlFor="ag-x">Descrição <span className="rx-sub">(opcional)</span></label><input id="ag-x" className="es-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="es-field full"><span className="lbl">Categoria</span>
                  {categorias.length === 0 && <p className="rx-sub" data-testid="cal-sem-categoria" style={{ margin: 0 }}>Você ainda não tem categorias. O evento fica sem categoria; crie uma em “Nova categoria” no menu.</p>}
                  <div className="es-chips">
                    {categorias.map((c) => <button key={c.name} type="button" className="es-chip" aria-pressed={form.category === c.name && !form.customColor} onClick={() => setForm({ ...form, category: c.name, customColor: '' })}><span className="rx-dot" style={{ '--rx-dot': c.color }} aria-hidden="true" />{c.name}</button>)}
                    <label className="es-chip" aria-pressed={Boolean(form.customColor)} style={{ cursor: 'pointer' }}><span className="rx-dot" style={{ '--rx-dot': form.customColor || 'var(--rx-ink-3)' }} aria-hidden="true" />Outra cor<input type="color" className="ag-color" value={form.customColor || '#B3C3F3'} onChange={(e) => setForm({ ...form, customColor: e.target.value })} aria-label="Escolher outra cor" /></label>
                  </div>
                </div>
                <div className="es-field full"><span className="lbl">Participantes <span className="rx-sub">(anotação sua; ninguém recebe convite)</span></span>
                  {amigos.length === 0 ? <p className="rx-sub" style={{ margin: 0 }}>Nenhum amigo conectado ainda.</p> : (
                    <div className="es-chips">{amigos.map((f) => <button key={f.id} type="button" className="es-chip" aria-pressed={form.participants.includes(f.id)} onClick={() => setForm({ ...form, participants: form.participants.includes(f.id) ? form.participants.filter((x) => x !== f.id) : [...form.participants, f.id] })}>{f.name || f.username}</button>)}</div>
                  )}
                  <input className="es-input" aria-label="Outros participantes ou observação" placeholder="Outros participantes ou observação" value={form.participantsText} onChange={(e) => setForm({ ...form, participantsText: e.target.value })} style={{ marginTop: 8 }} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="rx-btn ghost" onClick={fechar}>Cancelar</button>
                <BotaoVidro type="submit" disabled={!form.title.trim()}>Salvar evento</BotaoVidro>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {apagar && (
        <div className="rx-overlay" onClick={() => setApagar(null)}>
          <div className="rx-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ag-del-t" onClick={(e) => e.stopPropagation()}>
            <h2 id="ag-del-t">Excluir {apagar.title}?</h2>
            <p>{apagar.repeat && apagar.repeat !== 'Nunca' ? `Este evento se repete (${apagar.repeat}). Todas as datas serão removidas.` : 'O evento sai da sua agenda.'}</p>
            <div className="opts" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="rx-btn ghost" onClick={() => setApagar(null)}>Cancelar</button>
              <BotaoVidro type="button" onClick={excluir}>Excluir</BotaoVidro>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
