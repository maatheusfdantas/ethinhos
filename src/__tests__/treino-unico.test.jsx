import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AbaTreino } from '../components/treino/novo/Chave.jsx';

afterEach(() => vi.unstubAllGlobals());

it('a tela de verdade abre sem nenhum caminho para a antiga', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"sessions":[],"atribuidos":[],"session":null,"exercises":[]}', { status: 200, headers: { 'content-type': 'application/json' } })));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  render(<AbaTreino user={{ id: 'usr_x', name: 'X' }} workouts={[]} setWorkouts={() => {}} />);
  expect(await screen.findByRole('button', { name: 'Montar minhas fichas' }, { timeout: 5000 })).toBeInTheDocument();
  expect(screen.queryByText(/tela antiga|Treino novo/i)).toBeNull();
}, 15000);
