// @vitest-environment jsdom
// Estilo do Treino, parte 2 (27/12/2026): o que o desenho novo de Painel e Hábitos precisa garantir.
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HabitosTab } from '../components/habitos/HabitosTab';
import { quebrarNome } from '../components/painel/LinhaDoAgora';

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});

const lista = [
  { id: 'a', title: 'Ler', completed: false, current: 0, target: 1 },
  { id: 'b', title: 'Caminhar', completed: false, current: 12, target: 30, unit: 'minutos', trackingType: 'value' },
  { id: 'c', title: 'Alongar', completed: true, current: 1, target: 1 }
];

describe('nome na linha do dia', () => {
  it('mostra inteiro o que cabe em até duas linhas', () => {
    expect(quebrarNome('Almoço com a família')).toEqual(['Almoço com a', 'família']);
    expect(quebrarNome('Pernas e costas')).toEqual(['Pernas e costas']);
  });
  it('só usa reticência quando passa de duas linhas ou a palavra é grande demais', () => {
    const [um, dois, ...resto] = quebrarNome('Reunião de planejamento do trimestre com a diretoria');
    expect(resto).toHaveLength(0);
    expect(um.length).toBeLessThanOrEqual(18);
    expect(dois).toMatch(/…$/);
    expect(dois.length).toBeLessThanOrEqual(18);
    expect(quebrarNome('x'.repeat(40))[0]).toHaveLength(18);
    expect(quebrarNome('')).toEqual(['']);
  });
});

describe('Hábitos: o dia, hábito por hábito', () => {
  it('uma barra por hábito, com o progresso de cada um e os feitos primeiro', () => {
    const { container } = render(<HabitosTab habits={lista} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    const barras = [...container.querySelectorAll('.hb-dia-barras span')];
    expect(barras.map((b) => [b.title, b.querySelector('i').style.height])).toEqual([['Alongar', '100%'], ['Ler', '0%'], ['Caminhar', '40%']]);
  });
  it('sem hábitos, não pede para escolher um que não existe nem cita botão escondido', () => {
    render(<HabitosTab habits={[]} setHabits={vi.fn()} user={{ id: 'u1' }} />);
    expect(screen.queryByText(/Selecione um hábito/)).toBeNull();
    expect(screen.queryByText(/canto inferior direito/)).toBeNull();
    expect(screen.getByText(/Toque em “Novo hábito”/)).toBeTruthy();
  });
});

describe('folha de estilo da parte 2', () => {
  const css = readFileSync('src/styles/estilo-painel-habitos.css', 'utf8');
  it('não traz cor fixa nova: tudo vem dos tokens da aba', () => {
    expect(css.match(/#[0-9a-f]{6}\b/gi) || []).toEqual([]);
  });
});
