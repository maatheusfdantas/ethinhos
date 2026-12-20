// @vitest-environment jsdom
// Teste do kit Liquid Glass UI no Painel e em Hábitos (19/12/2026, "Testar antes").
// Os controles de vidro precisam fazer o mesmo que os antigos: escolher, filtrar e salvar.
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { HabitosTab } from '../components/habitos/HabitosTab';

// O jsdom não implementa getAnimations, que as listas do UI SDK usam para abrir e fechar.
if (!Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});

const habitos = [
  { id: 'h1', title: 'Ler 10 páginas', category: 'Estudo', completed: false, current: 0, target: 1 },
  { id: 'h2', title: 'Correr', category: 'Saúde', completed: true, current: 5, target: 5 }
];
const tags = [{ id: 't1', name: 'Estudo', color: '#BF5AF2' }, { id: 't2', name: 'Saúde', color: '#0A84FF' }];

describe('Liquid Glass em Hábitos', () => {
  it('as abas de situação marcam a escolhida e filtram a lista', () => {
    render(<HabitosTab habits={habitos} setHabits={vi.fn()} tags={tags} user={{ id: 'u1' }} />);
    const grupo = screen.getByRole('radiogroup', { name: 'Situação' });
    expect(within(grupo).getByRole('radio', { name: 'Todos' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(within(grupo).getByRole('radio', { name: 'Feitos' }));
    expect(within(grupo).getByRole('radio', { name: 'Feitos' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getAllByTestId('habito')).toHaveLength(1);
  });

  it('o seletor de categoria de vidro salva a categoria escolhida', async () => {
    const setHabits = vi.fn();
    render(<HabitosTab habits={habitos} setHabits={setHabits} tags={tags} user={{ id: 'u1' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Editar Ler 10 páginas' }));
    const select = screen.getByRole('combobox', { name: 'Categoria' });
    expect(select.textContent).toContain('Estudo');
    select.focus();
    fireEvent.keyDown(select, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'Saúde', hidden: true }));
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Categoria' }).textContent).toContain('Saúde'));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(setHabits).toHaveBeenCalled());
    const salvo = setHabits.mock.calls.at(-1)[0];
    const lista = typeof salvo === 'function' ? salvo(habitos) : salvo;
    expect(lista.find((h) => h.id === 'h1').category).toBe('Saúde');
  });
});
