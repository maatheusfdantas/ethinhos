import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../components/treino/novo/Novo.jsx', () => ({ default: ({ onTelaAntiga }) => <div>tela nova<button onClick={onTelaAntiga}>voltar</button></div> }));
import { ChaveDoTreino } from '../components/treino/novo/Chave.jsx';

const Antiga = () => <div>tela antiga</div>;
const pessoa = (o) => ({ id: 'usr_x', name: 'X', pagePreferences: { outra: 1, ...o } });
const abre = (user, podeTrocar) => { const setUser = vi.fn(); render(<ChaveDoTreino Antiga={Antiga} user={user} setUser={setUser} podeTrocar={podeTrocar} workouts={[]} setWorkouts={() => {}} />); return setUser; };

describe('chave do Treino novo', () => {
  beforeEach(() => { localStorage.clear(); vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }))); });
  afterEach(() => vi.unstubAllGlobals());

  it('sem a chave, todos veem a tela antiga; quem não é administrador nem vê o botão', () => {
    abre(pessoa(), false);
    expect(screen.getByText('tela antiga')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Treino novo/ })).toBeNull();
  });
  it('a chave salva em conta comum não abre a tela nova', () => {
    abre(pessoa({ treinoNovo: true }), false);
    expect(screen.getByText('tela antiga')).toBeInTheDocument();
  });
  it('administrador liga e desliga sem perder as outras preferências', async () => {
    const setUser = abre(pessoa(), true);
    fireEvent.click(screen.getByRole('button', { name: /Experimentar o Treino novo/ }));
    const v = setUser.mock.calls[0][0], depois = typeof v === 'function' ? v(pessoa()) : v;
    expect(depois.pagePreferences).toEqual({ outra: 1, treinoNovo: true });
  });
  it('com a chave ligada, o administrador vê a tela nova e pode voltar', async () => {
    const setUser = abre(pessoa({ treinoNovo: true }), true);
    fireEvent.click(await screen.findByRole('button', { name: 'voltar' }));
    const v = setUser.mock.calls[0][0], depois = typeof v === 'function' ? v(pessoa({ treinoNovo: true })) : v;
    expect(depois.pagePreferences).toMatchObject({ outra: 1 });
    expect(depois.pagePreferences.treinoNovo).not.toBe(true);
  });
});
