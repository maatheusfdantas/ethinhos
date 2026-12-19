import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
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
  Sun,
  Sunrise,
  Sunset,
  Target,
  Timer,
  TrendingUp,
  X
} from 'lucide-react';
import { isEventForDate } from '../services/storage';
import { withWaterToday } from '../utils/healthDay';
import { loadState as loadFoco } from './rx/focoStore';
import { calculateDailyWaterTarget } from '../utils/biometricsAndAnalytics';
import { getHabitIcon } from '../utils/habitIcons';
import { IconeRelevo, coresDoHabito } from './rx/IconeRelevo';
import '../styles/painel-v4.css';

const PRIORITY = { Alta: 3, 'Média': 2, Baixa: 1 };
const BENTO_PREFS_KEY = 'ethos_painel_bento_v1';
const VITALITY_HIST_KEY = 'ethos_vitality_history_v1';
const MOOD_LOG_KEY = 'ethos_mood_log_v1';

const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (t) => {
  const [h, m] = String(t || '').split(':').map(Number);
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

async function api(url, method, body) {
  try {
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (err) {
    console.error('Falha ao sincronizar:', err);
  }
}

const MODE_PRESETS = {
  padrao: {
    id: 'padrao',
    label: 'Padrão',
    widgets: ['vitality', 'weekly', 'habits', 'next_event']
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
const MONTH_SHORT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

// Cartões fixos do Painel v4: vitalidade, hábitos, hidratação, evolução e próximo compromisso.
// Os demais entram como "extras" pelo modo ou por Personalizar.
const EXTRA_WIDGETS = ALL_WIDGETS.filter((w) => ['workout', 'focus_mini', 'mood'].includes(w.id));

// Peso de cada pilar (Hábitos, Corpo, Foco) na nota de vitalidade, conforme o modo (decisão do usuário, 18/12/2026)
const MODE_WEIGHTS = {
  padrao: [0.34, 0.33, 0.33],
  foco: [0.25, 0.25, 0.5],
  atleta: [0.25, 0.5, 0.25],
  zen: [0.4, 0.4, 0.2]
};

const GAUGE_D = 'M34 152 A106 106 0 0 1 246 152';
const CUP_D = 'M3 3h20l-2.4 24a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8z';
const CUP_FILL_D = 'M4.6 8h16.8l-1.8 19a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8z';
const CHART_COLORS = ['#38BDF8', '#60A5FA', '#7DD3FC', '#818CF8', '#A5B4FC', '#A78BFA', '#E879F9'];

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

function loadMoodLog() {
  try {
    const raw = window.localStorage.getItem(MOOD_LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function buildSmoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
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
  moodRequest = 0
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  // Preferências de modo, atmosfera e Bento Grid (persistidas)
  const savedPrefs = useMemo(() => loadBentoPrefs(), []);
  const [mode, setMode] = useState(savedPrefs?.mode || 'padrao');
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
  const [dragId, setDragId] = useState(null);
  const [hoverDayIdx, setHoverDayIdx] = useState(null);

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

  // Salvar preferências Bento
  useEffect(() => {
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
  const greet = activeAtmo === 'morning' ? 'Bom dia' : activeAtmo === 'afternoon' ? 'Boa tarde' : 'Boa noite';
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
  const live = timed.find((e) => toMin(e.startTime) <= nowMin && nowMin < (toMin(e.endTime) ?? toMin(e.startTime) + 60) && !e.completed);
  const next = timed.find((e) => toMin(e.startTime) > nowMin && !e.completed);
  const nextOrLive = live || next || todayEvents.find((e) => !e.completed) || null;
  const todayWorkouts = (workouts || []).filter((w) => (w.scheduledDays || []).includes(now.getDay()));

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

  const addWater = () => {
    const before = health?.waterGlasses || 0;
    const after = before + 1;
    saveHealth({ ...health, waterGlasses: after });
    showToast?.(`+1 copo de água (${after} de ${waterTarget})`, () => saveHealth({ ...health, waterGlasses: before }));
  };

  useEffect(() => {
    if (!aguaRequest || aguaRequest === aguaAtendida.current) return;
    aguaAtendida.current = aguaRequest;
    addWater();
  }, [aguaRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveSleep = (e) => {
    e.preventDefault();
    const h = sleepHours(bedIn, wakeIn);
    saveHealth({ ...health, sleep: { ...(health?.sleep || {}), bedTime: bedIn, wakeTime: wakeIn, targetHours: health?.sleep?.targetHours || 8, logged: true } });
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

  const toggleHabit = (id) => {
    const h = habits.find((x) => x.id === id);
    const nextCompleted = h ? !h.completed : true;
    const nextCurrent = nextCompleted ? (h?.target || 1) : 0;
    setHabits((prev) => prev.map((x) => (x.id === id ? { ...x, completed: nextCompleted, current: nextCurrent } : x)));
    if (nextCompleted) maybeAskSubclass(h);
    showToast?.(nextCompleted ? `Hábito "${h?.title || 'Rotina'}" concluído` : `Hábito "${h?.title || 'Rotina'}" desmarcado`, () => toggleHabit(id));
    if (user) {
      api(`/api/user/${user.id}/habit/${id}`, 'PUT', { current: nextCurrent, completed: nextCompleted });
      api(`/api/user/${user.id}/checkin`, 'POST', { habitId: id, value: nextCurrent, statusOverride: nextCompleted ? 'done' : 'missed', note: nextCompleted ? 'Concluído no Painel' : 'Desmarcado' });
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
        tag: live ? 'Acontecendo agora' : 'Próximo compromisso',
        title: nextOrLive.title,
        detail: `${nextOrLive.startTime || 'Dia inteiro'} · ${countdownText}`,
        cor: 'var(--rx-m-agenda)',
        Icon: CalendarClock
      },
      {
        id: 'habitos',
        tag: 'Ritmo de hábitos',
        title: total > 0 ? `${doneCount} de ${total} concluídos hoje (${taskPct}%)` : 'Pronto para o primeiro hábito',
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

  // ---------- Painel v4: topo ----------
  const dateCap = dateLong.replace(/^./, (c) => c.toUpperCase());
  const initials = (user?.name || user?.username || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  const hr = now.getHours() + now.getMinutes() / 60;
  const periodRange = hr < 5 ? [0, 5] : hr < 12 ? [5, 12] : hr < 18 ? [12, 18] : [18, 24];
  const periodProgress = Math.round(Math.min(1, Math.max(0, (hr - periodRange[0]) / (periodRange[1] - periodRange[0]))) * 100);
  const dayStamp = `${MONTH_SHORT[now.getMonth()]} ${now.getDate()}`;
  const hoursTxt = String(hours).replace('.', ',');

  // Pilares exibidos abaixo do medidor
  const litersOf = (glasses) => ((glasses * glassMl) / 1000).toFixed(2).replace('.', ',');
  const litersTxt = litersOf(waterGlasses);
  const targetLitersTxt = litersOf(waterTarget);
  const pillars = [
    { id: 'habitos', label: 'Hábitos', pct: taskPct, meta: `${doneCount}/${total}`, Icon: CheckCircle2 },
    { id: 'corpo', label: 'Corpo', pct: bodyPct, meta: `${litersTxt}L`, Icon: Droplets },
    { id: 'foco', label: 'Foco', pct: focusPct, meta: `${focoMin}m`, Icon: Target }
  ];

  // ---------- Hábitos de hoje: 3 por página, abre na página do primeiro pendente ----------
  const [hojeView, setHojeView] = useState('habitos');
  const habPages = Math.max(1, Math.ceil(habits.length / 3));
  const firstPendingIdx = habits.findIndex((h) => !h.completed);
  const [habPage, setHabPage] = useState(() => Math.max(0, Math.floor(firstPendingIdx / 3)));
  const curHabPage = habPage % habPages;
  const habSlice = habits.slice(curHabPage * 3, curHabPage * 3 + 3);
  while (habSlice.length < 3) habSlice.push(null);

  // ---------- Hidratação ----------
  const cupsShown = Math.min(Math.max(1, waterTarget), 24);
  const cupCols = Math.min(cupsShown, cupsShown > 12 ? Math.ceil(cupsShown / 3) : 6);
  const expectedWater = Math.min(1, Math.max(0, (hr - 7) / 15));
  const waterRatio = waterGlasses / Math.max(1, waterTarget);
  const onPace = waterRatio >= expectedWater - 0.08;
  const waterMsg = waterRatio >= 1 ? 'Meta do dia batida!' : onPace ? 'Você está no ritmo ideal hoje!' : 'Um copo agora te deixa no ritmo.';
  const waterChip = waterRatio >= 1 ? '✦ Meta batida' : onPace ? '👍 Mandou bem' : '💧 Bora um copo';
  const setCups = (n) => {
    const before = health?.waterGlasses || 0;
    const after = n <= before ? n - 1 : n;
    saveHealth({ ...health, waterGlasses: after });
    showToast?.(`Água: ${after} de ${waterTarget} copos`, () => saveHealth({ ...health, waterGlasses: before }));
  };

  // ---------- Evolução semanal: desenhada no tamanho real do cartão ----------
  const chartBoxRef = useRef(null);
  const [chartSize, setChartSize] = useState({ w: 360, h: 170 });
  useEffect(() => {
    const el = chartBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.max(200, Math.round(entry.contentRect.width));
      const h = Math.max(110, Math.round(entry.contentRect.height));
      setChartSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const chartPadX = 22;
  const chartTop = 18;
  const chartBot = 30;
  const chartBase = chartSize.h - chartBot + 4;
  const withData = weeklySeries.filter((d) => d.value > 0 || d.isToday).map((d) => d.value);
  const vMin = withData.length > 1 ? Math.max(0, Math.min(...withData) - 10) : 0;
  const vMax = withData.length > 1 ? Math.min(100, Math.max(...withData) + 6) : 100;
  const vSpan = Math.max(10, vMax - vMin);
  const chartPts = weeklySeries.map((d, idx) => ({
    ...d,
    x: chartPadX + (idx / 6) * (chartSize.w - chartPadX * 2),
    y: chartTop + (1 - (Math.max(vMin, d.value) - vMin) / vSpan) * (chartSize.h - chartTop - chartBot)
  }));
  const linePath = buildSmoothPath(chartPts);
  const areaPath = `${linePath} L ${chartPts[chartPts.length - 1].x.toFixed(1)} ${chartBase} L ${chartPts[0].x.toFixed(1)} ${chartBase} Z`;
  const activePt = hoverDayIdx !== null ? chartPts[hoverDayIdx] : chartPts[chartPts.length - 1];

  const orderedExtras = widgetOrder.filter((id) => enabledWidgets.includes(id) && EXTRA_WIDGETS.some((w) => w.id === id));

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

  const renderWidget = (id) => {
    const meta = ALL_WIDGETS.find((w) => w.id === id);
    const spanClass = meta?.span || 'pn-span-6';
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
      <div className="pn-drag-bar">
        <span className="pn-drag-handle"><GripVertical size={14} /> Arrastar</span>
        <div className="pn-drag-arrows">
          <button type="button" aria-label={`Subir ${meta?.label}`} onClick={() => nudgeWidget(id, -1)}><ArrowUp size={13} /></button>
          <button type="button" aria-label={`Descer ${meta?.label}`} onClick={() => nudgeWidget(id, 1)}><ArrowDown size={13} /></button>
        </div>
      </div>
    ) : null;

    if (id === 'workout') {
      const nextWo = todayWorkouts[0] || workouts[0] || null;
      return (
        <section key={id} className={`pn-bento-card ${spanClass}${personalizing ? ' editing' : ''}`} data-testid="widget-workout" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2><Dumbbell size={16} /> Treino do dia</h2>
            <button type="button" className="rx-link" onClick={() => onSwitchTab?.('workouts')}>Treinos</button>
          </div>
          {nextWo ? (
            <div className="pn-next-body">
              <span className="rx-pill">{todayWorkouts.length ? 'Hoje' : 'Próxima ficha'}</span>
              <h3>{nextWo.name}</h3>
              <p className="pn-next-meta">{(nextWo.exercises || []).length} exercícios</p>
              <button type="button" className="rx-btn tiny" onClick={() => onSwitchTab?.('workouts')}><Play size={14} />Abrir ficha</button>
            </div>
          ) : (
            <div className="pn-bento-empty">
              <p>Nenhuma ficha criada ainda.</p>
              <button type="button" className="rx-btn ghost tiny" onClick={() => onSwitchTab?.('workouts')}>Criar ficha</button>
            </div>
          )}
        </section>
      );
    }

    if (id === 'focus_mini') {
      return (
        <section key={id} className={`pn-bento-card ${spanClass}${personalizing ? ' editing' : ''}`} data-testid="widget-focus" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2><Timer size={16} /> Foco & Cultivo</h2>
            <span className="rx-pill">{focoMin} min</span>
          </div>
          <div className="pn-next-body">
            <h3>{focusPct}% da meta diária</h3>
            <div className="rx-meter" style={{ maxWidth: 'none' }}>
              <div className={`rx-fill${focoMin ? '' : ' zero'}`} style={{ width: `${focusPct}%` }} />
            </div>
            {focoDisponivel && (
              <button type="button" className="rx-btn tiny" onClick={() => onSwitchTab?.('focus')}><Play size={14} />Iniciar sessão</button>
            )}
          </div>
        </section>
      );
    }

    if (id === 'mood') {
      return (
        <section key={id} className={`pn-bento-card ${spanClass}${personalizing ? ' editing' : ''}`} data-testid="widget-mood" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2><Smile size={16} /> Humor & Energia</h2>
            {todayMoodId && <span className="rx-pill">{MOOD_OPTIONS.find((m) => m.id === todayMoodId)?.label}</span>}
          </div>
          <div className="pn-mood-chips">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`pn-mood-chip${todayMoodId === m.id ? ' active' : ''}`}
                style={{ '--mc': m.cor }}
                aria-pressed={todayMoodId === m.id}
                onClick={() => selectMood(m.id)}
              >
                <span className="pn-mood-dot" />
                {m.label}
              </button>
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="pn-bento-root pv4 rx-dark-scope" data-atmo={activeAtmo} data-mode={mode}>
      {/* Topo: data e hora · saudação · período do dia */}
      <header className="pv4-top pv4-enter">
        <div className="pv4-pill pv4-glass pv4-when">
          <CalendarDays size={17} aria-hidden="true" />
          <span>{dateCap} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
        </div>
        <div className="pv4-pill pv4-glass pv4-hi">
          <span className="pv4-dot" aria-hidden="true" />
          <span>{greet}{firstName ? `, ${firstName}` : ''}</span>
          {initials && <span className="pv4-avatar" aria-hidden="true">{initials}</span>}
        </div>
        <div className="pv4-pill pv4-glass pv4-period">
          <span>{periodFocusText}</span>
          <i aria-hidden="true"><b style={{ width: `${periodProgress}%` }} /></i>
        </div>
      </header>

      {/* Personalização (aberta pelo botão no cartão de Vitalidade) */}
      {personalizing && (
        <div className="pv4-pers pv4-glass" role="region" aria-label="Personalizar painel">
          <div className="pv4-pers-group">
            <span className="pv4-pers-k">Atmosfera</span>
            <div className="pn-atmo-seg" role="group" aria-label="Atmosfera por horário">
              {[
                { id: 'auto', label: 'Auto', Icon: Sparkles },
                { id: 'morning', label: 'Manhã', Icon: Sunrise },
                { id: 'afternoon', label: 'Tarde', Icon: Sun },
                { id: 'night', label: 'Noite', Icon: Sunset }
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={atmoOverride === id ? 'active' : ''}
                  aria-pressed={atmoOverride === id}
                  title={`Atmosfera: ${label}`}
                  aria-label={`Atmosfera ${label}`}
                  onClick={() => setAtmoOverride(id)}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>
          </div>
          <div className="pv4-pers-group">
            <span className="pv4-pers-k">Cartões extras</span>
            <div className="pn-pers-bar">
              {EXTRA_WIDGETS.map((w) => {
                const on = enabledWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    className={`pn-pers-chip${on ? ' on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleWidget(w.id)}
                  >
                    {on && <Check size={13} strokeWidth={2.6} />}
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="pv4-grid">
        <div className="pv4-col pv4-l">
          {/* VITALIDADE */}
          <section className="pv4-glass pv4-card pv4-vit pv4-enter pv4-lift" data-testid="widget-vitality" aria-labelledby="pv4-vit-t">
            <div className="pv4-torus" aria-hidden="true" />
            <div className="pv4-head">
              <h2 id="pv4-vit-t">Vitalidade</h2>
              <div className="pv4-head-r">
                <div className="pv4-modes" role="group" aria-label="Modo do painel">
                  {Object.values(MODE_PRESETS).map((m) => (
                    <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => applyMode(m.id)}>
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className={`pv4-ibtn${personalizing ? ' on' : ''}`}
                  aria-pressed={personalizing}
                  aria-label={personalizing ? 'Concluir personalização' : 'Personalizar painel'}
                  title={personalizing ? 'Concluir' : 'Personalizar'}
                  onClick={() => setPersonalizing((v) => !v)}
                >
                  {personalizing ? <Check size={16} /> : <Sliders size={16} />}
                </button>
              </div>
            </div>
            <div className="pv4-gauge">
              <svg viewBox="0 0 280 176" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Vitalidade ${vitality} de 100: ${vitalityLabel}`}>
                <defs>
                  <linearGradient id="pv4Gauge" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#2DD4BF" />
                    <stop offset=".6" stopColor="#34D399" />
                    <stop offset="1" stopColor="#86EFAC" />
                  </linearGradient>
                  <filter id="pv4Glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="6" result="b" />
                    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                <path d={GAUGE_D} fill="none" stroke="rgba(255,255,255,.10)" strokeWidth="18" strokeLinecap="round" />
                {vitality > 0 && (
                  <path
                    className="pv4-arc"
                    d={GAUGE_D}
                    pathLength="100"
                    fill="none"
                    stroke="url(#pv4Gauge)"
                    strokeWidth="18"
                    strokeLinecap="round"
                    filter="url(#pv4Glow)"
                    strokeDasharray="100"
                    strokeDashoffset={100 - vitality}
                  />
                )}
                <g transform="translate(4 154) scale(.8)" fill="none" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
                </g>
                <g transform="translate(258 154) scale(.8)" fill="none" stroke="#B6B9D0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
                </g>
                <text x="140" y="132" textAnchor="middle" fontSize="62" fontWeight="800" letterSpacing="-3" className="pv4-score">{vitality}</text>
                <text x="140" y="160" textAnchor="middle" fontSize="15" fontWeight="500" className="pv4-score-t">{vitalityLabel}</text>
              </svg>
            </div>
            <div className="pv4-split">
              {pillars.map(({ id, label, pct, meta, Icon }) => (
                <div key={id}>
                  <div className="k"><Icon size={17} aria-hidden="true" />{label}</div>
                  <div className="v">{pct}% <small>· {meta}</small></div>
                </div>
              ))}
            </div>
          </section>

          {/* WIDGETS: sono · foco rápido · resumo rotativo */}
          <div className="pv4-wrow pv4-enter">
            <button
              type="button"
              className="pv4-w pv4-ev"
              aria-label={sleepLogged ? `Sono de hoje: ${hoursTxt} horas. Editar` : 'Registrar sono'}
              onClick={() => setSleepEdit(true)}
            >
              <span className="mono">
                <span className="date"><Moon size={11} aria-hidden="true" />{dayStamp}</span>
                <span className="tg" aria-hidden="true" />
              </span>
              <span>
                {sleepLogged ? <strong>{hoursTxt} h</strong> : <b>Registrar sono</b>}
                <span className="p">{sleepLogged ? 'Sono de hoje' : 'Como foi a noite?'}</span>
              </span>
            </button>

            {focoDisponivel ? (
              <div className="pv4-w pv4-glass pv4-lift">
                <svg className="pv4-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="3" />
                  <circle cx="12" cy="12" r="9" fill="none" stroke="#2DD4BF" strokeWidth="3" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - focusPct} transform="rotate(-90 12 12)" />
                </svg>
                <div className="rowx">
                  <div className="tx">
                    <b>Foco rápido</b>
                    <span className="p">{focoMin > 0 ? `${focoMin} de ${focoGoalMin} min hoje` : 'Sessão de 25 min'}</span>
                  </div>
                  <button type="button" className="play" data-testid="pn-acao-foco" aria-label="Começar foco" onClick={() => onSwitchTab?.('focus')}>
                    <Play size={16} fill="currentColor" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="pv4-w pv4-glass pv4-lift">
                <CheckCircle2 size={22} className="pv4-ic-mint" aria-hidden="true" />
                <div className="tx">
                  <b>{doneCount} de {total}</b>
                  <span className="p">hábitos feitos hoje</span>
                </div>
              </div>
            )}

            <div
              className="pv4-w pv4-glass pv4-lift pv4-slide"
              data-testid="pn-hero-widget"
              onMouseEnter={() => setWidgetPaused(true)}
              onMouseLeave={() => setWidgetPaused(false)}
            >
              <span className="mono">
                <WidgetIcon size={18} className="pv4-spark" aria-hidden="true" />
                <button
                  type="button"
                  className={`pv4-pin${pinnedSlideId === activeWidget.id ? ' on' : ''}`}
                  aria-pressed={pinnedSlideId === activeWidget.id}
                  aria-label={pinnedSlideId === activeWidget.id ? 'Desafixar card' : 'Fixar este card'}
                  title={pinnedSlideId === activeWidget.id ? 'Desafixar' : 'Fixar este card'}
                  onClick={() => setPinnedSlideId((prev) => (prev === activeWidget.id ? null : activeWidget.id))}
                >
                  <Pin size={12} />
                </button>
              </span>
              <div className="tx" key={activeWidget.id}>
                <b>{activeWidget.tag}</b>
                <span className="p" title={activeWidget.title}>{activeWidget.title}</span>
              </div>
            </div>
            <button
              type="button"
              className="pv4-next"
              aria-label="Próximo resumo"
              onClick={() => {
                setPinnedSlideId(null);
                setWidgetIdx((i) => (i + 1) % widgetSlides.length);
              }}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* HÁBITOS DE HOJE (cartão claro) · alterna com a agenda do dia */}
          <section className="pv4-hab pv4-enter" data-testid="widget-habits" aria-labelledby="pv4-hab-t">
            <div className="pv4-head">
              <h2 id="pv4-hab-t">
                {hojeView === 'habitos' && habPages > 1 && (
                  <button type="button" className="pv4-pager" aria-label="Mostrar outros hábitos" onClick={() => setHabPage((p) => (p + 1) % habPages)}>
                    <ChevronLeft size={18} />
                  </button>
                )}
                {hojeView === 'habitos' ? 'Hábitos de hoje' : 'Agenda de hoje'}
                {hojeView === 'habitos' && habPages > 1 && <span className="pv4-pg">{curHabPage + 1}/{habPages}</span>}
              </h2>
              <div className="pv4-head-r">
                <div className="pv4-toggle" role="group" aria-label="Hoje">
                  <button type="button" aria-pressed={hojeView === 'habitos'} onClick={() => setHojeView('habitos')}>Hábitos</button>
                  <button type="button" aria-pressed={hojeView === 'agenda'} onClick={() => setHojeView('agenda')}>Agenda{todayEvents.length ? ` · ${todayEvents.length}` : ''}</button>
                </div>
                <button
                  type="button"
                  className="pv4-msgb"
                  aria-label={hojeView === 'habitos' ? 'Abrir Hábitos e rotinas' : 'Abrir a agenda semanal'}
                  onClick={() => onSwitchTab?.(hojeView === 'habitos' ? 'habits' : 'calendar')}
                >
                  <ArrowUpRight size={18} />
                </button>
              </div>
            </div>

            {hojeView === 'habitos' ? (
              <div className={`pv4-habrow${total === 0 ? ' empty' : ''}`}>
                {total > 0 && habSlice.map((h, i) => {
                  if (!h) return <span key={`ph-${i}`} className="pv4-tile ph" aria-hidden="true" />;
                  const HIcon = getHabitIcon(h.iconName || h.icon_name || 'CheckCircle2');
                  return (
                    <button
                      key={h.id}
                      type="button"
                      className={`pv4-tile${h.completed ? ' done' : ''}`}
                      aria-pressed={Boolean(h.completed)}
                      aria-label={`${h.completed ? 'Desmarcar' : 'Concluir'} ${h.title}`}
                      onClick={() => toggleHabit(h.id)}
                    >
                      <IconeRelevo icon={HIcon} {...coresDoHabito(h)} tamanho={40} />
                      <span className="t">{h.title}</span>
                    </button>
                  );
                })}
                <button type="button" className="pv4-cta" onClick={() => onOpenAdd?.('habit')}>
                  <span>
                    <b>{total > 0 && doneCount === total ? 'Dia fechado' : total === 0 ? 'Criar o primeiro hábito' : 'Criar hábito'}</b>
                    <small>{total > 0 ? `${doneCount} de ${total} hábitos concluídos hoje` : 'Comece por algo pequeno'}</small>
                  </span>
                  <Plus size={20} aria-hidden="true" />
                </button>
              </div>
            ) : todayEvents.length ? (
              <ol className="rx-spine pv4-spine">
                {[...todayEvents]
                  .sort((a, b) => (toMin(a.startTime) ?? -1) - (toMin(b.startTime) ?? -1))
                  .map((e) => (
                    <li key={e.id || `${e.title}-${e.startTime}`} className={e.completed ? 'done' : ''}>
                      <span className="hr">{e.allDay || !e.startTime ? 'Dia todo' : e.startTime}</span>
                      <span className="tt">{e.title}</span>
                      {e.location && <span className="lc">{e.location}</span>}
                    </li>
                  ))}
              </ol>
            ) : (
              <div className="pv4-empty">
                <span>Agenda livre hoje.</span>
                <button type="button" className="pv4-btn light" onClick={() => onOpenAdd?.('event')}><Plus size={15} />Novo evento</button>
              </div>
            )}
          </section>
        </div>

        <div className="pv4-col pv4-r">
          {/* HIDRATAÇÃO */}
          <section className="pv4-glass pv4-hyd pv4-enter pv4-lift" aria-labelledby="pv4-hyd-t">
            <div className="txt">
              <h2 id="pv4-hyd-t">Status de hidratação</h2>
              <p>{waterMsg}</p>
              <span className="pv4-chip">{waterChip}</span>
            </div>
            <div className="pv4-cups" role="group" aria-label="Copos de água: toque para registrar" style={{ '--cols': cupCols, '--cols-m': Math.min(cupsShown, 9) }}>
              {Array.from({ length: cupsShown }, (_, i) => {
                const full = i < waterGlasses;
                return (
                  <button
                    key={i}
                    type="button"
                    className={`pv4-cup${full ? ' full' : ''}`}
                    aria-label={full ? `Copo ${i + 1} registrado` : `Registrar até o copo ${i + 1}`}
                    onClick={() => setCups(i + 1)}
                  >
                    <svg viewBox="0 0 26 30" aria-hidden="true">
                      <path d={CUP_D} fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.7)" strokeWidth="1.4" />
                      {full && <path d={CUP_FILL_D} fill="url(#pv4CupFill)" />}
                      {full && <path d="M6.5 10h13" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" />}
                    </svg>
                  </button>
                );
              })}
              <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                <defs>
                  <linearGradient id="pv4CupFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#A5F3FC" />
                    <stop offset="1" stopColor="#0EA5E9" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div className="acts">
              <button type="button" className="pv4-wbtn" data-testid="pn-acao-agua" onClick={addWater}>
                <Droplets size={15} aria-hidden="true" />+1 copo
              </button>
              <button type="button" className="pv4-wbtn round" aria-label="Editar meta de água" title="Editar meta de água" onClick={openWaterEdit}>
                <Pencil size={14} />
              </button>
            </div>
            <div className="lit">
              {litersTxt} L <small>de {targetLitersTxt} L</small>
            </div>
          </section>

          {/* EVOLUÇÃO SEMANAL */}
          <section className="pv4-glass pv4-card pv4-evo pv4-enter pv4-lift" data-testid="widget-weekly" aria-labelledby="pv4-evo-t">
            <div className="pv4-head">
              <h2 id="pv4-evo-t"><TrendingUp size={17} aria-hidden="true" />Evolução semanal</h2>
              <span className="pv4-tag">{activePt.label} · {activePt.value}%</span>
            </div>
            <div className="pv4-chartbox" ref={chartBoxRef}>
              <svg className="pv4-chart" viewBox={`0 0 ${chartSize.w} ${chartSize.h}`} aria-label="Gráfico de evolução dos últimos 7 dias">
                <defs>
                  <linearGradient id="pv4Line" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#38BDF8" />
                    <stop offset=".55" stopColor="#818CF8" />
                    <stop offset="1" stopColor="#E879F9" />
                  </linearGradient>
                  <linearGradient id="pv4Area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#818CF8" stopOpacity=".35" />
                    <stop offset="1" stopColor="#818CF8" stopOpacity="0" />
                  </linearGradient>
                  <filter id="pv4PtGlow">
                    <feGaussianBlur stdDeviation="3.5" result="b" />
                    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                {chartPts.map((p) => (
                  <line key={`g-${p.iso}`} x1={p.x} x2={p.x} y1={p.y} y2={chartBase} stroke="rgba(255,255,255,.06)" />
                ))}
                <path d={areaPath} fill="url(#pv4Area)" />
                <path className="pv4-ln" d={linePath} fill="none" stroke="url(#pv4Line)" strokeWidth="3" strokeLinecap="round" filter="url(#pv4PtGlow)" pathLength="100" />
                {chartPts.map((p, idx) => (
                  <circle
                    key={p.iso}
                    className="pv4-pt"
                    cx={p.x}
                    cy={p.y}
                    r={p.isToday || hoverDayIdx === idx ? 6.5 : 5.5}
                    fill={p.value > 0 || p.isToday ? CHART_COLORS[idx] : 'rgba(255,255,255,.25)'}
                    stroke="#fff"
                    strokeWidth="2"
                    filter="url(#pv4PtGlow)"
                    onMouseEnter={() => setHoverDayIdx(idx)}
                    onMouseLeave={() => setHoverDayIdx(null)}
                  >
                    <title>{`${p.label}: ${p.value}%`}</title>
                  </circle>
                ))}
                {chartPts.map((p) => (
                  <text key={`t-${p.iso}`} x={p.x} y={chartSize.h - 8} textAnchor="middle" fontSize="12.5" fontWeight={p.isToday ? 700 : 500} fill={p.isToday ? '#E879F9' : '#B6B9D0'}>
                    {p.label}
                  </text>
                ))}
              </svg>
            </div>
            <div className="pv4-foot">
              <span>Melhor dia: <b>{bestDay.value > 0 ? `${WEEK_LONG[WEEK_SHORT.indexOf(bestDay.label)]} · ${bestDay.value}%` : '—'}</b></span>
              <button type="button" className="pv4-link" onClick={() => onSwitchTab?.('telemetry')}>Ver progresso <ArrowRight size={15} /></button>
            </div>
          </section>

          {/* PRÓXIMO COMPROMISSO */}
          <section className="pv4-glass pv4-card pv4-agenda pv4-enter pv4-lift" data-testid="widget-next-event" aria-labelledby="pv4-ag-t">
            <div className="pv4-head">
              <h2 id="pv4-ag-t"><CalendarDays size={17} aria-hidden="true" />Próximo compromisso</h2>
              {nextOrLive && <span className={`pv4-tag${live ? ' live' : ''}`}>{countdownText}</span>}
            </div>
            <div className="pv4-evline">
              {nextOrLive ? (
                <button type="button" className="pv4-evtx" onClick={() => onSwitchTab?.('calendar')} title="Abrir na agenda">
                  <b>{nextOrLive.allDay || !nextOrLive.startTime ? 'Dia inteiro' : nextOrLive.startTime} · {nextOrLive.title}</b>
                  {nextOrLive.location ? <span> · {nextOrLive.location}</span> : null}
                </button>
              ) : (
                <span>Agenda livre pelo resto do dia.</span>
              )}
              <button type="button" className="pv4-btn" onClick={() => onOpenAdd?.('event')}><Plus size={15} />Novo evento</button>
            </div>
          </section>
        </div>
      </div>

      {/* Cartões extras (modo Atleta, Foco, Zen ou escolhidos em Personalizar) */}
      {orderedExtras.length > 0 && (
        <div className="pv4-extras">
          {orderedExtras.map(renderWidget)}
        </div>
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
