import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DesktopSidebar } from '../components/Nav';
import { MausHabitosTab } from '../components/maus/MausHabitosTab';
import { ProfileAccountSections } from '../components/profile/ProfileAccountSections';
import { candidatosDeUsername, usernameDoNome, usernameProblem } from '../domain/credentials';
import { HabitosTab } from '../components/habitos/HabitosTab';
import { comConfig, definirDiaMinimo, habitosDeHoje, separarHabitos, situacaoDoHabito } from '../domain/pausas';
import { resumoDoDia } from '../hooks/useRegistroDiario';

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

const HOJE = '2026-12-20';
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

describe('Fase 5: regras de folga, término e dia mínimo', () => {
  const ler = { id: 'a', title: 'Ler', periodConfig: { essencial: true } };
  const agua = { id: 'b', title: 'Água', periodConfig: {} };
  it('classifica cada hábito para o dia', () => {
    expect(situacaoDoHabito(agua, HOJE)).toBe('ativo');
    expect(situacaoDoHabito(comConfig(agua, { folga: { ate: null } }), HOJE)).toBe('folga');
    expect(situacaoDoHabito(comConfig(agua, { folga: { ate: '2026-12-20' } }), HOJE)).toBe('folga');
    expect(situacaoDoHabito(comConfig(agua, { folga: { ate: '2026-12-19' } }), HOJE)).toBe('ativo');
    expect(situacaoDoHabito(comConfig(agua, { terminaEm: '2026-12-19' }), HOJE)).toBe('encerrado');
    expect(situacaoDoHabito(comConfig(agua, { terminaEm: '2026-12-20' }), HOJE)).toBe('ativo');
    expect(situacaoDoHabito(agua, HOJE, true)).toBe('minimo');
    expect(situacaoDoHabito(ler, HOJE, true)).toBe('ativo');
  });

  it('comConfig apaga a chave com null e mantém o resto', () => {
    const h = comConfig({ id: 'x', periodConfig: { color: '#fff', folga: { ate: null } } }, { folga: null });
    expect(h.periodConfig).toEqual({ color: '#fff' });
  });

  it('o registro do dia só leva os hábitos que valem hoje, então folga não conta como falha', () => {
    const lista = [ler, comConfig(agua, { folga: { ate: null } })];
    const hoje = habitosDeHoje(lista, HOJE, false);
    expect(resumoDoDia({ habits: hoje, health: {} }).habits.map((h) => h.id)).toEqual(['a']);
    expect(habitosDeHoje([ler, agua], HOJE, false)).toHaveLength(2);
    expect(separarHabitos([ler, agua], HOJE, true).minimo.map((h) => h.id)).toEqual(['b']);
  });
});

describe('Fase 5: aba Hábitos', () => {
  const BASE = [
    { id: 'h1', title: 'Ler', completed: false, target: 1, current: 0, trackingType: 'done', periodConfig: {} },
    { id: 'h2', title: 'Alongar', completed: false, target: 1, current: 0, trackingType: 'done', periodConfig: {} },
    { id: 'h3', title: 'Meditar', completed: false, target: 1, current: 0, trackingType: 'done', periodConfig: {} }
  ];
  let posts;
  function Harness({ inicial = BASE, showToast = vi.fn() }) {
    const [habits, setHabits] = useState(inicial);
    return <HabitosTab habits={habits} setHabits={setHabits} user={{ id: 'u9' }} showToast={showToast} />;
  }
  beforeEach(() => {
    posts = [];
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      if (init?.method === 'POST') posts.push(JSON.parse(init.body));
      return new Response('{}', { status: 200 });
    }));
  });

  it('tirar folga tira o hábito de hoje, salva no period_config e dá para voltar', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Alongar' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Tirar folga' }));
    const d = screen.getByRole('dialog', { name: /Tirar folga de "Alongar"/ });
    fireEvent.click(within(d).getByRole('button', { name: 'Tirar folga' }));
    expect(screen.queryByRole('button', { name: 'Opções de Alongar' })).toBeNull();
    await waitFor(() => expect(posts.at(-1)).toMatchObject({ id: 'h2', periodConfig: { folga: { ate: null } } }));
    fireEvent.click(screen.getByRole('button', { name: 'Fora de hoje (1)' }));
    const fora = screen.getByRole('list', { name: 'Hábitos fora de hoje' });
    expect(within(fora).getByText('De folga até você voltar')).toBeTruthy();
    fireEvent.click(within(fora).getByRole('button', { name: 'Voltar da folga' }));
    expect(screen.getByRole('button', { name: 'Opções de Alongar' })).toBeTruthy();
    await waitFor(() => expect(posts.at(-1).periodConfig.folga).toBeUndefined());
  });

  it('o dia mínimo deixa só os essenciais, guarda a escolha e desliga', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Dia mínimo' }));
    const d = screen.getByRole('dialog', { name: 'Ligar o dia mínimo?' });
    const ligar = within(d).getByRole('button', { name: 'Ligar dia mínimo' });
    expect(ligar.disabled).toBe(true);
    fireEvent.click(within(d).getByRole('checkbox', { name: 'Ler' }));
    fireEvent.click(ligar);
    expect(screen.getByRole('status').textContent).toMatch(/2 hábitos pausados hoje/);
    expect(screen.getByRole('button', { name: 'Opções de Ler' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Opções de Meditar' })).toBeNull();
    await waitFor(() => expect(posts.find((p) => p.id === 'h1')?.periodConfig.essencial).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Desligar' }));
    expect(screen.getByRole('button', { name: 'Opções de Meditar' })).toBeTruthy();
  });

  it('"Termina em" no passado leva o hábito para "Fora de hoje"; Reativar traz de volta', async () => {
    const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Meditar' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar hábito' }));
    fireEvent.change(screen.getByLabelText('Termina em (opcional)'), { target: { value: iso(ontem) } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.queryByRole('button', { name: 'Opções de Meditar' })).toBeNull();
    await waitFor(() => expect(posts.at(-1).periodConfig.terminaEm).toBe(iso(ontem)));
    expect(posts.at(-1).terminaEm).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fora de hoje (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reativar' }));
    expect(screen.getByRole('button', { name: 'Opções de Meditar' })).toBeTruthy();
  });

  it('com todos fora de hoje, a tela não diz "Nenhum hábito ainda"', () => {
    render(<Harness inicial={[comConfig(BASE[0], { folga: { ate: null } })]} />);
    expect(screen.queryByText('Nenhum hábito ainda')).toBeNull();
    expect(screen.getByText('Nenhum hábito para hoje')).toBeTruthy();
  });

  afterEach(() => definirDiaMinimo('u9', null));
});
