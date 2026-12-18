import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  Dumbbell,
  GripVertical,
  Moon,
  Pin,
  Play,
  Plus,
  Sliders,
  Smile,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Timer,
  TrendingUp,
  X
} from 'lucide-react';
import { isEventForDate } from '../services/storage';
import { DustCanvas } from './rx/DustCanvas';
import { withWaterToday } from '../utils/healthDay';
import { loadState as loadFoco } from './rx/focoStore';
import { calculateDailyWaterTarget } from '../utils/biometricsAndAnalytics';
import { getHabitIcon } from '../utils/habitIcons';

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

  // Índice de vitalidade dos 3 anéis (45% Hábitos + 35% Corpo + 20% Foco)
  const anyActivity = doneCount > 0 || waterGlasses > 0 || sleepLogged || focoMin > 0;
  const vitality = anyActivity
    ? Math.round(taskPct * 0.45 + bodyPct * 0.35 + focusPct * 0.2)
    : 0;
  const vitalityLabel =
    vitality >= 80 ? 'Excelente' : vitality >= 50 ? 'Consistente' : vitality > 0 ? 'Em evolução' : 'Iniciando';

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

  // Comparativo real vs média dos dias anteriores registrados
  const prevDaysWithData = weeklySeries.slice(0, 6).filter((d) => d.value > 0);
  const avgPrev = prevDaysWithData.length
    ? Math.round(prevDaysWithData.reduce((s, d) => s + d.value, 0) / prevDaysWithData.length)
    : null;
  const deltaVsAvg = avgPrev !== null ? vitality - avgPrev : null;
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

  // Geometria dos 3 Anéis Concêntricos (Outer: Hábitos, Middle: Corpo, Inner: Foco)
  const rings = [
    { id: 'habitos', label: 'Hábitos', pct: taskPct, r: 54, c1: '#34D399', c2: '#16A34A', meta: `${doneCount}/${total}` },
    { id: 'corpo', label: 'Corpo', pct: bodyPct, r: 41, c1: '#38BDF8', c2: '#2563EB', meta: `${waterPct}% água` },
    { id: 'foco', label: 'Foco', pct: focusPct, r: 28, c1: '#A78BFA', c2: '#7C5CFF', meta: `${focoMin}m` }
  ];

  // Pontos SVG do gráfico semanal suave
  const chartW = 320;
  const chartH = 112;
  const chartPadX = 14;
  const chartPadY = 14;
  const chartPts = weeklySeries.map((d, idx) => ({
    ...d,
    x: chartPadX + (idx / 6) * (chartW - chartPadX * 2),
    y: chartH - chartPadY - (d.value / 100) * (chartH - chartPadY * 2)
  }));
  const linePath = buildSmoothPath(chartPts);
  const areaPath = `${linePath} L ${chartPts[chartPts.length - 1].x.toFixed(1)} ${chartH} L ${chartPts[0].x.toFixed(1)} ${chartH} Z`;
  const activePt = hoverDayIdx !== null ? chartPts[hoverDayIdx] : chartPts[chartPts.length - 1];

  const orderedActiveWidgets = widgetOrder.filter((id) => enabledWidgets.includes(id));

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

    if (id === 'vitality') {
      return (
        <section key={id} className={`pn-bento-card ${spanClass} pn-vit-card${personalizing ? ' editing' : ''}`} data-testid="widget-vitality" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2>Vitalidade</h2>
            {deltaVsAvg !== null ? (
              <span className={`pn-delta-pill ${deltaVsAvg >= 0 ? 'up' : 'down'}`}>
                {deltaVsAvg >= 0 ? `+${deltaVsAvg}%` : `${deltaVsAvg}%`} vs média 7d
              </span>
            ) : (
              <span className="pn-delta-pill neutral">{vitalityLabel}</span>
            )}
          </div>
          <div className="pn-rings-layout">
            <div className="pn-rings-wrap" role="img" aria-label={`Vitalidade ${vitality} de 100`}>
              <svg viewBox="0 0 132 132" className="pn-rings-svg">
                <defs>
                  {rings.map((rg) => (
                    <linearGradient key={rg.id} id={`pnRing-${rg.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={rg.c1} />
                      <stop offset="100%" stopColor={rg.c2} />
                    </linearGradient>
                  ))}
                </defs>
                {rings.map((rg) => {
                  const circ = 2 * Math.PI * rg.r;
                  const off = circ * (1 - rg.pct / 100);
                  return (
                    <g key={rg.id}>
                      <circle cx="66" cy="66" r={rg.r} className="pn-ring-bg" strokeWidth="8.5" />
                      <circle
                        cx="66"
                        cy="66"
                        r={rg.r}
                        className="pn-ring-fg"
                        stroke={`url(#pnRing-${rg.id})`}
                        strokeWidth="8.5"
                        strokeDasharray={circ}
                        strokeDashoffset={off}
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="pn-rings-center">
                <strong>{vitality}</strong>
              </div>
            </div>

            <div className="pn-pillars">
              {rings.map((rg) => (
                <div key={rg.id} className="pn-pillar-row">
                  <span className="pn-pillar-dot" style={{ background: rg.c1 }} />
                  <span className="pn-pillar-name">{rg.label}</span>
                  <b className="pn-pillar-val">{rg.pct}%</b>
                  <small>{rg.meta}</small>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (id === 'weekly') {
      return (
        <section key={id} className={`pn-bento-card ${spanClass} pn-weekly-card${personalizing ? ' editing' : ''}`} data-testid="widget-weekly" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2><TrendingUp size={16} /> Evolução semanal</h2>
            <span className="pn-delta-pill neutral">
              {activePt.label} · {activePt.value}%
            </span>
          </div>
          <div className="pn-chart-wrap">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="pn-chart-svg" aria-label="Gráfico de evolução dos últimos 7 dias">
              <defs>
                <linearGradient id="pnChartArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7C5CFF" stopOpacity="0.36" />
                  <stop offset="100%" stopColor="#4F8BFF" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="pnChartStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7C5CFF" />
                  <stop offset="100%" stopColor="#4F8BFF" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#pnChartArea)" />
              <path d={linePath} fill="none" stroke="url(#pnChartStroke)" strokeWidth="2.8" strokeLinecap="round" />
              {chartPts.map((pt, idx) => (
                <g key={pt.iso}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverDayIdx === idx || (hoverDayIdx === null && pt.isToday) ? 5 : 3.2}
                    className={`pn-chart-pt${pt.isToday ? ' today' : ''}`}
                    onMouseEnter={() => setHoverDayIdx(idx)}
                    onMouseLeave={() => setHoverDayIdx(null)}
                  />
                </g>
              ))}
            </svg>
            <div className="pn-chart-axis">
              {weeklySeries.map((d, idx) => (
                <button
                  key={d.iso}
                  type="button"
                  className={d.isToday ? 'today' : ''}
                  onMouseEnter={() => setHoverDayIdx(idx)}
                  onMouseLeave={() => setHoverDayIdx(null)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div className="pn-weekly-foot">
            <span>Melhor dia: <b>{bestDay.value > 0 ? `${bestDay.label} (${bestDay.value}%)` : '—'}</b></span>
            <button type="button" className="rx-link" onClick={() => onSwitchTab?.('telemetry')}>Ver progresso</button>
          </div>
        </section>
      );
    }

    if (id === 'habits') {
      const visibleHabits = [...pending, ...completed].slice(0, 6);
      return (
        <section key={id} className={`pn-bento-card ${spanClass} pn-habits-card${personalizing ? ' editing' : ''}`} data-testid="widget-habits" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2>Hábitos de hoje</h2>
            <div className="pn-bento-head-right">
              <span className="rx-pill">{doneCount}/{total}</span>
              <button type="button" className="rx-link" onClick={() => onSwitchTab?.('habits')}>Abrir</button>
            </div>
          </div>
          {visibleHabits.length === 0 ? (
            <div className="pn-bento-empty">
              <p>Nenhum hábito cadastrado ainda.</p>
              <button type="button" className="rx-btn tiny" onClick={() => onOpenAdd?.('habit')}><Plus size={14} />Criar hábito</button>
            </div>
          ) : (
            <ul className="pn-hab-list">
              {visibleHabits.map((h) => {
                const HIcon = getHabitIcon(h.iconName || h.icon_name || 'CheckCircle2');
                const hColor = h.color || h.periodConfig?.color || 'var(--rx-m-habitos)';
                return (
                  <li key={h.id} className={`pn-hab-row${h.completed ? ' done' : ''}`}>
                    <button
                      type="button"
                      className="pn-hab-check"
                      aria-pressed={Boolean(h.completed)}
                      aria-label={`${h.completed ? 'Desmarcar' : 'Concluir'} ${h.title}`}
                      onClick={() => toggleHabit(h.id)}
                    >
                      <Check size={14} strokeWidth={2.8} />
                    </button>
                    <span className="pn-hab-badge" style={{ '--hb-c': hColor }} aria-hidden="true">
                      <HIcon size={14} strokeWidth={2.2} />
                    </span>
                    <span className="pn-hab-title">{h.title}</span>
                    {h.category && <span className="pn-hab-cat">{h.category}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      );
    }

    if (id === 'next_event') {
      return (
        <section key={id} className={`pn-bento-card ${spanClass} pn-next-card${personalizing ? ' editing' : ''}`} data-testid="widget-next-event" {...dragProps}>
          {reorderBar}
          <div className="pn-bento-head">
            <h2>Próximo compromisso</h2>
            <button type="button" className="rx-link" onClick={() => onSwitchTab?.('calendar')}>Agenda</button>
          </div>
          {nextOrLive ? (
            <div className="pn-next-body">
              <div className={`pn-countdown-badge${live ? ' live' : ''}`}>
                <Clock size={14} />
                <span>{countdownText}</span>
              </div>
              <h3>{nextOrLive.title}</h3>
              <p className="pn-next-meta">
                {nextOrLive.allDay ? 'Dia inteiro' : `${nextOrLive.startTime}${nextOrLive.endTime ? ` – ${nextOrLive.endTime}` : ''}`}
                {nextOrLive.location ? ` · ${nextOrLive.location}` : ''}
              </p>
            </div>
          ) : (
            <div className="pn-bento-empty">
              <p>Agenda livre pelo resto do dia.</p>
              <button type="button" className="rx-btn ghost tiny" onClick={() => onOpenAdd?.('event')}><Plus size={14} />Agendar</button>
            </div>
          )}
        </section>
      );
    }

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
    <div className="pn-bento-root" data-atmo={activeAtmo}>
      {/* Barra superior minimalista: Modos prontos + Atmosfera + Personalizar */}
      <div className="pn-control-strip">
        <div className="tl-seg pn-mode-seg" role="group" aria-label="Modo do painel">
          {Object.values(MODE_PRESETS).map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => applyMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="pn-control-right">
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

          <button
            type="button"
            className={`rx-btn ghost tiny pn-pers-btn${personalizing ? ' active' : ''}`}
            aria-pressed={personalizing}
            onClick={() => setPersonalizing((v) => !v)}
          >
            <Sliders size={14} />
            {personalizing ? 'Concluir' : 'Personalizar'}
          </button>
        </div>
      </div>

      {/* Painel de personalização de widgets (visível só ao clicar em Personalizar) */}
      {personalizing && (
        <div className="pn-pers-bar" role="region" aria-label="Personalizar widgets do painel">
          {ALL_WIDGETS.map((w) => {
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
      )}

      {/* Card Principal (Hero Liquid Glass com widget rotativo) */}
      <section
        className="pn-bento-hero"
        onMouseEnter={() => setWidgetPaused(true)}
        onMouseLeave={() => setWidgetPaused(false)}
      >
        <DustCanvas variant="head" count={22} />
        <div className="pn-hero-top">
          <div>
            <p className="pn-date">{dateLong}</p>
            <h1 className="pn-hi">{greet}{firstName ? `, ${firstName}` : ''}</h1>
          </div>
          <span className="pn-period-pill">{periodFocusText}</span>
        </div>

        {/* Widget rotativo com fixar/pausar */}
        <div className="pn-widget" key={activeWidget.id} data-testid="pn-hero-widget" style={{ '--c': activeWidget.cor }}>
          <span className="rx-tile solid sm"><WidgetIcon size={16} /></span>
          <div className="pn-widget-tx">
            <span className="pn-widget-tag">{activeWidget.tag}</span>
            <b>{activeWidget.title}</b>
            <small>{activeWidget.detail}</small>
          </div>
          <div className="pn-widget-controls">
            <button
              type="button"
              className={`pn-pin-btn${pinnedSlideId === activeWidget.id ? ' on' : ''}`}
              aria-pressed={pinnedSlideId === activeWidget.id}
              aria-label={pinnedSlideId === activeWidget.id ? 'Desafixar card' : 'Fixar este card'}
              title={pinnedSlideId === activeWidget.id ? 'Desafixar' : 'Fixar este card'}
              onClick={() => setPinnedSlideId((prev) => (prev === activeWidget.id ? null : activeWidget.id))}
            >
              <Pin size={13} />
            </button>
            <div className="pn-widget-dots" role="tablist" aria-label="Informações do widget">
              {widgetSlides.map((sl, idx) => (
                <button
                  key={sl.id}
                  type="button"
                  role="tab"
                  aria-selected={activeWidget.id === sl.id}
                  aria-label={sl.tag}
                  className={`pn-widget-dot${activeWidget.id === sl.id ? ' active' : ''}`}
                  onClick={() => {
                    setPinnedSlideId(null);
                    setWidgetIdx(idx);
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {pendencias > 0 && (
          <div className="es-banner" role="status" data-testid="painel-pendencias" style={{ marginTop: 14 }}>
            <Bell size={17} />
            <span className="grow">{pendencias === 1 ? '1 notificação' : `${pendencias} notificações`} dos seus espaços.</span>
            <button type="button" className="rx-link" onClick={onOpenPendencias}>Ver</button>
          </div>
        )}
      </section>

      {/* Bento Grid de Widgets Reordenáveis */}
      <div className="pn-bento-grid">
        {orderedActiveWidgets.map(renderWidget)}
      </div>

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
                <div><h2 id="pn-water-title">Meta de Hidratação</h2></div>
              </div>
              <button type="button" className="rx-icon-btn" onClick={() => setWaterEditOpen(false)} aria-label="Fechar"><X size={18} /></button>
            </header>
            <form onSubmit={handleSaveWaterTarget} className="es-stack">
              <div className="agw-chips">
                {WATER_CUP_PRESETS.map((preset) => (
                  <button key={preset.ml} type="button" className="agw-chip" aria-pressed={validCustomGlassMl === preset.ml} onClick={() => setCustomGlassMl(preset.ml)}>{preset.label}</button>
                ))}
              </div>
              <div className="rx-field">
                <label htmlFor="pn-water-weight">Peso (kg)</label>
                <input id="pn-water-weight" type="number" className="es-input" value={customWeight} onChange={(e) => setCustomWeight(e.target.value)} />
              </div>
              {waterSuggestion.targetGlasses > 0 && (
                <button type="button" className="rx-btn ghost tiny" onClick={() => setCustomTarget(waterSuggestion.targetGlasses)}>
                  Usar sugestão ({waterSuggestion.targetGlasses} copos)
                </button>
              )}
              <div className="rx-field">
                <label htmlFor="pn-water-target">Meta diária (copos)</label>
                <input id="pn-water-target" type="number" className="es-input" min="1" max="40" value={customTarget} onChange={(e) => setCustomTarget(Math.max(1, Number(e.target.value)))} />
              </div>
              <div className="agw-acts">
                <button type="button" className="rx-btn ghost" onClick={() => setWaterEditOpen(false)}>Cancelar</button>
                <button type="submit" className="rx-btn">Salvar</button>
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
