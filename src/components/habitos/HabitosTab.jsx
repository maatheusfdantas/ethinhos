import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CalendarOff, Check, ChevronDown, ChevronUp, Flame, History, Minus, MoreHorizontal, Pencil, Play, Plus, RotateCcw, Sparkles, Sunrise, Tag, Trash2, TrendingUp, X } from 'lucide-react';
import { diasEscolhidos, quandoVolta, somaDias, textoDosDias, valeNoDia } from '../../domain/diasDoHabito';
import { comConfig, dataCurta, definirDiaMinimo, ehEssencial, separarHabitos } from '../../domain/pausas';
import { limparRotina, rotinaDe } from '../../domain/rotina';
import { useDiaMinimo } from '../../hooks/useDiaMinimo';
import { HABIT_ICON_OPTIONS, getHabitIcon } from '../../utils/habitIcons';
import { IconeRelevo, coresDoHabito, SeletorCorSimbolo } from '../rx/IconeRelevo';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { BotaoVidro } from '../rx/Vidro';
import { apiFetch } from '../../utils/api';
import { EditorPassos, FuncoesEspeciais } from './rotina/Editor';
import { useRotina } from './rotina/useRotina';
import { useFecharComEsc } from '../../hooks/useFecharComEsc';
import '../../styles/espacos.css';
import '../../styles/telas.css';

// Valor do GlassSelect para "sem categoria" (o select do kit não aceita string vazia como opção).
const SEM_CATEGORIA = '__sem_categoria__';

const HISTORY_KEY = 'ethos_habit_history_v1';
const HABIT_COLORS = ['#16A34A', '#2563EB', '#7C5CFF', '#EA580C', '#EC4899', '#0EA5E9', '#EAB308', '#EF4444'];
const WEEK_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const HABIT_COLOR_NAMES = { '#16A34A': 'verde', '#2563EB': 'azul', '#7C5CFF': 'roxo', '#EA580C': 'laranja', '#EC4899': 'rosa', '#0EA5E9': 'azul-claro', '#EAB308': 'amarelo', '#EF4444': 'vermelho' };
// Dias para editar a frequência: Seg a Dom, com o número que o app guarda (0 = domingo).
const DIAS_EDICAO = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const MARCACOES = [['done', 'Feito ou não'], ['counter', 'Contador'], ['value', 'Valor com unidade']];
const PRIORIDADES = ['Alta', 'Média', 'Baixa'];
const diasEditaveis = (h) => (h.periodType || 'day') === 'week' || ((h.periodType || 'day') === 'day' && ['daily', 'weekdays', undefined].includes(h.periodConfig?.dayFrequency));

/**
 * Junta ao histórico local os dias que o servidor guardou no registro diário (/api/dias).
 * Só acrescenta: um dia marcado aqui e ainda não enviado nunca é apagado (auditoria de 21/12/2026).
 */
export function juntarHistoricoDoServidor(mapa, dias) {
  const out = { ...(mapa || {}) };
  let mudou = false;
  for (const d of Array.isArray(dias) ? dias : []) {
    if (!d?.date) continue;
    for (const h of Array.isArray(d.habits) ? d.habits : []) {
      if (!h?.id || !h.f) continue;
      const lista = Array.isArray(out[h.id]) ? out[h.id] : [];
      if (!lista.includes(d.date)) { out[h.id] = [...lista, d.date].sort(); mudou = true; }
    }
  }
  return mudou ? out : mapa;
}
const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const trackOf = (h) => h.trackingType || (h.completionStyle === 'numeric' || h.completionStyle === 'increment' ? 'counter' : 'done');
const prioClass = (p) => (p === 'Alta' ? 'alta' : p === 'Baixa' ? 'baixa' : 'media');

const toIsoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function loadHistoryMap() {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveHistoryMap(map) {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(map));
  } catch {
    // Ignora falhas de storage
  }
}

export function periodoTexto(habit) {
  const p = habit.periodType || 'day';
  const c = habit.periodConfig || {};
  if (p === 'day') {
    const f = c.dayFrequency || 'daily';
    if (f === 'weekdays') return textoDosDias(diasEscolhidos(habit));
    if (f === 'times_per_week') return `${c.timesPerWeek || 3}x por semana`;
    if (f === 'month_days') return `${c.selectedMonthDays?.length || 3} dias no mês`;
    if (f === 'times_per_month') return `${c.timesPerMonth || 10}x por mês`;
    return 'Todo dia';
  }
  if (p === 'week') return `${habit.target} ${habit.unit} por semana`;
  if (p === 'month') return `${c.selectedMonthDays?.length || 'Alguns'} dias por mês`;
  if (p === 'custom') {
    if (c.customIntervalType === 'even_days') return 'Dias pares';
    if (c.customIntervalType === 'odd_days') return 'Dias ímpares';
    return `A cada ${c.customIntervalDays || 2} dias`;
  }
  return 'Todo dia';
}

