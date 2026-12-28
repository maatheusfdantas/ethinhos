/** Pedido do usuário em 28/12/2026: hábito "só na sexta" aparece só na sexta, e opcionais só quando escolhidos. */
import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { HabitosTab, periodoTexto } from '../components/habitos/HabitosTab';
import { habitosDeHoje, tipoDoDia } from '../domain/pausas';
import { proximoDia, quandoVolta, textoDosDias, valeNoDia } from '../domain/diasDoHabito';

const SEG = '2026-12-28';
const SEX = '2027-01-01';
const semana = (dias, extra = {}) => ({ id: 'cama', title: 'Trocar a cama', target: 1, current: 0, completed: false, category: 'Geral', repeatDays: dias, periodType: 'day', periodConfig: { dayFrequency: 'weekdays', selectedDays: dias }, ...extra });
const mes = (dias) => ({ id: 'm', periodConfig: { dayFrequency: 'month_days', selectedMonthDays: dias } });
const cada = (n, extra) => ({ id: 'c', periodType: 'custom', created_at: '2026-12-28T15:00:00Z', periodConfig: { customIntervalType: 'every_x_days', customIntervalDays: n }, ...extra });

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear(); });

describe('em que dias o hábito vale', () => {
  it('dias da semana', () => {
    expect(valeNoDia(semana([5]), SEG)).toBe(false);
    expect(valeNoDia(semana([5]), SEX)).toBe(true);
    expect(valeNoDia(semana([0]), '2027-01-03')).toBe(true);
    expect(valeNoDia({ periodType: 'week', periodConfig: { selectedDays: [5] } }, SEG)).toBe(false);
  });

  it('"todo dia" e "x por semana" valem sempre, mesmo com dias guardados junto', () => {
    for (const f of ['daily', undefined, 'times_per_week', 'times_per_month']) expect(valeNoDia({ repeatDays: [5], periodConfig: { dayFrequency: f, selectedDays: [5] } }, SEG)).toBe(true);
    expect(valeNoDia({}, SEG)).toBe(true);
    expect(valeNoDia(semana([]), SEG)).toBe(true);
  });

  it('dias do mês, com o 31 no último dia dos meses curtos', () => {
    expect(valeNoDia(mes([1, 10]), SEX)).toBe(true);
    expect(valeNoDia(mes([1, 10]), SEG)).toBe(false);
    expect(valeNoDia(mes([31]), '2027-02-28')).toBe(true);
    expect(valeNoDia(mes([31]), '2027-01-30')).toBe(false);
  });

  it('dias pares, ímpares e a cada X dias a partir da criação', () => {
    const pares = { periodType: 'custom', periodConfig: { customIntervalType: 'even_days' } };
    expect([valeNoDia(pares, SEG), valeNoDia(pares, SEX)]).toEqual([true, false]);
    expect(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'].map((d) => valeNoDia(cada(3), d))).toEqual([true, false, false, true]);
    expect(valeNoDia(cada(3, { created_at: undefined }), '2026-12-29')).toBe(true);
  });

  it('próximo dia e textos', () => {
    expect(proximoDia(semana([5]), SEG)).toBe(SEX);
    expect(quandoVolta(semana([5]), SEG)).toBe('na sexta-feira');
    expect(quandoVolta(semana([2]), SEG)).toBe('amanhã');
    expect(quandoVolta(semana([1]), SEG)).toBe('em 04/01');
    expect([[5], [6], [1, 2, 3, 4, 5], [0, 6], [5, 1, 3], [0, 1, 2, 3, 4, 5, 6]].map(textoDosDias)).toEqual(['Toda sexta-feira', 'Todo sábado', 'Segunda a sexta', 'Sábado e domingo', 'Seg, qua, sex', 'Todo dia']);
    expect(periodoTexto(semana([5]))).toBe('Toda sexta-feira');
  });

  it('fora do dia não entra no registro; se a pessoa marcou mesmo assim, continua', () => {
    const lista = [semana([5])];
    expect(habitosDeHoje(lista, SEG)).toEqual([]);
    expect(tipoDoDia(lista, [], false)).toBe('folga');
    expect(habitosDeHoje([semana([5], { completed: true })], SEG)).toHaveLength(1);
    expect(habitosDeHoje(lista, SEX)).toBe(lista);
  });
});

describe('tela de Hábitos', () => {
  let toast;
  function Tela({ inicial }) {
    const [habits, setHabits] = useState(inicial);
    return <HabitosTab habits={habits} setHabits={setHabits} user={{ id: 'u1' }} showToast={toast} />;
  }
  const em = (ano, m, d) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(ano, m, d, 10)); };
  beforeEach(() => { toast = vi.fn(); vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 }))); });
  const ler = { id: 'ler', title: 'Ler', target: 1, current: 0, completed: false, category: 'Geral', periodConfig: { dayFrequency: 'daily' } };
  const abreFora = () => fireEvent.click(screen.getByRole('button', { name: 'Fora de hoje (1)' }));

  it('na segunda sai da conta de hoje, mas dá para editar, ver o histórico e excluir', () => {
    em(2026, 11, 28);
    localStorage.setItem('ethos_habit_history_v1', JSON.stringify({ cama: ['2026-12-18', '2026-12-25'] }));
    render(<Tela inicial={[ler, semana([5])]} />);
    expect(screen.getByText('0 de 1')).toBeInTheDocument();
    expect(screen.queryByText('Trocar a cama')).toBeNull();
    abreFora();
    expect(screen.getByText('Toda sexta-feira. Volta na sexta-feira.')).toBeInTheDocument();
    const menu = (item) => { fireEvent.click(screen.getByRole('button', { name: 'Opções de Trocar a cama' })); fireEvent.click(screen.getByRole('menuitem', { name: item })); };
    menu('Ver histórico');
    const detalhe = document.querySelector('.hb-detail-card');
    expect(within(detalhe).getByText('Trocar a cama')).toBeInTheDocument();
    // sextas 18 e 25 feitas: sequência 2 e 100% dos dias que valiam na semana
    expect(within(detalhe).getByText('100%')).toBeInTheDocument();
    expect(within(detalhe).getByText('Sequência').previousSibling).toHaveTextContent('2');
    menu('Editar hábito');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    menu('Excluir hábito');
    fireEvent.click(screen.getByRole('button', { name: 'Sim, apagar' }));
    expect(screen.queryByRole('button', { name: 'Fora de hoje (1)' })).toBeNull();
  });

  it('na sexta aparece na lista de hoje', () => {
    em(2027, 0, 1);
    render(<Tela inicial={[ler, semana([5])]} />);
    expect(screen.getByText('0 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opções de Trocar a cama' })).toBeInTheDocument();
  });

  it('sem prioridade nem categoria escolhidas, a linha não inventa', () => {
    em(2026, 11, 28);
    render(<Tela inicial={[ler]} />);
    expect(document.querySelector('.hb-master-tx .prio')).toBeNull();
    expect(document.querySelector('.hb-master-tx').textContent).toBe('LerTodo dia');
  });

  it('editar para só sexta avisa quando volta e a prioridade pode ficar vazia', () => {
    em(2026, 11, 28);
    render(<Tela inicial={[{ ...ler, priority: 'Média' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Ler' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar hábito' }));
    for (const d of ['Seg', 'Ter', 'Qua', 'Qui', 'Sáb', 'Dom', 'Média']) fireEvent.click(screen.getByRole('button', { name: d }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(toast).toHaveBeenCalledWith('Hábito "Ler" atualizado. Aparece na sexta-feira.');
    const post = fetch.mock.calls.find(([u, o]) => u === '/api/user/u1/habit' && o?.method === 'POST');
    expect(JSON.parse(post[1].body)).toMatchObject({ priority: '', repeatDays: [5] });
  });
});
