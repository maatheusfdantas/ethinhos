// @vitest-environment jsdom
// Tela de Hábitos na base v6 (19/12/2026: "siga para a tela de Hábitos no mesmo estilo").
// Só o desenho mudou; aqui fica garantido o cabeçalho novo e o anel do dia.
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { HabitosTab } from '../components/habitos/HabitosTab';

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});

const base = [
  { id: 'h1', title: 'Ler 10 páginas', category: 'Estudo', completed: false, current: 0, target: 1 },
  { id: 'h2', title: 'Beber água', category: 'Saúde', completed: false, current: 2, target: 8, unit: 'copos', completionStyle: 'numeric' },
  { id: 'h3', title: 'Correr', category: 'Saúde', completed: true, current: 5, target: 5, unit: 'km', trackingType: 'value' }
];

describe('Hábitos v6', () => {
  it('mostra o título, o resumo do dia e o próximo hábito', () => {
    render(<HabitosTab habits={base} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    const cab = screen.getByRole('heading', { level: 1, name: 'Hábitos' }).closest('header');
    expect(cab).toBeTruthy();
    expect(within(cab).getByText(/1 de 3/)).toBeTruthy();
    expect(within(cab).getByText(/Próximo: Ler 10 páginas\./)).toBeTruthy();
  });

  it('o botão "Novo hábito" do cabeçalho abre a criação', () => {
    const abrir = vi.fn();
    render(<HabitosTab habits={base} setHabits={vi.fn()} user={{ id: 'u1' }} onOpenAddHabit={abrir} />);
    const cab = screen.getByRole('heading', { level: 1, name: 'Hábitos' }).closest('header');
    fireEvent.click(within(cab).getByRole('button', { name: 'Novo hábito' }));
    expect(abrir).toHaveBeenCalledTimes(1);
  });

  it('o anel do dia informa a porcentagem feita', () => {
    render(<HabitosTab habits={base} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    const anel = screen.getByRole('progressbar', { name: 'Hábitos feitos hoje' });
    expect(anel.getAttribute('aria-valuenow')).toBe('33');
    expect(within(anel).getByText('33%')).toBeTruthy();
  });

  it('sem hábitos, convida a criar o primeiro', () => {
    render(<HabitosTab habits={[]} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    expect(screen.getByText('Crie o primeiro hábito e acompanhe a sequência dia a dia.')).toBeTruthy();
  });

  it('com tudo feito, diz que acabou por hoje', () => {
    const feitos = base.map((h) => ({ ...h, completed: true }));
    render(<HabitosTab habits={feitos} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    expect(screen.getByText(/Tudo feito por hoje\./)).toBeTruthy();
  });
});