export function HabitosTab({ habits: todos = [], setHabits, tags = [], user = null, onOpenAddHabit, onLogSubclassEffort, showToast }) {
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('all');
  const [verFeitos, setVerFeitos] = useState(true);
  const [valor, setValor] = useState(null);
  const [quanto, setQuanto] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);
  const [historyMap, setHistoryMap] = useState(loadHistoryMap);
  const [editingHabit, setEditingHabit] = useState(null);
  // Fase 4 (20/12/2026): lixeira e edição saem da linha para "Opções ⋯"; excluir pede confirmação.
  const [menuId, setMenuId] = useState(null);
  const [apagando, setApagando] = useState(null);

  const today = useMemo(() => new Date(), []);
  const todayIso = toIsoDate(today);
  // Fase 5 (decisão do usuário em 20/12/2026): dia mínimo, folga e "Termina em". A lista do dia mostra
  // só os hábitos que valem hoje; os outros ficam em "Fora de hoje", sem apagar nada.
  const diaMinimo = useDiaMinimo(user?.id, todayIso);
  const grupos = useMemo(() => separarHabitos(todos, todayIso, diaMinimo), [todos, todayIso, diaMinimo]);
  const habits = grupos.ativos;
  const foraDeHoje = grupos.folga.length + grupos.encerrados.length + grupos.outroDia.length + grupos.minimo.length;
  const [verFora, setVerFora] = useState(false);
  const [folgaDe, setFolgaDe] = useState(null); // { habit, ate }
  const [minimoAberto, setMinimoAberto] = useState(null); // { [id]: true }

  // Carrossel superior alternando automaticamente a cada 10 segundos
  useEffect(() => {
    if (slidePaused) return undefined;
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return undefined;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % 3);
    }, 10000);
    return () => window.clearInterval(id);
  }, [slidePaused]);

  // Histórico lateral alinhado ao Progresso: traz os dias guardados no servidor (últimos 120).
  useEffect(() => {
    if (!user?.id) return undefined;
    let vivo = true;
    const ate = todayIso;
    const de = toIsoDate(new Date(new Date(`${ate}T12:00:00`).getTime() - 119 * 86400000));
    apiFetch(`/api/dias?de=${de}&ate=${ate}`)
      .then((r) => (r && r.ok ? r.json() : null))
      .then((j) => {
        if (!vivo || !j) return;
        setHistoryMap((prev) => {
          const next = juntarHistoricoDoServidor(prev, j.days);
          if (next !== prev) saveHistoryMap(next);
          return next;
        });
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [user?.id, todayIso]);

  const recordDayStatus = (habitId, completed) => {
    setHistoryMap((prev) => {
      const list = Array.isArray(prev[habitId]) ? prev[habitId] : [];
      const nextList = completed
        ? (list.includes(todayIso) ? list : [...list, todayIso])
        : list.filter((d) => d !== todayIso);
      const next = { ...prev, [habitId]: nextList };
      saveHistoryMap(next);
      return next;
    });
  };

  const save = async (habitId, patch) => {
    if (!user) return;
    try {
      await fetch(`/api/user/${user.id}/habit/${habitId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
    } catch (err) {
      console.error('Erro ao atualizar hábito:', err);
    }
  };

  // Função especial Rotina (28/12/2026): vários passos cronometrados que contam como um hábito só.
  const rotina = useRotina({ todos, setHabits, recordDayStatus, showToast, onLogSubclassEffort, minimo: Boolean(diaMinimo) });

  const toggle = async (habitId) => {
    const h = habits.find((x) => x.id === habitId);
    if (!h) return;
    if (rotinaDe(h) && rotina.alternar(h)) return;
    const completed = !h.completed;
    const current = completed ? h.target : 0;
    setHabits((prev) => prev.map((x) => (x.id === habitId ? { ...x, completed, current } : x)));
    recordDayStatus(habitId, completed);
    if (completed && h.subclassName && onLogSubclassEffort) onLogSubclassEffort(h.category, h.subclassName, 1);
    const antes = { current: h.current || 0, completed: Boolean(h.completed) };
    const desfazer = () => {
      setHabits((prev) => prev.map((x) => (x.id === habitId ? { ...x, ...antes } : x)));
      recordDayStatus(habitId, antes.completed);
      save(habitId, antes);
    };
    showToast?.(completed ? `${h.title} concluído.` : `${h.title} reaberto.`, desfazer);
    await save(habitId, { current, completed });
  };

  const step = async (habitId, delta) => {
    const h = habits.find((x) => x.id === habitId);
    if (!h) return;
    const current = Math.max(0, (h.current || 0) + delta);
    const completed = current >= h.target;
    setHabits((prev) => prev.map((x) => (x.id === habitId ? { ...x, current, completed } : x)));
    recordDayStatus(habitId, completed);
    if (completed && !h.completed) {
      showToast?.(`Meta de ${h.title} atingida (${current}/${h.target} ${h.unit}).`);
      if (h.subclassName && onLogSubclassEffort) onLogSubclassEffort(h.category, h.subclassName, 1);
    }
    await save(habitId, { current, completed });
  };

  const somar = async (e) => {
    e.preventDefault();
    if (!valor) return;
    const add = parseFloat(String(quanto).replace(',', '.'));
    if (Number.isNaN(add) || add <= 0) return;
    const h = valor;
    const current = Number(((h.current || 0) + add).toFixed(2));
    const completed = current >= h.target;
    setHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, current, completed } : x)));
    recordDayStatus(h.id, completed);
    setValor(null);
    setQuanto('');
    showToast?.(`+${add} ${h.unit} em ${h.title} (${current}/${h.target}).`);
    await save(h.id, { current, completed });
  };

  const zerar = async (habitId) => {
    const h = habits.find((x) => x.id === habitId);
    if (!h) return;
    setHabits((prev) => prev.map((x) => (x.id === habitId ? { ...x, current: 0, completed: false } : x)));
    recordDayStatus(habitId, false);
    showToast?.(`Progresso de ${h.title} zerado.`);
    await save(habitId, { current: 0, completed: false });
  };

  // Salva o hábito inteiro (o servidor guarda o period_config junto).
  const salvarHabito = async (updated) => {
    setHabits((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
    if (!user) return;
    try {
      await fetch(`/api/user/${user.id}/habit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
    } catch (err) {
      console.error('Erro ao salvar o hábito:', err);
    }
  };

  const tirarFolga = () => {
    if (!folgaDe) return;
    const { habit: h, ate } = folgaDe;
    const valida = ate && ate >= todayIso ? ate : null;
    setFolgaDe(null);
    salvarHabito(comConfig(h, { folga: { ate: valida } }));
    showToast?.(valida ? `"${h.title}" de folga até ${dataCurta(valida)}.` : `"${h.title}" de folga até você voltar.`, () => salvarHabito(h));
  };
  const voltarDaFolga = (h) => {
    salvarHabito(comConfig(h, { folga: null }));
    showToast?.(`"${h.title}" voltou para hoje.`, () => salvarHabito(h));
  };
  const reativar = (h) => {
    salvarHabito(comConfig(h, { terminaEm: null }));
    showToast?.(`"${h.title}" voltou para hoje.`, () => salvarHabito(h));
  };

  const abrirDiaMinimo = () => setMinimoAberto(Object.fromEntries(habits.map((h) => [h.id, ehEssencial(h)])));
  const ligarDiaMinimo = () => {
    const sel = minimoAberto || {};
    const lista = habits;
    setMinimoAberto(null);
    for (const h of lista) {
      const quer = Boolean(sel[h.id]);
      if (quer !== ehEssencial(h)) salvarHabito(comConfig(h, { essencial: quer }));
    }
    definirDiaMinimo(user?.id, todayIso);
    const pausados = lista.filter((h) => !sel[h.id] && !h.completed).length;
    showToast?.(pausados === 1 ? '1 hábito pausado hoje. Volta amanhã.' : `${pausados} hábitos pausados hoje. Voltam amanhã.`, () => definirDiaMinimo(user?.id, null));
  };
  const desligarDiaMinimo = () => {
    definirDiaMinimo(user?.id, null);
    showToast?.('Dia mínimo desligado. Todos os hábitos voltaram para hoje.', () => definirDiaMinimo(user?.id, todayIso));
  };

  // Esc fecha a edição e o diálogo do dia mínimo (auditoria de 21/12/2026).
  useFecharComEsc(Boolean(editingHabit || minimoAberto), () => { if (editingHabit) setEditingHabit(null); else setMinimoAberto(null); });

  const dadosEdicao = (h) => ({
    ...h,
    terminaEm: h.periodConfig?.terminaEm || '',
    rotina: rotinaDe(h) ? limparRotina(h.periodConfig.rotina) : null,
    iconName: h.iconName || h.icon_name || 'CheckCircle2',
    color: h.color || h.periodConfig?.color || '#16A34A',
    symbolColor: coresDoHabito(h).corSimbolo || null,
    trackingType: trackOf(h),
    target: h.target || 1,
    unit: h.unit || '',
    priority: h.priority || '',
    repeatDays: Array.isArray(h.repeatDays) ? h.repeatDays : (h.periodConfig?.selectedDays || [0, 1, 2, 3, 4, 5, 6])
  });
  const abrirEdicao = (h) => setEditingHabit(dadosEdicao(h));

  const excluir = async (habitId) => {
    const h = todos.find((x) => x.id === habitId);
    if (!h) return;
    setHabits((prev) => prev.filter((x) => x.id !== habitId));
    if (selectedId === habitId) setSelectedId(null);
    showToast?.(`${h.title} excluído.`, () => setHabits((prev) => [h, ...prev]));
    if (user) {
      try {
        await fetch(`/api/user/${user.id}/habit/${habitId}`, { method: 'DELETE' });
      } catch (err) {
        console.error('Erro ao excluir hábito:', err);
      }
    }
  };

  const salvarEdicao = async (e) => {
    e.preventDefault();
    if (!editingHabit || !editingHabit.title.trim()) return;
    const { terminaEm, rotina: rotEd, rotinaAntes: _antes, ...resto } = editingHabit;
    const rotNova = rotEd ? limparRotina(rotEd) : null;
    if (rotNova && rotNova.passos.length < 2) { showToast?.('Uma rotina precisa de pelo menos 2 passos.'); return; }
    // Marcação, meta, unidade, dias e prioridade agora se editam aqui, sem apagar o hábito nem o histórico.
    const tipo = rotNova ? 'done' : editingHabit.trackingType || 'done';
    const meta = tipo === 'done' ? 1 : Math.max(1, Number(editingHabit.target) || 1);
    const dias = diasEditaveis(editingHabit) && Array.isArray(editingHabit.repeatDays) && editingHabit.repeatDays.length
      ? [...editingHabit.repeatDays].sort((a, b) => a - b)
      : editingHabit.repeatDays;
    const cfgDias = diasEditaveis(editingHabit) && (editingHabit.periodType || 'day') === 'day'
      ? { dayFrequency: dias.length === 7 ? 'daily' : 'weekdays', selectedDays: dias }
      : diasEditaveis(editingHabit) ? { selectedDays: dias } : {};
    const updated = comConfig({
      ...resto,
      title: editingHabit.title.trim().slice(0, 40),
      trackingType: tipo,
      completionStyle: tipo === 'counter' ? 'increment' : tipo === 'value' ? 'numeric' : 'quick',
      target: meta,
      current: Math.min(Number(editingHabit.current) || 0, meta),
      unit: tipo === 'done' ? (editingHabit.unit || 'vez') : (String(editingHabit.unit || '').trim().slice(0, 20) || (tipo === 'value' ? 'min' : 'vezes')),
      priority: editingHabit.priority || '',
      repeatDays: dias,
      periodConfig: {
        ...(editingHabit.periodConfig || {}),
        ...cfgDias,
        color: editingHabit.color || '#16A34A',
        symbolColor: editingHabit.symbolColor || null
      }
    }, { terminaEm: terminaEm || null, ...((rotNova || editingHabit.periodConfig?.rotina) && { rotina: rotNova }) });
    setHabits((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
    setEditingHabit(null);
    const sai = !updated.completed && !valeNoDia(updated, todayIso) ? quandoVolta(updated, todayIso) : '';
    showToast?.(`Hábito "${updated.title}" atualizado.${sai ? ` Aparece ${sai}.` : ''}`);
    if (user) {
      try {
        await fetch(`/api/user/${user.id}/habit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated)
        });
      } catch (err) {
        console.error('Erro ao salvar edição do hábito:', err);
      }
    }
  };

  const total = habits.length;
  const feitos = habits.filter((h) => h.completed).length;
  const pct = total ? Math.round((feitos / total) * 100) : 0;

  const filtrados = habits.filter((h) => {
    if (cat !== 'all' && h.category !== cat) return false;
    if (status === 'pending' && h.completed) return false;
    if (status === 'completed' && !h.completed) return false;
    return true;
  });

  const pendentes = filtrados.filter((h) => !h.completed);
  const concluidos = filtrados.filter((h) => h.completed);
  const concluidosDoDia = habits.filter((h) => h.completed);
  const pendentesDoDia = habits.filter((h) => !h.completed);
  const progressoDe = (h) => (h.completed ? 100 : h.target > 0 ? Math.min(100, Math.round(((h.current || 0) / h.target) * 100)) : 0);
  const categorias = [...new Set(habits.map((h) => h.category).filter(Boolean))];
  const temFiltro = cat !== 'all' || status !== 'all';

  const activeHabit = useMemo(() => {
    if (selectedId) {
      const found = filtrados.find((h) => h.id === selectedId) || todos.find((h) => h.id === selectedId);
      if (found) return found;
    }
    return pendentes[0] || concluidos[0] || habits[0] || null;
  }, [selectedId, filtrados, pendentes, concluidos, habits, todos]);

  // Semana atual (Seg -> Dom) para o card rotativo superior
  const weekDays = useMemo(() => {
    const monday = new Date(today);
    const diffToMon = (today.getDay() + 6) % 7;
    monday.setDate(today.getDate() - diffToMon);
    const allRecordedDates = new Set(Object.values(historyMap).flat());
    if (feitos > 0) allRecordedDates.add(todayIso);
    return WEEK_LABELS.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const iso = toIsoDate(d);
      return {
        label,
        dayNum: d.getDate(),
        iso,
        isToday: iso === todayIso,
        done: allRecordedDates.has(iso)
      };
    });
  }, [today, todayIso, historyMap, feitos]);

  const diasComRegistro = weekDays.filter((d) => d.done).length;

  // Mini calendário do mês + gráfico de consistência para o hábito selecionado
  const detailData = useMemo(() => {
    if (!activeHabit) return null;
    const recorded = new Set(Array.isArray(historyMap[activeHabit.id]) ? historyMap[activeHabit.id] : []);
    for (const r of rotina.hist) if (r.rid === activeHabit.id && r.dia !== todayIso) recorded.add(r.dia);
    if (activeHabit.completed) recorded.add(todayIso);

    const year = today.getFullYear();
    const month = today.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Seg = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push({ empty: true, key: `e-${i}` });
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        empty: false,
        key: iso,
        day,
        iso,
        isToday: iso === todayIso,
        done: recorded.has(iso)
      });
    }

    // Últimos 7 dias para gráfico de consistência
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = toIsoDate(d);
      const done = recorded.has(iso);
      last7.push({
        iso,
        label: WEEK_LABELS[(d.getDay() + 6) % 7].slice(0, 1),
        done,
        vale: done || valeNoDia(activeHabit, iso),
        isToday: iso === todayIso
      });
    }
    // só contam os dias em que o hábito vale: um hábito de sexta não falha na segunda
    const valem7 = last7.filter((x) => x.vale).length;
    const doneInLast7 = last7.filter((x) => x.done).length;
    const consistencyPct = valem7 ? Math.round((doneInLast7 / valem7) * 100) : 0;
    const doneInMonth = cells.filter((c) => !c.empty && c.done).length;

    // Sequência atual (streak)
    let streak = 0;
    for (let i = 0; i < 366; i++) {
      const iso = somaDias(todayIso, -i);
      if (recorded.has(iso)) streak += 1;
      else if (i > 0 && valeNoDia(activeHabit, iso)) break;
    }

    return {
      monthTitle: `${MONTH_NAMES[month]} ${year}`,
      cells,
      last7,
      consistencyPct,
      doneInMonth,
      streak
    };
  }, [activeHabit, historyMap, today, todayIso, rotina.hist]);

  // Cabeçalho da base v6 (aprovada em 19/12/2026): data e resumo real do dia
  const dataHoje = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).replace(/^./, (c) => c.toUpperCase());

  // 'Geral' é o que fica gravado quando ninguém escolhe categoria
  const temCategoria = (h) => Boolean(h.category) && (h.category !== 'Geral' || tags.some((t) => t.name === 'Geral'));

  const opcoes = (h) => (
    <div className="hb-opcoes">
      <button
        type="button"
        className="del hb-opcoes-btn"
        aria-label={`Opções de ${h.title}`}
        title="Opções"
        aria-haspopup="menu"
        aria-expanded={menuId === h.id}
        onClick={() => setMenuId((id) => (id === h.id ? null : h.id))}
      >
        <MoreHorizontal size={17} />
      </button>
      {menuId === h.id && (
        <>
          <div className="hb-menu-fundo" onClick={() => setMenuId(null)} aria-hidden="true" />
          <div className="hb-menu" role="menu" aria-label={`Opções de ${h.title}`} onKeyDown={(ev) => { if (ev.key === 'Escape') setMenuId(null); }}>
            <button type="button" role="menuitem" autoFocus onClick={() => { setMenuId(null); abrirEdicao(h); }}><Pencil size={15} aria-hidden="true" />Editar hábito</button>
            <button type="button" role="menuitem" onClick={() => { setMenuId(null); setSelectedId(h.id); }}><History size={15} aria-hidden="true" />Ver histórico</button>
            {h.completed && trackOf(h) !== 'done' && (
              <button type="button" role="menuitem" onClick={() => { setMenuId(null); zerar(h.id); }}><RotateCcw size={15} aria-hidden="true" />Zerar progresso de hoje</button>
            )}
            <button type="button" role="menuitem" onClick={() => { setMenuId(null); setFolgaDe({ habit: h, ate: '' }); }}><CalendarOff size={15} aria-hidden="true" />Tirar folga</button>
            <hr />
            <button type="button" role="menuitem" className="perigo" onClick={() => { setMenuId(null); setApagando(h); }}><Trash2 size={15} aria-hidden="true" />Excluir hábito</button>
          </div>
        </>
      )}
    </div>
  );

  const linha = (h) => {
    const ehRotina = Boolean(rotinaDe(h));
    const t = ehRotina ? 'done' : trackOf(h);
    const prog = h.target > 0 ? Math.min(100, Math.round(((h.current || 0) / h.target) * 100)) : 0;
    const iconName = h.iconName || h.icon_name || 'CheckCircle2';
    const habitColor = h.color || h.periodConfig?.color || 'var(--rx-m-habitos)';
    const HabitIcon = getHabitIcon(iconName);
    const isSelected = activeHabit?.id === h.id;

    return (
      <div
        className={`hb-row hb-master-item ${h.completed ? 'done' : ''} ${isSelected ? 'selected' : ''}`}
        key={h.id}
        data-testid="habito"
        onClick={() => setSelectedId(h.id)}
      >
        {t === 'done' || h.completed
          ? (
            <button
              type="button"
              className="rx-check"
              aria-pressed={Boolean(h.completed)}
              aria-label={`${h.completed ? 'Reabrir' : 'Concluir'} ${h.title}`}
              onClick={(ev) => { ev.stopPropagation(); toggle(h.id); }}
            >
              <Check strokeWidth={2.6} />
            </button>
          )
          : (
            <span className="ring" style={{ '--p': prog }} aria-hidden="true"><span>{prog}%</span></span>
          )}
        <IconeRelevo icon={HabitIcon} cor={habitColor} corSimbolo={coresDoHabito(h).corSimbolo} tamanho={38} />
        <div className="hb-master-tx">
          <div className="t">{h.title}</div>
          <div className="m">
            {temCategoria(h) && <span>{h.category}{h.subclassName ? `, ${h.subclassName}` : ''}</span>}
            {ehRotina && <span className={rotina.andando(h) ? 'rt-andando' : undefined}>{rotina.meta(h)}</span>}
            <span>{periodoTexto(h)}</span>
            {h.priority && <span className={`prio ${prioClass(h.priority)}`}><i aria-hidden="true" />{h.priority}</span>}
            {t !== 'done' && <span>{h.current || 0} de {h.target} {h.unit}</span>}
          </div>
        </div>
        <div className="hb-acts" onClick={(ev) => ev.stopPropagation()}>
          {!h.completed && ehRotina && (
            <BotaoVidro pequeno className="rt-ini" icone={<Play aria-hidden="true" />} aria-label={`${rotina.andando(h) ? 'Continuar' : 'Iniciar'} ${h.title}`} onClick={() => { setSelectedId(h.id); rotina.iniciar(h); }}><span className="rt-ini-t">{rotina.andando(h) ? 'Continuar' : 'Iniciar'}</span></BotaoVidro>
          )}
          {!h.completed && t === 'counter' && (
            <>
              <button type="button" className="step" aria-label={`Menos 1 em ${h.title}`} onClick={() => step(h.id, -1)}><Minus size={15} /></button>
              <span className="val">{h.current || 0}<small>/{h.target}</small></span>
              <button type="button" className="step" aria-label={`Mais 1 em ${h.title}`} onClick={() => step(h.id, 1)}><Plus size={15} /></button>
            </>
          )}
          {!h.completed && t === 'value' && (
            <button type="button" className="rx-btn ghost tiny" onClick={() => { setValor(h); setQuanto(''); }}><Plus size={14} />Somar {h.unit}</button>
          )}
          {opcoes(h)}
        </div>
      </div>
    );
  };

  const ActiveIcon = activeHabit ? getHabitIcon(activeHabit.iconName || activeHabit.icon_name || 'CheckCircle2') : Check;
  const activeColor = activeHabit?.color || activeHabit?.periodConfig?.color || 'var(--rx-m-habitos)';

  return (
    <div className="es hb-page">
      <header className="hb-v6-head">
        <div>
          <div className="v6-date">{dataHoje}</div>
          <h1 className="hb-v6-h1">Hábitos</h1>
          <p className="v6-lede">
            {total > 0 ? (
              <><b>{feitos} de {total}</b> feitos hoje.{pendentes[0] ? ` Próximo: ${pendentes[0].title}.` : ' Tudo feito por hoje.'}</>
            ) : todos.length > 0 ? 'Nenhum hábito para hoje. Veja os que estão fora de hoje mais abaixo.' : 'Crie o primeiro hábito e acompanhe a sequência dia a dia.'}
          </p>
        </div>
        <div className="hb-v6-acts">
        {!diaMinimo && habits.length >= 2 && (
          <button type="button" className="rx-btn ghost hb-minimo-btn" onClick={abrirDiaMinimo}><Sunrise size={16} aria-hidden="true" />Dia mínimo</button>
        )}
        {onOpenAddHabit && (
          <GlassButton material="tinted" className="hb-v6-novo bg-[var(--v6-tint-btn)] text-white" iconPosition="start" icon={<Plus strokeWidth={2.4} aria-hidden="true" />} onClick={onOpenAddHabit}>
            Novo hábito
          </GlassButton>
        )}
        </div>
      </header>

      {diaMinimo && (
        <div className="hb-minimo-faixa" role="status">
          <Sunrise size={18} aria-hidden="true" />
          <p><b>Dia mínimo ligado.</b> {grupos.minimo.length === 1 ? '1 hábito pausado hoje, volta amanhã.' : `${grupos.minimo.length} hábitos pausados hoje, voltam amanhã.`} Sua sequência não quebra.</p>
          <button type="button" className="rx-btn ghost tiny" onClick={desligarDiaMinimo}>Desligar</button>
        </div>
      )}

      {rotina.aviso}

      {/* Topo: o dia à esquerda, resumo que gira a cada 10 s à direita */}
      <div className="hb-top-grid">
        {/* O dia: a porcentagem e uma barra por hábito, cheia conforme o que já foi feito nele */}
        <section className="hb-dia" aria-label="Progresso diário de hábitos">
          <div className="hb-dia-n num" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Hábitos feitos hoje"><strong>{pct}%</strong></div>
          <div className="hb-dia-lado">
            <p className="hb-dia-t">{total > 0 ? 'Hoje, hábito por hábito' : 'O seu dia aparece aqui'}</p>
            {total > 0 && (
              <div className="hb-dia-barras" style={{ '--n': total }} aria-hidden="true">
                {[...concluidosDoDia, ...pendentesDoDia].map((h) => (
                  <span key={h.id} className={h.completed ? 'feito' : ''} title={h.title}><i style={{ height: `${progressoDe(h)}%` }} /></span>
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          className="es-card hb-carousel-card"
          onMouseEnter={() => setSlidePaused(true)}
          onMouseLeave={() => setSlidePaused(false)}
          aria-label="Resumo rotativo de hábitos"
        >
          <div className="hb-carousel-head">
            <span className="hb-carousel-kicker">
              {slideIdx === 0 && <><Calendar size={14} /> Semana em foco</>}
              {slideIdx === 1 && <><Tag size={14} /> Por categoria</>}
              {slideIdx === 2 && <><Sparkles size={14} /> Ritmo de hoje</>}
            </span>
            <div className="hb-carousel-dots" role="tablist" aria-label="Slides do resumo">
              {['Semana', 'Categorias', 'Resumo'].map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  role="tab"
                  aria-selected={slideIdx === idx}
                  aria-label={lbl}
                  className={`hb-carousel-dot ${slideIdx === idx ? 'active' : ''}`}
                  onClick={() => setSlideIdx(idx)}
                />
              ))}
            </div>
          </div>

          {slideIdx === 0 && (
            <div className="hb-slide" key="s-week">
              <div className="hb-week-strip">
                {weekDays.map((d) => (
                  <div key={d.iso} className={`hb-week-day ${d.done ? 'done' : ''} ${d.isToday ? 'today' : ''}`}>
                    <span className="hb-week-lbl">{d.label}</span>
                    <span className="hb-week-dot">
                      {d.done ? <Check size={14} strokeWidth={2.8} /> : d.dayNum}
                    </span>
                  </div>
                ))}
              </div>
              <p className="hb-slide-foot">
                {diasComRegistro > 0
                  ? `${diasComRegistro} ${diasComRegistro === 1 ? 'dia' : 'dias'} com hábito feito nesta semana.`
                  : total > 0
                    ? `${total} hábito${total === 1 ? '' : 's'} pronto${total === 1 ? '' : 's'} para marcar hoje.`
                    : 'Crie seu primeiro hábito para começar sua sequência.'}
              </p>
            </div>
          )}

          {slideIdx === 1 && (
            <div className="hb-slide" key="s-cat">
              {categorias.length > 0 ? (
                <div className="hb-cat-bars">
                  {categorias.slice(0, 4).map((c) => {
                    const hs = habits.filter((h) => h.category === c);
                    const done = hs.filter((h) => h.completed).length;
                    return (
                      <div className="tl-cat" key={c}>
                        <span>{c}</span>
                        <span className="bar"><i style={{ width: `${(done / hs.length) * 100}%` }} /></span>
                        <span>{done}/{hs.length}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="hb-slide-foot">Adicione categorias aos seus hábitos para acompanhar o equilíbrio por área.</p>
              )}
            </div>
          )}

          {slideIdx === 2 && (
            <div className="hb-slide" key="s-today">
              <div className="hb-kpi-row">
                <div className="hb-kpi">
                  <b>{feitos}</b>
                  <span>Feitos hoje</span>
                </div>
                <div className="hb-kpi">
                  <b>{Math.max(0, total - feitos)}</b>
                  <span>Pendentes</span>
                </div>
                <div className="hb-kpi">
                  <b>{total}</b>
                  <span>Total ativos</span>
                </div>
              </div>
              <p className="hb-slide-foot">
                {pendentes[0] ? `Próximo pendente: ${pendentes[0].title}` : total > 0 ? 'Todos os hábitos de hoje foram concluídos!' : 'Comece adicionando seu primeiro hábito.'}
              </p>
            </div>
          )}
        </section>

      </div>

      {/* Lista grande à esquerda e o hábito escolhido num cartão à direita */}
      <section className="hb-stage" aria-label="Lista e detalhes de hábitos">
        <div className="hb-stage-bar">
          <GlassTabs
            aria-label="Situação"
            className="hb-glass-tabs"
            value={status}
            onValueChange={setStatus}
            options={[
              ['all', 'Todos', total],
              ['pending', 'Pendentes', habits.filter((h) => !h.completed).length],
              ['completed', 'Feitos', feitos]
            ].map(([k, l, count]) => ({ value: k, label: <>{l}<span className="hb-glass-n" aria-hidden="true">{count}</span></> }))}
          />

          {categorias.length > 0 && (
            <div className="hb-stage-cats" role="group" aria-label="Categoria">
              <button type="button" className={`hb-cat-pill ${cat === 'all' ? 'active' : ''}`} aria-pressed={cat === 'all'} onClick={() => setCat('all')}>Todas</button>
              {categorias.map((c) => {
                const tag = tags.find((t) => t.name === c);
                return (
                  <button key={c} type="button" className={`hb-cat-pill ${cat === c ? 'active' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>
                    {tag?.color && <span className="rx-dot" style={{ '--rx-dot': tag.color }} aria-hidden="true" />}
                    {c}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={`hb-master-detail${total === 0 ? ' vazio' : ''}`}>
          {/* Coluna esquerda: cards dos hábitos */}
          <div className="hb-master-col">
            {total === 0 && todos.length > 0 ? (
              <div className="hb-stage-empty">
                <h3>Nenhum hábito para hoje</h3>
                <p>Os seus hábitos estão de folga, encerrados ou pausados pelo dia mínimo. Eles estão logo abaixo.</p>
              </div>
            ) : total === 0 ? (
              <div className="hb-stage-empty">
                <h3>Nenhum hábito ainda</h3>
                <p>Toque em “Novo hábito” para criar o primeiro. Dá para marcar, contar ou registrar um valor.</p>
              </div>
            ) : filtrados.length === 0 ? (
              <div className="hb-stage-empty">
                <p>Nada com esses filtros.</p>
                {temFiltro && (
                  <button type="button" className="rx-btn ghost tiny" onClick={() => { setCat('all'); setStatus('all'); }}>
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="hb-master-list">
                  {pendentes.map(linha)}
                  {pendentes.length === 0 && status !== 'completed' && (
                    <p className="hb-stage-sub">Tudo feito por aqui.</p>
                  )}
                </div>
                {concluidos.length > 0 && (
                  <>
                    <button type="button" className="hb-fold hb-stage-fold" aria-expanded={verFeitos} onClick={() => setVerFeitos((v) => !v)}>
                      <span>Feitos hoje ({concluidos.length})</span>
                      {verFeitos ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                    </button>
                    {verFeitos && <div className="hb-master-list">{concluidos.map(linha)}</div>}
                  </>
                )}
              </>
            )}
            {foraDeHoje > 0 && (
              <>
                <button type="button" className="hb-fold hb-stage-fold" aria-expanded={verFora} onClick={() => setVerFora((v) => !v)}>
                  <span>Fora de hoje ({foraDeHoje})</span>
                  {verFora ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                </button>
                {verFora && (
                  <ul className="hb-fora" aria-label="Hábitos fora de hoje">
                    {grupos.folga.map((h) => (
                      <li key={h.id}>
                        <div><b>{h.title}</b><span>{h.periodConfig?.folga?.ate ? `De folga até ${dataCurta(h.periodConfig.folga.ate)}` : 'De folga até você voltar'}</span></div>
                        <button type="button" className="rx-btn ghost tiny" onClick={() => voltarDaFolga(h)}>Voltar da folga</button>
                      </li>
                    ))}
                    {grupos.encerrados.map((h) => (
                      <li key={h.id}>
                        <div><b>{h.title}</b><span>Terminou em {dataCurta(h.periodConfig?.terminaEm)}</span></div>
                        <button type="button" className="rx-btn ghost tiny" onClick={() => reativar(h)}>Reativar</button>
                      </li>
                    ))}
                    {grupos.outroDia.map((h) => (
                      <li key={h.id}>
                        <div><b>{h.title}</b><span>{periodoTexto(h)}. Volta {quandoVolta(h, todayIso)}.</span></div>
                        {opcoes(h)}
                      </li>
                    ))}
                    {grupos.minimo.map((h) => (
                      <li key={h.id}>
                        <div><b>{h.title}</b><span>Pausado hoje pelo dia mínimo. Volta amanhã.</span></div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>

          {/* Coluna direita: detalhes do hábito selecionado */}
          {activeHabit && <div className="hb-detail-card" style={{ '--hb-c': activeColor }}>
            {activeHabit && detailData ? (
              <>
                <div className="hb-detail-head">
                  <IconeRelevo icon={ActiveIcon} cor={activeColor} corSimbolo={coresDoHabito(activeHabit).corSimbolo} tamanho={52} />
                  <div className="hb-detail-title">
                    <h3>{activeHabit.title}</h3>
                    <div className="hb-detail-meta">
                      {temCategoria(activeHabit) && (
                        <span className="hb-detail-cat">
                          <Tag size={12} />
                          {activeHabit.category}{activeHabit.subclassName ? ` · ${activeHabit.subclassName}` : ''}
                        </span>
                      )}
                      <span className="hb-detail-freq">{periodoTexto(activeHabit)}</span>
                    </div>
                  </div>
                </div>

                {rotina.detalhe(activeHabit, habits.some((x) => x.id === activeHabit.id))}

                <div className="hb-detail-grid">
                  {/* Mini calendário do mês */}
                  <div className="hb-detail-box">
                    <div className="hb-detail-box-head">
                      <span><Calendar size={13} /> {detailData.monthTitle}</span>
                      <small>{detailData.doneInMonth} {detailData.doneInMonth === 1 ? 'dia' : 'dias'}</small>
                    </div>
                    <div className="hb-mini-cal-wd">
                      {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((w, i) => <span key={i}>{w}</span>)}
                    </div>
                    <div className="hb-mini-cal-grid">
                      {detailData.cells.map((c) => (
                        c.empty
                          ? <span key={c.key} className="hb-cal-cell empty" />
                          : (
                            <span
                              key={c.key}
                              className={`hb-cal-cell ${c.done ? 'done' : ''} ${c.isToday ? 'today' : ''}`}
                              title={`${c.day} — ${c.done ? 'Registrado' : 'Sem registro'}`}
                            >
                              {c.day}
                            </span>
                          )
                      ))}
                    </div>
                  </div>

                  {/* Gráfico de consistência */}
                  <div className="hb-detail-box">
                    <div className="hb-detail-box-head">
                      <span><TrendingUp size={13} /> Consistência</span>
                    </div>
                    <div className="hb-cons-stats">
                      <div>
                        <b>{detailData.consistencyPct}%</b>
                        <span>Últimos 7 dias</span>
                      </div>
                      <div>
                        <b><Flame size={15} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 2 }} />{detailData.streak}</b>
                        <span>Sequência</span>
                      </div>
                    </div>
                    <div className="hb-cons-bars" aria-label="Gráfico de consistência dos últimos 7 dias">
                      {detailData.last7.map((d) => (
                        <div key={d.iso} className="hb-cons-col">
                          <div className="hb-cons-track">
                            <div
                              className={`hb-cons-fill ${d.done ? 'done' : ''}`}
                              style={{ height: d.done ? '100%' : '18%' }}
                            />
                          </div>
                          <span className={d.isToday ? 'today' : ''}>{d.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Lápis no cantinho inferior direito para editar o hábito */}
                <button
                  type="button"
                  className="hb-detail-edit-btn"
                  aria-label={`Editar ${activeHabit.title}`}
                  title="Editar hábito"
                  onClick={() => setEditingHabit({ ...dadosEdicao(activeHabit), color: activeColor })}
                >
                  <Pencil size={16} />
                </button>
              </>
            ) : (
              <div className="hb-detail-empty">
                <Sparkles size={24} />
                <p>Selecione um hábito ao lado para ver o calendário do mês e a consistência.</p>
              </div>
            )}
          </div>}
        </div>
      </section>

      {rotina.telas}

      {/* Modal de somar valor */}
      {valor && (
        <div className="rx-overlay" onClick={() => setValor(null)}>
          <form className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="hb-v-t" onClick={(e) => e.stopPropagation()} onSubmit={somar}>
            <h2 id="hb-v-t" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Somar em {valor.title}
              <button type="button" className="es-x" aria-label="Fechar" onClick={() => setValor(null)}><X size={18} /></button>
            </h2>
            <p>Agora: {valor.current || 0} de {valor.target} {valor.unit}.</p>
            <div className="es-field">
              <label htmlFor="hb-v">Quanto ({valor.unit})</label>
              <input id="hb-v" className="es-input" inputMode="decimal" autoFocus value={quanto} onChange={(e) => setQuanto(e.target.value)} />
            </div>
            <div className="es-chips" style={{ marginBottom: 14 }}>
              {[5, 10, 15, 25].map((v) => <button key={v} type="button" className="es-chip" onClick={() => setQuanto(String(v))}>+{v}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="rx-btn ghost" onClick={() => setValor(null)}>Cancelar</button>
              <GlassButton type="submit" material="tinted" className="bg-[var(--v6-tint-btn)] text-white" disabled={!quanto}>Somar</GlassButton>
            </div>
          </form>
        </div>
      )}

      {/* Modal rápido de edição ao clicar no lápis do card de detalhes */}
      {apagando && (
        <div className="rx-overlay" onClick={() => setApagando(null)}>
          <div className="rx-dialog" role="alertdialog" aria-modal="true" aria-labelledby="hb-apagar-t" aria-describedby="hb-apagar-d" onClick={(ev) => ev.stopPropagation()}>
            <h2 id="hb-apagar-t">Excluir hábito?</h2>
            <p id="hb-apagar-d">Tem certeza que quer apagar "{apagando.title}"? Logo depois de apagar, você ainda pode desfazer.</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" className="rx-btn ghost" autoFocus onClick={() => setApagando(null)}>Cancelar</button>
              <button type="button" className="hb-btn-perigo" onClick={() => { const id = apagando.id; setApagando(null); excluir(id); }}>Sim, apagar</button>
            </div>
          </div>
        </div>
      )}

      {folgaDe && (
        <div className="rx-overlay" onClick={() => setFolgaDe(null)}>
          <form className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="hb-folga-t" onClick={(ev) => ev.stopPropagation()} onSubmit={(ev) => { ev.preventDefault(); tirarFolga(); }} style={{ maxWidth: 420 }}>
            <h2 id="hb-folga-t">Tirar folga de "{folgaDe.habit.title}"?</h2>
            <p className="rx-sub">Ele sai da lista de hoje sem contar como falha e sem quebrar a sequência. Nada é apagado.</p>
            <div className="es-field">
              <label htmlFor="hb-folga-ate">Volta em (opcional)</label>
              <input id="hb-folga-ate" type="date" className="es-input" min={todayIso} value={folgaDe.ate} onChange={(ev) => setFolgaDe({ ...folgaDe, ate: ev.target.value })} />
              <span className="rx-sub" style={{ fontSize: 13 }}>Em branco, ele fica de folga até você voltar com ele.</span>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 12 }}>
              <button type="button" className="rx-btn ghost" onClick={() => setFolgaDe(null)}>Cancelar</button>
              <button type="submit" className="rx-btn">Tirar folga</button>
            </div>
          </form>
        </div>
      )}

      {minimoAberto && (
        <div className="rx-overlay" onClick={() => setMinimoAberto(null)}>
          <form className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="hb-min-t" onClick={(ev) => ev.stopPropagation()} onSubmit={(ev) => { ev.preventDefault(); ligarDiaMinimo(); }} style={{ maxWidth: 440 }}>
            <h2 id="hb-min-t">Ligar o dia mínimo?</h2>
            <p className="rx-sub">Num dia difícil, fique só com o essencial. Os outros hábitos pausam só hoje, voltam amanhã e não quebram a sequência.</p>
            <fieldset className="hb-min-lista">
              <legend>Quais são essenciais?</legend>
              {habits.filter((h) => !h.completed).map((h) => (
                <label key={h.id}>
                  <input type="checkbox" checked={Boolean(minimoAberto[h.id])} onChange={(ev) => setMinimoAberto({ ...minimoAberto, [h.id]: ev.target.checked })} />
                  <span>{h.title}</span>
                </label>
              ))}
            </fieldset>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 12 }}>
              <button type="button" className="rx-btn ghost" onClick={() => setMinimoAberto(null)}>Cancelar</button>
              <button type="submit" className="rx-btn" disabled={!Object.values(minimoAberto).some(Boolean)}>Ligar dia mínimo</button>
            </div>
          </form>
        </div>
      )}

      {editingHabit && (
        <div className="rx-overlay" onClick={() => setEditingHabit(null)}>
          <form className="rx-dialog hb-ed" role="dialog" aria-modal="true" aria-labelledby="hb-ed-t" onClick={(e) => e.stopPropagation()} onSubmit={salvarEdicao}>
            <h2 id="hb-ed-t">
              Editar hábito
              <button type="button" className="es-x" aria-label="Fechar" onClick={() => setEditingHabit(null)}><X size={18} /></button>
            </h2>
            <div className="hb-ed-corpo">
            <div className="es-field">
              <label htmlFor="hb-ed-name">Nome do hábito</label>
              <input
                id="hb-ed-name"
                className="es-input"
                maxLength={40}
                value={editingHabit.title}
                onChange={(e) => setEditingHabit({ ...editingHabit, title: e.target.value.slice(0, 40) })}
                required
              />
            </div>
            {editingHabit.rotina && <EditorPassos rotina={editingHabit.rotina} onChange={(r) => setEditingHabit((a) => ({ ...a, rotina: r }))} cor={editingHabit.color} corSimbolo={editingHabit.symbolColor || undefined} />}
            {!editingHabit.rotina && <div className="es-field">
              <span className="lbl">Como marcar</span>
              <div className="es-chips" role="group" aria-label="Como marcar">
                {MARCACOES.map(([v, l]) => (
                  <button key={v} type="button" className="es-chip" aria-pressed={editingHabit.trackingType === v} onClick={() => setEditingHabit({ ...editingHabit, trackingType: v, target: v === 'done' ? 1 : Math.max(Number(editingHabit.target) || 1, v === 'counter' ? 2 : 1) })}>{l}</button>
                ))}
              </div>
            </div>}
            {!editingHabit.rotina && editingHabit.trackingType !== 'done' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="es-field">
                  <label htmlFor="hb-ed-meta">Meta</label>
                  <input id="hb-ed-meta" type="number" min={1} inputMode="numeric" className="es-input" value={editingHabit.target} onChange={(e) => setEditingHabit({ ...editingHabit, target: e.target.value })} />
                </div>
                <div className="es-field">
                  <label htmlFor="hb-ed-un">Unidade</label>
                  <input id="hb-ed-un" className="es-input" maxLength={20} placeholder={editingHabit.trackingType === 'value' ? 'min, km, páginas' : 'vezes'} value={editingHabit.unit} onChange={(e) => setEditingHabit({ ...editingHabit, unit: e.target.value })} />
                </div>
              </div>
            )}
            <div className="es-field">
              <span className="lbl">Dias</span>
              {diasEditaveis(editingHabit) ? (
                <div className="es-chips" role="group" aria-label="Dias da semana" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
                  {DIAS_EDICAO.map(([n, l]) => {
                    const on = (editingHabit.repeatDays || []).includes(n);
                    return (
                      <button key={n} type="button" className="es-chip" aria-pressed={on} style={{ padding: 0, justifyContent: 'center' }}
                        onClick={() => {
                          const atual = editingHabit.repeatDays || [];
                          const prox = on ? atual.filter((d) => d !== n) : [...atual, n];
                          if (prox.length) setEditingHabit({ ...editingHabit, repeatDays: prox });
                        }}>{l}</button>
                    );
                  })}
                </div>
              ) : <span className="rx-sub" style={{ fontSize: 13 }}>{periodoTexto(editingHabit)}. Para mudar esse tipo de frequência, crie o hábito de novo.</span>}
            </div>
            <div className="es-field">
              <span className="lbl">Prioridade (opcional)</span>
              <div className="es-chips" role="group" aria-label="Prioridade">
                {PRIORIDADES.map((pr) => (
                  <button key={pr} type="button" className="es-chip" aria-pressed={editingHabit.priority === pr} onClick={() => setEditingHabit({ ...editingHabit, priority: editingHabit.priority === pr ? '' : pr })}>{pr}</button>
                ))}
              </div>
            </div>
            <div className="es-field">
              <span className="lbl">Cor do fundo</span>
              <div className="cr-colors">
                {HABIT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="cr-color-dot"
                    style={{ '--c': c }}
                    aria-label={`Cor ${HABIT_COLOR_NAMES[c] || c}`}
                    aria-pressed={editingHabit.color === c}
                    onClick={() => setEditingHabit({ ...editingHabit, color: c })}
                  />
                ))}
              </div>
            </div>
            <div className="es-field">
              <span className="lbl">Cor do símbolo</span>
              <SeletorCorSimbolo
                valor={editingHabit.symbolColor}
                onChange={(c) => setEditingHabit({ ...editingHabit, symbolColor: c })}
              />
            </div>
            <div className="es-field">
              <button type="button" role="switch" aria-checked={Boolean(editingHabit.terminaEm)} className="pm-linha hb-ed-fim" onClick={() => setEditingHabit({ ...editingHabit, terminaEm: editingHabit.terminaEm ? '' : somaDias(todayIso, 30) })}>
                <span><b>Terminar em uma data</b><small>Depois dela, o hábito sai de hoje e guarda o histórico.</small></span>
                <i className="pm-chave" aria-hidden="true" />
              </button>
              {editingHabit.terminaEm && <input type="date" className="es-input" aria-label="Termina em" required value={editingHabit.terminaEm} onChange={(e) => e.target.value && setEditingHabit({ ...editingHabit, terminaEm: e.target.value })} />}
            </div>
            <div className="es-field">
              <span className="lbl">Funções especiais (opcional)</span>
              <FuncoesEspeciais rotina={editingHabit.rotina} guardada={editingHabit.rotinaAntes} onChange={(r) => setEditingHabit((a) => ({ ...a, rotina: r, rotinaAntes: a.rotina }))} />
            </div>
            {tags.length > 0 && (
              <div className="es-field">
                <GlassSelect
                  label="Categoria"
                  className="hb-glass-select"
                  value={temCategoria(editingHabit) ? editingHabit.category : SEM_CATEGORIA}
                  onValueChange={(v) => setEditingHabit({ ...editingHabit, category: !v || v === SEM_CATEGORIA ? '' : v })}
                  options={[{ value: SEM_CATEGORIA, label: 'Sem categoria' }, ...tags.map((t) => ({ value: t.name, label: t.name }))]}
                />
              </div>
            )}
            <div className="es-field">
              <span className="lbl">Ícone ({HABIT_ICON_OPTIONS.length})</span>
              <div className="cr-icons">
                {HABIT_ICON_OPTIONS.map((opt) => {
                  const Ic = opt.Icon;
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      className="cr-icon-opt relevo"
                      aria-pressed={editingHabit.iconName === opt.name}
                      aria-label={`Ícone ${opt.label}`}
                      title={opt.label}
                      onClick={() => setEditingHabit({ ...editingHabit, iconName: opt.name })}
                    >
                      <IconeRelevo icon={Ic} cor={editingHabit.color} corSimbolo={editingHabit.symbolColor || undefined} tamanho={32} />
                    </button>
                  );
                })}
              </div>
            </div>
            </div>
            <div className="hb-ed-pe">
              <button type="button" className="rx-btn ghost" onClick={() => setEditingHabit(null)}>Cancelar</button>
              <GlassButton type="submit" material="tinted" className="bg-[var(--v6-tint-btn)] text-white">Salvar alterações</GlassButton>
            </div>
          </form>
        </div>
      )}

      <button
        type="button"
        className="hb-fab"
        onClick={onOpenAddHabit}
        aria-label="Novo hábito"
        title="Novo hábito"
      >
        <Plus size={24} strokeWidth={2.4} />
      </button>
    </div>
  );
}
