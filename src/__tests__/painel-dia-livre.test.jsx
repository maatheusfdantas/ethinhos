// Painel no dia sem compromissos (28/12/2026): o que há para fazer vem primeiro e nada parece errado com tudo zerado.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { PainelTab } from '../components/PainelTab';
import { Ceu } from '../components/painel/LinhaDoAgora';

const pad = (n) => String(n).padStart(2, '0');
const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const habito = (i, extra = {}) => ({ id: `h${i}`, title: `Hábito ${i}`, category: 'Casa', completed: false, target: 1, current: 0, ...extra });
const base = (extra = {}) => ({
  habits: [habito(1, { title: 'Ler' })],
  events: [],
  workouts: [],
  health: { waterGlasses: 0, waterTarget: 9, glassMl: 250, sleep: { logged: true, bedTime: '23:30', wakeTime: '07:00', targetHours: 8 } },
  setHealth: vi.fn(),
  setHabits: vi.fn(),
  tags: [],
  user: { id: 'u1', name: 'Lia Aluna' },
  showToast: vi.fn(),
  onSwitchTab: vi.fn(),
  onOpenAdd: vi.fn(),
  ...extra
});
const evento = { id: 'e1', title: 'Reunião', date: hoje(), startTime: '23:58', endTime: '23:59' };
const antes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const resumo = () => document.querySelector('.v6-hero .v6-lede').textContent;

describe('Painel no dia livre', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('ethos_painel_bento_v1', JSON.stringify({ mode: 'padrao' }));
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('os hábitos vêm antes dos anéis; com compromisso, a ordem de sempre continua', () => {
    const { unmount } = render(<PainelTab {...base()} />);
    expect(antes(screen.getByTestId('widget-habits'), screen.getByTestId('widget-vitality'))).toBe(true);
    unmount();
    render(<PainelTab {...base({ events: [evento] })} />);
    expect(antes(screen.getByTestId('widget-vitality'), screen.getByTestId('widget-habits'))).toBe(true);
    expect(within(screen.getByTestId('widget-vitality')).queryByRole('button', { name: 'Somar um copo de água' })).toBeNull();
  });

  it('a semana aparece uma vez só: junto da lista curta ou junto dos anéis', () => {
    const { unmount } = render(<PainelTab {...base()} />);
    expect(screen.getAllByTestId('widget-weekly')).toHaveLength(1);
    expect(within(screen.getByTestId('widget-habits')).getByTestId('widget-weekly')).toBeTruthy();
    unmount();
    render(<PainelTab {...base({ habits: [1, 2, 3, 4].map((i) => habito(i)) })} />);
    expect(screen.getAllByTestId('widget-weekly')).toHaveLength(1);
    expect(within(screen.getByTestId('widget-vitality')).getByTestId('widget-weekly')).toBeTruthy();
  });

  it('o resumo concorda em número e diz por onde começar', () => {
    const { rerender } = render(<PainelTab {...base()} />);
    expect(resumo()).toBe('1 hábito para hoje. Comece por Ler.');
    rerender(<PainelTab {...base({ habits: [habito(1, { completed: true })] })} />);
    expect(resumo()).toBe('1 de 1 hábito feito. Tudo feito por hoje.');
    rerender(<PainelTab {...base({ habits: [habito(1, { completed: true }), habito(2)] })} />);
    expect(resumo()).toBe('1 de 2 hábitos feitos. Ainda hoje: Hábito 2.');
  });

  it('água e foco têm atalho ao lado do número', () => {
    const p = base();
    render(<PainelTab {...p} />);
    const aneis = within(screen.getByTestId('widget-vitality'));
    fireEvent.click(aneis.getByRole('button', { name: 'Somar um copo de água' }));
    expect(p.showToast).toHaveBeenCalledWith('+1 copo de água (1 de 9)', expect.any(Function));
    fireEvent.click(aneis.getByRole('button', { name: 'Abrir o Foco' }));
    expect(p.onSwitchTab).toHaveBeenCalledWith('focus');
  });

  it('avisa quando a Vitalidade vem só do sono', () => {
    const { unmount } = render(<PainelTab {...base()} />);
    expect(screen.getByText('só pelo sono')).toBeTruthy();
    unmount();
    render(<PainelTab {...base({ habits: [habito(1, { completed: true })] })} />);
    expect(screen.queryByText('só pelo sono')).toBeNull();
  });

  it('o céu aceita o horizonte medido e, sem ele, usa o do estilo', () => {
    const { container, rerender } = render(<Ceu horizonte={333} />);
    const cena = container.querySelector('.v6-scene');
    expect(cena.style.getPropertyValue('--hz')).toBe('333px');
    rerender(<Ceu />);
    expect(cena.style.getPropertyValue('--hz')).toBe('');
  });
});
