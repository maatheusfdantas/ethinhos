/**
 * Fase 1 de confiança (20/12/2026), a partir das avaliações J06, J09 e J12.
 */
import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { porHabito, montarAnalise } from '../components/analise/analiseCalc';
import { MausHabitosTab, marcos, textoMarco } from '../components/maus/MausHabitosTab';
import { resumoSemanaTreino } from '../components/treino/TreinoTab';
import { sleepMinutes, toMin } from '../components/PainelTab';
import { AgendaTab } from '../components/agenda/AgendaTab';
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

describe('Números que não batem (J02, J05, J06)', () => {
  it('J06: marco com singular certo e sem "faltam 0" depois do último', () => {
    expect(textoMarco(marcos(0))).toBe('Marco atual: Primeiro dia. Próximo: 1 dia (falta 1 dia).');
    expect(textoMarco(marcos(12))).toBe('Marco atual: 1 semana. Próximo: 14 dias (faltam 2 dias).');
    expect(textoMarco(marcos(800))).toBe('Marco atual: 2 anos.');
  });
  it('J02: treinar mais do que o agendado não vira "4 de 1"', () => {
    expect(resumoSemanaTreino(4, 1)).toBe('dias treinados (1 agendado)');
    expect(resumoSemanaTreino(0, 2)).toBe('de 2 dias agendados');
    expect(resumoSemanaTreino(1, 1)).toBe('de 1 dia agendado');
  });
  it('horário vazio é "sem horário", não meia-noite', () => {
    expect(toMin(null)).toBeNull();
    expect(toMin('')).toBeNull();
    expect(toMin(undefined)).toBeNull();
    expect(toMin('00:00')).toBe(0);
    expect(toMin('18:30')).toBe(1110);
  });
  it('J02: 23:15 às 06:30 dá 7 h 15 min exatos', () => {
    const m = sleepMinutes('23:15', '06:30');
    expect([Math.floor(m / 60), m % 60]).toEqual([7, 15]);
  });
  describe('J05: treino agendado conta na Agenda', () => {
    beforeEach(() => {
      global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 19, 8, 0)); // sábado
    });
    afterEach(() => vi.useRealTimers());
    const treino = { id: 'w1', name: 'Treino A', scheduledDays: [6], scheduledTime: '18:00', exercises: [] };
    it('cabeçalho diz "1 treino hoje" em vez de "Agenda livre"', () => {
      render(<AgendaTab events={[]} workouts={[treino]} showToast={vi.fn()} />);
      const cab = screen.getByRole('heading', { level: 1, name: 'Agenda' }).closest('header');
      expect(cab.textContent).toMatch(/1 treino hoje\. Próximo: Treino A às 18:00\./);
      expect(cab.textContent).not.toMatch(/Agenda livre/);
    });
    it('a grade do mês mostra o treino nos sábados', () => {
      render(<AgendaTab events={[]} workouts={[treino]} showToast={vi.fn()} />);
      const dia = screen.getByRole('button', { name: /^19 de dezembro, 1 evento/ });
      expect(within(dia).getByText('Treino A')).toBeTruthy();
    });
  });
});

describe('J04: cronômetro do Foco não some ao começar no celular', () => {
  it('rola até o cronômetro quando ele ficou acima da tela', async () => {
    const { FocusTab } = await import('../components/FocusTab');
    localStorage.clear();
    localStorage.setItem('ethos_foco_v1_u_foco', JSON.stringify({ reduce: true }));
    const rolar = vi.fn();
    const protoRect = HTMLElement.prototype.getBoundingClientRect;
    const protoScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.getBoundingClientRect = function () {
      return this.classList?.contains('rf-orbit') ? { top: -320, bottom: -20, left: 0, right: 300, width: 300, height: 300 } : protoRect.call(this);
    };
    HTMLElement.prototype.scrollIntoView = rolar;
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 0; });
    try {
      render(<FocusTab user={{ id: 'u_foco', name: 'Teste' }} tags={[{ id: 't', name: 'Estudos', color: '#A78BFA', subclasses: [] }]} />);
      fireEvent.click(screen.getByRole('button', { name: 'Começar sessão' }));
      expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
    } finally {
      HTMLElement.prototype.getBoundingClientRect = protoRect;
      HTMLElement.prototype.scrollIntoView = protoScroll;
      raf.mockRestore();
    }
  });
});

