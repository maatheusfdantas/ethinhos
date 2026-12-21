/**
 * Pendências pequenas (20/12/2026): textos do caderno no Foco (pausa calma, encerrar com
 * "Continuar focando" em destaque, fim do bloco com água), ⌘K na barra lateral e segurando o "+".
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { FocusTab } from '../components/FocusTab';
import { DesktopSidebar, MobileBottomNav } from '../components/Nav';

const MIN = 60000;
const T0 = new Date(2026, 11, 20, 10, 0, 0).getTime();

describe('Foco: pausa, encerrar e fim do bloco', () => {
  const user = { id: 'u1', name: 'Lia' };
  const tags = [{ id: 'tag_facul', name: 'Faculdade', color: '#A78BFA', subclasses: [] }];
  const tick = (ms = 300) => act(() => { vi.advanceTimersByTime(ms); });
  const pular = (min) => { vi.setSystemTime(Date.now() + min * MIN); tick(); };
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(T0);
    localStorage.setItem('ethos_foco_v1_u1', JSON.stringify({ reduce: true }));
  });
  afterEach(() => { vi.useRealTimers(); });

  it('a pausa conta para cima, sem contagem regressiva, e oferece "Retomar foco"', () => {
    render(<FocusTab user={user} tags={tags} />);
    fireEvent.click(screen.getByRole('button', { name: 'Começar sessão' }));
    pular(5);
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    pular(1);
    expect(screen.getByText(/Pausa livre · 01:0\d/)).toBeTruthy();
    expect(screen.queryByText(/Pausa sem aviso no certificado/)).toBeNull();
    expect(screen.getByText(/Até 2 min de pausa não aparecem no certificado/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retomar foco' }));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });

  it('ao encerrar, "Continuar focando" vem primeiro e as outras opções continuam', () => {
    render(<FocusTab user={user} tags={tags} />);
    fireEvent.click(screen.getByRole('button', { name: 'Começar sessão' }));
    pular(18);
    fireEvent.click(screen.getByRole('button', { name: 'Parar sessão' }));
    const d = screen.getByRole('dialog', { name: 'Encerrar este foco antes do fim?' });
    expect(d.textContent).toMatch(/Você já focou 18 min em .+\. Esse tempo continua salvo no seu dia\./);
    const botoes = within(d).getAllByRole('button').map((b) => b.textContent);
    expect(botoes.slice(0, 3)).toEqual(['Continuar focando', 'Salvar 18 min e encerrar', 'Parar sem guardar']);
    fireEvent.click(within(d).getByRole('button', { name: 'Continuar focando' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });

  it('o fim do bloco mostra o resumo, "Onde parei?" e registra água uma vez', () => {
    const onAgua = vi.fn();
    render(<FocusTab user={user} tags={tags} onAgua={onAgua} mlCopo={300} />);
    fireEvent.click(screen.getByRole('button', { name: 'Começar sessão' }));
    pular(26);
    expect(screen.getByText(/^Bloco concluído · 25 min em /)).toBeTruthy();
    expect(screen.getByText(/Somado ao seu dia e ao histórico do Foco/)).toBeTruthy();
    expect(screen.getByLabelText(/Onde parei\?/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bebi água (+300 ml)' }));
    expect(onAgua).toHaveBeenCalledTimes(1);
    const feito = screen.getByRole('button', { name: 'Água registrada' });
    expect(feito.disabled).toBe(true);
  });
});

describe('⌘K: barra lateral e "+" do celular', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('a barra lateral tem "Buscar ou registrar" e abre a caixa', () => {
    const onOpenComando = vi.fn();
    render(<DesktopSidebar activeTab="dashboard" setActiveTab={vi.fn()} user={{ id: 'u1', name: 'P' }} onOpenComando={onOpenComando} />);
    fireEvent.click(screen.getByRole('button', { name: /^Buscar ou registrar/ }));
    expect(onOpenComando).toHaveBeenCalledTimes(1);
  });

  it('sem a função, a barra lateral não mostra o atalho (ex.: modo profissional)', () => {
    render(<DesktopSidebar activeTab="dashboard" setActiveTab={vi.fn()} user={{ id: 'u1', name: 'P' }} />);
    expect(screen.queryByRole('button', { name: /^Buscar ou registrar/ })).toBeNull();
  });

  it('tocar no "+" abre o criar; segurar abre a caixa e não abre o criar', () => {
    vi.useFakeTimers();
    const onOpenAdd = vi.fn();
    const onSegurarMais = vi.fn();
    render(<MobileBottomNav activeTab="dashboard" setActiveTab={vi.fn()} user={{ id: 'u1', name: 'P' }} onOpenAdd={onOpenAdd} onSegurarMais={onSegurarMais} />);
    const mais = screen.getByTestId('dock-mais');
    fireEvent.pointerDown(mais); fireEvent.pointerUp(mais); fireEvent.click(mais);
    expect(onOpenAdd).toHaveBeenCalledTimes(1);
    expect(onSegurarMais).not.toHaveBeenCalled();
    fireEvent.pointerDown(mais);
    act(() => { vi.advanceTimersByTime(600); });
    fireEvent.pointerUp(mais); fireEvent.click(mais);
    expect(onSegurarMais).toHaveBeenCalledTimes(1);
    expect(onOpenAdd).toHaveBeenCalledTimes(1);
  });
});

describe('pontas antes de publicar (20/12/2026)', () => {
  it('treinosFeitos: marca ficha e dia local das sessões encerradas; ignora em andamento e sem ficha', async () => {
    const { treinosFeitos, isoDia } = await import('../components/agenda/AgendaTab');
    const fim = new Date(2026, 11, 20, 8, 15);
    const s = treinosFeitos([
      { workoutRef: 'w1', status: 'concluida', startedAt: new Date(2026, 11, 20, 7).toISOString(), endedAt: fim.toISOString() },
      { workoutRef: 'w2', status: 'em_andamento', startedAt: fim.toISOString() },
      { workoutRef: null, status: 'incompleta', endedAt: fim.toISOString() },
      { workoutRef: 'w3', status: 'incompleta', endedAt: 'quebrado' }
    ]);
    expect([...s]).toEqual([`w1|${isoDia(fim)}`]);
    expect(treinosFeitos(undefined).size).toBe(0);
  });

  it('a Agenda mostra "Treino feito" na ficha agendada que já foi concluída hoje', async () => {
    const { AgendaTab } = await import('../components/agenda/AgendaTab');
    const hoje = new Date();
    global.fetch = vi.fn((url) => Promise.resolve({
      ok: true, status: 200,
      json: () => Promise.resolve(String(url).includes('/api/treino/historico')
        ? { sessions: [{ workoutRef: 'w1', status: 'concluida', startedAt: hoje.toISOString(), endedAt: hoje.toISOString() }] }
        : {})
    }));
    const workouts = [
      { id: 'w1', name: 'Treino A', scheduledDays: [hoje.getDay()], scheduledTime: '07:00', exercises: [] },
      { id: 'w2', name: 'Treino B', scheduledDays: [hoje.getDay()], scheduledTime: '23:59', exercises: [] }
    ];
    render(<AgendaTab user={{ id: 'u1' }} events={[]} workouts={workouts} showToast={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Dia' }));
    await screen.findByText('Treino feito');
    const fichas = screen.getAllByTestId('ag-ficha');
    expect(fichas[0].className).toContain('done');
    expect(fichas[1].className).not.toContain('done');
  });
});
