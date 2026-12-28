import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const pessoa = (o) => ({ id: 'usr_x', name: 'X', pagePreferences: { outra: 1, ...o } });
const abre = async (user) => { const { AbaTreino } = await import('../components/treino/novo/Chave.jsx'); return render(<AbaTreino user={user} workouts={[]} setWorkouts={() => {}} />); };

describe('aba Treino', () => {
  beforeEach(() => { vi.resetModules(); localStorage.clear(); });
  afterEach(() => { vi.doUnmock('../components/treino/novo/Novo.jsx'); });

  it.each([['sem preferência guardada', undefined], ['que tinha ligado a nova', true], ['que tinha voltado para a antiga', false]])('conta comum %s vê a tela nova', async (_, treinoNovo) => {
    vi.doMock('../components/treino/novo/Novo.jsx', () => ({ default: () => <div>tela nova</div> }));
    await abre(pessoa({ treinoNovo }));
    expect(await screen.findByText('tela nova')).toBeInTheDocument();
  });

  it('sem conseguir baixar a tela, explica e oferece recarregar', async () => {
    vi.doMock('../components/treino/novo/Novo.jsx', () => { throw new Error('sem internet'); });
    await abre(pessoa());
    expect(await screen.findByRole('button', { name: 'Recarregar' })).toBeInTheDocument();
  });
});
