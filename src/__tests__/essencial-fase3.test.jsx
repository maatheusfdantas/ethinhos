// Fase 3: protótipo do Modo Essencial (decisões do usuário em 20/12/2026). Abre só pela prévia
// ?prototipo=essencial; o Painel padrão não muda.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { PainelTab } from '../components/PainelTab';
import { litrosTexto, semanaEssencial } from '../components/painel/EssencialHoje';

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const base = () => ({
  habits: [
    { id: 'h1', title: 'Tomar remédio', completed: true, target: 1, current: 1 },
    { id: 'h2', title: 'Caminhar 20 min', completed: false, target: 1, current: 0 }
  ],
  events: [],
  workouts: [],
  health: { waterGlasses: 2, waterTarget: 10, glassMl: 250, sleep: { logged: false } },
  setHealth: vi.fn(),
  setHabits: vi.fn(),
  tags: [],
  user: { id: 'u1', name: 'Pessoa Teste' },
  showToast: vi.fn(),
  onSwitchTab: vi.fn(),
  onOpenAdd: vi.fn()
});

describe('semana do Modo Essencial', () => {
  // quarta-feira, 16/12/2026
  const quarta = new Date(2026, 11, 16, 9, 0);

  it('vai de segunda a domingo, com hoje pelo que já foi marcado e dias futuros neutros', () => {
    const hist = { a: ['2026-12-14', '2026-12-15'], b: ['2026-12-14'] };
    const s = semanaEssencial(hist, 2, quarta, 1);
    expect(s.map((d) => d.letra).join('')).toBe('STQQSSD');
    expect(s[0]).toMatchObject({ iso: '2026-12-14', estado: 'cheio', feitos: 2 });
    expect(s[1]).toMatchObject({ estado: 'parcial', feitos: 1 });
    expect(s[2]).toMatchObject({ hoje: true, estado: 'parcial', feitos: 1 });
    expect(s.slice(3).every((d) => d.estado === 'futuro' && d.fracao === 0)).toBe(true);
  });

  it('sem hábitos nenhum dia conta como feito nem como falha', () => {
    const s = semanaEssencial({}, 0, quarta, 0);
    expect(s.every((d) => d.fracao === 0)).toBe(true);
  });
});

describe('litros no Modo Essencial', () => {
  it('não mostra zeros sobrando', () => {
    expect(litrosTexto(0, 250)).toBe('0');
    expect(litrosTexto(1, 250)).toBe('0,25');
    expect(litrosTexto(2, 250)).toBe('0,5');
    expect(litrosTexto(10, 250)).toBe('2,5');
  });
});

describe('Painel no Modo Essencial (prévia)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, '', '/?prototipo=essencial');
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })));
  });
  afterEach(() => {
    window.history.pushState({}, '', '/');
    vi.unstubAllGlobals();
  });

  it('abre com hábitos, água, agenda e semana; anéis só em "Mais do seu dia"', () => {
    render(<PainelTab {...base()} />);
    expect(screen.getByTestId('ess-habitos')).toBeTruthy();
    expect(screen.getByTestId('ess-agua')).toBeTruthy();
    expect(screen.getByTestId('ess-agenda').textContent).toMatch(/Agenda livre hoje/);
    expect(screen.getByTestId('ess-semana')).toBeTruthy();
    expect(screen.queryByTestId('widget-vitality')).toBeNull();
    expect(screen.queryByTestId('widget-next-event')).toBeNull();

    const mais = screen.getByTestId('ess-mais');
    expect(mais.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(mais);
    expect(mais.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('widget-vitality')).toBeTruthy();
    // hábitos e água não aparecem duas vezes
    expect(screen.queryByTestId('widget-habits')).toBeNull();
    expect(screen.queryByTestId('pn-acao-agua')).toBeNull();
  });

  it('+500 ml registra dois copos de 250 ml', () => {
    const p = base();
    render(<PainelTab {...p} />);
    fireEvent.click(within(screen.getByTestId('ess-agua')).getByRole('button', { name: 'Registrar 500 ml, 2 copos' }));
    expect(p.setHealth).toHaveBeenCalledWith(expect.objectContaining({ waterGlasses: 4 }));
    expect(p.showToast).toHaveBeenCalledWith('+2 copos de água (4 de 10)', expect.any(Function));
  });

  it('marcar um hábito grava o dia no mesmo histórico da tela Hábitos', () => {
    const p = base();
    render(<PainelTab {...p} />);
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Caminhar 20 min' }));
    const hist = JSON.parse(window.localStorage.getItem('ethos_habit_history_v1'));
    expect(hist.h2).toContain(iso(new Date()));
  });

  it('mostra o próximo compromisso numa linha, com horário', () => {
    const p = { ...base(), events: [{ id: 'e1', title: 'Dentista', date: iso(new Date()), startTime: '23:58' }] };
    render(<PainelTab {...p} />);
    const linha = screen.getByTestId('ess-agenda');
    expect(linha.textContent).toMatch(/Dentista/);
    expect(linha.textContent).toMatch(/23:58/);
    fireEvent.click(linha);
    expect(p.onSwitchTab).toHaveBeenCalledWith('calendar');
  });
});

describe('Painel sem a prévia', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('continua no modo de sempre', () => {
    render(<PainelTab {...base()} />);
    expect(screen.queryByTestId('ess-habitos')).toBeNull();
    expect(screen.getByTestId('widget-vitality')).toBeTruthy();
    expect(screen.getByTestId('widget-habits')).toBeTruthy();
  });
});
