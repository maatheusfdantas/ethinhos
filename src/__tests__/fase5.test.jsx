import { readFileSync } from 'node:fs';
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
    fireEvent.click(screen.getByRole('button', { name: 'Salvar @' }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Seu @ agora é @bia.nova.'));
    expect(localStorage.getItem('ethos_access_token')).toBe('novo-token');
    expect(setUser).toHaveBeenCalledWith({ id: 'u1', username: 'bia.nova' });
  });

  it('mostra o erro do servidor e não troca nada', async () => {
    const setUser = vi.fn();
    render(<ProfileAccountSections user={{ id: 'u1', username: 'bia.lima' }} setUser={setUser} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trocar @' }));
    fireEvent.change(screen.getByLabelText('Novo @'), { target: { value: 'ocupado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar @' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/já está em uso/);
    expect(setUser).not.toHaveBeenCalled();
  });

  it('@ inválido é recusado antes de ir ao servidor', () => {
    render(<ProfileAccountSections user={{ id: 'u1', username: 'bia.lima' }} setUser={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trocar @' }));
    fireEvent.change(screen.getByLabelText('Novo @'), { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar @' }));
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
    // já feito hoje: o dia mínimo não tira o crédito
    expect(situacaoDoHabito({ ...agua, completed: true }, HOJE, true)).toBe('ativo');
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
    // a data só existe depois que a pessoa liga a opção
    expect(screen.queryByLabelText('Termina em')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: /Terminar em uma data/ }));
    fireEvent.change(screen.getByLabelText('Termina em'), { target: { value: iso(ontem) } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.queryByRole('button', { name: 'Opções de Meditar' })).toBeNull();
    await waitFor(() => expect(posts.at(-1).periodConfig.terminaEm).toBe(iso(ontem)));
    expect(posts.at(-1).terminaEm).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fora de hoje (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reativar' }));
    expect(screen.getByRole('button', { name: 'Opções de Meditar' })).toBeTruthy();
  });

  it('editar hábito: só o meio rola, e salvar fica fora da parte que rola', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Meditar' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar hábito' }));
    const janela = screen.getByRole('dialog', { name: /Editar hábito/ });
    const corpo = janela.querySelector('.hb-ed-corpo');
    const salvar = screen.getByRole('button', { name: 'Salvar alterações' });
    expect(janela.contains(salvar)).toBe(true);
    expect(corpo.contains(salvar)).toBe(false);
    expect(corpo.contains(screen.getByLabelText('Nome do hábito'))).toBe(true);
    const css = readFileSync('src/styles/estilo-janelas.css', 'utf8');
    expect(css).toMatch(/\.rx-dialog\.hb-ed[^{]*\{[^}]*max-height: calc\(100dvh/);
    expect(css).toMatch(/\.hb-ed-corpo \{[^}]*overflow-y: auto/);
    expect(readFileSync('src/styles/roxo.css', 'utf8')).toMatch(/\.rx-overlay \{[^}]*overflow-y: auto/);
  });

  it('com todos fora de hoje, a tela não diz "Nenhum hábito ainda"', () => {
    render(<Harness inicial={[comConfig(BASE[0], { folga: { ate: null } })]} />);
    expect(screen.queryByText('Nenhum hábito ainda')).toBeNull();
    expect(screen.getByText('Nenhum hábito para hoje')).toBeTruthy();
  });

  afterEach(() => definirDiaMinimo('u9', null));
});

describe('Fase 5: caixa ⌘K', () => {
  it('entende água, nota, hábito e telas', async () => {
    const { interpretarComando } = await import('../components/rx/CaixaComando');
    const habitos = [{ id: 'h1', title: 'Ler 10 páginas', completed: false }, { id: 'h2', title: 'Meditar', completed: true }];
    expect(interpretarComando('agua 500', { glassMl: 250 })[0]).toMatchObject({ tipo: 'agua', copos: 2, rotulo: 'Registrar 500 ml de água' });
    expect(interpretarComando('água 500', { glassMl: 300 })[0].rotulo).toBe('Registrar 600 ml de água (2 copos de 300 ml)');
    expect(interpretarComando('nota ligar pro médico')[0]).toMatchObject({ tipo: 'nota', texto: 'ligar pro médico' });
    expect(interpretarComando('ler', { habitos })[0]).toMatchObject({ tipo: 'habito', id: 'h1' });
    expect(interpretarComando('medit', { habitos }).some((a) => a.tipo === 'habito')).toBe(false);
    expect(interpretarComando('agen')[0]).toMatchObject({ tipo: 'ir', tab: 'calendar' });
    expect(interpretarComando('foco')[0]).toMatchObject({ tipo: 'ir', tab: 'focus' });
    expect(interpretarComando('evento')[0]).toMatchObject({ tipo: 'novo', modo: 'event' });
    // texto sem comando vira nota, para nada se perder
    expect(interpretarComando('comprar pão amanhã')[0]).toMatchObject({ tipo: 'nota', texto: 'comprar pão amanhã' });
  });

  it('abre com Ctrl+K, escolhe com as setas, executa com Enter e fecha com Esc', async () => {
    const { CaixaComando } = await import('../components/rx/CaixaComando');
    const onExecutar = vi.fn();
    function H() {
      const [aberta, setAberta] = useState(false);
      return <CaixaComando aberta={aberta} setAberta={setAberta} onExecutar={onExecutar} glassMl={250} />;
    }
    render(<H />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const campo = screen.getByRole('combobox', { name: 'O que você quer fazer?' });
    fireEvent.change(campo, { target: { value: 'agua 500' } });
    fireEvent.keyDown(campo, { key: 'Enter' });
    expect(onExecutar).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'agua', copos: 2 }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Fase 5: exportar .ics', () => {
  it('gera eventos com horário, dia inteiro, repetição e texto escapado', async () => {
    const { gerarIcs, rruleDoEvento } = await import('../utils/ics');
    const ics = gerarIcs([
      { id: 'e1', title: 'Consulta; Dr. Ana, sala 2', date: '2026-12-22', endDate: '2026-12-22', startTime: '09:30', endTime: '10:15', location: 'Clínica', description: 'Levar exames\nem jejum' },
      { id: 'e2', title: 'Natal', date: '2026-12-25', endDate: '2026-12-25', allDay: true },
      { id: 'e3', title: 'Reunião', date: '2026-12-21', startTime: '08:00', endTime: '09:00', repeat: 'Semanal', repeatConfig: { repeatDays: [1, 3], repeatEndType: 'count', repeatCount: 5, blackoutDates: ['2026-12-23'] } }
    ], new Date('2026-12-20T12:00:00Z'));
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trim().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics).toContain('SUMMARY:Consulta\\; Dr. Ana\\, sala 2');
    expect(ics).toContain('DTSTART:20261222T093000');
    expect(ics).toContain('DTEND:20261222T101500');
    expect(ics).toContain('DESCRIPTION:Levar exames\\nem jejum');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261225');
    expect(ics).toContain('DTEND;VALUE=DATE:20261226');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE;COUNT=5');
    expect(ics).toContain('EXDATE:20261223T080000');
    expect((ics.match(/BEGIN:VEVENT/g) || []).length).toBe(3);
    expect(rruleDoEvento({ repeat: 'Nunca' })).toBeNull();
    expect(rruleDoEvento({ repeat: 'Diário', repeatConfig: '{"repeatEndType":"until_date","repeatEndDate":"2027-01-10"}' })).toBe('FREQ=DAILY;UNTIL=20270110T235959');
    for (const linha of ics.split('\r\n')) expect(linha.length).toBeLessThanOrEqual(75);
  });
});
