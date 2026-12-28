import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AvisoVersao } from '../components/AvisoVersao';
import { assinatura, CONFIRMAR, emFoco, INTERVALO, LEMBRAR, vigiarVersao } from '../utils/versaoNova';

const pagina = (n) => `<script type="module" src="/assets/index-${n}.js"></script><link rel="stylesheet" href="/assets/index-${n}.css">`;
const passa = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe('saber se há versão nova', () => {
  const liga = (respostas) => {
    const avisar = vi.fn();
    const ler = vi.fn(async () => (respostas.length > 1 ? respostas.shift() : respostas[0]));
    return { avisar, ler, para: vigiarVersao(avisar, { atual: 'A', ler }) };
  };

  it('a assinatura muda com o JS ou só com o CSS, e ignora páginas que não são do Ethos', () => {
    expect(assinatura(pagina('a'))).not.toBe(assinatura(pagina('b')));
    expect(assinatura(pagina('a'))).not.toBe(assinatura(pagina('a').replace('a.css', 'b.css')));
    expect(assinatura('<h1>Entre no Wi-Fi</h1>')).toBe('');
  });

  it('avisa só depois de duas leituras iguais', async () => {
    const v = liga(['B']);
    await passa(INTERVALO);
    expect(v.avisar).not.toHaveBeenCalled();
    await passa(CONFIRMAR);
    expect(v.avisar).toHaveBeenCalledWith('B');
    v.para();
  });

  it('não avisa enquanto o site alterna entre a versão antiga e a nova, nem sem internet', async () => {
    const v = liga(['B', 'A', '']);
    await passa(INTERVALO * 4);
    expect(v.avisar.mock.calls.filter(([x]) => x)).toEqual([]);
    v.para();
  });

  it('confere quando a pessoa volta para a aba, sem repetir a cada troca rápida', async () => {
    const v = liga(['A']);
    window.dispatchEvent(new Event('focus'));
    expect(v.ler).not.toHaveBeenCalled();
    await passa(61_000);
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('focus'));
    expect(v.ler).toHaveBeenCalledTimes(1);
    v.para();
    await passa(INTERVALO * 2);
    expect(v.ler).toHaveBeenCalledTimes(1);
  });

  it('sessão de foco correndo conta; pausada ou vencida, não', () => {
    const s = { v: 1, tipo: 'focus', inicio: 1000, duracaoMs: 5000, pausaMs: 0, pausadoEm: null };
    const grava = (x) => localStorage.setItem('ethos_foco_sessao_v1_u1', JSON.stringify(x));
    grava(s);
    expect(emFoco(2000)).toBe(true);
    expect(emFoco(7000)).toBe(false);
    grava({ ...s, pausadoEm: 1500 });
    expect(emFoco(2000)).toBe(false);
  });
});

describe('aviso na tela', () => {
  const monta = (extra = null) => {
    let avisar;
    const vigiar = (f) => { avisar = f; return () => {}; };
    const atualizar = vi.fn();
    render(<>{extra}<AvisoVersao vigiar={vigiar} atualizar={atualizar} /></>);
    return { atualizar, nova: (v) => act(() => avisar(v)) };
  };
  const botao = () => screen.queryByRole('button', { name: 'Atualizar' });

  it('só aparece com versão nova e só atualiza no toque', () => {
    const t = monta();
    expect(botao()).toBeNull();
    t.nova('B');
    expect(t.atualizar).not.toHaveBeenCalled();
    fireEvent.click(botao());
    expect(t.atualizar).toHaveBeenCalledTimes(1);
  });

  it('"Agora não" esconde; volta depois de 4 horas ou com outra versão', async () => {
    const t = monta();
    t.nova('B');
    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(botao()).toBeNull();
    t.nova('C');
    expect(botao()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }));
    await passa(LEMBRAR - 10_000);
    expect(botao()).toBeNull();
    await passa(20_000);
    expect(botao()).not.toBeNull();
  });

  it('espera a sessão de foco acabar', async () => {
    localStorage.setItem('ethos_foco_sessao_v1_u1', JSON.stringify({ v: 1, tipo: 'focus', inicio: Date.now(), duracaoMs: 60_000, pausaMs: 0, pausadoEm: null }));
    const t = monta();
    t.nova('B');
    expect(botao()).toBeNull();
    await passa(66_000);
    expect(botao()).not.toBeNull();
  });

  it('com texto digitado na tela, pergunta antes de atualizar', () => {
    const t = monta(<textarea aria-label="Nota" />);
    t.nova('B');
    fireEvent.input(screen.getByLabelText('Nota'), { target: { value: 'ideia' } });
    fireEvent.click(botao());
    expect(t.atualizar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar mesmo assim' }));
    expect(t.atualizar).toHaveBeenCalledTimes(1);
  });
});
