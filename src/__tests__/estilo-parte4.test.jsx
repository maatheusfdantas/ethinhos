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

// 28/12/2026: a aba aberta antes de o servidor responder ficava com a lista antiga e, ao salvar, trocava a do servidor.
describe('Lista do servidor que chega com a aba aberta', () => {
  let envios;
  beforeEach(() => { envios = []; vi.stubGlobal('fetch', vi.fn(async (_u, o) => { envios.push(JSON.parse(o.body)); return { ok: true, json: async () => ({}) }; })); });
  afterEach(() => vi.unstubAllGlobals());
  const nota = (id) => ({ id, title: `Nota ${id}`, content: `texto ${id}`, colorId: 'yellow', pinned: false, createdAt: '20 de dez.' });
  const mau = (id) => ({ id, title: `Mau ${id}`, category: 'Saúde', started_at: '2026-12-01T10:00:00.000Z', best_streak_days: 0, relapse_count: 0, relapses: [] });
  const cria = (texto) => { fireEvent.click(screen.getAllByRole('button', { name: /Nova nota/ })[0]); fireEvent.change(screen.getByLabelText('Nota'), { target: { value: texto } }); fireEvent.click(screen.getByRole('button', { name: 'Salvar' })); };

  it('Notas: mostra as que chegam, sem reenviar nada', () => {
    const { rerender } = render(<NotesTab user={user} />);
    rerender(<NotesTab user={{ ...user, postIts: [nota('a'), nota('b')] }} />);
    expect(screen.getByText('texto a')).toBeTruthy();
    expect(envios).toHaveLength(0);
  });
  it('Notas: quem criou antes fica com as duas listas, e a apagada não volta', () => {
    const { rerender } = render(<NotesTab user={{ ...user, postIts: [nota('velha')] }} />);
    cria('nova daqui');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Nota velha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Excluir nota' }));
    rerender(<NotesTab user={{ ...user, postIts: [nota('velha'), nota('a')] }} />);
    expect(envios.at(-1).postIts.map((n) => n.content)).toEqual(['nova daqui', 'texto a']);
  });
  it('Maus hábitos: mostra os que chegam, sem reenviar nada', () => {
    const { rerender } = render(<MausHabitosTab user={user} />);
    localStorage.setItem('ethos_bad_habits_u1', JSON.stringify([mau('a')]));
    rerender(<MausHabitosTab user={{ ...user }} />);
    expect(screen.getByRole('button', { name: 'Excluir Mau a' })).toBeTruthy();
    expect(envios).toHaveLength(0);
  });
  it('Maus hábitos: quem apagou antes fica com o resto, e o apagado não volta', () => {
    localStorage.setItem('ethos_bad_habits_u1', JSON.stringify([mau('velho'), mau('fica')]));
    const { rerender } = render(<MausHabitosTab user={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Mau velho' }));
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    localStorage.setItem('ethos_bad_habits_u1', JSON.stringify([mau('velho'), mau('fica'), mau('a')]));
    rerender(<MausHabitosTab user={{ ...user }} />);
    expect(envios.at(-1).badHabits.map((h) => h.id)).toEqual(['fica', 'a']);
  });
});
