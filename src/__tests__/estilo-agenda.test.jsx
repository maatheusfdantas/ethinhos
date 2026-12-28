// Agenda no estilo do Treino e um fundo só (pedido do usuário em 27/12/2026).
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { AgendaTab } from '../components/agenda/AgendaTab';
import { CriarModal } from '../components/criar/CriarModal';
import { FundoDeLuz } from '../components/rx/FundoDeLuz';
import { pintarFundo } from '../components/rx/fundo';

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 27, 9, 0)); // domingo
});
afterEach(() => { vi.useRealTimers(); act(() => pintarFundo(null)); });

const ficha = { id: 'w1', name: 'Costas', scheduledDays: [0], scheduledTime: '18:30', exercises: [{}, {}] };

describe('Agenda: dia em destaque', () => {
  it('o dia escolhido no mês vira o destaque ao lado', () => {
    const { container } = render(<AgendaTab events={[]} workouts={[ficha]} showToast={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Domingo, 27 de dezembro' })).toBeTruthy();
    fireEvent.click(container.querySelector('.ag-day[aria-label^="9 de dezembro"]'));
    expect(screen.getByRole('heading', { level: 3, name: 'Quarta, 9 de dezembro' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Marcar algo' }));
    expect(screen.getByLabelText('Começa').value).toBe('2026-12-09');
  });

  it('o treino da semana entra nos próximos uma vez só, com horário', () => {
    render(<AgendaTab events={[]} workouts={[{ ...ficha, scheduledDays: [0, 2, 4] }]} showToast={vi.fn()} />);
    const cards = screen.getAllByTestId('ag-proximo');
    expect(cards).toHaveLength(1);
    expect(cards[0].textContent).toMatch(/Hoje.*Costas.*18:30.*Treino/);
  });

  it('treinos não tiram compromisso da lista de próximos', () => {
    const events = Array.from({ length: 5 }, (_, i) => ({ id: `e${i}`, title: `Reunião ${i}`, date: '2026-12-28', endDate: '2026-12-28', startTime: `1${i}:00`, endTime: `1${i}:30` }));
    render(<AgendaTab events={events} workouts={[ficha]} showToast={vi.fn()} />);
    expect(screen.getAllByTestId('ag-proximo')).toHaveLength(6);
  });

  it('a semana mostra a hora do treino e o título curto no mesmo mês', () => {
    render(<AgendaTab events={[]} workouts={[ficha]} showToast={vi.fn()} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Semana' }));
    expect(screen.getByRole('heading', { name: '21 a 27 de dezembro' })).toBeTruthy();
    expect(screen.getByText('Treino, 18:30')).toBeTruthy();
  });
});

describe('um fundo só', () => {
  it('o Treino pinta o fundo do app com a cor dele, e só na aba dele', () => {
    const { rerender } = render(<FundoDeLuz aba="workouts" />);
    expect(document.documentElement.dataset.cor).toBe('laranja');
    act(() => pintarFundo('rosa'));
    expect(document.documentElement.dataset.cor).toBe('rosa');
    rerender(<FundoDeLuz aba="notes" />);
    expect(document.documentElement.dataset.cor).toBe('dourado');
  });
});

describe('Novo hábito sem categorias', () => {
  it('o botão de criar categoria fica fora da frase', () => {
    render(<CriarModal isOpen tipo="habito" categories={[]} onClose={vi.fn()} onCreateCategory={vi.fn()} />);
    const nota = screen.queryAllByRole('note')[0];
    if (!nota) throw new Error('aviso não apareceu');
    expect(within(nota).getByRole('button', { name: 'Criar categoria' }).closest('span')).toBeNull();
  });
});
