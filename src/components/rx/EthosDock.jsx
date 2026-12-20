import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CalendarPlus,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Moon,
  Plus,
  ShieldOff,
  Smile,
  StickyNote,
  Timer,
  TrendingUp
} from 'lucide-react';
import { APPLE_SPRINGS } from '../../utils/applePhysics';
import { IconeRelevo } from './IconeRelevo';

/** Há uma janela modal aberta? (aria-modal ou o fundo .rx-overlay) */
export function temModalAberto(doc = typeof document !== 'undefined' ? document : null) {
  return Boolean(doc?.querySelector?.('[aria-modal="true"], .rx-overlay'));
}

/** Acompanha a abertura e o fechamento de modais em qualquer parte da página. */
function useModalAberto() {
  const [aberto, setAberto] = useState(() => temModalAberto());
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return undefined;
    const conferir = () => setAberto(temModalAberto());
    conferir();
    const obs = new MutationObserver(conferir);
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-modal', 'class'] });
    return () => obs.disconnect();
  }, []);
  return aberto;
}

/**
 * Dock flutuante contextual estilo macOS (Liquid Glass).
 * Adapta suas ações rápidas automaticamente conforme a aba ativa.
 */
export function EthosDock({
  activeTab = 'dashboard',
  waterGlasses = 0,
  focoDisponivel = true,
  onAddHabit,
  onAddEvent,
  onAddWater,
  onOpenSleep,
  onOpenMood,
  onSwitchTab
}) {
  const reduceMotion = useReducedMotion();
  const modalAberto = useModalAberto();

  const buildItems = () => {
    const habitBtn = {
      id: 'habit',
      label: 'Novo hábito',
      icon: CheckCircle2,
      cor: '#16A34A',
      onClick: onAddHabit
    };
    const eventBtn = {
      id: 'event',
      label: 'Novo evento',
      icon: CalendarPlus,
      cor: '#2563EB',
      onClick: onAddEvent
    };
    const waterBtn = {
      id: 'water',
      label: '+1 copo de água',
      icon: Droplets,
      cor: '#0EA5E9',
      badge: waterGlasses > 0 ? String(waterGlasses) : null,
      onClick: onAddWater
    };
    const sleepBtn = {
      id: 'sleep',
      label: 'Registrar sono',
      icon: Moon,
      cor: '#6366F1',
      onClick: onOpenSleep
    };
    const focusBtn = focoDisponivel
      ? {
          id: 'focus',
          label: 'Iniciar foco',
          icon: Timer,
          cor: '#7C5CFF',
          onClick: () => onSwitchTab?.('focus')
        }
      : null;
    const moodBtn = {
      id: 'mood',
      label: 'Check-in de humor',
      icon: Smile,
      cor: '#F59E0B',
      onClick: onOpenMood
    };
    const workoutBtn = {
      id: 'workouts',
      label: 'Ir para treino',
      icon: Dumbbell,
      cor: '#EA580C',
      onClick: () => onSwitchTab?.('workouts')
    };
    const notesBtn = {
      id: 'notes',
      label: 'Abrir notas',
      icon: StickyNote,
      cor: '#EC4899',
      onClick: () => onSwitchTab?.('notes')
    };
    const progressBtn = {
      id: 'telemetry',
      label: 'Ver progresso',
      icon: TrendingUp,
      cor: '#8B5CF6',
      onClick: () => onSwitchTab?.('telemetry')
    };
    const badHabitsBtn = {
      id: 'bad_habits',
      label: 'Maus hábitos',
      icon: ShieldOff,
      cor: '#EF4444',
      onClick: () => onSwitchTab?.('bad_habits')
    };

    switch (activeTab) {
      case 'dashboard':
        return [habitBtn, eventBtn, waterBtn, sleepBtn, focusBtn, moodBtn].filter(Boolean);
      case 'habits':
        return [
          { ...habitBtn, label: '+ Novo hábito', icon: Plus },
          waterBtn,
          focusBtn,
          progressBtn
        ].filter(Boolean);
      case 'calendar':
        return [
          { ...eventBtn, label: '+ Novo evento', icon: Plus },
          habitBtn,
          workoutBtn,
          focusBtn
        ].filter(Boolean);
      case 'workouts':
        return [habitBtn, waterBtn, focusBtn, progressBtn].filter(Boolean);
      case 'focus':
        return [habitBtn, waterBtn, notesBtn, progressBtn].filter(Boolean);
      case 'bad_habits':
        return [focusBtn, notesBtn, habitBtn, moodBtn].filter(Boolean);
      case 'notes':
        return [habitBtn, eventBtn, focusBtn, moodBtn].filter(Boolean);
      case 'telemetry':
        return [habitBtn, eventBtn, focusBtn, workoutBtn].filter(Boolean);
      default:
        return [habitBtn, eventBtn, waterBtn, focusBtn, badHabitsBtn].filter(Boolean);
    }
  };

  const items = buildItems();
  if (!items.length) return null;

  // Com um modal aberto o dock sai de cena: não cobre a janela nem compete com ela (avaliações J03, J07).
  return (
    <div
      className="eth-dock-wrap"
      aria-label="Ações rápidas"
      aria-hidden={modalAberto || undefined}
      inert={modalAberto}
      data-modal-aberto={modalAberto ? 'true' : undefined}
      style={modalAberto ? { opacity: 0, visibility: 'hidden', transition: reduceMotion ? 'none' : 'opacity .16s ease, visibility 0s linear .16s' } : { transition: reduceMotion ? 'none' : 'opacity .2s ease' }}
    >
      <motion.nav
        className="eth-dock"
        aria-label="Dock de ações rápidas"
        data-testid="ethos-dock"
        layout={!reduceMotion}
        transition={reduceMotion ? APPLE_SPRINGS.reduced : APPLE_SPRINGS.ui}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.id}
                layout={!reduceMotion}
                type="button"
                className="eth-dock-item"
                style={{ '--dk-c': item.cor }}
                aria-label={item.label}
                data-testid={`dock-act-${item.id}`}
                onClick={item.onClick}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78, y: 6 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78, y: 6 }}
                transition={reduceMotion ? APPLE_SPRINGS.reduced : APPLE_SPRINGS.ui}
              >
                <span className="eth-dock-tip" role="tooltip">{item.label}</span>
                <IconeRelevo icon={Icon} cor={item.cor} tamanho={44} className="eth-dock-tile" />
                {item.badge && <span className="eth-dock-badge" aria-hidden="true">{item.badge}</span>}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </motion.nav>
    </div>
  );
}
