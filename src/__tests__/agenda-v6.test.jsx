// Agenda na base v6 (19/12/2026: "siga para a tela de Agenda no mesmo estilo").
// Só o desenho mudou; aqui fica garantido o cabeçalho novo (data, resumo de hoje e próximo compromisso).
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { AgendaTab } from '../components/agenda/AgendaTab';

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 19, 8, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

const ev = (id, date, title, startTime, extra = {}) => ({ id, title, date, endDate: date, allDay: !startTime, startTime: startTime || '00:00', endTime: startTime ? '23:00' : '23:59', category: '', completed: false, ...extra });
const cabecalho = () => screen.getByRole('heading', { level: 1, name: 'Agenda' }).closest('header');

describe('Agenda v6', () => {
  it('mostra a data de hoje e o título', () => {
    render(<AgendaTab events={[]} showToast={vi.fn()} />);
    expect(within(cabecalho()).getByText('Sábado, 19 de dezembro')).toBeTruthy();
  });

  it('resume os compromissos de hoje e o próximo com horário', () => {
    const events = [
      ev('a', '2026-12-19', 'Revisão', '07:00', { completed: true }),
      ev('b', '2026-12-19', 'Almoço com a Ana', '12:30'),
      ev('c', '2026-12-19', 'Aniversário'),
      ev('d', '2026-12-19', 'Cancelado', '15:00', { cancelled: true })
    ];
    render(<AgendaTab events={events} showToast={vi.fn()} />);
    const cab = cabecalho();
    expect(within(cab).getByText('3 compromissos')).toBeTruthy();
    expect(within(cab).getByText(/Próximo: Almoço com a Ana às 12:30\./)).toBeTruthy();
  });

  it('com o dia livre, aponta o próximo compromisso de outro dia', () => {
    render(<AgendaTab events={[ev('x', '2026-12-22', 'Dentista', '10:00')]} showToast={vi.fn()} />);
    expect(within(cabecalho()).getByText(/Agenda livre hoje\. Próximo: Dentista, terça, 22 de dezembro\./)).toBeTruthy();
  });

  it('sem nada marcado, diz só que a agenda está livre', () => {
    render(<AgendaTab events={[]} showToast={vi.fn()} />);
    expect(within(cabecalho()).getByText('Agenda livre hoje.')).toBeTruthy();
  });

  it('continua com um único botão "Novo evento"', () => {
    render(<AgendaTab events={[]} showToast={vi.fn()} />);
    expect(screen.getAllByRole('button', { name: 'Novo evento' })).toHaveLength(1);
  });
});
