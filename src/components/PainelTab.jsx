import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  ChevronRight,
  Droplets,
  Dumbbell,
  GripVertical,
  Moon,
  Pencil,
  Pin,
  Play,
  Plus,
  Sliders,
  Smile,
  Sparkles,
  Timer,
  X
} from 'lucide-react';
import { isEventForDate } from '../services/storage';
import { todayLocal, withWaterToday } from '../utils/healthDay';
import { loadState as loadFoco } from './rx/focoStore';
import { calculateDailyWaterTarget } from '../utils/biometricsAndAnalytics';
import { getHabitIcon } from '../utils/habitIcons';
import { IconeRelevo, coresDoHabito } from './rx/IconeRelevo';
import '../styles/painel-v4.css';
import { Aneis, AnelUnico } from './painel/Aneis';
import { Ceu, LinhaDoAgora, periodoDaAtmosfera } from './painel/LinhaDoAgora';
import { useTemaClaro } from './painel/useTemaClaro';
import { EssencialHoje, semanaEssencial } from './painel/EssencialHoje';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';

const PRIORITY = { Alta: 3, 'Média': 2, Baixa: 1 };
const BENTO_PREFS_KEY = 'ethos_painel_bento_v1';
const VITALITY_HIST_KEY = 'ethos_vitality_history_v1';
const MOOD_LOG_KEY = 'ethos_mood_log_v1';
// Mesmo histórico diário que a tela Hábitos grava ({ id do hábito: [datas] })
const HABIT_HISTORY_KEY = 'ethos_habit_history_v1';

const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Horário vazio é "sem horário" (null). Antes virava 0 (meia-noite): item sem término aparecia
// como feito na linha do céu e nunca como "acontecendo agora".
export const toMin = (t) => {
  if (t === null || t === undefined || String(t).trim() === '') return null;
  const [h, m] = String(t).split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};

function sleepHours(bed, wake) {
  const b = toMin(bed);
  const w = toMin(wake);
  if (b === null || w === null) return 0;
  let diff = w - b;
  if (diff < 0) diff += 24 * 60;
  return +(diff / 60).toFixed(1);
}

/** Minutos exatos de sono. As horas com 1 casa decimal (7,3 h) viravam 7h18 em vez de 7h15 (J02). */
export function sleepMinutes(bed, wake) {
  const b = toMin(bed);
  const w = toMin(wake);
  if (b === null || w === null) return 0;
  let diff = w - b;
  if (diff < 0) diff += 24 * 60;
  return diff;
}

