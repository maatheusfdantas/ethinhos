/** Função especial Rotina nas telas: criar, fazer, já fiz, fechar sozinha, ajustar, editar e troca de conta. */
import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HabitosTab } from '../components/habitos/HabitosTab';
import { CriarModal } from '../components/criar/CriarModal';
import { definirSessao, rotinasAgora, usarContaNaRotina } from '../components/habitos/rotina/guardado';
import { dia, iniciar, rotinaDe } from '../domain/rotina';

const T = new Date(2026, 11, 28, 9).getTime();
const passos = [{ id: 'p1', nome: 'Levantar', previsto: 2 }, { id: 'p2', nome: 'Lavar o rosto', previsto: 3 }, { id: 'p3', nome: 'Tomar café', previsto: 10, opcional: true }];
const manha = (x = {}) => ({ id: 'hab_1', title: 'Manhã', completed: false, target: 1, current: 0, unit: 'vez', trackingType: 'done', periodType: 'day', periodConfig: { dayFrequency: 'daily', rotina: { passos, cron: true, ate: '' }, ...x } });
let chamadas;
let habitos;
let responder;
const aviso = vi.fn();
function Tela({ inicial }) {
  const [h, setH] = useState(inicial);
  habitos = h;
  return <HabitosTab habits={h} setHabits={setH} user={{ id: 'u1' }} showToast={aviso} />;
}
const abrir = (h = [manha()]) => render(<Tela inicial={h} />);
const passar = (min) => act(() => { vi.setSystemTime(Date.now() + min * 60e3); vi.advanceTimersByTime(600); });
const cheia = () => within(document.querySelector('.rt-cheia'));
const feito = () => fireEvent.click(cheia().getByRole('button', { name: /^Feito/ }));
const enviados = (metodo) => chamadas.filter((c) => c.url.includes('/api/rotinas/') && c.method === metodo);

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(T);
  localStorage.clear();
  chamadas = [];
  aviso.mockReset();
  responder = () => ({ status: 200, body: {} });
  vi.stubGlobal('fetch', vi.fn(async (url, o = {}) => {
    const c = { url: String(url), method: o.method || 'GET', body: o.body ? JSON.parse(o.body) : null, conta: new Headers(o.headers).get('X-Ethos-Conta') };
    chamadas.push(c);
    const { status, body } = responder(c);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }));
  usarContaNaRotina('u1');
});
afterEach(() => { cleanup(); definirSessao(null); usarContaNaRotina(null); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('criar', () => {
  it('a função começa desligada; ligada, pede 2 passos e cria um hábito só', () => {
    const onAdd = vi.fn();
    render(<CriarModal isOpen onClose={vi.fn()} onAddHabit={onAdd} initialMode="habit" />);
    expect(screen.queryByLabelText('Adicionar passo')).toBeNull();
    fireEvent.change(screen.getByLabelText('Nome do hábito'), { target: { value: 'Manhã' } });
    fireEvent.click(screen.getByRole('switch', { name: /Rotina/, hidden: true }));
    const criar = screen.getByRole('button', { name: 'Criar hábito' });
    expect(criar).toBeDisabled();
    const campo = screen.getByLabelText('Adicionar passo');
    fireEvent.change(campo, { target: { value: 'levantar, lavar o rosto e tomar café' } });
    fireEvent.keyDown(campo, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Tomar café pode faltar' }));
    fireEvent.keyDown(screen.getByRole('button', { name: /Mover Lavar o rosto/ }), { key: 'ArrowUp' });
    fireEvent.click(criar);
    const h = onAdd.mock.calls[0][0];
    expect(h).toMatchObject({ trackingType: 'done', target: 1, iconName: 'ListChecks' });
    expect(h.periodConfig.rotina.passos.map((p) => [p.nome, p.opcional])).toEqual([['Lavar o rosto', false], ['Levantar', false], ['Tomar café', true]]);
  });
  it('hábito comum continua sem nada da rotina', () => {
    const onAdd = vi.fn();
    render(<CriarModal isOpen onClose={vi.fn()} onAddHabit={onAdd} initialMode="habit" />);
    fireEvent.change(screen.getByLabelText('Nome do hábito'), { target: { value: 'Ler' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar hábito' }));
    expect(onAdd.mock.calls[0][0].periodConfig).not.toHaveProperty('rotina');
  });
});

describe('fazer', () => {
  it('um passo por vez até o fim: conclui o hábito, guarda e envia uma vez', async () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Manhã' }));
    expect(cheia().getByRole('heading', { name: 'Levantar' })).toBeInTheDocument();
    passar(2); feito();
    passar(3); feito();
    fireEvent.click(cheia().getByRole('button', { name: 'Pular' }));
    expect(cheia().getByRole('heading', { name: '5 min' })).toBeInTheDocument();
    expect(habitos[0].completed).toBe(true);
    expect(rotinasAgora().sessao).toBeNull();
    await waitFor(() => expect(rotinasAgora().pendente).toBe(false));
    expect(enviados('PUT')).toHaveLength(1);
    expect(enviados('PUT')[0]).toMatchObject({ url: expect.stringContaining('/api/rotinas/hab_1/2026-12-28'), conta: 'u1' });
  });
  it('sair não perde nada: volta no mesmo passo', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Manhã' }));
    passar(2); feito();
    fireEvent.click(cheia().getByRole('button', { name: /Sair/ }));
    cleanup();
    abrir();
    expect(screen.getByText('Em andamento, passo 2 de 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar Manhã' }));
    expect(cheia().getByRole('heading', { name: 'Lavar o rosto' })).toBeInTheDocument();
  });
  it('pergunta quando passa muito do normal e aceita "terminei tudo"', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Manhã' }));
    passar(5);
    expect(cheia().queryByText(/Ainda está em/)).toBeNull();
    passar(15);
    expect(cheia().getByText('Ainda está em Levantar?')).toBeInTheDocument();
    fireEvent.click(cheia().getByRole('button', { name: 'Terminei tudo' }));
    expect(cheia().getByRole('heading', { name: /cerca de\s*15 min/ })).toBeInTheDocument();
  });
  it('descartar não marca o hábito', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Manhã' }));
    fireEvent.click(cheia().getByRole('button', { name: /ver todos/ }));
    fireEvent.click(cheia().getByRole('button', { name: 'Descartar esta vez' }));
    expect(habitos[0].completed).toBe(false);
    expect(rotinasAgora().sessao).toBeNull();
  });
});

describe('esqueci', () => {
  it('a bolinha de uma rotina pendente pergunta quanto levou', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Manhã' }));
    expect(habitos[0].completed).toBe(false);
    fireEvent.click(screen.getByRole('radio', { name: /Outro tempo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como feita' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva os minutos');
    fireEvent.change(screen.getByLabelText('Minutos'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como feita' }));
    expect(habitos[0].completed).toBe(true);
    expect(rotinasAgora().registros[0].passos.reduce((a, p) => a + p.seg, 0)).toBe(1800);
  });
  it('de ontem: fecha com o tempo de sempre, marca ontem (não hoje) e deixa ajustar', async () => {
    const ontem = T - 11 * 3600e3;
    responder = (c) => (c.url.includes('/api/dias?') ? { status: 200, body: { days: c.url.includes('de=2026-12-27') ? [{ date: '2026-12-27', habitsTotal: 1, habitsDone: 0, habits: [{ id: 'hab_1', t: 'Manhã', c: '', f: false }], waterGlasses: 4, focusMin: 25, tipo: 'normal' }] : [] } } : { status: 200, body: {} });
    definirSessao(iniciar(rotinaDe(manha()), ontem, false));
    abrir();
    expect(screen.getByText(/ficou aberta de um dia para o outro/)).toBeInTheDocument();
    expect(habitos[0].completed).toBe(false);
    expect(rotinasAgora().registros[0].dia).toBe(dia(ontem));
    await waitFor(() => expect(rotinasAgora().pendente).toBe(false));
    const put = chamadas.find((c) => c.method === 'PUT' && c.url.includes('/api/dias/2026-12-27'));
    expect(put.body).toMatchObject({ waterGlasses: 4, focusMin: 25, habits: [{ id: 'hab_1', f: true }] });
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar tempos' }));
    fireEvent.change(cheia().getByLabelText('Minutos em Levantar'), { target: { value: '7' } });
    fireEvent.click(cheia().getByRole('button', { name: 'Salvar tempos' }));
    const p = rotinasAgora().registros[0].passos[0];
    expect(p.seg).toBe(420);
    expect(p.aprox).toBeUndefined();
    expect(screen.queryByText(/ficou aberta/)).toBeNull();
  });
});

describe('registros e edição', () => {
  it('reabrir tira o registro do dia e o desfazer devolve', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Manhã' }));
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como feita' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir Manhã' }));
    expect(habitos[0].completed).toBe(false);
    expect(rotinasAgora().registros).toHaveLength(0);
    act(() => aviso.mock.calls.at(-1)[1]());
    expect(habitos[0].completed).toBe(true);
    expect(rotinasAgora().registros).toHaveLength(1);
  });
  it('desligar a função na edição devolve um hábito comum e guarda o resto', () => {
    abrir([manha({ essencial: true })]);
    fireEvent.click(screen.getByRole('button', { name: 'Editar Manhã' }));
    fireEvent.click(screen.getByRole('switch', { name: /Rotina/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(rotinaDe(habitos[0])).toBeNull();
    expect(habitos[0].periodConfig.essencial).toBe(true);
    expect(screen.queryByRole('button', { name: 'Iniciar Manhã' })).toBeNull();
  });
});

describe('guardado no aparelho', () => {
  it('servidor sem a tabela: o registro fica e vai depois, sem duplicar', async () => {
    responder = () => ({ status: 503, body: {} });
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Manhã' }));
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como feita' }));
    await waitFor(() => expect(enviados('PUT').length).toBeGreaterThan(0));
    expect(rotinasAgora().pendente).toBe(true);
    cleanup();
    abrir(); // recarregou antes de a internet voltar
    expect(habitos[0].completed).toBe(true);
    responder = () => ({ status: 200, body: {} });
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await waitFor(() => expect(rotinasAgora().pendente).toBe(false));
    expect(rotinasAgora().registros).toHaveLength(1);
    expect(chamadas.filter((c) => c.url.includes('/habit/hab_1') && c.method === 'PUT').at(-1).body).toEqual({ current: 1, completed: true });
  });
  it('outra conta não vê nem envia o que é da primeira', async () => {
    responder = () => ({ status: 503, body: {} });
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Manhã' }));
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como feita' }));
    cleanup();
    responder = () => ({ status: 200, body: {} });
    chamadas = [];
    act(() => usarContaNaRotina('u2'));
    expect(rotinasAgora().registros).toHaveLength(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    expect(enviados('PUT').filter((c) => c.conta === 'u2')).toHaveLength(0);
    act(() => usarContaNaRotina('u1'));
    expect(rotinasAgora().registros).toHaveLength(1);
  });
});
