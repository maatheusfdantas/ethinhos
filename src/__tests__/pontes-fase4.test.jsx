/**
 * Fase 4 (decisões do usuário em 20/12/2026): pontes entre módulos sem banco novo.
 * Fim do treino marca o hábito escolhido; +250 ml no descanso; nota rápida no Foco;
 * criar hábito em uma tela; lixeira em "Opções ⋯" com confirmação.
 */
import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

const state = { open: null, sets: [] };
vi.mock('../utils/api', () => ({
  apiFetch: vi.fn(async (url, opts = {}) => {
    const method = opts.method || 'GET';
    const body = opts.body ? JSON.parse(opts.body) : null;
    const ok = (json) => ({ ok: true, status: 200, json: async () => json });
    const session = () => ({ ...state.open, sets: state.sets, elapsedMs: 1000 });
    if (url.startsWith('/api/treino/historico')) return ok({ sessions: [], exercises: [] });
    if (url === '/api/treino/sessao-aberta') return ok({ session: state.open ? session() : null });
    if (url.startsWith('/api/treino/ultimas')) return ok({ last: {} });
    if (url === '/api/treino/sessoes' && method === 'POST') {
      state.open = { id: body.id, name: body.name, workoutRef: body.workoutRef, content: body.content, plannedSets: 1, status: 'em_andamento', startedAt: new Date().toISOString(), pausedAt: null, pausedMs: 0 };
      return ok({ session: session() });
    }
    if (url.endsWith('/series') && method === 'PUT') {
      state.sets = [...state.sets.filter((s) => !(s.exerciseKey === body.exerciseKey && s.setNo === body.setNo)), body];
      return ok({ session: session() });
    }
    if (url.endsWith('/finalizar')) {
      const s = { ...session(), status: 'concluida' };
      state.open = null;
      return ok({ session: s });
    }
    return ok({});
  })
}));

const { TreinoTab } = await import('../components/treino/TreinoTab');
const { sugerirHabitoDoTreino } = await import('../components/treino/TreinoAtivo');
const { CapturaDoFoco, TITULO_CAPTURA } = await import('../components/FocusTab');
const { CriarModal } = await import('../components/criar/CriarModal');
const { HabitosTab } = await import('../components/habitos/HabitosTab');

const FICHA = { id: 'wo_1', name: 'Treino A', scheduledDays: [1], scheduledTime: '18:30', exercises: [{ id: 'ex_1', name: 'Agachamento', sets: 1, reps: 8, weightKg: 40, restSec: 60, showWeight: true, showRestTimer: true }] };
const HABITOS = [
  { id: 'h1', title: 'Ler 10 páginas', completed: false },
  { id: 'h2', title: 'Treinar', completed: false },
  { id: 'h3', title: 'Caminhar', completed: true }
];

beforeEach(() => {
  state.open = null;
  state.sets = [];
  window.localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});

describe('fim do treino marca o hábito', () => {
  it('sugere o primeiro hábito pendente com nome de treino', () => {
    expect(sugerirHabitoDoTreino(HABITOS)?.id).toBe('h2');
    expect(sugerirHabitoDoTreino([{ id: 'x', title: 'Caminhada leve', completed: false }])?.id).toBe('x');
    expect(sugerirHabitoDoTreino([{ id: 'y', title: 'Ler', completed: false }])).toBeNull();
    expect(sugerirHabitoDoTreino([{ id: 'z', title: 'Treinar', completed: true }])).toBeNull();
  });

  function Harness(props) {
    const [workouts, setWorkouts] = useState([FICHA]);
    return <TreinoTab workouts={workouts} setWorkouts={setWorkouts} user={{ id: 'u1' }} showToast={() => {}} habitos={HABITOS} {...props} />;
  }

  async function chegarAoFim(props) {
    render(<Harness {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /Iniciar treino/i }));
    await screen.findByText(/Em andamento/);
    fireEvent.click(screen.getByRole('button', { name: /Concluir série 1/i }));
    await waitFor(() => expect(screen.getByTestId('tr-sets-done').textContent).toBe('1'));
  }

  it('+250 ml no descanso registra um copo sem sair do treino', async () => {
    const onAgua = vi.fn();
    await chegarAoFim({ onAgua, mlCopo: 250 });
    const descanso = await screen.findByTestId('tr-rest-floating');
    fireEvent.click(within(descanso).getByRole('button', { name: 'Registrar 250 ml de água' }));
    expect(onAgua).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Em andamento/)).toBeTruthy();
  });

  it('a folha final já vem com o hábito "Treinar" e conclui o escolhido', async () => {
    const onConcluirHabito = vi.fn();
    await chegarAoFim({ onConcluirHabito });
    fireEvent.click(within(screen.getByTestId('tr-all-done')).getByRole('button', { name: /Finalizar treino/i }));
    const seletor = await screen.findByLabelText('Hábito a marcar como feito hoje');
    expect(seletor.value).toBe('h2');
    // Pendências (20/12/2026): sem "+50 pts" no botão
    expect(screen.queryByText(/\+50 pts/)).toBeNull();
    // hábito já feito não aparece como opção
    expect(within(seletor).queryByRole('option', { name: 'Caminhar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar agora' }));
    await screen.findByText(/Treino concluído/i);
    expect(onConcluirHabito).toHaveBeenCalledWith('h2');
  });

  it('"Nenhum hábito" finaliza sem marcar nada', async () => {
    const onConcluirHabito = vi.fn();
    await chegarAoFim({ onConcluirHabito });
    fireEvent.click(within(screen.getByTestId('tr-all-done')).getByRole('button', { name: /Finalizar treino/i }));
    fireEvent.change(await screen.findByLabelText('Hábito a marcar como feito hoje'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar agora' }));
    await screen.findByText(/Treino concluído/i);
    expect(onConcluirHabito).not.toHaveBeenCalled();
  });
});