/** Saudação pela hora: 0–4 madrugada, 5–11 dia, 12–17 tarde, 18–23 noite. */
export function saudacaoPorHora(h) {
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

async function api(url, method, body) {
  try {
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (err) {
    console.error('Falha ao sincronizar:', err);
  }
}

const MODE_PRESETS = {
  // Modo Essencial (aprovado em 20/12/2026): primeira dobra só com hábitos, água, agenda e semana;
  // o resto do Painel fica em "Mais do seu dia". É o padrão de contas novas.
  essencial: {
    id: 'essencial',
    label: 'Essencial',
    widgets: ['vitality', 'weekly', 'habits', 'next_event', 'focus_mini', 'workout']
  },
  padrao: {
    id: 'padrao',
    label: 'Padrão',
    // Painel v6: foco e treino entram nos Destaques do modo Padrão, ao lado de água e sono
    widgets: ['vitality', 'weekly', 'habits', 'next_event', 'focus_mini', 'workout']
  },
  foco: {
    id: 'foco',
    label: 'Foco',
    widgets: ['vitality', 'focus_mini', 'habits', 'next_event', 'weekly']
  },
  atleta: {
    id: 'atleta',
    label: 'Atleta',
    widgets: ['vitality', 'workout', 'habits', 'weekly']
  },
  zen: {
    id: 'zen',
    label: 'Zen',
    widgets: ['vitality', 'mood', 'habits', 'next_event']
  }
};

const ALL_WIDGETS = [
  { id: 'vitality', label: '3 Anéis de Vitalidade', span: 'pn-span-6' },
  { id: 'weekly', label: 'Evolução semanal', span: 'pn-span-6' },
  { id: 'habits', label: 'Hábitos de hoje', span: 'pn-span-7' },
  { id: 'next_event', label: 'Próximo compromisso', span: 'pn-span-5' },
  { id: 'workout', label: 'Treino do dia', span: 'pn-span-5' },
  { id: 'focus_mini', label: 'Foco & Cultivo', span: 'pn-span-5' },
  { id: 'mood', label: 'Humor & Energia', span: 'pn-span-5' }
];

const MOOD_OPTIONS = [
  { id: 'pleno', label: 'Pleno', score: 5, cor: '#16A34A' },
  { id: 'focado', label: 'Focado', score: 4, cor: '#7C5CFF' },
  { id: 'equilibrado', label: 'Equilibrado', score: 3, cor: '#0EA5E9' },
  { id: 'cansado', label: 'Cansado', score: 2, cor: '#F59E0B' },
  { id: 'sobrecarregado', label: 'Sobrecarregado', score: 1, cor: '#EF4444' }
];

const CALM_REFLECTIONS = [
  'Consistência serena vence intensidade esporádica.',
  'Um passo claro agora vale mais que um plano perfeito amanhã.',
  'Cuide do ritmo hoje para colher clareza na semana inteira.'
];

const WEEK_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEK_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
// Copo da água no Painel v6 (viewBox 24 x 32)
const CUP_V6 = 'M4 4h16l-1.9 23.2a2 2 0 0 1-2 1.8H7.9a2 2 0 0 1-2-1.8z';

// Cartões fixos do Painel v6: anéis, hábitos, próximo compromisso, água e sono.
// Os demais entram como "extras" pelo modo ou por Personalizar.
const EXTRA_WIDGETS = ALL_WIDGETS.filter((w) => ['workout', 'focus_mini', 'mood'].includes(w.id));

// Peso de cada pilar (Hábitos, Corpo, Foco) na nota de vitalidade, conforme o modo (decisão do usuário, 18/12/2026)
const MODE_WEIGHTS = {
  essencial: [0.34, 0.33, 0.33],
  padrao: [0.34, 0.33, 0.33],
  foco: [0.25, 0.25, 0.5],
  atleta: [0.25, 0.5, 0.25],
  zen: [0.4, 0.4, 0.2]
};


function loadBentoPrefs() {
  try {
    const raw = window.localStorage.getItem(BENTO_PREFS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return p && typeof p === 'object' ? p : null;
  } catch {
    return null;
  }
}

function saveBentoPrefs(prefs) {
  try {
    window.localStorage.setItem(BENTO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignora erro de quota
  }
}

function loadVitalityHistory() {
  try {
    const raw = window.localStorage.getItem(VITALITY_HIST_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** Modo de quem ainda não escolheu um: conta nova (nada criado ainda) começa no Essencial. */
export function modoInicial({ habits = [], events = [], workouts = [] } = {}) {
  return habits.length === 0 && events.length === 0 && workouts.length === 0 ? 'essencial' : 'padrao';
}

function loadHabitHistory() {
  try {
    const raw = window.localStorage.getItem(HABIT_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadMoodLog() {
  try {
    const raw = window.localStorage.getItem(MOOD_LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function PainelTab({
  habits = [],
  setHabits,
  events = [],
  workouts = [],
  health = {},
  setHealth,
  tags = [],
  user = null,
  onOpenAdd,
  onSwitchTab,
  onLogSubclassEffort,
  showToast,
  spaceEvents = [],
  pendencias = 0,
  onOpenPendencias,
  focoDisponivel = true,
  sleepRequest = 0,
  aguaRequest = 0,
  moodRequest = 0,
  dadosProntos = true
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  // Preferências de modo, atmosfera e Bento Grid (persistidas)
  const savedPrefs = useMemo(() => loadBentoPrefs(), []);
  // Sem modo salvo neste aparelho, o modo é decidido quando os dados chegam: conta nova (sem
  // hábitos, eventos nem treinos) começa no Essencial; quem já usa fica no Padrão.
  const [mode, setMode] = useState(savedPrefs?.mode || null);
  const [atmoOverride, setAtmoOverride] = useState(savedPrefs?.atmo || 'auto'); // auto | morning | afternoon | night
  const [widgetOrder, setWidgetOrder] = useState(() =>
    Array.isArray(savedPrefs?.order) && savedPrefs.order.length
      ? savedPrefs.order
      : ALL_WIDGETS.map((w) => w.id)
  );
  const [enabledWidgets, setEnabledWidgets] = useState(() =>
    Array.isArray(savedPrefs?.enabled) && savedPrefs.enabled.length
      ? savedPrefs.enabled
      : MODE_PRESETS.padrao.widgets
  );
  const [personalizing, setPersonalizing] = useState(false);
  const [maisAberto, setMaisAberto] = useState(false);
  const [habitHistory, setHabitHistory] = useState(loadHabitHistory);
  const [dragId, setDragId] = useState(null);

  // Modais e pedidos externos vindos do Dock
  const [subPrompt, setSubPrompt] = useState(null);
  const [sleepEdit, setSleepEdit] = useState(false);
  const [moodModalOpen, setMoodModalOpen] = useState(false);
  const [bedIn, setBedIn] = useState(health?.sleep?.bedTime || '23:30');
  const [wakeIn, setWakeIn] = useState(health?.sleep?.wakeTime || '07:00');
  const [ultimoSono, setUltimoSono] = useState(0);
  const [ultimoHumor, setUltimoHumor] = useState(0);
  if (sleepRequest && sleepRequest !== ultimoSono) {
    setUltimoSono(sleepRequest);
    setSleepEdit(true);
  }
  if (moodRequest && moodRequest !== ultimoHumor) {
    setUltimoHumor(moodRequest);
    setMoodModalOpen(true);
  }
  const aguaAtendida = useRef(0);

  // Humor diário
  const [moodLog, setMoodLog] = useState(loadMoodLog);

  // Widget rotativo do Hero
  const [widgetIdx, setWidgetIdx] = useState(0);
  const [widgetPaused, setWidgetPaused] = useState(false);
  const [pinnedSlideId, setPinnedSlideId] = useState(null);

  if (mode === null && dadosProntos) {
    setMode(modoInicial({ habits, events, workouts }));
  }
  const modoAtual = mode || 'padrao';
  const essencial = modoAtual === 'essencial';

  // Salvar preferências Bento (só depois que o modo foi decidido)
  useEffect(() => {
    if (!mode) return;
    saveBentoPrefs({ mode, atmo: atmoOverride, order: widgetOrder, enabled: enabledWidgets });
  }, [mode, atmoOverride, widgetOrder, enabledWidgets]);

  const todayStr = localDate(now);
  const focoMin = Math.round(loadFoco(user?.id).days?.[todayStr]?.min || 0);
  const focoGoalMin = 60;
  const focusPct = Math.min(100, Math.round((focoMin / focoGoalMin) * 100));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const firstName = (user?.name || user?.username || '').split(' ')[0];

  const naturalPeriod = now.getHours() < 12 ? 'morning' : now.getHours() < 18 ? 'afternoon' : 'night';
  const activeAtmo = atmoOverride === 'auto' ? naturalPeriod : atmoOverride;
  // A saudação segue o relógio, não o céu escolhido nos ajustes (antes: "Bom dia" à 01:12).
  const greet = saudacaoPorHora(now.getHours());
  const periodFocusText =
    activeAtmo === 'morning'
      ? 'Manhã · Clareza e primeiros hábitos'
      : activeAtmo === 'afternoon'
        ? 'Tarde · Ritmo de execução e foco'
        : 'Noite · Fechamento sereno do dia';
  const dateLong = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const catOf = (h) => tags.find((t) => t.id === h.tagId || t.name === h.category);

  // ---------- Dados do dia ----------
  const todayEvents = useMemo(
    () => [...events.filter((e) => isEventForDate(e, todayStr)), ...spaceEvents.filter((e) => e.date === todayStr)],
    [events, spaceEvents, todayStr]
  );
  const timed = todayEvents
    .filter((e) => !e.allDay && toMin(e.startTime) !== null)
    .sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
  const todayWorkouts = (workouts || []).filter((w) => (w.scheduledDays || []).includes(now.getDay()));
  // J05 no Painel: o treino agendado para hoje também conta no "A seguir", na linha do céu e na aba
  // Agenda de "Hoje" (antes tudo dizia "Agenda livre" com treino às 18h).
  const treinosHoje = todayWorkouts
    .filter((w) => toMin(w.scheduledTime) !== null)
    .map((w) => ({ id: `treino_${w.id}`, title: w.name, startTime: w.scheduledTime, endTime: null, isWorkout: true, exercicios: (w.exercises || []).length }));
  const timedComTreino = [...timed, ...treinosHoje].sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
  // Fim do compromisso em minutos de hoje: sem fim, dura 1 h; se passa da meia-noite, vai até o fim do dia.
  const fimMin = (e) => {
    const ini = toMin(e.startTime);
    const fim = toMin(e.endTime);
    if (fim === null || fim === undefined || fim === ini) return ini + 60;
    return fim < ini || (e.endDate && e.endDate > todayStr) ? 1440 : fim;
  };
  const live = timedComTreino.find((e) => toMin(e.startTime) <= nowMin && nowMin < fimMin(e) && !e.completed);
  const next = timedComTreino.find((e) => toMin(e.startTime) > nowMin && !e.completed);
  // Sem nada agora nem depois, só vale o que é do dia inteiro ou não tem horário: o que já terminou
  // não volta como "Agora" (avaliação de 26/12/2026).
  const nextOrLive = live || next || todayEvents.find((e) => !e.completed && (e.allDay || toMin(e.startTime) === null)) || null;

  const pending = habits.filter((h) => !h.completed).sort((a, b) => (PRIORITY[b.priority] || 0) - (PRIORITY[a.priority] || 0));
  const completed = habits.filter((h) => h.completed);
  const total = habits.length;
  const doneCount = completed.length;
  const taskPct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const waterGlasses = health?.waterGlasses || 0;
  const waterTarget = health?.waterTarget || 10;
  const glassMl = health?.glassMl || 250;
  const waterPct = Math.min(100, Math.round((waterGlasses / Math.max(1, waterTarget)) * 100));
  const sleepLogged = Boolean(health?.sleep?.logged);
  const hours = sleepLogged ? sleepHours(health?.sleep?.bedTime, health?.sleep?.wakeTime) : 0;
  const sleepPct = sleepLogged ? Math.min(100, Math.round((hours / (health?.sleep?.targetHours || 8)) * 100)) : 0;

  // Pilar Corpo = média entre Água e Sono (ou apenas o que foi registrado)
  const bodyPct = sleepLogged ? Math.round((waterPct + sleepPct) / 2) : waterPct;

  // Índice de vitalidade: média ponderada dos 3 pilares, com o peso do modo escolhido
  const anyActivity = doneCount > 0 || waterGlasses > 0 || sleepLogged || focoMin > 0;
  const [wH, wC, wF] = MODE_WEIGHTS[mode] || MODE_WEIGHTS.padrao;
  const vitality = anyActivity
    ? Math.min(100, Math.round(taskPct * wH + bodyPct * wC + focusPct * wF))
    : 0;
  const vitalityLabel =
    vitality >= 80 ? 'Ritmo ótimo' : vitality >= 60 ? 'Bom ritmo' : vitality >= 40 ? 'Ganhando tração' : 'Começando o dia';

  // Persiste histórico real de vitalidade por dia para o comparativo 7d e o gráfico semanal
  const [vitalityHist, setVitalityHist] = useState(loadVitalityHistory);
  useEffect(() => {
    if (!anyActivity) return;
    setVitalityHist((prev) => {
      if (prev[todayStr] === vitality) return prev;
      const nextHist = { ...prev, [todayStr]: vitality };
      try {
        window.localStorage.setItem(VITALITY_HIST_KEY, JSON.stringify(nextHist));
      } catch {
        // ignora erro de quota
      }
      return nextHist;
    });
  }, [todayStr, vitality, anyActivity]);

  // Série dos últimos 7 dias (dados reais)
  const weeklySeries = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = localDate(d);
      const val = i === 0 ? vitality : (Number(vitalityHist[iso]) || 0);
      arr.push({
        iso,
        label: WEEK_SHORT[d.getDay()],
        dayNum: d.getDate(),
        value: Math.max(0, Math.min(100, val)),
        isToday: i === 0
      });
    }
    return arr;
  }, [now, vitality, vitalityHist]);

  // Sem comparar o dia em andamento com a média de dias inteiros (decisão do usuário, 18/12/2026)
  const bestDay = weeklySeries.reduce((best, cur) => (cur.value > best.value ? cur : best), weeklySeries[0]);

  // Contagem regressiva para o próximo compromisso
  const countdownText = useMemo(() => {
    if (!nextOrLive) return '';
    if (live) return 'Agora';
    const st = toMin(nextOrLive.startTime);
    if (st === null) return 'Dia inteiro';
    const diff = st - nowMin;
    if (diff <= 0) return 'Agora';
    if (diff < 60) return `em ${diff} min`;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return m > 0 ? `em ${h}h ${m}min` : `em ${h}h`;
  }, [nextOrLive, live, nowMin]);

  // ---------- Gestão de Água & Sono ----------
  const WATER_CUP_PRESETS = [
    { ml: 200, label: '200 ml' },
    { ml: 250, label: '250 ml' },
    { ml: 300, label: '300 ml' },
    { ml: 350, label: '350 ml' },
    { ml: 500, label: '500 ml' },
    { ml: 750, label: '750 ml' }
  ];
  const [waterEditOpen, setWaterEditOpen] = useState(false);
  const [customWeight, setCustomWeight] = useState(() => (user?.weight && Number(user.weight) > 0 ? String(user.weight) : ''));
  const [customTarget, setCustomTarget] = useState(waterTarget);
  const [customGlassMl, setCustomGlassMl] = useState(glassMl);

  const validCustomGlassMl = useMemo(() => {
    const n = Number(customGlassMl);
    return Number.isFinite(n) && n >= 50 && n <= 3000 ? Math.round(n) : 250;
  }, [customGlassMl]);

  const waterSuggestion = useMemo(() => {
    const w = parseFloat(String(customWeight).replace(',', '.')) || 0;
    return calculateDailyWaterTarget(w, validCustomGlassMl);
  }, [customWeight, validCustomGlassMl]);

  const recalcTarget = (weight, ml) => {
    const w = parseFloat(String(weight).replace(',', '.')) || 0;
    if (w > 0) setCustomTarget(calculateDailyWaterTarget(w, ml).targetGlasses);
  };
  const changeGlassMl = (value) => {
    setCustomGlassMl(value);
    const n = Number(value);
    if (Number.isFinite(n) && n >= 50 && n <= 3000) recalcTarget(customWeight, Math.round(n));
  };
  const changeWeight = (value) => {
    setCustomWeight(value);
    recalcTarget(value, validCustomGlassMl);
  };
  const openWaterEdit = () => {
    setCustomTarget(waterTarget);
    setCustomGlassMl(glassMl);
    setWaterEditOpen(true);
  };

  const saveHealth = (nextHealth) => {
    const h = withWaterToday(nextHealth);
    setHealth(h);
    if (user) api(`/api/user/${user.id}/health`, 'POST', h);
  };

  const addWater = (n) => {
    const qtd = Number.isInteger(n) && n > 0 ? n : 1;
    const before = health?.waterGlasses || 0;
    const after = before + qtd;
    saveHealth({ ...health, waterGlasses: after });
    showToast?.(`+${qtd} ${qtd === 1 ? 'copo' : 'copos'} de água (${after} de ${waterTarget})`, () => saveHealth({ ...health, waterGlasses: before }));
  };

  useEffect(() => {
    if (!aguaRequest || aguaRequest === aguaAtendida.current) return;
    aguaAtendida.current = aguaRequest;
    addWater();
  }, [aguaRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveSleep = (e) => {
    e.preventDefault();
    const h = sleepHours(bedIn, wakeIn);
    saveHealth({ ...health, sleep: { ...(health?.sleep || {}), bedTime: bedIn, wakeTime: wakeIn, targetHours: health?.sleep?.targetHours || 8, logged: true, date: todayLocal() } });
    setSleepEdit(false);
    showToast?.(`Sono registrado: ${String(h).replace('.', ',')} h`);
  };

  const handleSaveWaterTarget = (e) => {
    e?.preventDefault?.();
    const target = Math.max(1, Number(customTarget) || 8);
    const ml = validCustomGlassMl;
    saveHealth({ ...health, waterTarget: target, waterTargetMl: target * ml, glassMl: ml });
    setWaterEditOpen(false);
    showToast?.(`Meta de água atualizada: ${target} copos de ${ml} ml`);
  };

  // ---------- Ações de Hábitos ----------
  const maybeAskSubclass = (h) => {
    const cat = catOf(h);
    if (cat && cat.has_subclasses && Array.isArray(cat.subclasses) && cat.subclasses.length > 0) {
      setSubPrompt({ habitId: h.id, habitTitle: h.title, categoryName: cat.name, subclasses: cat.subclasses });
    }
  };

  // Grava o dia no histórico que a tela Hábitos já usa, para a semana do Painel ser a mesma.
  const registrarDiaDoHabito = (id, feito) => {
    setHabitHistory((prev) => {
      const lista = Array.isArray(prev[id]) ? prev[id] : [];
      const nova = feito ? (lista.includes(todayStr) ? lista : [...lista, todayStr]) : lista.filter((d) => d !== todayStr);
      const next = { ...prev, [id]: nova };
      try {
        window.localStorage.setItem(HABIT_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignora erro de quota
      }
      return next;
    });
  };

  const toggleHabit = (id) => {
    const h = habits.find((x) => x.id === id);
    const nextCompleted = h ? !h.completed : true;
    const nextCurrent = nextCompleted ? (h?.target || 1) : 0;
    setHabits((prev) => prev.map((x) => (x.id === id ? { ...x, completed: nextCompleted, current: nextCurrent } : x)));
    registrarDiaDoHabito(id, nextCompleted);
    if (nextCompleted) maybeAskSubclass(h);
    showToast?.(nextCompleted ? `Hábito "${h?.title || 'Rotina'}" concluído` : `Hábito "${h?.title || 'Rotina'}" desmarcado`, () => toggleHabit(id));
    if (user) {
      api(`/api/user/${user.id}/habit/${id}`, 'PUT', { current: nextCurrent, completed: nextCompleted });
      // O PUT acima é o registro do hábito. A rota /checkin não existe no servidor (dava 404, auditoria de 21/12/2026).
    }
  };

  const assignSubclass = (sub) => {
    const p = subPrompt;
    if (!p) return;
    setHabits((prev) => prev.map((x) => (x.id === p.habitId ? { ...x, subclassId: sub?.id || null, subclassName: sub?.name || null } : x)));
    setSubPrompt(null);
    if (sub) onLogSubclassEffort?.(p.categoryName, sub.name, 1);
    if (user) {
      const h = habits.find((x) => x.id === p.habitId);
      api(`/api/user/${user.id}/habit/${p.habitId}`, 'PUT', { current: h?.target || 1, completed: true, subclassId: sub?.id || null, subclassName: sub?.name || null });
    }
  };

  // ---------- Humor ----------
  const todayMoodId = moodLog[todayStr] || null;
  const selectMood = (id) => {
    const nextLog = { ...moodLog, [todayStr]: id };
    setMoodLog(nextLog);
    try {
      window.localStorage.setItem(MOOD_LOG_KEY, JSON.stringify(nextLog));
    } catch {
      // ignora erro de quota
    }
    const opt = MOOD_OPTIONS.find((m) => m.id === id);
    setMoodModalOpen(false);
    if (opt) showToast?.(`Energia de hoje: ${opt.label}`);
  };

  // ---------- Troca de Modo & Reordenação de Widgets ----------
  const applyMode = (modeId) => {
    const preset = MODE_PRESETS[modeId];
    if (!preset) return;
    setMode(modeId);
    setEnabledWidgets(preset.widgets);
    setWidgetOrder((prev) => {
      const rest = prev.filter((id) => !preset.widgets.includes(id));
      return [...preset.widgets, ...rest];
    });
  };

  const toggleWidget = (id) => {
    setEnabledWidgets((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const moveWidget = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    setWidgetOrder((prev) => {
      const copy = [...prev];
      const a = copy.indexOf(fromId);
      const b = copy.indexOf(toId);
      if (a < 0 || b < 0) return prev;
      const [item] = copy.splice(a, 1);
      copy.splice(b, 0, item);
      return copy;
    });
  };

  const nudgeWidget = (id, dir) => {
    const active = widgetOrder.filter((w) => enabledWidgets.includes(w));
    const idx = active.indexOf(id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= active.length) return;
    moveWidget(id, active[targetIdx]);
  };

  // ---------- Widget Rotativo do Hero ----------
  const reflection = CALM_REFLECTIONS[now.getDate() % CALM_REFLECTIONS.length];
  const widgetSlides = useMemo(() => {
    const slides = [
      nextOrLive && {
        id: 'evento',
        tag: live ? 'Acontecendo agora' : nextOrLive.isWorkout ? 'Próximo treino' : 'Próximo compromisso',
        title: nextOrLive.title,
        detail: `${nextOrLive.startTime || 'Dia inteiro'} · ${countdownText}`,
        cor: nextOrLive.isWorkout ? 'var(--rx-m-treino)' : 'var(--rx-m-agenda)',
        Icon: nextOrLive.isWorkout ? Dumbbell : CalendarClock
      },
      {
        id: 'habitos',
        tag: 'Ritmo de hábitos',
        title: total > 0 ? `${doneCount} de ${total} ${total === 1 ? 'concluído' : 'concluídos'} hoje (${taskPct}%)` : 'Pronto para o primeiro hábito',
        detail: pending[0] ? `Próximo: ${pending[0].title}` : total > 0 ? 'Todos os hábitos de hoje estão em dia.' : 'Use o Dock abaixo para criar.',
        cor: 'var(--rx-m-habitos)',
        Icon: CheckCircle2
      },
      {
        id: 'corpo',
        tag: 'Corpo & Energia',
        title: `${waterGlasses} de ${waterTarget} copos · ${sleepLogged ? `${String(hours).replace('.', ',')}h de sono` : 'Sono pendente'}`,
        detail: `${waterPct}% da meta de hidratação atingida hoje.`,
        cor: 'var(--rx-m-agua)',
        Icon: Droplets
      },
      {
        id: 'reflexao',
        tag: 'Reflexão',
        title: reflection,
        detail: periodFocusText,
        cor: 'var(--rx-violet)',
        Icon: Sparkles
      }
    ].filter(Boolean);
    return slides;
  }, [nextOrLive, live, countdownText, total, doneCount, taskPct, pending, waterGlasses, waterTarget, sleepLogged, hours, waterPct, reflection, periodFocusText]);

  useEffect(() => {
    if (widgetPaused || pinnedSlideId || widgetSlides.length <= 1) return undefined;
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return undefined;
    const id = window.setInterval(() => {
      setWidgetIdx((prev) => (prev + 1) % widgetSlides.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [widgetPaused, pinnedSlideId, widgetSlides.length]);

  const activeWidget =
    (pinnedSlideId && widgetSlides.find((s) => s.id === pinnedSlideId)) ||
    widgetSlides[widgetIdx % widgetSlides.length] ||
    widgetSlides[0];
  const WidgetIcon = activeWidget.Icon;

  // ---------- Painel v6: dados de apoio ----------
  const dateCap = dateLong.replace(/^./, (c) => c.toUpperCase());
  const hr = now.getHours() + now.getMinutes() / 60;
  const hoursTxt = String(hours).replace('.', ',');
  const litersOf = (glasses) => ((glasses * glassMl) / 1000).toFixed(2).replace('.', ',');
  const litersTxt = litersOf(waterGlasses);
  const targetLitersTxt = litersOf(waterTarget);

  // Hábitos de hoje: até 6 no Painel; o resto fica em Hábitos
  const [hojeView, setHojeView] = useState('habitos');
  const habitsShown = habits.slice(0, 6);

  // ---------- Hidratação ----------
  const cupsShown = Math.min(Math.max(1, waterTarget), 12);
  const expectedWater = Math.min(1, Math.max(0, (hr - 7) / 15));
  const waterRatio = waterGlasses / Math.max(1, waterTarget);
  const onPace = waterRatio >= expectedWater - 0.08;
  const waterMsg = waterRatio >= 1 ? 'meta batida' : onPace ? 'no ritmo' : 'um copo agora te deixa no ritmo';
  const setCups = (n) => {
    const before = health?.waterGlasses || 0;
    const after = n <= before ? n - 1 : n;
    saveHealth({ ...health, waterGlasses: after });
    showToast?.(`Água: ${after} de ${waterTarget} copos`, () => saveHealth({ ...health, waterGlasses: before }));
  };

  // ---------- Base v6: céu, linha do agora, anéis e destaques (aprovada em 19/12/2026) ----------
  const temaClaro = useTemaClaro();
  // Dia livre: o horizonte do céu termina junto com o herói, medido na tela, para não passar atrás dos números.
  const heroiRef = useRef(null);
  const [horizonte, setHorizonte] = useState(null);
  const periodoCeu = periodoDaAtmosfera(atmoOverride, hr);

  // Linha do agora: compromissos e treinos de hoje com horário (hábitos não têm hora marcada)
  const eventosLinha = timedComTreino.map((e) => {
    const ini = toMin(e.startTime);
    const fim = fimMin(e);
    return {
      id: e.id || `${e.title}-${e.startTime}`,
      t: ini / 60,
      titulo: e.title || (e.isWorkout ? 'Treino' : 'Compromisso'),
      cor: e.isWorkout ? 'var(--v6-c-treino)' : 'var(--v6-c-agenda)',
      feito: Boolean(e.completed) || fim <= nowMin
    };
  });
  const proximoLinhaId = next ? next.id || `${next.title}-${next.startTime}` : null;
  // Aba Agenda de "Hoje": compromissos do dia e os treinos agendados, em ordem de horário.
  const agendaHoje = [...todayEvents, ...treinosHoje].sort((a, b) => (toMin(a.startTime) ?? -1) - (toMin(b.startTime) ?? -1));
  // Dia sem compromissos nem treinos: uma linha curta no lugar do cartão "A seguir" e da linha do céu
  // (decisão do usuário em 20/12/2026: "Linha curta, sem céu").
  const agendaVazia = todayEvents.length === 0 && todayWorkouts.length === 0;
  const diaLivre = agendaVazia && !essencial;
  useLayoutEffect(() => {
    const heroi = heroiRef.current;
    if (!diaLivre || !heroi) {
      setHorizonte(null);
      return undefined;
    }
    const medir = () => {
      // Soma as posições até o elemento que segura o céu. A animação de entrada da tela cria um
      // apoio temporário (position: static com transform), que não conta.
      let fim = heroi.offsetHeight;
      for (let el = heroi; el; el = el.offsetParent) {
        if (el !== heroi && window.getComputedStyle(el).position !== 'static') break;
        fim += el.offsetTop;
      }
      setHorizonte(fim > 0 ? fim + 24 : null);
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(heroi);
    return () => ro.disconnect();
  }, [diaLivre]);
  // Com poucos hábitos, a semana vai para baixo da lista e as duas colunas ficam equilibradas.
  const semanaNaLista = diaLivre && total <= 3;
  const qtdTreinosLinha = eventosLinha.length - timed.length;
  const rotuloLinha = eventosLinha.length
    ? `Linha do dia com ${[timed.length && `${timed.length} ${timed.length === 1 ? 'compromisso' : 'compromissos'}`, qtdTreinosLinha && `${qtdTreinosLinha} ${qtdTreinosLinha === 1 ? 'treino' : 'treinos'}`].filter(Boolean).join(' e ')}`
    : 'Linha do dia, sem compromissos com horário hoje';
  const depoisDoProximo = next ? timedComTreino.filter((e) => toMin(e.startTime) > toMin(next.startTime) && !e.completed).slice(0, 2) : [];

  // Resumo do herói: o que foi feito e o que falta, com dados reais
  const faltam = pending.slice(0, 2).map((h) => h.title);
  const ledeResto =
    total === 0
      ? 'Comece com um hábito pequeno e o Painel acompanha o seu dia.'
      : faltam.length
        ? `Ainda hoje: ${faltam.join(' e ')}.`
        : 'Tudo feito por hoje.';

  const semFazer = total > 0 && doneCount === 0;
  const ledeInicio = semFazer
    ? `${total} ${total === 1 ? 'hábito' : 'hábitos'} para hoje`
    : `${doneCount} de ${total} ${total === 1 ? 'hábito' : 'hábitos'}`;
  // Nota que vem só do sono: dizer de onde sai, para não parecer erro ao lado de tudo zerado.
  const soSono = sleepLogged && doneCount === 0 && waterGlasses === 0 && focoMin === 0;

  // Foco nos últimos 7 dias (dados reais do Foco)
  const focoDias = (() => {
    const dias = loadFoco(user?.id).days || {};
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      const iso = localDate(d);
      return { iso, rotulo: i === 6 ? 'Hoje' : WEEK_SHORT[d.getDay()], letra: WEEK_SHORT[d.getDay()][0], min: Math.round(dias[iso]?.min || 0) };
    });
  })();
  const focoMax = Math.max(focoGoalMin, ...focoDias.map((d) => d.min));

  // Treino: dias com ficha marcada nesta semana (segunda a domingo)
  const semanaTreino = (() => {
    const seg = new Date(now);
    seg.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(seg);
      d.setDate(seg.getDate() + i);
      const dow = d.getDay();
      const fichas = (workouts || []).filter((w) => (w.scheduledDays || []).includes(dow));
      return { dow, letra: WEEK_SHORT[dow][0], hoje: dow === now.getDay(), fichas };
    });
  })();
  const diasComTreino = semanaTreino.filter((d) => d.fichas.length).length;
  const proximaFicha = todayWorkouts[0] || workouts[0] || null;

  // Sono: a última noite registrada numa linha do tempo das 22h às 8h
  const eixoSono = (t) => ((t < 12 ? t + 24 : t) - 22) / 10 * 100;
  const bedH = (toMin(health?.sleep?.bedTime) ?? 0) / 60;
  const wakeH = (toMin(health?.sleep?.wakeTime) ?? 0) / 60;
  const minTotalSono = sleepLogged ? sleepMinutes(health?.sleep?.bedTime, health?.sleep?.wakeTime) : 0;
  const horasSono = Math.floor(minTotalSono / 60);
  const minSono = minTotalSono % 60;

  const nbsp = '\u00a0';
  const orderedExtras = widgetOrder.filter((id) => enabledWidgets.includes(id) && EXTRA_WIDGETS.some((w) => w.id === id));
  const ringsLabel = `Hábitos ${doneCount} de ${total}, água ${litersTxt} de ${targetLitersTxt} litros, foco ${focoMin} de ${focoGoalMin} minutos`;

  // Esc fecha as janelas do Painel
  useEffect(() => {
    if (!sleepEdit && !moodModalOpen && !waterEditOpen) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setSleepEdit(false);
      setMoodModalOpen(false);
      setWaterEditOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sleepEdit, moodModalOpen, waterEditOpen]);

  // Cartões extras (modo ou Personalizar): podem ser reordenados enquanto se personaliza
  const renderWidget = (id) => {
    const meta = ALL_WIDGETS.find((w) => w.id === id);
    const dragProps = personalizing
      ? {
          draggable: true,
          onDragStart: () => setDragId(id),
          onDragOver: (e) => e.preventDefault(),
          onDrop: () => {
            moveWidget(dragId, id);
            setDragId(null);
          },
          onDragEnd: () => setDragId(null)
        }
      : {};
    const reorderBar = personalizing ? (
      <div className="v6-drag">
        <span><GripVertical size={14} aria-hidden="true" /> Arrastar</span>
        <span>
          <button type="button" className="v6-ib sm" aria-label={`Subir ${meta?.label}`} onClick={() => nudgeWidget(id, -1)}><ArrowUp size={13} /></button>
          <button type="button" className="v6-ib sm" aria-label={`Descer ${meta?.label}`} onClick={() => nudgeWidget(id, 1)}><ArrowDown size={13} /></button>
        </span>
      </div>
    ) : null;
    const cls = `v6-glass v6-hl v6-lit${personalizing ? ' editing' : ''}`;

    if (id === 'workout') {
      return (
        <article key={id} className={cls} style={{ '--c': 'var(--v6-c-treino)' }} data-testid="widget-workout" {...dragProps}>
          {reorderBar}
          <div className="v6-hl-h"><Dumbbell size={17} aria-hidden="true" />Treino<button type="button" className="v6-hl-go" onClick={() => onSwitchTab?.('workouts')}>esta semana<ChevronRight size={12} aria-hidden="true" /></button></div>
          <div className="v6-hl-v">{diasComTreino}<small>{diasComTreino === 1 ? 'dia' : 'dias'}</small></div>
          <div className="v6-hl-s">{proximaFicha ? `${todayWorkouts.length ? 'Hoje' : 'Próxima'}: ${proximaFicha.name} · ${(proximaFicha.exercises || []).length}${nbsp}exercícios` : 'Nenhuma ficha criada ainda'}</div>
          <div className="v6-hl-c">
            <div className="v6-caps" role="img" aria-label={`Fichas marcadas em ${diasComTreino} dias desta semana`}>
              {semanaTreino.map((d) => (
                <span key={d.dow} className={`v6-cap${d.fichas.length ? ' plan' : ''}${d.hoje ? ' hoje' : ''}`} title={d.fichas.length ? d.fichas.map((f) => f.name).join(', ') : 'Descanso'} />
              ))}
            </div>
            <div className="v6-caps-d" aria-hidden="true">{semanaTreino.map((d) => <span key={d.dow} className={d.hoje ? 'hoje' : ''}>{d.letra}</span>)}</div>
            <GlassButton size="sm" material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)] v6-hl-act" iconPosition="start" icon={proximaFicha ? <Play fill="currentColor" aria-hidden="true" /> : <Plus aria-hidden="true" />} onClick={() => onSwitchTab?.('workouts')}>
              {proximaFicha ? 'Abrir ficha' : 'Criar ficha'}
            </GlassButton>
          </div>
        </article>
      );
    }

    if (id === 'focus_mini') {
      return (
        <article key={id} className={cls} style={{ '--c': 'var(--v6-c-foco)' }} data-testid="widget-focus" {...dragProps}>
          {reorderBar}
          <div className="v6-hl-h"><Timer size={17} aria-hidden="true" />Foco<button type="button" className="v6-hl-go" onClick={() => onSwitchTab?.('focus')}>hoje<ChevronRight size={12} aria-hidden="true" /></button></div>
          <div className="v6-hl-v">{focoMin}<small>min</small></div>
          <div className="v6-hl-s">{focoMin ? `${focusPct}% da meta de ${focoGoalMin}${nbsp}min` : `meta de ${focoGoalMin}${nbsp}min por dia`}</div>
          <div className="v6-hl-c">
            <div className="v6-bars" role="img" aria-label="Minutos de foco por dia na última semana, hoje ainda em andamento">
              {focoDias.map((d, i) => (
                <div key={d.iso} className={`v6-bar${i === 6 ? ' now part' : ''}`} title={`${d.rotulo}: ${d.min} min`}>
                  <span className="tk"><i style={{ height: d.min > 0 ? `${Math.max((d.min / focoMax) * 100, 7)}%` : 0 }} /></span>
                  <small>{d.letra}</small>
                </div>
              ))}
            </div>
            {focoDisponivel && (
              <GlassButton size="sm" material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)] v6-hl-act" data-testid="pn-acao-foco" iconPosition="start" icon={<Play fill="currentColor" aria-hidden="true" />} onClick={() => onSwitchTab?.('focus')}>
                Começar foco
              </GlassButton>
            )}
          </div>
        </article>
      );
    }

    if (id === 'mood') {
      const humor = MOOD_OPTIONS.find((m) => m.id === todayMoodId);
      return (
        <article key={id} className={`${cls} v6-hl-wide`} style={{ '--c': humor?.cor || 'var(--v6-c-humor)' }} data-testid="widget-mood" {...dragProps}>
          {reorderBar}
          <div className="v6-hl-h"><Smile size={17} aria-hidden="true" />Humor e energia</div>
          <div className="v6-hl-v sm">{humor ? humor.label : 'Como você está?'}</div>
          <div className="v6-hl-s">{humor ? 'registrado hoje' : 'um toque registra o dia'}</div>
          <div className="v6-hl-c">
            <div className="v6-moods">
              {MOOD_OPTIONS.map((m) => (
                <button key={m.id} type="button" className="v6-mood" style={{ '--mc': m.cor }} aria-pressed={todayMoodId === m.id} onClick={() => selectMood(m.id)}>
                  <i aria-hidden="true" />{m.label}
                </button>
              ))}
            </div>
          </div>
        </article>
      );
    }
    return null;
  };

  // ---------- Modo Essencial (protótipo da Fase 3) ----------
  const semanaEss = semanaEssencial(habitHistory, total, now, doneCount);
  const treinoSemHora = todayWorkouts.find((w) => toMin(w.scheduledTime) === null);
  const proximoEss = nextOrLive
    ? {
        titulo: nextOrLive.title || (nextOrLive.isWorkout ? 'Treino' : 'Compromisso'),
        hora: nextOrLive.allDay || !nextOrLive.startTime ? 'Dia todo' : nextOrLive.startTime,
        quando: live ? 'agora' : toMin(nextOrLive.startTime) !== null ? countdownText : '',
        treino: Boolean(nextOrLive.isWorkout)
      }
    : treinoSemHora
      ? { titulo: treinoSemHora.name || 'Treino', hora: 'Hoje', quando: '', treino: true }
      : null;
  const EnvoltorioMais = essencial ? 'div' : React.Fragment;
  const envoltorioProps = essencial ? { id: 'ess-mais-conteudo', className: 'ess-mais-conteudo', 'data-testid': 'ess-mais-conteudo' } : {};

  // ---------- Os dois cartões do dia: anéis e hábitos (no dia livre, os hábitos vêm primeiro) ----------
  const semana = (
    <>
      <button type="button" className="v6-week" data-testid="widget-weekly" onClick={() => onSwitchTab?.('telemetry')} aria-label={`Vitalidade dos últimos 7 dias. Melhor dia: ${bestDay.value > 0 ? `${WEEK_LONG[WEEK_SHORT.indexOf(bestDay.label)]}, ${bestDay.value}%` : 'sem registro'}. Abrir Progresso`}>
        {weeklySeries.map((d) => (
          <span key={d.iso} className={`v6-wk${d.isToday ? ' today' : ''}`} title={`${d.label}: ${d.value}%`}>
            <small>{d.isToday ? 'hoje' : d.label}</small>
            <AnelUnico valor={d.value} />
          </span>
        ))}
      </button>
      <div className="v6-week-f">
        <span>Melhor dia: <b>{bestDay.value > 0 ? `${WEEK_LONG[WEEK_SHORT.indexOf(bestDay.label)]} · ${bestDay.value}%` : 'ainda sem registro'}</b></span>
        <button type="button" className="v6-link" onClick={() => onSwitchTab?.('telemetry')}>Progresso<ChevronRight size={13} aria-hidden="true" /></button>
      </div>
    </>
  );
  // ANÉIS: hábitos, água e foco de hoje, e a vitalidade da semana
  const cartaoAneis = (
    <article key="aneis" className="v6-glass v6-card v6-ringcard v6-lit v6-in" style={{ '--d': '280ms' }} data-testid="widget-vitality" aria-labelledby="v6-aneis-t">
      <div className="v6-c-h">
        <h2 className="v6-c-t" id="v6-aneis-t">Anéis</h2>
        <span className="v6-sub">Hoje</span>
        <span className="v6-end">
          <span className="v6-vit num" title={`Vitalidade ${vitality} de 100: ${vitalityLabel} (modo ${MODE_PRESETS[mode]?.label || 'Padrão'})`}>Vitalidade <b>{vitality}</b>{soSono && <small>só pelo sono</small>}</span>
        </span>
      </div>
      <div className="v6-rings-row">
        <Aneis valores={[taskPct, waterPct, focusPct]} rotulo={ringsLabel} tamanho={diaLivre ? 196 : 248} espessura={diaLivre ? 20 : 25} folga={4} className="v6-rings-main" />
        <div className="v6-legend">
          <div style={{ '--a': 'var(--v6-rg-hab-a)', '--b': 'var(--v6-rg-hab-b)' }}>
            <div className="v6-lg-k"><i aria-hidden="true" />Hábitos</div>
            <div className="v6-lg-v num">{doneCount}<small>de {total}</small></div>
          </div>
          <div style={{ '--a': 'var(--v6-rg-agua-a)', '--b': 'var(--v6-rg-agua-b)' }}>
            <div className="v6-lg-k"><i aria-hidden="true" />Água</div>
            <div className="v6-lg-v num">{waterGlasses ? litersTxt : 0}<small>de {targetLitersTxt}{nbsp}L</small></div>
            {diaLivre && <button type="button" className="v6-ib v6-lg-b" aria-label="Somar um copo de água" title="Somar um copo de água" onClick={() => addWater(1)}><Plus size={17} aria-hidden="true" /></button>}
          </div>
          <div style={{ '--a': 'var(--v6-rg-foco-a)', '--b': 'var(--v6-rg-foco-b)' }}>
            <div className="v6-lg-k"><i aria-hidden="true" />Foco</div>
            <div className="v6-lg-v num">{focoMin}<small>de {focoGoalMin}{nbsp}min</small></div>
            {diaLivre && <button type="button" className="v6-ib v6-lg-b" aria-label="Abrir o Foco" title="Abrir o Foco" onClick={() => onSwitchTab?.('focus')}><Play size={15} aria-hidden="true" /></button>}
          </div>
        </div>
      </div>
      {!semanaNaLista && semana}
    </article>
  );
  // HÁBITOS DE HOJE: alterna com a agenda do dia (no Essencial já está no topo)
  const cartaoHabitos = essencial ? null : (
    <article key="habitos" className="v6-glass v6-card v6-lit v6-in" style={{ '--d': '330ms' }} data-testid="widget-habits" aria-labelledby="v6-hab-t">
      <div className="v6-c-h wrap">
        <h2 className="v6-c-t" id="v6-hab-t">{hojeView === 'habitos' ? 'Hábitos de hoje' : 'Agenda de hoje'}</h2>
        <span className="v6-sub num">{hojeView === 'habitos' ? (total ? `${doneCount} de ${total}` : '') : agendaHoje.length ? `${agendaHoje.length}` : ''}</span>
        <span className="v6-end">
          <GlassTabs
            aria-label="Hoje"
            size="sm"
            value={hojeView}
            onValueChange={setHojeView}
            options={[
              { value: 'habitos', label: 'Hábitos' },
              { value: 'agenda', label: `Agenda${agendaHoje.length ? ` · ${agendaHoje.length}` : ''}` }
            ]}
          />
          <button
            type="button"
            className="v6-ib"
            aria-label={hojeView === 'habitos' ? 'Abrir Hábitos e rotinas' : 'Abrir a agenda semanal'}
            title={hojeView === 'habitos' ? 'Abrir Hábitos e rotinas' : 'Abrir a agenda semanal'}
            onClick={() => onSwitchTab?.(hojeView === 'habitos' ? 'habits' : 'calendar')}
          >
            <ArrowUpRight size={17} />
          </button>
        </span>
      </div>
      {hojeView === 'habitos' ? (
        total > 0 ? (
          <div className="v6-list">
            {habitsShown.map((h) => {
              const HIcon = getHabitIcon(h.iconName || h.icon_name || 'CheckCircle2');
              const cat = catOf(h);
              return (
                <div key={h.id} className={`v6-row${h.completed ? ' done' : ''}`}>
                  <IconeRelevo icon={HIcon} {...coresDoHabito(h)} tamanho={34} />
                  <div className="v6-row-tx">
                    <div className="v6-r-t">{h.title}</div>
                    <div className="v6-r-s">{h.completed ? 'Feito hoje' : cat?.name || h.category || 'Hábito'}{h.target > 1 ? ` · ${h.current || 0} de ${h.target}` : ''}</div>
                  </div>
                  <button
                    type="button"
                    className="v6-check"
                    aria-pressed={Boolean(h.completed)}
                    aria-label={`${h.completed ? 'Desmarcar' : 'Concluir'} ${h.title}`}
                    onClick={() => toggleHabit(h.id)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8" /></svg>
                  </button>
                </div>
              );
            })}
            <div className="v6-list-f">
              {habits.length > habitsShown.length && (
                <button type="button" className="v6-link" onClick={() => onSwitchTab?.('habits')}>Ver todos os {habits.length}<ChevronRight size={13} aria-hidden="true" /></button>
              )}
              <button type="button" className="v6-link" onClick={() => onOpenAdd?.('habit')}><Plus size={14} aria-hidden="true" />Criar hábito</button>
            </div>
          </div>
        ) : (
          <div className="v6-empty">
            <span className="v6-tile lg" style={{ '--c': 'var(--v6-c-habitos)' }}><CheckCircle2 size={22} aria-hidden="true" /></span>
            <div>
              <b>Criar o primeiro hábito</b>
              <small>Comece por algo pequeno, como beber um copo de água ao acordar.</small>
            </div>
            <GlassButton material="tinted" className="bg-[var(--v6-tint-btn)] text-white" iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onOpenAdd?.('habit')}>Criar hábito</GlassButton>
          </div>
        )
      ) : agendaHoje.length ? (
        <ol className="rx-spine v6-spine">
          {agendaHoje.map((e) => (
              <li key={e.id || `${e.title}-${e.startTime}`} className={e.completed ? 'done' : ''}>
                <span className="hr num">{e.allDay || !e.startTime ? 'Dia todo' : e.startTime}</span>
                <span className="tt">{e.title}</span>
                {e.isWorkout && <span className="lc">Treino · {e.exercicios}{nbsp}{e.exercicios === 1 ? 'exercício' : 'exercícios'}</span>}
                {e.location && <span className="lc">{e.location}</span>}
              </li>
            ))}
        </ol>
      ) : (
        <div className="v6-empty">
          <span className="v6-tile lg" style={{ '--c': 'var(--v6-c-agenda)' }}><CalendarDays size={22} aria-hidden="true" /></span>
          <div>
            <b>Agenda livre hoje</b>
            <small>Marque um compromisso e ele entra na linha do agora.</small>
          </div>
          <GlassButton material="tinted" className="bg-[var(--v6-tint-btn)] text-white" iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onOpenAdd?.('event')}>Novo evento</GlassButton>
        </div>
      )}
      {semanaNaLista && (
        <section className="v6-sem-bloco" aria-labelledby="v6-sem-t">
          <h3 id="v6-sem-t">Últimos 7 dias</h3>
          {semana}
        </section>
      )}
    </article>
  );

  return (
    <div className={`pn-bento-root pv6${essencial ? ' ess' : ''}${diaLivre ? ' livre' : ''}`} data-atmo={activeAtmo} data-mode={modoAtual}>
      <Ceu periodo={periodoCeu} claro={temaClaro} horizonte={diaLivre ? horizonte : null} />

      {essencial && (
        <EssencialHoje
          data={dateCap}
          saudacao={`${greet}${firstName ? `, ${firstName}` : ''}`}
          resumo={ledeResto}
          feitos={doneCount}
          total={total}
          habitos={habitsShown}
          totalHabitos={habits.length}
          catOf={catOf}
          onToggle={toggleHabit}
          agua={{ copos: waterGlasses, meta: waterTarget, ml: glassMl }}
          onAgua={addWater}
          onEditarAgua={openWaterEdit}
          proximo={proximoEss}
          semana={semanaEss}
          maisAberto={maisAberto}
          onMais={() => setMaisAberto((v) => !v)}
          onSwitchTab={onSwitchTab}
          onOpenAdd={onOpenAdd}
        />
      )}

      {/* Herói direto no céu: data, saudação e o resumo do dia */}
      {!essencial && (
      <div className="v6-hero" ref={heroiRef}>
        <div className="v6-hero-tx">
          <div className="v6-date v6-in">{dateCap}</div>
          <h1 className="v6-h-large v6-in" style={{ '--d': '60ms' }}>{greet}{firstName ? `, ${firstName}` : ''}</h1>
          <p className="v6-lede v6-in" style={{ '--d': '120ms' }}>
            {total > 0 && <b>{ledeInicio}</b>}{total === 0 ? '' : semFazer ? '. ' : total === 1 ? ' feito. ' : ' feitos. '}{semFazer ? `Comece por ${faltam[0]}.` : ledeResto}
          </p>
          {agendaVazia && (
            <p className="v6-agenda-livre v6-in" style={{ '--d': '140ms' }} data-testid="pn-agenda-livre">
              <CalendarDays size={15} aria-hidden="true" />
              <span>Agenda livre hoje</span>
              <span aria-hidden="true">·</span>
              <button type="button" className="v6-link" onClick={() => onOpenAdd?.('event')}><Plus size={14} aria-hidden="true" />Evento</button>
            </p>
          )}
          <div
            className="v6-resumo v6-in"
            style={{ '--d': '160ms' }}
            data-testid="pn-hero-widget"
            onMouseEnter={() => setWidgetPaused(true)}
            onMouseLeave={() => setWidgetPaused(false)}
          >
            <WidgetIcon size={15} aria-hidden="true" />
            <span className="tx" key={activeWidget.id} title={activeWidget.title}><b>{activeWidget.tag}</b> {activeWidget.title}</span>
            <button
              type="button"
              className={`v6-ib sm${pinnedSlideId === activeWidget.id ? ' on' : ''}`}
              aria-pressed={pinnedSlideId === activeWidget.id}
              aria-label={pinnedSlideId === activeWidget.id ? 'Desafixar card' : 'Fixar este card'}
              title={pinnedSlideId === activeWidget.id ? 'Desafixar' : 'Fixar este card'}
              onClick={() => setPinnedSlideId((prev) => (prev === activeWidget.id ? null : activeWidget.id))}
            >
              <Pin size={12} />
            </button>
            <button
              type="button"
              className="v6-ib sm"
              aria-label="Próximo resumo"
              onClick={() => {
                setPinnedSlideId(null);
                setWidgetIdx((i) => (i + 1) % widgetSlides.length);
              }}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {/* A seguir: o próximo compromisso real da agenda (some quando o dia está livre) */}
        {!agendaVazia && (
          <article className="v6-glass v6-next v6-lit v6-in" style={{ '--d': '160ms' }} data-testid="widget-next-event" aria-labelledby="v6-next-t">
            <div className="v6-next-h">
              <span id="v6-next-t"><Clock size={13} aria-hidden="true" />{live ? 'Acontecendo agora' : 'A seguir'}</span>
              {nextOrLive && <span className="num">{countdownText}</span>}
            </div>
            {nextOrLive ? (
              <>
                <div className="v6-next-row">
                  {nextOrLive.isWorkout
                    ? <span className="v6-tile lg" style={{ '--c': 'var(--v6-c-treino)' }}><Dumbbell size={22} aria-hidden="true" /></span>
                    : <span className="v6-tile lg" style={{ '--c': 'var(--v6-c-agenda)' }}><CalendarDays size={22} aria-hidden="true" /></span>}
                  <div>
                    <div className="v6-next-t">{nextOrLive.title}</div>
                    <div className="v6-next-s num">
                      {nextOrLive.allDay || !nextOrLive.startTime ? 'Dia inteiro' : `${nextOrLive.startTime}${nextOrLive.endTime ? ` às ${nextOrLive.endTime}` : ''}`}
                      {nextOrLive.isWorkout ? ` · Treino · ${nextOrLive.exercicios}${nbsp}${nextOrLive.exercicios === 1 ? 'exercício' : 'exercícios'}` : ''}
                      {nextOrLive.location ? ` · ${nextOrLive.location}` : ''}
                    </div>
                  </div>
                </div>
                <div className="v6-next-acts">
                  {nextOrLive.isWorkout
                    ? <GlassButton material="tinted" className="bg-[var(--v6-tint-btn)] text-white" onClick={() => onSwitchTab?.('workouts')}>Abrir treino</GlassButton>
                    : <GlassButton material="tinted" className="bg-[var(--v6-tint-btn)] text-white" onClick={() => onSwitchTab?.('calendar')}>Abrir na agenda</GlassButton>}
                  <GlassButton material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)]" iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onOpenAdd?.('event')}>Novo evento</GlassButton>
                </div>
                {depoisDoProximo.length > 0 && (
                  <div className="v6-after">
                    {depoisDoProximo.map((e) => (
                      <div key={e.id || `${e.title}-${e.startTime}`}><i aria-hidden="true" />{e.title}<time>{e.startTime}</time></div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="v6-next-row">
                  <span className="v6-tile lg" style={{ '--c': 'var(--v6-c-agenda)' }}><CalendarDays size={22} aria-hidden="true" /></span>
                  <div>
                    <div className="v6-next-t">Agenda livre</div>
                    <div className="v6-next-s">Nada marcado pelo resto do dia.</div>
                  </div>
                </div>
                <div className="v6-next-acts">
                  <GlassButton material="tinted" className="bg-[var(--v6-tint-btn)] text-white" iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onOpenAdd?.('event')}>Novo evento</GlassButton>
                  <GlassButton material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)]" onClick={() => onSwitchTab?.('calendar')}>Ver semana</GlassButton>
                </div>
              </>
            )}
          </article>
        )}
      </div>
      )}

      {(!essencial || maisAberto) && (
      <EnvoltorioMais {...envoltorioProps}>
      {!agendaVazia && (
      <div className="v6-in" style={{ '--d': '220ms' }}>
        <LinhaDoAgora
          agora={hr}
          eventos={eventosLinha}
          proximoId={proximoLinhaId}
          onAbrir={() => onSwitchTab?.('calendar')}
          rotulo={rotuloLinha}
        />
        {eventosLinha.length === 0 && <p className="v6-sp-vazio">Sem compromissos com horário hoje. O que você marcar na agenda aparece nesta linha.</p>}
      </div>
      )}

      <div className="v6-grid v6-grid-main">
        {diaLivre ? [cartaoHabitos, cartaoAneis] : [cartaoAneis, cartaoHabitos]}
      </div>

      {/* DESTAQUES: água e sono sempre; treino, foco e humor pelo modo ou por Personalizar */}
      <div className="v6-sec-h">
        <h2 className="v6-h2">Destaques</h2>
        <div className="v6-sec-end">
          <GlassTabs
            aria-label="Modo do painel"
            size="sm"
            value={modoAtual in MODE_PRESETS ? modoAtual : null}
            onValueChange={applyMode}
            options={Object.values(MODE_PRESETS).map((m) => ({ value: m.id, label: m.label }))}
          />
          <button
            type="button"
            className={`v6-ib${personalizing ? ' on' : ''}`}
            aria-pressed={personalizing}
            aria-label={personalizing ? 'Concluir personalização' : 'Personalizar painel'}
            title={personalizing ? 'Concluir' : 'Personalizar'}
            onClick={() => setPersonalizing((v) => !v)}
          >
            {personalizing ? <Check size={16} /> : <Sliders size={16} />}
          </button>
        </div>
      </div>

      {personalizing && (
        <div className="v6-glass v6-pers" role="region" aria-label="Personalizar painel">
          <div className="v6-pers-g">
            <span className="v6-pers-k">Céu</span>
            <div className="v6-seg" role="group" aria-label="Atmosfera por horário" style={{ '--n': 4, '--i': ['auto', 'morning', 'afternoon', 'night'].indexOf(atmoOverride) }}>
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'morning', label: 'Manhã' },
                { id: 'afternoon', label: 'Tarde' },
                { id: 'night', label: 'Noite' }
              ].map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={atmoOverride === id} aria-label={`Atmosfera ${label}`} title={`Céu: ${label}`} onClick={() => setAtmoOverride(id)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="v6-pers-g">
            <span className="v6-pers-k">Cartões extras</span>
            <div className="v6-chips">
              {EXTRA_WIDGETS.map((w) => {
                const on = enabledWidgets.includes(w.id);
                return (
                  <button key={w.id} type="button" className="v6-chip" aria-pressed={on} onClick={() => toggleWidget(w.id)}>
                    {on && <Check size={13} strokeWidth={2.6} aria-hidden="true" />}
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="v6-grid v6-hls">
        {/* ÁGUA (no Essencial já está no topo) */}
        {!essencial && (
        <article className="v6-glass v6-hl v6-lit v6-hl-agua" style={{ '--c': 'var(--v6-c-agua)', '--nivel': `${waterPct}%` }} aria-labelledby="v6-agua-t">
          <div className="v6-hl-h"><Droplets size={17} aria-hidden="true" /><span id="v6-agua-t">Água</span><span className="v6-hl-time">hoje</span></div>
          <div className="v6-hl-v num">{litersTxt}<small>L</small></div>
          <div className="v6-hl-s">{waterGlasses} de {waterTarget} copos · {waterMsg}</div>
          <div className="v6-hl-c">
            <div className="v6-cups" role="group" aria-label="Copos de água: toque para registrar" style={{ '--n': cupsShown }}>
              {Array.from({ length: cupsShown }, (_, i) => {
                const full = i < waterGlasses;
                return (
                  <button key={i} type="button" className={`v6-cup${full ? ' full' : ''}`} aria-pressed={full} aria-label={full ? `Copo ${i + 1} registrado` : `Registrar até o copo ${i + 1}`} onClick={() => setCups(i + 1)}>
                    <svg viewBox="0 0 24 32" aria-hidden="true">
                      <g clipPath="url(#v6cupclip)"><rect className="wtr" x="0" y="9" width="24" height="23" fill="url(#v6cupfill)" /></g>
                      <path className="rim" d={CUP_V6} fill="none" stroke="var(--v6-c-agua)" strokeWidth="1.6" />
                    </svg>
                  </button>
                );
              })}
              <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                <defs>
                  <clipPath id="v6cupclip"><path d={CUP_V6} /></clipPath>
                  <linearGradient id="v6cupfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--v6-rg-agua-b)' }} /><stop offset="1" style={{ stopColor: 'var(--v6-rg-agua-a)' }} /></linearGradient>
                </defs>
              </svg>
            </div>
            <div className="v6-hl-acts">
              <GlassButton material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)] flex-1" size="sm" data-testid="pn-acao-agua" iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={addWater}>1 copo</GlassButton>
              <button type="button" className="v6-ib" aria-label="Editar meta de água" title="Editar meta de água" onClick={openWaterEdit}><Pencil size={14} /></button>
            </div>
          </div>
        </article>
        )}

        {/* SONO */}
        <article className="v6-glass v6-hl v6-lit" style={{ '--c': 'var(--v6-c-sono)' }} aria-labelledby="v6-sono-t">
          <div className="v6-hl-h"><Moon size={17} aria-hidden="true" /><span id="v6-sono-t">Sono</span><span className="v6-hl-time">última noite</span></div>
          {sleepLogged ? (
            <>
              <div className="v6-hl-v num">{horasSono}<small>h</small>{minSono > 0 && <> {minSono}<small>min</small></>}</div>
              <div className="v6-hl-s num">{health?.sleep?.bedTime} às {health?.sleep?.wakeTime} · meta de {health?.sleep?.targetHours || 8}{nbsp}h</div>
            </>
          ) : (
            <>
              <div className="v6-hl-v sm">Sem registro</div>
              <div className="v6-hl-s">Conte como foi a noite: leva 5 segundos.</div>
            </>
          )}
          <div className="v6-hl-c">
            <div className="v6-tl" role="img" aria-label={sleepLogged ? `Dormiu às ${health?.sleep?.bedTime} e acordou às ${health?.sleep?.wakeTime}` : 'Sem noite registrada'}>
              <div className="v6-tl-plot">
                {[0, 6].map((t) => <span key={t} className="v6-tl-gl" style={{ left: `${eixoSono(t)}%` }} />)}
                <div className="v6-tl-row now">
                  {sleepLogged && <i style={{ left: `${Math.max(0, eixoSono(bedH)).toFixed(1)}%`, right: `${Math.max(0, 100 - eixoSono(wakeH)).toFixed(1)}%` }} />}
                </div>
              </div>
              <div className="v6-tl-ax" aria-hidden="true">
                {[[22, '22h'], [0, '0h'], [6, '6h'], [8, '8h']].map(([t, l]) => <span key={l} style={{ left: `${eixoSono(t)}%` }}>{l}</span>)}
              </div>
            </div>
            <GlassButton
              size="sm"
              material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)] v6-hl-act"
              aria-label={sleepLogged ? `Sono de hoje: ${hoursTxt} horas. Editar` : 'Registrar sono'}
              iconPosition="start"
              icon={sleepLogged ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}
              onClick={() => setSleepEdit(true)}
            >
              {sleepLogged ? 'Editar' : 'Registrar sono'}
            </GlassButton>
          </div>
        </article>

        {orderedExtras.map(renderWidget)}
      </div>
      </EnvoltorioMais>
      )}

      {/* Modal de Sono (acionado pelo Dock) */}
      {sleepEdit && (
        <div className="rx-overlay" onClick={() => setSleepEdit(false)}>
          <div className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="pn-sleep-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="pn-sleep-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 14px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Moon size={18} /> Registrar sono</span>
              <button type="button" className="rx-icon-btn" onClick={() => setSleepEdit(false)} aria-label="Fechar"><X size={18} /></button>
            </h2>
            <form className="rx-form-inline" onSubmit={saveSleep}>
              <label>Dormiu <input id="pnSleepBed" type="time" value={bedIn} onChange={(e) => setBedIn(e.target.value)} required /></label>
              <label>Acordou <input type="time" value={wakeIn} onChange={(e) => setWakeIn(e.target.value)} required /></label>
              <button type="submit" className="rx-btn tiny">Salvar</button>
              <button type="button" className="rx-btn ghost tiny" onClick={() => setSleepEdit(false)}>Cancelar</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal rápido de Humor / Energia (acionado pelo Dock) */}
      {moodModalOpen && (
        <div className="rx-overlay" onClick={() => setMoodModalOpen(false)}>
          <div className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="pn-mood-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="pn-mood-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 14px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Smile size={18} /> Como está sua energia hoje?</span>
              <button type="button" className="rx-icon-btn" onClick={() => setMoodModalOpen(false)} aria-label="Fechar"><X size={18} /></button>
            </h2>
            <div className="pn-mood-chips">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`pn-mood-chip${todayMoodId === m.id ? ' active' : ''}`}
                  style={{ '--mc': m.cor }}
                  onClick={() => selectMood(m.id)}
                >
                  <span className="pn-mood-dot" />
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Meta de Água */}
      {waterEditOpen && (
        <div className="rx-overlay hlp-overlay" onClick={() => setWaterEditOpen(false)}>
          <div className="rx-dialog agw-dialog" role="dialog" aria-modal="true" aria-labelledby="pn-water-title" onClick={(e) => e.stopPropagation()}>
            <header className="agw-head">
              <div className="agw-head-main">
                <span className="rx-tile solid" style={{ '--c': 'var(--rx-m-agua)' }}><Droplets size={20} /></span>
                <div><h2 id="pn-water-title">Meta de Hidratação Diária</h2></div>
              </div>
              <button type="button" className="rx-icon-btn" onClick={() => setWaterEditOpen(false)} aria-label="Fechar"><X size={18} /></button>
            </header>
            <form onSubmit={handleSaveWaterTarget} className="es-stack">
              <div className="rx-field">
                <span>Tamanho do copo</span>
                <div className="agw-chips">
                  {WATER_CUP_PRESETS.map((preset) => (
                    <button key={preset.ml} type="button" className="agw-chip" aria-pressed={validCustomGlassMl === preset.ml} onClick={() => changeGlassMl(preset.ml)}>{preset.label}</button>
                  ))}
                </div>
              </div>
              <div className="rx-field">
                <label htmlFor="pn-water-glass">Tamanho do copo personalizado (ml)</label>
                <input id="pn-water-glass" type="number" className="es-input" min="50" max="3000" value={customGlassMl} onChange={(e) => changeGlassMl(e.target.value)} />
              </div>
              <div className="rx-field">
                <label htmlFor="pn-water-weight">Peso (kg)</label>
                <input id="pn-water-weight" type="number" className="es-input" value={customWeight} onChange={(e) => changeWeight(e.target.value)} />
              </div>
              {waterSuggestion.dailyMl > 0 && (
                <div className="agw-suggest" data-testid="painel-agua-sugestao">
                  <div>
                    <b>Sugestão personalizada</b>
                    <small>{waterSuggestion.dailyLiters} L por dia · {waterSuggestion.targetGlasses} copos de {validCustomGlassMl} ml</small>
                  </div>
                  <button type="button" className="rx-btn ghost tiny" onClick={() => setCustomTarget(waterSuggestion.targetGlasses)}>
                    Aplicar sugestão
                  </button>
                </div>
              )}
              <div className="rx-field">
                <label htmlFor="pn-water-target">Meta diária (copos)</label>
                <input id="pn-water-target" type="number" className="es-input" min="1" max="40" value={customTarget} onChange={(e) => setCustomTarget(Math.max(1, Number(e.target.value)))} />
              </div>
              <p className="agw-resumo" data-testid="painel-agua-resumo">
                Meta: {Math.max(1, Number(customTarget) || 1)} copos de {validCustomGlassMl} ml ({((Math.max(1, Number(customTarget) || 1) * validCustomGlassMl) / 1000).toFixed(2).replace('.', ',')} L)
              </p>
              <div className="agw-acts">
                <button type="button" className="rx-btn ghost" onClick={() => setWaterEditOpen(false)}>Cancelar</button>
                <button type="submit" className="rx-btn">Salvar meta</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subclasse de categoria */}
      {subPrompt && (
        <div className="rx-overlay" onClick={(e) => { if (e.target === e.currentTarget) assignSubclass(null); }}>
          <div className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="rxSubTitle">
            <h2 id="rxSubTitle">Em qual parte de {subPrompt.categoryName}?</h2>
            <p>"{subPrompt.habitTitle}" foi concluído.</p>
            <div className="opts">
              {subPrompt.subclasses.map((s) => (
                <button key={s.id || s.name} type="button" className="rx-btn ghost" onClick={() => assignSubclass(s)}>{s.name}</button>
              ))}
              <button type="button" className="rx-btn ghost" onClick={() => assignSubclass(null)}>Pular</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
