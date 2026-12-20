import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Droplets, Moon } from 'lucide-react';
import { IconeRelevo, coresDoHabito, FILTRO_RELEVO_ID, SeletorCorSimbolo } from '../components/rx/IconeRelevo';

describe('ícone em relevo', () => {
  it('usa a cor do fundo e a cor do símbolo escolhidas', () => {
    render(<IconeRelevo icon={Droplets} cor="#0EA5E9" corSimbolo="#FFFFFF" tamanho={38} />);
    const el = screen.getByTestId('icone-relevo');
    expect(el.style.getPropertyValue('--c')).toBe('#0EA5E9');
    expect(el.style.getPropertyValue('--sc')).toBe('#FFFFFF');
    expect(el.style.getPropertyValue('--s')).toBe('38px');
    expect(el.querySelector('g').getAttribute('filter')).toBe(`url(#${FILTRO_RELEVO_ID})`);
  });

  // Pedido do usuário em 19/12/2026: por padrão o símbolo é branco sobre o fundo colorido
  it('sem cor do símbolo, o símbolo é branco; "fundo" segue a cor do fundo', () => {
    const { rerender } = render(<IconeRelevo icon={Moon} cor="#2563EB" />);
    const el = screen.getByTestId('icone-relevo');
    expect(el.style.getPropertyValue('--sc')).toBe('');
    expect(el.querySelector('g > svg').style.color).toBe('var(--sc, #fff)');
    rerender(<IconeRelevo icon={Moon} cor="#2563EB" corSimbolo="fundo" />);
    expect(screen.getByTestId('icone-relevo').style.getPropertyValue('--sc')).toContain('var(--c)');
  });

  it('coloca o filtro do relevo uma única vez na página', () => {
    render(<><IconeRelevo icon={Moon} cor="#2563EB" /><IconeRelevo icon={Droplets} cor="#16A34A" /></>);
    expect(document.querySelectorAll(`#${FILTRO_RELEVO_ID}`)).toHaveLength(1);
  });

  it('lê as cores salvas no hábito, inclusive dentro de periodConfig', () => {
    expect(coresDoHabito({ color: '#16A34A', symbolColor: '#FFFFFF' })).toEqual({ cor: '#16A34A', corSimbolo: '#FFFFFF' });
    expect(coresDoHabito({ periodConfig: { color: '#7C5CFF', symbolColor: '#1C1C22' } })).toEqual({ cor: '#7C5CFF', corSimbolo: '#1C1C22' });
    expect(coresDoHabito({})).toEqual({ cor: 'var(--rx-m-habitos)', corSimbolo: undefined });
  });

  it('o seletor começa no branco e permite "igual ao fundo"', () => {
    const onChange = vi.fn();
    const { rerender } = render(<SeletorCorSimbolo valor={null} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Símbolo Branco' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Igual ao fundo' }));
    expect(onChange).toHaveBeenLastCalledWith('fundo');
    rerender(<SeletorCorSimbolo valor="fundo" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Igual ao fundo' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Símbolo Branco' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
