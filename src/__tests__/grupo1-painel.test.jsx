/**
 * Grupo 1 (26/12/2026): o cartão "A seguir" não mostra como "Agora" o que já terminou.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PainelTab } from '../components/PainelTab';

const evento = (extra) => ({ id: 'e1', title: 'Consulta', date: '2026-12-26', startTime: '09:00', endTime: '10:00', completed: false, ...extra });
const cartao = (hora, ...events) => {
  vi.setSystemTime(new Date(`2026-12-26T${hora}:00`));
  render(<PainelTab habits={[{ id: 'h1', title: 'Ler', completed: false }]} events={events} user={{ id: 'u1', name: 'Lia' }} setHabits={vi.fn()} setHealth={vi.fn()} showToast={vi.fn()} />);
  return screen.getByTestId('widget-next-event').textContent;
};

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('ethos_painel_bento_v1', JSON.stringify({ mode: 'padrao' }));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({}) })));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('A seguir', () => {
  it('compromisso encerrado dá lugar a "Agenda livre"', () => {
    const t = cartao('21:22', evento());
    expect(t).toMatch(/Agenda livre/);
    expect(t).not.toMatch(/Consulta|Agora/);
  });
  it('compromisso em andamento continua como acontecendo agora', () => {
    expect(cartao('09:30', evento())).toMatch(/Acontecendo agora.*Consulta/);
  });
  it('compromisso que passa da meia-noite continua em andamento', () => {
    expect(cartao('23:30', evento({ startTime: '23:00', endTime: '00:30' }))).toMatch(/Acontecendo agora.*Consulta/);
  });
  it('compromisso do dia inteiro continua aparecendo à noite', () => {
    expect(cartao('21:22', evento({ allDay: true, title: 'Viagem' }))).toMatch(/Viagem.*Dia inteiro/);
  });
});
