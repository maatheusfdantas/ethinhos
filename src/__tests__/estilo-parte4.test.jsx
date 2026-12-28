import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';

vi.mock('../utils/api', () => ({ apiFetch: vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ days: [], sessions: [], since: null }) })) }));
const { MausHabitosTab, trechos } = await import('../components/maus/MausHabitosTab');
const { AnaliseProgresso } = await import('../components/analise/AnaliseProgresso');
const { Barras } = await import('../components/analise/Barras');
const { NotesTab } = await import('../components/NotesTab');

// Estilo do Treino, parte 4 (28/12/2026): as telas mudaram de desenho sem perder nenhuma função.
const user = { id: 'u1', name: 'Teste' };
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Maus hábitos: o caminho de marcos', () => {
  it('preenche os trechos vencidos e só a parte andada do atual', () => {
    const t = trechos(23);
    expect(t).toHaveLength(9);
    expect(t.filter((x) => x.pct === 100).map((x) => x.nome)).toEqual(['24 h', '3 dias', '1 semana', '2 semanas']);
    expect(t.find((x) => x.atual)).toMatchObject({ nome: '1 mês', pct: 56 });
    expect(t.slice(5).every((x) => x.pct === 0)).toBe(true);
  });
  it('no primeiro dia nada está vencido; depois do último marco, tudo está', () => {
    expect(trechos(0).every((x) => x.pct === 0)).toBe(true);
    expect(trechos(0).filter((x) => x.atual).map((x) => x.nome)).toEqual(['24 h']);
    expect(trechos(800).every((x) => x.pct === 100)).toBe(true);
    expect(trechos(800).some((x) => x.atual)).toBe(false);
  });
  it('o atalho do topo abre os exercícios', () => {
    render(<MausHabitosTab user={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Está difícil agora' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Respiração' })).toBeTruthy();
  });
});

describe('Progresso', () => {
  it('mantém todas as seções', () => {
    render(<AnaliseProgresso user={user} />);
    for (const n of ['Mapa dos hábitos', 'Seus hábitos', 'Semana a semana', 'Por dia da semana', 'Indicadores de acompanhamento', 'Categorias', 'Agenda', 'Água', 'Sono', 'Foco', 'Treino', 'Maus hábitos']) expect(screen.getByRole('heading', { name: new RegExp(`^${n}`) })).toBeTruthy();
    for (const n of ['Sequência atual', 'Recorde', 'Dias registrados', 'Dias 100% cumpridos', 'Dias úteis e fim de semana', 'Hidratação acumulada', 'Noites com 7h ou mais', 'Ritmo de foco', 'Treino e agenda']) expect(screen.getByText(n)).toBeTruthy();
  });
  it('o gráfico escreve o valor só na barra principal e mostra o total atrás', () => {
    const { container } = render(<Barras titulo="t" cor="red" unidade="%" realce={(it, i) => i === 1} itens={[{ rotulo: 'a', v: 1, total: 3 }, { rotulo: 'b', v: 2 }]} />);
    expect([...container.querySelectorAll('.valor')].map((e) => e.textContent)).toEqual(['2%']);
    expect(container.querySelectorAll('.total')).toHaveLength(1);
  });
  it('máximo ímpar não ganha marca do meio arredondada', () => {
    const { container } = render(<Barras titulo="t" cor="red" max={7} itens={[{ rotulo: 'a', v: 3 }]} />);
    expect(container.querySelectorAll('.grade line')).toHaveLength(2);
  });
});

describe('Notas', () => {
  it('a nota fixada, a longa e a curta têm tamanhos próprios, com as três ações', () => {
    const n = (id, content, pinned = false) => ({ id, title: id, content, pinned, colorId: 'blue', createdAt: 'hoje' });
    render(<NotesTab user={{ ...user, postIts: [n('curta', 'oi'), n('longa', 'x'.repeat(200)), n('fixa', 'y'.repeat(80), true), { ...n('vazia'), content: undefined }] }} />);
    const classe = (t) => screen.getByText(t).closest('li').className;
    expect(classe('fixa')).toMatch(/fixa/);
    expect(classe('longa')).toMatch(/longa/);
    expect(classe('curta')).toMatch(/curta/);
    for (const a of ['Fixar', 'Editar', 'Excluir']) expect(screen.getByRole('button', { name: `${a} longa` })).toBeTruthy();
  });
});

describe('Estilos da parte 4', () => {
  it('usam só as cores do sistema e valem só depois do login', () => {
    for (const f of ['progresso', 'maus', 'alimentacao', 'notas']) {
      const css = readFileSync(`src/styles/estilo-${f}.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css.match(/#[0-9a-f]{3,8}\b/gi)?.filter((c) => !/^#fff/i.test(c)) ?? []).toEqual([]);
      const seletores = css.split('\n').filter((l) => /[{,]\s*$|\{.*\}/.test(l) && !l.trim().startsWith('@') && l.trim() !== '');
      expect(seletores.every((l) => l.includes('[data-cor]'))).toBe(true);
    }
  });
});
