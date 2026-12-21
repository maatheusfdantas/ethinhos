// @vitest-environment jsdom
/**
 * Fase 2 da auditoria forense (21/12/2026): quebras de uso diário.
 * Agenda no celular e "Próximos eventos", refeições que abrem, edição completa de hábito,
 * histórico vindo do servidor e Esc / × nos diálogos.
 */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AgendaTab } from '../components/agenda/AgendaTab';
import { DiaRefeicoes, RegistroDialog } from '../components/alimentacao/DiaRefeicoes';
import { HabitosTab, juntarHistoricoDoServidor } from '../components/habitos/HabitosTab';
import { MausHabitosTab } from '../components/maus/MausHabitosTab';
import { ProfileModal } from '../components/ProfileModal';
import { CategoryConfigModal } from '../components/CategoryConfigModal';

const esc = () => fireEvent.keyDown(window, { key: 'Escape' });
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});
afterEach(() => vi.useRealTimers());

describe('Agenda', () => {
  it('no celular o círculo de concluir volta e a linha tem 4 colunas', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../styles/base-v6.css'), 'utf8');
    const bloco = css.slice(css.indexOf('Celular (auditoria de 21/12/2026)'));
    expect(bloco).toMatch(/\.ag \.ag-row \{\s*grid-template-columns: 44px 28px minmax\(0, 1fr\) auto;/);
    expect(bloco).toMatch(/\.ag \.ag-row \.rx-check \{\s*display: grid;/);
  });

  it('compromisso concluído sai de "Próximos eventos"', () => {
    const hoje = iso(new Date());
    const ev = (id, title, extra = {}) => ({ id, title, date: hoje, endDate: hoje, allDay: false, startTime: '23:50', endTime: '23:55', category: '', completed: false, ...extra });
    render(<AgendaTab events={[ev('a', 'Consulta feita', { completed: true }), ev('b', 'Ligar para a escola')]} showToast={vi.fn()} />);
    const card = screen.getByRole('heading', { name: 'Próximos eventos' }).parentElement;
    expect(within(card).queryByText('Consulta feita')).toBeNull();
    expect(within(card).getByText('Ligar para a escola')).toBeTruthy();
  });
});

describe('Alimentação', () => {
  const opc = (k) => [{ key: `${k}1`, name: 'Opção 1', items: [] }, { key: `${k}2`, name: 'Opção 2', items: [] }];
  const meals = [
    { key: 'alm', name: 'Almoço', time: '12:00', options: opc('a') },
    { key: 'jan', name: 'Jantar', time: '19:00', options: opc('j') }
  ];

  it('a refeição que ainda vai chegar aparece como "Próxima", e as outras abrem num toque', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
    render(<DiaRefeicoes meals={meals} registros={{}} isToday podeRegistrar onRegistrar={vi.fn()} />);
    expect(screen.getByText('Próxima')).toBeTruthy();
    expect(screen.queryByText('Agora')).toBeNull();
    const [, jantar] = screen.getAllByTestId('al-refeicao');
    expect(within(jantar).queryByText('Opção 1')).toBeNull();
    const ver = within(jantar).getByRole('button', { name: 'Ver opções' });
    expect(ver.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(ver);
    expect(within(jantar).getByText('Opção 1')).toBeTruthy();
    expect(within(jantar).getByRole('button', { name: 'Ocultar opções' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('depois do horário, a refeição pendente aparece como "Agora"', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 21, 21, 0));
    render(<DiaRefeicoes meals={meals} registros={{}} isToday podeRegistrar onRegistrar={vi.fn()} />);
    expect(screen.getByText('Agora')).toBeTruthy();
  });

  it('o registro da refeição fecha com Esc e com o ×', () => {
    const onClose = vi.fn();
    render(<RegistroDialog meal={meals[0]} log={null} onClose={onClose} onSave={vi.fn()} />);
    esc();
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('Hábitos', () => {
  const habitos = [{ id: 'h1', title: 'Ler 10 páginas', category: 'Estudo', completed: false, current: 0, target: 1, repeatDays: [0, 1, 2, 3, 4, 5, 6], periodType: 'day', periodConfig: { dayFrequency: 'daily' } }];

  it('editar muda marcação, meta, unidade, dias e prioridade, sem apagar o hábito', () => {
    const setHabits = vi.fn();
    render(<HabitosTab habits={habitos} setHabits={setHabits} user={{ id: 'u1' }} showToast={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Ler 10 páginas' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Editar hábito/ }));
    const dlg = screen.getByRole('dialog', { name: /Editar hábito/ });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Contador' }));
    fireEvent.change(within(dlg).getByLabelText('Meta'), { target: { value: '3' } });
    fireEvent.change(within(dlg).getByLabelText('Unidade'), { target: { value: 'capítulos' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Dom' }));
    fireEvent.click(within(dlg).getByRole('button', { name: 'Alta' }));
    fireEvent.submit(dlg);
    const atualizar = setHabits.mock.calls.at(-1)[0];
    const [h] = atualizar(habitos);
    expect(h).toMatchObject({ id: 'h1', trackingType: 'counter', completionStyle: 'increment', target: 3, unit: 'capítulos', priority: 'Alta', repeatDays: [1, 2, 3, 4, 5, 6] });
    expect(h.periodConfig).toMatchObject({ dayFrequency: 'weekdays', selectedDays: [1, 2, 3, 4, 5, 6] });
    const post = fetch.mock.calls.find(([u, o]) => u === '/api/user/u1/habit' && o?.method === 'POST');
    expect(JSON.parse(post[1].body)).toMatchObject({ target: 3, unit: 'capítulos', trackingType: 'counter' });
  });

  it('a edição fecha com Esc e as cores têm nome', () => {
    render(<HabitosTab habits={habitos} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Ler 10 páginas' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Editar hábito/ }));
    expect(screen.getByRole('button', { name: 'Cor verde' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cor vermelho' })).toBeTruthy();
    esc();
    expect(screen.queryByRole('dialog', { name: /Editar hábito/ })).toBeNull();
  });

  it('o histórico junta os dias do servidor sem apagar os locais', () => {
    const local = { h1: ['2026-12-01'] };
    const dias = [
      { date: '2026-12-02', habits: [{ id: 'h1', f: true }, { id: 'h2', f: false }] },
      { date: '2026-12-01', habits: [{ id: 'h1', f: true }] }
    ];
    expect(juntarHistoricoDoServidor(local, dias)).toEqual({ h1: ['2026-12-01', '2026-12-02'] });
    expect(juntarHistoricoDoServidor(local, [])).toBe(local);
  });

  it('ao abrir, busca /api/dias e grava o histórico do servidor', async () => {
    global.fetch = vi.fn((url) => Promise.resolve({
      ok: true, status: 200,
      json: () => Promise.resolve(String(url).startsWith('/api/dias') ? { days: [{ date: '2026-12-10', habits: [{ id: 'h1', f: true }] }] } : {})
    }));
    render(<HabitosTab habits={habitos} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    await waitFor(() => expect(JSON.parse(localStorage.getItem('ethos_habit_history_v1') || '{}').h1).toContain('2026-12-10'));
    expect(fetch.mock.calls.some(([u]) => String(u).startsWith('/api/dias?de='))).toBe(true);
  });
});

describe('Esc e × nos diálogos', () => {
  it('Maus hábitos: "Registrar recaída" tem × e fecha com Esc', () => {
    localStorage.setItem('ethos_bad_habits_u1', JSON.stringify([{ id: 'bh1', title: 'Refrigerante', category: 'Saúde', started_at: new Date(Date.now() - 3 * 86400000).toISOString(), best_streak_days: 0, relapse_count: 0, relapses: [] }]));
    render(<MausHabitosTab user={{ id: 'u1' }} showToast={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recaída' }));
    const dlg = screen.getByRole('dialog', { name: /Registrar recaída/ });
    expect(within(dlg).getByRole('button', { name: 'Fechar' })).toBeTruthy();
    esc();
    expect(screen.queryByRole('dialog', { name: /Registrar recaída/ })).toBeNull();
  });

  it('Configurações fecham com Esc', () => {
    const onClose = vi.fn();
    render(<ProfileModal isOpen onClose={onClose} user={{ id: 'u1', name: 'Ana', username: 'ana', email: 'ana@exemplo.dev' }} onUpdateUser={vi.fn()} onLogout={vi.fn()} health={{ glassMl: 250, waterTarget: 8 }} setHealth={vi.fn()} showToast={vi.fn()} />);
    esc();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Categoria: fecha com Esc, o × tem nome e as cores também', () => {
    const onClose = vi.fn();
    render(<CategoryConfigModal isOpen onClose={onClose} category={{ name: 'Saúde', color: '#818cf8' }} onSave={vi.fn()} />);
    expect(screen.getAllByRole('button', { name: 'Fechar' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Cor / }).length).toBeGreaterThanOrEqual(20);
    esc();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Esc dentro de uma lista aberta não fecha o diálogo', () => {
    const onClose = vi.fn();
    render(<RegistroDialog meal={{ key: 'x', name: 'Lanche', options: [] }} log={null} onClose={onClose} onSave={vi.fn()} />);
    const lista = document.createElement('ul');
    lista.setAttribute('role', 'listbox');
    document.body.appendChild(lista);
    fireEvent.keyDown(lista, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    lista.remove();
  });
});
