import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PainelTab } from '../components/PainelTab';
import { EthosDock } from '../components/rx/EthosDock';

describe('Painel Principal Bento Liquid Glass', () => {
  const base = {
    habits: [
      { id: 'h1', title: 'Ler 20 páginas', category: 'Estudos', completed: false, target: 1, current: 0 },
      { id: 'h2', title: 'Treinar', category: 'Saúde', completed: true, target: 1, current: 1 }
    ],
    events: [],
    workouts: [{ id: 'w1', name: 'Treino A', scheduledDays: [new Date().getDay()], exercises: [{ id: 'e1', name: 'Supino' }] }],
    health: { waterGlasses: 4, waterTarget: 8, sleep: { logged: true, bedTime: '23:00', wakeTime: '07:00', targetHours: 8 } },
    setHealth: vi.fn(),
    setHabits: vi.fn(),
    tags: [],
    user: { id: 'u1', name: 'Matheus Dantas' },
    showToast: vi.fn()
  };

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('exibe os 4 widgets padrão (3 Anéis, Evolução semanal, Hábitos de hoje e Próximo compromisso) e Hero rotativo', () => {
    render(<PainelTab {...base} />);
    expect(screen.getByTestId('pn-hero-widget')).toBeTruthy();
    expect(screen.getByTestId('widget-vitality')).toBeTruthy();
    expect(screen.getByTestId('widget-weekly')).toBeTruthy();
    expect(screen.getByTestId('widget-habits')).toBeTruthy();
    expect(screen.getByTestId('widget-next-event')).toBeTruthy();
  });

  it('troca de modo pronto (Atleta, Foco, Zen) alterando os widgets exibidos', () => {
    render(<PainelTab {...base} />);
    fireEvent.click(screen.getByRole('button', { name: 'Atleta' }));
    expect(screen.getByTestId('widget-workout')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Foco' }));
    expect(screen.getByTestId('widget-focus')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Zen' }));
    expect(screen.getByTestId('widget-mood')).toBeTruthy();
  });

  it('permite fixar um slide no widget rotativo e alternar atmosfera por horário', () => {
    const { container } = render(<PainelTab {...base} />);
    // Painel v4 (18/12/2026): a atmosfera fica dentro de Personalizar, para o topo ficar limpo
    fireEvent.click(screen.getByRole('button', { name: /Personalizar/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Atmosfera Noite' }));
    expect(container.querySelector('.pn-bento-root').getAttribute('data-atmo')).toBe('night');

    const pinBtn = screen.getByRole('button', { name: /Fixar este card/i });
    fireEvent.click(pinBtn);
    expect(pinBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('abre personalização de widgets e permite ligar/desligar widgets', () => {
    render(<PainelTab {...base} />);
    fireEvent.click(screen.getByRole('button', { name: /Personalizar/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Humor & Energia' }));
    expect(screen.getByTestId('widget-mood')).toBeTruthy();
  });
});

describe('EthosDock contextual', () => {
  it('adapta suas ações conforme a aba ativa', () => {
    const onAddHabit = vi.fn();
    const onAddEvent = vi.fn();
    const { rerender } = render(
      <EthosDock activeTab="dashboard" waterGlasses={3} onAddHabit={onAddHabit} onAddEvent={onAddEvent} />
    );
    expect(screen.getByTestId('dock-act-habit')).toBeTruthy();
    expect(screen.getByTestId('dock-act-sleep')).toBeTruthy();
    expect(screen.getByTestId('dock-act-mood')).toBeTruthy();

    fireEvent.click(screen.getByTestId('dock-act-habit'));
    expect(onAddHabit).toHaveBeenCalledTimes(1);

    rerender(<EthosDock activeTab="calendar" waterGlasses={3} onAddHabit={onAddHabit} onAddEvent={onAddEvent} />);
    expect(screen.getByTestId('dock-act-event')).toBeTruthy();
    expect(screen.getByTestId('dock-act-workouts')).toBeTruthy();
  });
});
