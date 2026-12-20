import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DesktopSidebar } from '../components/Nav';
import { MausHabitosTab } from '../components/maus/MausHabitosTab';
import { ProfileAccountSections } from '../components/profile/ProfileAccountSections';
import { candidatosDeUsername, usernameDoNome, usernameProblem } from '../domain/credentials';

// Fase 5: decisões do usuário em 20/12/2026.

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

describe('Fase 5: menu', () => {
  it('mostra "Agenda" e "Ajuda" no lugar de "Agenda semanal" e "Suporte"', () => {
    const onOpenSupport = vi.fn();
    render(<DesktopSidebar activeTab="dashboard" setActiveTab={vi.fn()} user={{ id: 'u1', name: 'Pessoa' }} onOpenSupport={onOpenSupport} />);
    expect(screen.getByRole('button', { name: /^Agenda$/ })).toBeTruthy();
    expect(screen.queryByText('Agenda semanal')).toBeNull();
    expect(screen.queryByText('Suporte')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Ajuda$/ }));
    expect(onOpenSupport).toHaveBeenCalled();
  });
});

describe('Fase 5: CVV discreto', () => {
  it('uma linha com o link para ligar 188 na lateral e no rodapé da janela, sem o bloco grande', () => {
    render(<MausHabitosTab user={{ id: 'u5' }} />);
    expect(document.querySelector('.mh-help')).toBeNull();
    expect(screen.getAllByRole('link', { name: /Ligar 188/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Exercícios para passar o impulso' }));
    const d = screen.getByRole('dialog');
    const link = within(d).getByRole('link', { name: /Ligar 188/ });
    expect(link.getAttribute('href')).toBe('tel:188');
    // fica no rodapé, junto do "Estou melhor, fechar", e não em cima da respiração
    expect(link.closest('.mh-sos-pe')).toBeTruthy();
  });
});

describe('Fase 5: @ automático', () => {
  it('monta o @ com o primeiro e o último nome, sem acentos', () => {
    expect(usernameDoNome('Ána Souza Lima')).toBe('ana.lima');
    expect(usernameDoNome('João')).toBe('joao');
    expect(usernameDoNome('')).toBe('pessoa');
    expect(usernameDoNome('Jo')).toBe('pessoa');
    expect(usernameDoNome('Maximiliano Bartolomeu de Albuquerque').length).toBeLessThanOrEqual(16);
  });

  it('os candidatos com números continuam válidos e cabem no limite', () => {
    const lista = candidatosDeUsername(usernameDoNome('Maximiliano Albuquerque'));
    expect(lista).toHaveLength(8);
    for (const c of lista) expect(usernameProblem(c)).toBeNull();
  });
});

describe('Fase 5: trocar o @ no Perfil', () => {
  let fetchMock;
  beforeEach(() => {
    fetchMock = vi.fn(async (url, init) => {
      if (String(url).includes('/api/auth/username') && init?.method === 'PUT') {
        const { username } = JSON.parse(init.body);
        if (username === 'ocupado') return new Response(JSON.stringify({ error: 'Esse @ já está em uso. Escolha outro.' }), { status: 409 });
        return new Response(JSON.stringify({ username, auth: { accessToken: 'novo-token', refreshToken: 'novo-refresh' } }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  it('salva o novo @, guarda a sessão nova e avisa', async () => {
    const setUser = vi.fn();
    const showToast = vi.fn();
    render(<ProfileAccountSections user={{ id: 'u1', username: 'bia.lima' }} setUser={setUser} showToast={showToast} />);
    expect(screen.getByText('@bia.lima')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Trocar @' }));
    fireEvent.change(screen.getByLabelText('Novo @'), { target: { value: '@Bia.Nova' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Seu @ agora é @bia.nova.'));
    expect(localStorage.getItem('ethos_access_token')).toBe('novo-token');
    const atualizar = setUser.mock.calls[0][0];
    expect(atualizar({ id: 'u1', username: 'bia.lima' }).username).toBe('bia.nova');
  });

  it('mostra o erro do servidor e não troca nada', async () => {
    const setUser = vi.fn();
    render(<ProfileAccountSections user={{ id: 'u1', username: 'bia.lima' }} setUser={setUser} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trocar @' }));
    fireEvent.change(screen.getByLabelText('Novo @'), { target: { value: 'ocupado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/já está em uso/);
    expect(setUser).not.toHaveBeenCalled();
  });

  it('@ inválido é recusado antes de ir ao servidor', () => {
    render(<ProfileAccountSections user={{ id: 'u1', username: 'bia.lima' }} setUser={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trocar @' }));
    fireEvent.change(screen.getByLabelText('Novo @'), { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByRole('alert').textContent).toMatch(/pelo menos 3/);
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/api/auth/username'))).toBe(false);
  });
});
