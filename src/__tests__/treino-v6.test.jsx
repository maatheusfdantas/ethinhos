/**
 * Treino na base v6: cabeçalho com data, título e frase de resumo, sem duplicar os botões.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../utils/api', () => ({
  apiFetch: vi.fn(async (url) => {
    const ok = (json) => ({ ok: true, status: 200, json: async () => json });
    if (url.startsWith('/api/treino/historico')) return ok({ sessions: [], exercises: [] });
    if (url === '/api/treino/sessao-aberta') return ok({ session: null });
    return ok({});
  })
}));

const { TreinoTab } = await import('../components/treino/TreinoTab');

const ficha = (over = {}) => ({ id: 'wo_1', name: 'Treino A', subtitle: 'Pernas', theme: 'blue', scheduledDays: [1, 3], scheduledTime: '18:30', exercises: [{ id: 'ex_1', name: 'Agachamento', sets: 2, reps: 8, weightKg: 40, restSec: 0 }], ...over });

const renderTab = (workouts) => render(<TreinoTab workouts={workouts} setWorkouts={() => {}} onCompleteWorkout={() => {}} user={{ id: 'u1' }} showToast={() => {}} />);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 19, 8, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Treino v6', () => {
  it('mostra a data de hoje, o título e o resumo da semana', () => {
    renderTab([ficha()]);
    expect(screen.getByText('Sábado, 19 de dezembro')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Treino' })).toBeInTheDocument();
    const lede = screen.getByText(/dias treinados nesta semana/).closest('p');
    expect(lede).toHaveTextContent('0 de 2 dias treinados nesta semana. Próximo: Treino A, Seg, 18:30.');
  });

  it('treino marcado para hoje aparece como "hoje" na frase', () => {
    renderTab([ficha({ scheduledDays: [6], scheduledTime: '19:00' })]);
    expect(screen.getByText(/Próximo:/).closest('p')).toHaveTextContent('Próximo: Treino A, hoje, 19:00.');
  });

  it('ficha sem dia na agenda: a frase diz isso, sem inventar contagem', () => {
    renderTab([ficha({ scheduledDays: [] })]);
    const lede = screen.getByText('Nenhuma ficha com dia na agenda.');
    expect(lede.closest('p')).not.toHaveTextContent('dias treinados');
  });

  it('os botões do topo continuam únicos', () => {
    renderTab([ficha()]);
    expect(screen.getAllByRole('button', { name: /Biblioteca/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Histórico$/ })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Nova ficha/i })).toHaveLength(1);
  });
});
