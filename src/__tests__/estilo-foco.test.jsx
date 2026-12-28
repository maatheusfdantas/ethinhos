import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { FocusTab } from '../components/FocusTab';

// Estilo do Treino, parte 3 (27/12/2026): o Foco mudou de desenho sem perder nenhuma função.
const user = { id: 'u_estilo', name: 'Teste' };
const tags = [{ id: 't', name: 'Estudos', color: '#A78BFA', subclasses: [] }];

describe('Foco no estilo do Treino', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('mostra só os três próximos desafios e abre todos a pedido', () => {
    render(<FocusTab user={user} tags={tags} />);
    const area = screen.getByTestId('rf-desafios-cultivo');
    expect(within(area).getAllByRole('listitem')).toHaveLength(3);
    fireEvent.click(within(area).getByRole('button', { name: 'Ver os 14 desafios' }));
    expect(within(area).getAllByRole('listitem')).toHaveLength(14);
    fireEvent.click(within(area).getByRole('button', { name: 'Mostrar só os próximos' }));
    expect(within(area).getAllByRole('listitem')).toHaveLength(3);
  });

  it('mantém as quatro chaves e todos os blocos', () => {
    render(<FocusTab user={user} tags={tags} />);
    for (const nome of ['Planta', 'Modo Foco Total', 'Modo simples', 'Reduzir movimento']) expect(screen.getByRole('switch', { name: nome })).toBeTruthy();
    for (const nome of ['Sua semana de foco', 'Constância da semana', 'Sugestões de hoje', 'Emblemas', 'Seus cultivos', 'Próximos desafios']) expect(screen.getByRole('heading', { name: nome })).toBeTruthy();
    expect(screen.getByText('Tema do anel')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aumentar meta' })).toBeTruthy();
  });

  it('no modo simples ficam a sessão, a semana e os cultivos', () => {
    render(<FocusTab user={user} tags={tags} />);
    fireEvent.click(screen.getByRole('switch', { name: 'Modo simples' }));
    expect(screen.queryByRole('heading', { name: 'Emblemas' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Sua semana de foco' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Seus cultivos' })).toBeTruthy();
  });

  it('mostra a planta adulta como meta só enquanto a sessão não começa', () => {
    const { container } = render(<FocusTab user={user} tags={tags} />);
    expect(container.querySelector('.rf-meta')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Começar sessão' }));
    expect(container.querySelector('.rf-meta')).toBeNull();
  });

  it('não usa emoji nem seta em texto, nem com o catálogo aberto', () => {
    const { container } = render(<FocusTab user={user} tags={tags} />);
    fireEvent.click(screen.getByTestId('rf-open-catalogo'));
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}▾▴★✓]/u);
  });
});
