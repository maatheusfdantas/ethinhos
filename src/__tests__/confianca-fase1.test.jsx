/**
 * Fase 1 de confiança (20/12/2026), a partir das avaliações J06, J09 e J12.
 */
import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { porHabito, montarAnalise } from '../components/analise/analiseCalc';
import { MausHabitosTab } from '../components/maus/MausHabitosTab';
import { Toast } from '../components/Toast';
import { TabErrorBoundary } from '../components/TabErrorBoundary';

describe('J09: Progresso não trava com registro sem título', () => {
  it('porHabito ordena sem erro e dá um nome neutro ao hábito sem título', () => {
    const dias = [{ habits: [{ id: 'a', t: 'Ler', f: true }, { id: 'b', f: false }, { id: 'c', t: undefined, f: true }] }];
    let lista;
    expect(() => { lista = porHabito(dias); }).not.toThrow();
    expect(lista.map((h) => h.nome)).toContain('Hábito sem nome');
  });
  it('montarAnalise funciona com hábitos sem título nos dias registrados', () => {
    const hoje = '2026-12-20';
    const porData = new Map([[hoje, { date: hoje, habits: [{ id: 'x', f: true }, { id: 'y', t: 'Água', f: false }] }]]);
    expect(() => montarAnalise({ porData, hoje, n: 7 })).not.toThrow();
  });
});

describe('J06: sugestões de Maus hábitos', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
  });
  it('não sugere Automutilação como mau hábito, mas mantém as outras sugestões', () => {
    render(<MausHabitosTab user={{ id: 'u1' }} />);
    fireEvent.click(screen.getAllByRole('button', { name: /Novo acompanhamento|Começar um acompanhamento/ })[0]);
    expect(screen.getByRole('button', { name: 'Apostas' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Automutila/ })).toBeNull();
  });
});

describe('Aviso (toast) some sozinho mesmo com a tela renderizando de novo', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  function Harness() {
    const [toast, setToast] = useState({ message: 'Salvo' });
    const [, setTick] = useState(0);
    // Simula o App renderizando de novo a cada segundo com um onDismiss novo.
    React.useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
    return <Toast toast={toast} onDismiss={() => setToast(null)} />;
  }
  it('fecha em 5 s', () => {
    render(<Harness />);
    expect(screen.getByText('Salvo')).toBeTruthy();
    // Avança de segundo em segundo, deixando a tela renderizar entre um passo e outro.
    for (let i = 0; i < 6; i++) act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByText('Salvo')).toBeNull();
  });
});

describe('Tela de erro do módulo segue o tema', () => {
  it('usa tokens do tema e o botão padrão, sem o cartão escuro fixo', () => {
    const Quebra = () => { throw new Error('x'); };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<TabErrorBoundary><Quebra /></TabErrorBoundary>);
    spy.mockRestore();
    expect(screen.getByText('Não foi possível carregar este módulo')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/#211F38|rgb\(33, 31, 56\)/i);
    expect(screen.getByRole('button', { name: /Tentar Novamente/ }).className).toMatch(/rx-btn/);
  });
});
