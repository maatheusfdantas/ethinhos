// Painel v6 (base v6 aprovada em 19/12/2026): o desenho novo continua ligado aos dados e ações reais
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { PainelTab } from '../components/PainelTab';

const pad = (n) => String(n).padStart(2, '0');
const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const base = () => ({
  habits: [
    { id: 'h1', title: 'Ler 20 páginas', category: 'Estudos', completed: false, target: 1, current: 0 },
    { id: 'h2', title: 'Treinar', category: 'Saúde', completed: true, target: 1, current: 1 }
  ],
  events: [],
  workouts: [],
  health: { waterGlasses: 2, waterTarget: 8, sleep: { logged: true, bedTime: '23:00', wakeTime: '07:00', targetHours: 8 } },
  setHealth: vi.fn(),
  setHabits: vi.fn(),
  tags: [],
  user: { id: 'u1', name: 'Lia Aluna' },
  showToast: vi.fn(),
  onSwitchTab: vi.fn(),
  onOpenAdd: vi.fn()
});

describe('Painel v6', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('mostra a saudação como título e o resumo real de hábitos', () => {
    render(<PainelTab {...base()} />);
    expect(screen.getByRole('heading', { level: 1, name: /, Lia$/ })).toBeTruthy();
    expect(screen.getByText('1 de 2 hábitos')).toBeTruthy();
    expect(screen.getByText(/Ainda hoje: Ler 20 páginas/)).toBeTruthy();
  });

  it('conclui e desmarca hábitos pelo círculo da lista, salvando no servidor', () => {
    const p = base();
    render(<PainelTab {...p} />);
    const lista = screen.getByTestId('widget-habits');
    const concluir = within(lista).getByRole('button', { name: 'Concluir Ler 20 páginas' });
    expect(concluir.getAttribute('aria-pressed')).toBe('false');
    expect(within(lista).getByRole('button', { name: 'Desmarcar Treinar' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(concluir);
    expect(p.setHabits).toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith('/api/user/u1/habit/h1', expect.objectContaining({ method: 'PUT' }));
  });

  it('sem hábitos, oferece criar o primeiro', () => {
    const p = base();
    // Pessoa no modo Padrão (sem dados, a conta seria nova e abriria no Essencial).
    window.localStorage.setItem('ethos_painel_bento_v1', JSON.stringify({ mode: 'padrao' }));
    render(<PainelTab {...p} habits={[]} />);
    expect(screen.getByText('Criar o primeiro hábito')).toBeTruthy();
    fireEvent.click(within(screen.getByTestId('widget-habits')).getByRole('button', { name: 'Criar hábito' }));
    expect(p.onOpenAdd).toHaveBeenCalledWith('habit');
  });

  it('o cartão A seguir mostra o próximo compromisso e abre a agenda', () => {
    const p = base();
    render(<PainelTab {...p} events={[{ id: 'e1', title: 'Reunião de equipe', date: hoje(), startTime: '23:58', endTime: '23:59' }]} />);
    const cartao = screen.getByTestId('widget-next-event');
    expect(within(cartao).getByText('Reunião de equipe')).toBeTruthy();
    fireEvent.click(within(cartao).getByRole('button', { name: 'Abrir na agenda' }));
    expect(p.onSwitchTab).toHaveBeenCalledWith('calendar');
  });

  // Dia livre: uma linha curta no lugar do cartão e da linha do céu (decisão do usuário em 20/12/2026).
  it('agenda livre não inventa compromisso e oferece criar um', () => {
    const p = base();
    render(<PainelTab {...p} />);
    expect(screen.queryByTestId('widget-next-event')).toBeNull();
    const linha = screen.getByTestId('pn-agenda-livre');
    expect(linha.textContent).toMatch(/Agenda livre hoje/);
    fireEvent.click(within(linha).getByRole('button', { name: 'Evento' }));
    expect(p.onOpenAdd).toHaveBeenCalledWith('event');
  });

  it('os anéis mostram hábitos, água e foco com os números reais', () => {
    render(<PainelTab {...base()} />);
    const aneis = screen.getByTestId('widget-vitality');
    expect(within(aneis).getByRole('img', { name: /Hábitos 1 de 2, água 0,50 de 2,00 litros, foco 0 de 60 minutos/ })).toBeTruthy();
  });

  it('o copo de água registra até o copo tocado', () => {
    const p = base();
    render(<PainelTab {...p} />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrar até o copo 5' }));
    expect(p.setHealth).toHaveBeenCalled();
    expect(p.showToast).toHaveBeenCalledWith('Água: 5 de 8 copos', expect.any(Function));
  });

  it('o sono mostra a última noite registrada e permite editar', () => {
    render(<PainelTab {...base()} />);
    expect(screen.getByRole('img', { name: 'Dormiu às 23:00 e acordou às 07:00' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Sono de hoje: 8 horas\. Editar/ }));
    expect(screen.getByLabelText('Dormiu')).toBeTruthy();
  });

  it('o seletor Hábitos e Agenda alterna a lista do cartão', () => {
    render(<PainelTab {...base()} events={[{ id: 'e1', title: 'Consulta', date: hoje(), startTime: '23:58', endTime: '23:59' }]} />);
    const cartao = screen.getByTestId('widget-habits');
    fireEvent.click(within(cartao).getByRole('radio', { name: /^Agenda/ }));
    expect(within(cartao).getByRole('heading', { name: 'Agenda de hoje' })).toBeTruthy();
    expect(cartao.querySelector('.rx-spine').textContent).toContain('Consulta');
  });
});
