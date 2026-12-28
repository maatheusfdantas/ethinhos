import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { AdminPortalTab } from '../components/AdminPortalTab';
import { LABEX_STORAGE_KEY, LABEX_EXPERIMENTS } from '../components/labex/labexCatalog';
import { MOTION_LIBRARY } from '../components/labex/experiments/motionCatalog';

vi.mock('../utils/api', () => ({
  getActiveUserId: () => 'usr_adm',
  apiFetch: vi.fn(async () => ({
    ok: true,
    json: async () => ({
      users: [
        {
          id: 'u1',
          name: 'Admin Teste',
          username: 'admin',
          email: 'admin@ethos.test',
          role: 'admin',
          is_active: 1,
          permissions: []
        }
      ],
      waitlist: [],
      tickets: [],
      logs: []
    })
  }))
}));

// O Labex fica dentro de Sistema.
const abreLabex = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Sistema' }));
  fireEvent.click(screen.getByRole('button', { name: 'Labex' }));
};

describe('Portal do Administrador — Aba Labex', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.removeItem(LABEX_STORAGE_KEY);
  });

  it('exibe a aba Labex e lista os experimentos iniciais com rótulo da solicitação', async () => {
    render(<AdminPortalTab />);
    expect(await screen.findByRole('heading', { name: 'Contas' })).toBeInTheDocument();

    abreLabex();

    expect(screen.getByText(/Laboratório de Experimentos UX\/UI/i)).toBeInTheDocument();
    expect(screen.getByText('Biblioteca de animações')).toBeInTheDocument();
    expect(screen.getByText('Abertura de Novo Hábito')).toBeInTheDocument();
    expect(MOTION_LIBRARY.length).toBeGreaterThanOrEqual(200);
    expect(screen.getByText('Barra lateral solicitada')).toBeInTheDocument();
    expect(screen.getByText('Atalhos rápidos solicitados')).toBeInTheDocument();
    expect(screen.getByText('Palheta solicitada')).toBeInTheDocument();
    expect(screen.getByText('Efeito de cursor solicitado')).toBeInTheDocument();
    expect(screen.getByText('Biblioteca de ícones')).toBeInTheDocument();
    expect(screen.getByText('Análise de fontes')).toBeInTheDocument();
  });

  it('filtra experimentos por categoria', async () => {
    render(<AdminPortalTab />);
    await screen.findByRole('heading', { name: 'Contas' });

    abreLabex();
    fireEvent.click(screen.getByRole('button', { name: 'Cursor & Hover' }));

    expect(screen.getByText('Micro-interações de Mouse em Cards e Botões')).toBeInTheDocument();
    expect(screen.queryByText('Paletas de Cores & Superfícies')).toBeNull();
  });

  it('abre experimento no laboratório, alterna tema/viewport e salva decisão e anotação no localStorage', async () => {
    render(<AdminPortalTab />);
    await screen.findByRole('heading', { name: 'Contas' });

    abreLabex();

    // Abre a Biblioteca de 216 animações pela posição dela no catálogo (a ordem muda quando entram experimentos novos)
    const idxBiblioteca = LABEX_EXPERIMENTS.findIndex((e) => e.requestLabel === 'Biblioteca de animações');
    expect(idxBiblioteca).toBeGreaterThanOrEqual(0);
    const openButtons = screen.getAllByRole('button', { name: /Abrir no laboratório/i });
    expect(openButtons).toHaveLength(LABEX_EXPERIMENTS.length);
    fireEvent.click(openButtons[idxBiblioteca]);

    const frame = screen.getByTestId('labex-viewport-frame');
    expect(frame).toHaveAttribute('data-theme-preview', 'light');
    expect(frame).toHaveAttribute('data-viewport', 'desktop');
    expect(screen.getByTestId('labex-motion-library-stage')).toBeInTheDocument();

    // Alterna para Escuro e Mobile
    fireEvent.click(screen.getByRole('button', { name: 'Escuro' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    expect(frame).toHaveAttribute('data-theme-preview', 'dark');
    expect(frame).toHaveAttribute('data-viewport', 'mobile');

    // Marca como Aprovado e escreve anotação
    fireEvent.click(screen.getByRole('button', { name: 'Aprovado' }));
    const noteArea = screen.getByPlaceholderText(/Anote aqui o que aprovou/i);
    fireEvent.change(noteArea, { target: { value: 'Aprovado para o Painel principal' } });

    const stored = JSON.parse(window.localStorage.getItem(LABEX_STORAGE_KEY) || '{}');
    expect(stored['biblioteca-animacoes-200']?.status).toBe('aprovado');
    expect(stored['biblioteca-animacoes-200']?.note).toBe('Aprovado para o Painel principal');

    // Volta para a grade e verifica se a anotação aparece no card
    fireEvent.click(screen.getByRole('button', { name: /Voltar aos experimentos/i }));
    expect(screen.getByText('Aprovado para o Painel principal')).toBeInTheDocument();
  });
});
