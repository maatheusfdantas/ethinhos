// @vitest-environment jsdom
/**
 * Fase 3 da auditoria forense (21/12/2026): consolidação.
 * Lista do seletor de vidro sem vazamento, janela de categoria sem jargão e nas cores do tema,
 * notas no tom do tema escuro e Sugestão do Progresso que respeita os próprios dados e os empates.
 */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CategoryConfigModal } from '../components/CategoryConfigModal';
import { NotesTab } from '../components/NotesTab';
import { datasDoPeriodo, deIso, juntarNomes, montarAnalise, nosDias } from '../components/analise/analiseCalc';

const css = () => fs.readFileSync(path.resolve(__dirname, '../styles/base-v6.css'), 'utf8');

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});

describe('Vidro', () => {
  it('a lista aberta do seletor tem o fundo forte dos diálogos', () => {
    expect(css()).toMatch(/\[data-glass-popup\]\[data-slot="select-content"\] \[data-slot="select-list"\] \{\s*background: var\(--rx-glass-strong\);/);
  });
});

describe('Janela de categoria', () => {
  const abrir = (extra = {}) => render(<CategoryConfigModal isOpen onClose={vi.fn()} category={{ name: 'Estudos', color: '#818cf8', isNew: true, ...extra }} onSave={vi.fn()} />);

  it('fala em palavras simples, sem "Modular", "Capacidades", "Sub-classe" nem "Antibug"', () => {
    abrir({ hasSubclasses: true, isShared: true, subclasses: [], members: [] });
    const texto = document.body.textContent;
    expect(texto).not.toMatch(/Modular|Capacidades|Sub-classe|Antibug|Arquitetura|Cálculo/i);
    expect(screen.getByText('Nova categoria')).toBeTruthy();
    expect(screen.getByText('2. Opções extras')).toBeTruthy();
    expect(screen.getAllByText('Matérias').length).toBeGreaterThan(0);
    expect(screen.getByText('Compartilhar')).toBeTruthy();
  });

  it('usa as cores do tema, sem o bloco azul-marinho fixo', () => {
    abrir();
    const html = document.body.innerHTML;
    expect(html).not.toMatch(/#211F38|rgb\(33, 31, 56\)/i);
    expect(html).toContain('var(--rx-bg-2)');
    expect(html).toContain('var(--rx-card)');
  });
});

describe('Notas', () => {
  it('a cor da nota vai em variáveis, para o tema escuro poder trocar o tom', () => {
    const user = { id: 'u1', postIts: [{ id: 'n1', title: 'Pão (fictícia)', content: 'x', colorId: 'yellow', pinned: false, createdAt: '21/12/2026' }] };
    render(<NotesTab user={user} setUser={vi.fn()} showToast={vi.fn()} />);
    const nota = document.querySelector('.nt-note');
    expect(nota.style.getPropertyValue('--nt-bg')).toBe('#FEF08A');
    expect(nota.style.background).toBe('');
    expect(css()).toMatch(/:root\[data-theme="dark"\] body\.rx-body \.nt-note \{\s*background: color-mix/);
  });
});

describe('Progresso: sugestão e empates', () => {
  const HOJE = '2026-11-22'; // domingo
  const montar = (feito) => {
    const dias = datasDoPeriodo(28, HOJE).map((date) => {
      const k = deIso(date).getDay();
      const habits = [
        { id: 'a', t: 'Caminhada', c: 'Corpo', f: feito.a(k) },
        { id: 'b', t: 'Magnésio', c: 'Corpo', f: feito.b(k) },
        { id: 'c', t: 'Desligar telas', c: 'Sono', f: feito.c(k) }
      ];
      return { date, habits, habitsTotal: 3, habitsDone: habits.filter((h) => h.f).length, waterGlasses: 0, waterTarget: 0, glassMl: 250, sleepLogged: false, focusMin: 0 };
    });
    return montarAnalise({ porData: new Map(dias.map((d) => [d.date, d])), hoje: HOJE, n: 28 });
  };

  it('empate no topo: os dois ganham "mais firme" e aparecem juntos no texto', () => {
    const A = montar({ a: () => true, b: () => true, c: (k) => k === 2 || k === 4 });
    expect(A.topIds).toEqual(['a', 'b']);
    expect(A.lowIds).toEqual(['c']);
    expect(A.notas.bem).toBe('Caminhada e Magnésio: feitos em 100% dos dias registrados.');
  });

  it('a sugestão olha os dias do próprio hábito, e não manda para um dia que já está em 100%', () => {
    const A = montar({ a: () => true, b: () => true, c: (k) => k === 2 || k === 4 });
    expect(A.notas.sugestao).toBe('“Desligar telas” costuma ser feito às terças e falha mais aos domingos. Um lembrete aos domingos pode ajudar.');
    expect(A.notas.sugestao).not.toMatch(/Experimente deixar/);
  });

  it('dias empatados aparecem juntos na frase', () => {
    const A = montar({ a: () => true, b: () => true, c: (k) => k === 2 || k === 4 });
    expect(A.frase).toContain('Seus dias mais fortes são terça e quinta');
  });

  it('só culpa o dia do fim de semana que de fato fica abaixo', () => {
    // dias úteis 2 de 3, sábado 3 de 3, domingo 0 de 3
    const A = montar({ a: (k) => k !== 0, b: (k) => k !== 0, c: (k) => k === 6 });
    expect(A.notas.atencao).toContain('O domingo puxa a média para baixo.');
    expect(A.notas.atencao).not.toContain('Os fins de semana');
  });

  it('nomes e dias com a palavra certa', () => {
    expect(juntarNomes(['a'])).toBe('a');
    expect(juntarNomes(['a', 'b', 'c'])).toBe('a, b e c');
    expect(nosDias(6)).toBe('aos sábados');
    expect(nosDias(3)).toBe('às quartas');
  });
});