describe('nota rápida no Foco', () => {
  const user = { id: 'u1', postIts: [{ id: 'old', title: 'Antiga', content: 'já existia' }] };

  it('a tecla N abre a linha; Enter guarda em Notas sem apagar as antigas', () => {
    const setUser = vi.fn();
    render(<CapturaDoFoco user={user} setUser={setUser} assunto="Estudar" />);
    fireEvent.keyDown(window, { key: 'n' });
    const campo = screen.getByLabelText('Pensamento para guardar em Notas');
    fireEvent.change(campo, { target: { value: 'Renovar receita' } });
    fireEvent.submit(campo.closest('form'));
    const salvo = JSON.parse(window.localStorage.getItem('ethos_postits_u1'));
    expect(salvo).toHaveLength(2);
    expect(salvo[0]).toMatchObject({ title: TITULO_CAPTURA });
    expect(salvo[0].content).toMatch(/^Renovar receita/);
    expect(salvo[1].id).toBe('old');
    expect(setUser).toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toMatch(/Guardado em Notas/);
    expect(screen.queryByLabelText('Pensamento para guardar em Notas')).toBeNull();
  });

  it('N digitado dentro de um campo não abre a captura', () => {
    render(<><input aria-label="outro campo" /><CapturaDoFoco user={user} setUser={vi.fn()} /></>);
    fireEvent.keyDown(screen.getByLabelText('outro campo'), { key: 'n' });
    expect(screen.queryByLabelText('Pensamento para guardar em Notas')).toBeNull();
  });
});

describe('criar hábito em uma tela', () => {
  it('sem etapas: com só o nome, "Criar hábito" já cria; o resto está em "Mais opções"', () => {
    const onAddHabit = vi.fn();
    render(<CriarModal isOpen initialMode="habit" onClose={vi.fn()} onAddHabit={onAddHabit} onAddEvent={vi.fn()} tags={[]} />);
    expect(screen.queryByRole('tab', { name: /Quando/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.getByText('Quando')).toBeTruthy();
    expect(within(screen.getByTestId('cr-mais-opcoes')).getByText('Como você vai marcar')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Nome do hábito'), { target: { value: 'Alongar' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar hábito' }));
    expect(onAddHabit).toHaveBeenCalledWith(expect.objectContaining({ title: 'Alongar', trackingType: 'done' }));
  });
});

describe('Opções ⋯ do hábito', () => {
  const base = [{ id: 'h1', title: 'Beber água', completed: false, target: 1, current: 0, trackingType: 'done' }];

  it('cancelar a exclusão não apaga nada', () => {
    const setHabits = vi.fn();
    render(<HabitosTab habits={base} setHabits={setHabits} user={{ id: 'u1' }} showToast={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Excluir Beber água' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Beber água' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir hábito' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(setHabits).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalledWith('/api/user/u1/habit/h1', { method: 'DELETE' });
  });

  it('"Editar hábito" abre a edição e Esc fecha o menu', () => {
    render(<HabitosTab habits={base} setHabits={vi.fn()} user={{ id: 'u1' }} showToast={vi.fn()} />);
    const botao = screen.getByRole('button', { name: 'Opções de Beber água' });
    fireEvent.click(botao);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(botao);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar hábito' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
