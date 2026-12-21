/**
 * Fase 1 de saneamento (auditoria forense de design, 21/12/2026).
 * Títulos visíveis, plural da turma, Resend indisponível, sem chamada ao /checkin inexistente
 * e Agenda do dia em ordem de horário.
 */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

vi.mock('../utils/api', () => ({
  apiFetch: vi.fn(async (url) => {
    const ok = (json) => ({ ok: true, status: 200, json: async () => json });
    if (url === '/api/espacos/meu') {
      return ok({
        pro: { model: 'personal', modelLabel: 'Personal', peopleLabel: 'Alunos', status: 'ativo', spaceName: 'Studio Pulso' },
        turmas: [{ id: 'g1', name: 'Força', description: '', status: 'ativa', members: 1, inviteUntil: null, inviteId: null }],
        pessoas: { total: 1, ultimos7dias: 0 }
      });
    }
    if (url === '/api/espacos/turmas/g1') return ok({ turma: { id: 'g1', name: 'Força' }, membros: [] });
    return ok({});
  })
}));

const { ProEspaco } = await import('../components/espacos/ProEspaco');
const { ProfileModal } = await import('../components/ProfileModal');
const { PainelTab } = await import('../components/PainelTab');
const { AgendaTab, ordenarDia } = await import('../components/agenda/AgendaTab');
const { AddModal } = await import('../components/AddModal');

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) })));
});
afterEach(() => vi.unstubAllGlobals());

describe('Títulos das telas', () => {
  it('nenhuma regra esconde o H1 dos cabeçalhos das telas no computador', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../styles/roxo.css'), 'utf8');
    expect(css).not.toMatch(/-head\)\s*h1\s*\{\s*display:\s*none/);
  });
});

describe('Turmas: texto da quantidade', () => {
  it('mostra "1 pessoa" e "1 participante", sem chaves cruas', async () => {
    render(<ProEspaco view="pro-turmas" pro={{ status: 'ativo' }} />);
    expect(await screen.findByText('1 pessoa')).toBeInTheDocument();
    expect(screen.getByText(/1 participante\./)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\{t\.members|1 participantes|1 pessoas/);
  });
});

describe('Notificações por e-mail (Resend adiado)', () => {
  it('a chave aparece desligada, bloqueada e avisa que está indisponível', () => {
    render(
      <ProfileModal
        isOpen
        onClose={vi.fn()}
        user={{ id: 'u1', name: 'Ana', username: 'ana', email: 'ana@exemplo.dev', emailNotifications: true }}
        onUpdateUser={vi.fn()}
        onLogout={vi.fn()}
        health={{ glassMl: 250, waterTarget: 8 }}
        setHealth={vi.fn()}
        showToast={vi.fn()}
      />
    );
    const chave = screen.getByRole('switch', { name: 'Notificações por e-mail' });
    expect(chave.getAttribute('aria-checked')).toBe('false');
    expect(chave.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(chave);
    expect(chave.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText(/Indisponível por enquanto/)).toBeInTheDocument();
    expect(screen.queryByText(/Disparos via Resend/)).toBeNull();
  });
});

describe('Lembretes do novo compromisso (Resend adiado)', () => {
  it('e-mail aparece como indisponível e o lembrete novo nasce no app', () => {
    render(<AddModal isOpen onClose={vi.fn()} onAddHabit={vi.fn()} onAddEvent={vi.fn()} initialMode="event" />);
    fireEvent.click(screen.getByRole('button', { name: /Opções Avançadas/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Lembretes' }));
    const email = screen.getByRole('option', { name: 'E-mail (indisponível por enquanto)' });
    expect(email.disabled).toBe(true);
    expect(screen.getByRole('option', { name: 'Ambos (e-mail indisponível)' }).disabled).toBe(true);
    expect(screen.queryByText(/via Resend/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Adicionar outro lembrete/ }));
    const canais = screen.getAllByRole('combobox').filter((el) => [...el.options].some((o) => o.value === 'email'));
    expect(canais).toHaveLength(2);
    expect(canais.every((el) => el.value === 'app')).toBe(true);
  });
});

describe('Hábito marcado no Painel', () => {
  it('salva pela rota que existe (PUT do hábito) e não chama /checkin', () => {
    const setHabits = vi.fn();
    render(
      <PainelTab
        habits={[{ id: 'h1', title: 'Ler 20 páginas', category: 'Estudos', completed: false, target: 1, current: 0 }]}
        events={[]}
        workouts={[]}
        health={{ waterGlasses: 0, waterTarget: 8, sleep: { logged: false } }}
        setHealth={vi.fn()}
        setHabits={setHabits}
        tags={[]}
        user={{ id: 'u1', name: 'Lia' }}
        showToast={vi.fn()}
        onSwitchTab={vi.fn()}
        onOpenAdd={vi.fn()}
      />
    );
    fireEvent.click(within(screen.getByTestId('widget-habits')).getByRole('button', { name: 'Concluir Ler 20 páginas' }));
    expect(fetch).toHaveBeenCalledWith('/api/user/u1/habit/h1', expect.objectContaining({ method: 'PUT' }));
    const urls = fetch.mock.calls.map((c) => String(c[0]));
    expect(urls.some((u) => u.includes('/checkin'))).toBe(false);
  });
});

describe('Agenda do dia em ordem de horário', () => {
  it('ordenarDia intercala compromissos e treinos pelo horário', () => {
    const fila = ordenarDia(
      [{ id: 'e1', title: 'Jantar', startTime: '20:00' }, { id: 'e2', title: 'Feriado', allDay: true }],
      [{ id: 'w1', name: 'Treino A', scheduledTime: '18:00' }, { id: 'w2', name: 'Treino livre' }]
    );
    expect(fila.map((x) => x.ev?.title || x.w?.name)).toEqual(['Feriado', 'Treino A', 'Jantar', 'Treino livre']);
  });

  it('na tela, o treino das 18:00 vem antes do compromisso das 20:00', () => {
    const d = new Date();
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    render(
      <AgendaTab
        user={{ id: 'u1' }}
        events={[{ id: 'e1', title: 'Jantar', date: iso, endDate: iso, allDay: false, startTime: '20:00', endTime: '21:00', category: '', completed: false }]}
        workouts={[{ id: 'w1', name: 'Treino A', scheduledDays: [d.getDay()], scheduledTime: '18:00', exercises: [] }]}
        showToast={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dia' }));
    const linhas = [...document.querySelectorAll('[data-testid="ag-evento"], [data-testid="ag-ficha"]')];
    expect(linhas.map((l) => l.getAttribute('data-testid'))).toEqual(['ag-ficha', 'ag-evento']);
  });
});
