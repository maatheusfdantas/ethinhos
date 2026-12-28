import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { COR_DA_ABA, corDaAba, lerFundo } from '../components/rx/fundo';
import { BotaoFundo, FundoDeLuz } from '../components/rx/FundoDeLuz';

const css = readFileSync('src/styles/estilo.css', 'utf8');
const luz = () => document.querySelector('.luz');
const menosMovimento = (v) => vi.stubGlobal('matchMedia', () => ({ matches: v }));

beforeEach(() => { localStorage.clear(); menosMovimento(false); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('cor de cada aba', () => {
  it('segue a divisão aprovada', () => {
    expect(COR_DA_ABA).toMatchObject({ dashboard: 'roxo', focus: 'roxo', habits: 'verde', calendar: 'azul', bad_habits: 'azul', workouts: 'laranja', alimentacao: 'rosa', notes: 'dourado' });
  });
  it('toda cor usada tem paleta no estilo, e aba desconhecida não fica sem cor', () => {
    for (const cor of new Set([...Object.values(COR_DA_ABA), corDaAba('pro-visao'), corDaAba('nova')])) expect(css).toContain(`:root[data-cor="${cor}"]`);
  });
  it('marca o app ao abrir, troca com a aba e limpa ao sair (login e portal admin)', () => {
    const { rerender, unmount } = render(<FundoDeLuz aba="habits" />);
    expect(document.documentElement.dataset.cor).toBe('verde');
    rerender(<FundoDeLuz aba="notes" />);
    expect(document.documentElement.dataset.cor).toBe('dourado');
    unmount();
    expect(document.documentElement.dataset.cor).toBeUndefined();
  });
});

describe('fundo animado', () => {
  it('começa se mexendo, menos para quem pediu menos movimento', () => {
    expect(lerFundo()).toBe(true);
    menosMovimento(true);
    expect(lerFundo()).toBe(false);
  });
  it('desliga e liga pela chave, na mesma escolha guardada do Treino', () => {
    render(<><FundoDeLuz aba="dashboard" /><BotaoFundo /></>);
    const chave = screen.getByRole('switch', { name: 'Fundo animado' });
    expect(chave.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(chave);
    expect(luz().dataset.mexe).toBe('false');
    expect(chave.getAttribute('aria-checked')).toBe('false');
    expect(localStorage.getItem('treino-fundo')).toBe('parado');
    fireEvent.click(chave);
    expect(luz().dataset.mexe).toBe('true');
  });
  it('respeita o que foi escolhido dentro do Treino ao trocar de aba', () => {
    const { rerender } = render(<><FundoDeLuz aba="workouts" /><BotaoFundo /></>);
    act(() => localStorage.setItem('treino-fundo', 'parado'));
    rerender(<><FundoDeLuz aba="dashboard" /><BotaoFundo /></>);
    expect(luz().dataset.mexe).toBe('false');
  });
});

it('a camada nova não vale sem a marca do app e não redefine o :root de sempre', () => {
  const seletores = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*:root[^{}]*(?=\{)/g).map((s) => s.trim());
  expect(seletores.filter((s) => !s.includes('data-cor') && !s.includes('.luz'))).toEqual([]);
});