describe('J05 no Painel: o cartão A seguir conta o treino de hoje', () => {
  const props = (extra = {}) => ({
    habits: [], events: [], workouts: [], tags: [], user: { id: 'u_painel', name: 'Teste' },
    health: { waterGlasses: 0, waterTarget: 8, sleep: { logged: false } },
    setHealth: vi.fn(), setHabits: vi.fn(), showToast: vi.fn(), onSwitchTab: vi.fn(), onOpenAdd: vi.fn(), ...extra
  });
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 20, 9, 0)); // domingo, 9h
  });
  afterEach(() => vi.useRealTimers());

  it('mostra o treino das 18h em vez de "Agenda livre" e abre o Treino', async () => {
    const { PainelTab } = await import('../components/PainelTab');
    const p = props({ workouts: [{ id: 'w1', name: 'Treino A', scheduledDays: [0], scheduledTime: '18:00', exercises: [{}, {}] }] });
    render(<PainelTab {...p} />);
    const cartao = screen.getByTestId('widget-next-event');
    expect(within(cartao).getByText('Treino A')).toBeTruthy();
    expect(within(cartao).queryByText('Agenda livre')).toBeNull();
    expect(cartao.textContent).toMatch(/18:00 · Treino · 2\u00a0exercícios/);
    fireEvent.click(within(cartao).getByRole('button', { name: 'Abrir treino' }));
    expect(p.onSwitchTab).toHaveBeenCalledWith('workouts');
  });

  it('compromisso antes do treino continua sendo o próximo; o treino aparece depois', async () => {
    const { PainelTab } = await import('../components/PainelTab');
    const p = props({
      events: [{ id: 'e1', title: 'Dentista', date: '2026-12-20', startTime: '14:00', endTime: '15:00' }],
      workouts: [{ id: 'w1', name: 'Treino A', scheduledDays: [0], scheduledTime: '18:00', exercises: [] }]
    });
    render(<PainelTab {...p} />);
    const cartao = screen.getByTestId('widget-next-event');
    expect(within(cartao).getByText('Dentista')).toBeTruthy();
    expect(within(cartao).getByText('Treino A')).toBeTruthy();
    expect(within(cartao).getByRole('button', { name: 'Abrir na agenda' })).toBeTruthy();
  });

  it('linha do céu mostra o treino, com rótulo de compromisso e treino', async () => {
    const { PainelTab } = await import('../components/PainelTab');
    const p = props({
      events: [{ id: 'e1', title: 'Dentista', date: '2026-12-20', startTime: '14:00', endTime: '15:00' }],
      workouts: [{ id: 'w1', name: 'Treino A', scheduledDays: [0], scheduledTime: '18:00', exercises: [] }]
    });
    // A linha só é desenhada depois de medir a caixa; no jsdom a medida é 0, então simulamos uma tela.
    const w = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
    const h = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight');
    Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get: () => 1000 });
    Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => 200 });
    try {
      render(<PainelTab {...p} />);
      expect(screen.getByRole('img', { name: 'Linha do dia com 1 compromisso e 1 treino' })).toBeTruthy();
      // Às 9h o próximo é o Dentista; o treino aparece sem "feito" (horário vazio não vira meia-noite).
      expect(screen.getByRole('button', { name: 'Dentista, 14:00, a seguir' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Treino A, 18:00' })).toBeTruthy();
      expect(screen.queryByText(/Sem compromissos com horário hoje/)).toBeNull();
    } finally {
      Object.defineProperty(Element.prototype, 'clientWidth', w);
      Object.defineProperty(Element.prototype, 'clientHeight', h);
    }
  });

  it('aba Agenda de "Hoje" lista o treino em vez de "Agenda livre hoje"', async () => {
    const { PainelTab } = await import('../components/PainelTab');
    render(<PainelTab {...props({ workouts: [{ id: 'w1', name: 'Treino A', scheduledDays: [0], scheduledTime: '18:00', exercises: [{}] }] })} />);
    const cartao = screen.getByTestId('widget-habits');
    fireEvent.click(within(cartao).getByRole('radio', { name: /^Agenda · 1/ }));
    expect(within(cartao).queryByText('Agenda livre hoje')).toBeNull();
    expect(cartao.querySelector('.rx-spine').textContent).toMatch(/18:00Treino ATreino · 1\u00a0exercício/);
  });

  it('treino em outro dia da semana não aparece hoje', async () => {
    const { PainelTab } = await import('../components/PainelTab');
    render(<PainelTab {...props({ workouts: [{ id: 'w1', name: 'Treino B', scheduledDays: [1], scheduledTime: '18:00', exercises: [] }] })} />);
    // Dia livre (Fase 2): linha curta no lugar do cartão e da linha do céu.
    expect(screen.getByTestId('pn-agenda-livre')).toBeTruthy();
    expect(screen.queryByTestId('widget-next-event')).toBeNull();
  });
});
