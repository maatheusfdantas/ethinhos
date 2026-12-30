import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { lerFundoVivo, salvarFundoVivo } from '../components/rx/fundo';
import { FundoDeLuz } from '../components/rx/FundoDeLuz';
import { EscolhaFundo } from '../components/rx/EscolhaFundo';
import { FUNDOS_VIVOS } from '../components/rx/fundos/lista';
import { DESENHADOS } from '../components/rx/fundos/motor';

// Fundos em movimento (pedido do usuário em 29/12/2026). A luz na cor da aba continua sendo o padrão.
const camada = () => document.querySelector('.luz-viva');
beforeEach(() => { localStorage.clear(); vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('fundo escolhido', () => {
  it('sem escolha, ou com valor desconhecido, fica a luz da aba', () => {
    expect(lerFundoVivo()).toBe('luz');
    localStorage.setItem('ethos_fundo', 'outro');
    expect(lerFundoVivo()).toBe('luz');
    salvarFundoVivo('inventado');
    expect(localStorage.getItem('ethos_fundo')).toBe('outro');
  });
  it('os 23 fundos da lista têm desenho, sem nome repetido', () => {
    expect(FUNDOS_VIVOS).toHaveLength(23);
    expect(new Set(FUNDOS_VIVOS.map((f) => f.nome)).size).toBe(23);
    expect(DESENHADOS).toEqual(FUNDOS_VIVOS.map((f) => f.id));
  });
  it('troca na hora, sem perder a cor da aba nem a luz que fica embaixo', () => {
    render(<FundoDeLuz aba="habits" />);
    expect(camada()).toBeNull();
    act(() => salvarFundoVivo('gotas'));
    expect(camada().dataset.fundo).toBe('gotas');
    expect(document.querySelectorAll('.luz > i')).toHaveLength(3);
    expect(document.documentElement.dataset.cor).toBe('verde');
    act(() => salvarFundoVivo('luz'));
    expect(camada()).toBeNull();
  });
  it('sem gráficos no navegador, a camada não aparece por cima da luz', async () => {
    localStorage.setItem('ethos_fundo', 'mare');
    render(<FundoDeLuz aba="habits" />);
    await act(() => new Promise((r) => { setTimeout(r, 80); }));
    expect(camada().dataset.pronto).toBe('false');
  });
});

describe('escolha em Configurações', () => {
  it('escolhe pelo toque e pelas setas, e guarda', () => {
    render(<><FundoDeLuz aba="dashboard" /><EscolhaFundo /></>);
    expect(screen.getAllByRole('radio')).toHaveLength(24);
    expect(screen.getByRole('radio', { name: /Cor da aba/ }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: /Aurora/ }));
    expect(localStorage.getItem('ethos_fundo')).toBe('aurora');
    expect(camada().dataset.fundo).toBe('aurora');
    fireEvent.keyDown(screen.getByRole('radio', { name: /Aurora/ }), { key: 'ArrowRight' });
    expect(lerFundoVivo()).toBe('veludo');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: /Veludo/ }));
  });
  it('a chave de movimento é a mesma do menu', () => {
    render(<><FundoDeLuz aba="dashboard" /><EscolhaFundo /></>);
    fireEvent.click(screen.getByRole('switch', { name: 'Fundo em movimento' }));
    expect(localStorage.getItem('treino-fundo')).toBe('parado');
    expect(document.querySelector('.luz').dataset.mexe).toBe('false');
  });
});
