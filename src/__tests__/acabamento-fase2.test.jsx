/**
 * Fase 2 de acabamento (20/12/2026): saudação pela hora, "Desfazer" no toque e dock fora de cena sob modais.
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { saudacaoPorHora } from '../components/PainelTab';
import { rotuloDesfazer } from '../components/Toast';
import { EthosDock, temModalAberto } from '../components/rx/EthosDock';

describe('Saudação pela hora (não pelo céu escolhido)', () => {
  it('madrugada, dia, tarde e noite nas faixas certas', () => {
    expect([0, 1, 4].map(saudacaoPorHora)).toEqual(['Boa madrugada', 'Boa madrugada', 'Boa madrugada']);
    expect([5, 11].map(saudacaoPorHora)).toEqual(['Bom dia', 'Bom dia']);
    expect([12, 17].map(saudacaoPorHora)).toEqual(['Boa tarde', 'Boa tarde']);
    expect([18, 23].map(saudacaoPorHora)).toEqual(['Boa noite', 'Boa noite']);
  });
});

describe('Botão Desfazer do aviso', () => {
  const win = ({ toque = false, platform = 'Win32' } = {}) => ({ matchMedia: () => ({ matches: toque }), navigator: { platform } });
  it('no celular (toque) é só "Desfazer"', () => {
    expect(rotuloDesfazer(win({ toque: true, platform: 'iPhone' }))).toBe('Desfazer');
  });
  it('no computador mostra o atalho do sistema', () => {
    expect(rotuloDesfazer(win({ platform: 'MacIntel' }))).toBe('Desfazer (⌘Z)');
    expect(rotuloDesfazer(win({ platform: 'Win32' }))).toBe('Desfazer (Ctrl+Z)');
  });
});

describe('Dock sob modais', () => {
  afterEach(() => { document.body.innerHTML = ''; });
  it('temModalAberto reconhece aria-modal e o fundo .rx-overlay', () => {
    expect(temModalAberto(document)).toBe(false);
    const d = document.createElement('div'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d);
    expect(temModalAberto(document)).toBe(true);
    d.remove();
    const o = document.createElement('div'); o.className = 'rx-overlay'; document.body.appendChild(o);
    expect(temModalAberto(document)).toBe(true);
  });
  it('o dock sai de cena quando um modal abre e volta quando fecha', async () => {
    render(<EthosDock activeTab="dashboard" onAddHabit={vi.fn()} onAddEvent={vi.fn()} onAddWater={vi.fn()} onOpenSleep={vi.fn()} onOpenMood={vi.fn()} onSwitchTab={vi.fn()} />);
    const wrap = screen.getByTestId('ethos-dock').closest('.eth-dock-wrap');
    expect(wrap.getAttribute('aria-hidden')).toBeNull();
    const modal = document.createElement('div');
    modal.setAttribute('aria-modal', 'true');
    await act(async () => { document.body.appendChild(modal); await Promise.resolve(); });
    expect(wrap.getAttribute('aria-hidden')).toBe('true');
    expect(wrap.style.visibility).toBe('hidden');
    await act(async () => { modal.remove(); await Promise.resolve(); });
    expect(wrap.getAttribute('aria-hidden')).toBeNull();
  });
});

describe('Dia livre no Painel', () => {
  const props = (extra = {}) => ({
    habits: [], events: [], workouts: [], tags: [], user: { id: 'u', name: 'Teste' },
    health: { waterGlasses: 0, waterTarget: 8, sleep: { logged: false } },
    setHealth: vi.fn(), setHabits: vi.fn(), showToast: vi.fn(), onSwitchTab: vi.fn(), onOpenAdd: vi.fn(), ...extra
  });
  it('treino de hoje sem horário não deixa o dia "livre"', async () => {
    const { PainelTab } = await import('../components/PainelTab');
    render(<PainelTab {...props({ workouts: [{ id: 'w', name: 'Treino A', scheduledDays: [new Date().getDay()], exercises: [] }] })} />);
    expect(screen.queryByTestId('pn-agenda-livre')).toBeNull();
    expect(screen.getByTestId('widget-next-event')).toBeTruthy();
  });
});
