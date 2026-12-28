import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within, act } from '@testing-library/react';
import { DesktopSidebar } from '../components/Nav';
import { EscolhaMenu, useEstiloMenu } from '../components/nav/EscolhaMenu';
import { ESTILOS_MENU, lerEstiloMenu, salvarEstiloMenu } from '../components/rx/tema';

// Menu do computador com três estilos à escolha (pedido do usuário em 28/12/2026). O trilho é o padrão.
const TODOS = ['dashboard', 'habits', 'calendar', 'notes', 'workouts', 'alimentacao', 'focus', 'bad_habits', 'telemetry', 'social', 'espacos'];
const NOME = { dashboard: /^Painel/, habits: /^Hábitos/, calendar: /^Agenda/, notes: /^Notas/, workouts: /^Treino/, alimentacao: /^Alimentação/, focus: /^Foco/, bad_habits: /^Maus hábitos/, telemetry: /^Progresso/, social: /^Comunidade/, espacos: /^Espaços/ };
const base = () => ({ activeTab: 'profile', setActiveTab: vi.fn(), user: { id: 'u1', name: 'Lia Souza' }, tags: [{ id: 't1', name: 'Casa' }], hasMealPlan: true, onOpenProfile: vi.fn(), onOpenAuth: vi.fn(), onOpenSupport: vi.fn(), onLogout: vi.fn(), onOpenComando: vi.fn(), onCreateCategory: vi.fn(), onConfigureCategory: vi.fn(), onNovo: vi.fn(), isAdmin: true });
const conta = (estilo) => fireEvent.click(screen.getByRole('button', { name: estilo === 'dock' ? 'Tudo' : 'Sua conta' }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Preferência do menu', () => {
  it('começa no trilho; valor inválido também vira trilho; a escolha fica guardada', () => {
    expect(lerEstiloMenu()).toBe('trilho');
    localStorage.setItem('ethos_menu_estilo', 'outro');
    expect(lerEstiloMenu()).toBe('trilho');
    salvarEstiloMenu('topo');
    expect(lerEstiloMenu()).toBe('topo');
    salvarEstiloMenu('invalido');
    expect(lerEstiloMenu()).toBe('topo');
  });
  it('escolher nas Configurações vale na hora, também pelo teclado', () => {
    const Ve = () => <output>{useEstiloMenu()}</output>;
    render(<><EscolhaMenu /><Ve /></>);
    fireEvent.click(screen.getByRole('radio', { name: /No topo/ }));
    expect(screen.getByRole('status').textContent).toBe('topo');
    act(() => screen.getByRole('radio', { name: /No topo/ }).focus());
    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });
    expect(screen.getByRole('status').textContent).toBe('dock');
  });
});

describe.each(ESTILOS_MENU)('Menu no estilo %s', (estilo) => {
  it('leva a todos os módulos', () => {
    const p = base();
    render(<DesktopSidebar {...p} estilo={estilo} />);
    for (const id of TODOS) {
      let b = screen.queryAllByRole('button', { name: NOME[id] });
      if (!b.length) for (const g of screen.getAllByRole('button').filter((x) => x.hasAttribute('aria-expanded'))) {
        fireEvent.click(g);
        b = screen.queryAllByRole('button', { name: NOME[id] });
        if (b.length) break;
      }
      expect(b.length, `${id} não aparece`).toBeGreaterThan(0);
      fireEvent.click(b[0]);
      expect(p.setActiveTab).toHaveBeenLastCalledWith(id);
    }
  });
  it('o menu da conta mantém Perfil, Configurações, Fundo animado, Ajuda, Portal admin, Sair e as categorias', () => {
    const p = base();
    render(<DesktopSidebar {...p} estilo={estilo} />);
    for (const [nome, f] of [['Perfil', p.onOpenProfile], ['Configurações', p.onOpenAuth], ['Ajuda', p.onOpenSupport], ['Sair', p.onLogout]]) {
      conta(estilo); fireEvent.click(screen.getByRole('button', { name: nome })); expect(f).toHaveBeenCalledTimes(1);
    }
    conta(estilo); fireEvent.click(screen.getByRole('button', { name: 'Portal admin' })); expect(p.setActiveTab).toHaveBeenLastCalledWith('admin');
    conta(estilo); expect(screen.getByRole('switch', { name: 'Fundo animado' })).toBeTruthy();
    if (estilo === 'topo') fireEvent.click(screen.getByRole('button', { name: 'Rotina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Casa' })); expect(p.onConfigureCategory).toHaveBeenCalled();
  });
  it('Esc fecha e devolve o foco', () => {
    render(<DesktopSidebar {...base()} estilo={estilo} />);
    conta(estilo);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();
    expect(document.activeElement.getAttribute('aria-expanded')).toBe('false');
  });
  it('respeita o que foi desligado, e só mostra Alimentação com plano e Portal para admin', () => {
    render(<DesktopSidebar {...base()} hasMealPlan={false} isAdmin={false} userPermissions={{ notes: false }} estilo={estilo} />);
    const vistos = new Set();
    const anota = () => screen.getAllByRole('button').forEach((b) => vistos.add(b.getAttribute('aria-label') || b.textContent));
    anota();
    screen.getAllByRole('button').filter((x) => x.hasAttribute('aria-expanded')).forEach((g) => { fireEvent.click(g); anota(); });
    const txt = [...vistos].join('|');
    expect(txt).not.toMatch(/Notas|Alimentação|Portal admin/);
    expect(txt).toMatch(/Agenda/);
  });
  it('Meu espaço: troca os módulos, esconde categorias e deixa voltar', () => {
    const volta = vi.fn(); const p = base();
    render(<DesktopSidebar {...p} onOpenComando={undefined} estilo={estilo} pro={{ status: 'ativo', model: 'personal', spaceName: 'Studio', modelLabel: 'Personal', peopleLabel: 'Alunos' }} proMode onToggleProMode={volta} />);
    expect(screen.queryByRole('button', { name: NOME.habits })).toBeNull();
    expect(screen.queryByRole('button', { name: /Buscar/ })).toBeNull();
    conta(estilo);
    expect(screen.queryByRole('heading', { name: 'Categorias' })).toBeNull();
    fireEvent.click(within(screen.getByRole('group', { name: 'Contexto' })).getByRole('button', { name: 'Pessoal' }));
    expect(volta).toHaveBeenCalledWith(false);
  });
});

it('trocar o estilo pelo menu da conta mantém o menu aberto no novo lugar', () => {
  const App = () => <DesktopSidebar {...base()} estilo={useEstiloMenu()} />;
  const { container } = render(<App />);
  expect(container.querySelector('.np-trilho')).toBeTruthy();
  conta('trilho');
  for (const [nome, classe] of [['No topo', '.np-topo'], ['Embaixo', '.np-dock'], ['Ao lado', '.np-trilho']]) {
    fireEvent.click(screen.getByRole('radio', { name: nome }));
    expect(container.querySelector(classe)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();
  }
});
