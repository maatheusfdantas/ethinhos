// Sono por dia (28/12/2026): a noite de ontem não conta na Vitalidade de hoje.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { PainelTab } from '../components/PainelTab';
import { mergeHealth } from '../hooks/useUserSync';
import { normalizeHealthForToday, todayLocal } from '../utils/healthDay';

const HOJE = '2026-12-28';
const sono = (date, extra = {}) => ({ bedTime: '23:30', wakeTime: '07:00', targetHours: 8, logged: true, ...(date === undefined ? {} : { date }), ...extra });
const saude = (s, waterDate = HOJE) => ({ waterGlasses: 0, waterTarget: 9, glassMl: 250, waterHistory: [], waterDate, sleep: s });

describe('regra do dia', () => {
  it('noite de outro dia, ou antiga sem dia, deixa de contar e guarda os horários', () => {
    for (const d of ['2026-12-27', null]) {
      expect(normalizeHealthForToday(saude(sono(d)), HOJE).sleep).toMatchObject({ logged: false, bedTime: '23:30', wakeTime: '07:00', targetHours: 8 });
    }
  });
  it('noite de hoje fica; sem o campo do dia, nada muda; a água do dia é preservada', () => {
    const h = { ...saude(sono(HOJE)), waterGlasses: 3 };
    expect(normalizeHealthForToday(h, HOJE)).toBe(h);
    expect(normalizeHealthForToday(saude(sono(undefined)), HOJE).sleep.logged).toBe(true);
    expect(normalizeHealthForToday({ ...saude(sono('2026-12-27')), waterGlasses: 3 }, HOJE)).toMatchObject({ waterGlasses: 3, sleep: { logged: false } });
  });
  it('entre aparelhos, vence a noite mais nova', () => {
    const local = { ...saude(sono('2026-12-27')), waterGlasses: 2 };
    expect(mergeHealth(local, saude(sono(HOJE)), true)).toMatchObject({ waterGlasses: 2, sleep: { date: HOJE } });
    const novo = saude(sono(HOJE));
    expect(mergeHealth(novo, saude(sono('2026-12-27')), true)).toBe(novo);
  });
});

describe('Painel', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('ethos_painel_bento_v1', JSON.stringify({ mode: 'padrao' }));
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })));
  });
  afterEach(() => vi.unstubAllGlobals());
  const props = (health) => ({
    habits: [{ id: 'h1', title: 'Ler', category: 'Casa', completed: false, target: 1, current: 0 }],
    events: [], workouts: [], tags: [], health, setHealth: vi.fn(), setHabits: vi.fn(),
    user: { id: 'u1', name: 'Lia Aluna' }, showToast: vi.fn(), onSwitchTab: vi.fn(), onOpenAdd: vi.fn()
  });

  it('com a noite de ontem e nada feito hoje, a Vitalidade é 0', () => {
    render(<PainelTab {...props(normalizeHealthForToday(saude(sono('2000-01-01'))))} />);
    expect(within(screen.getByTestId('widget-vitality')).getByText('0', { selector: '.v6-vit b' })).toBeTruthy();
    expect(screen.queryByText('só pelo sono')).toBeNull();
  });

  it('registrar o sono grava o dia de hoje', () => {
    const p = props(normalizeHealthForToday(saude(sono('2000-01-01'))));
    render(<PainelTab {...p} />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrar sono' }));
    fireEvent.submit(document.querySelector('#pnSleepBed').closest('form'));
    expect(p.setHealth.mock.calls.at(-1)[0].sleep).toMatchObject({ logged: true, date: todayLocal() });
  });
});
