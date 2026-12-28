// @vitest-environment jsdom
/** Estilo do Treino, parte 5 (28/12/2026): janelas e telas de pessoas. Confere que o visual novo não tirou função. */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { CategoryConfigModal } from '../components/CategoryConfigModal';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { ProfileModal } from '../components/ProfileModal';

const ler = (f) => fs.readFileSync(path.resolve(__dirname, '..', f), 'utf8');

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }));
});

describe('Janela de categoria', () => {
  const abrir = (extra = {}, props = {}) => {
    const onSave = vi.fn();
    render(<CategoryConfigModal isOpen onClose={vi.fn()} onSaveConfig={onSave} category={{ id: 'c1', name: 'Faculdade', color: '#818cf8', ...extra }} {...props} />);
    return onSave;
  };

  it('Matérias e Compartilhar são chaves de verdade e abrem os campos', () => {
    abrir();
    const mat = screen.getByRole('switch', { name: 'Matérias' });
    expect(mat).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(mat);
    expect(mat).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText('Nome da matéria')).toBeInTheDocument();
    expect(screen.getByLabelText('Prioridade da matéria')).toBeInTheDocument();
    expect(screen.getByLabelText('Meta de horas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Compartilhar' }));
    expect(screen.getByLabelText('E-mail da pessoa')).toBeInTheDocument();
  });

  it('adiciona matéria e pessoa e salva as duas com a cor escolhida', () => {
    const onSave = abrir();
    fireEvent.click(screen.getByRole('switch', { name: 'Matérias' }));
    fireEvent.change(screen.getByLabelText('Nome da matéria'), { target: { value: 'Redes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Compartilhar' }));
    fireEvent.change(screen.getByLabelText('E-mail da pessoa'), { target: { value: 'ana@exemplo.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Convidar' }));
    const cor = within(screen.getByRole('group', { name: 'Cor da categoria' })).getAllByRole('button')[3];
    fireEvent.click(cor);
    expect(cor).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    const salvo = JSON.stringify(onSave.mock.calls[0]);
    expect(salvo).toContain('Redes');
    expect(salvo).toContain('ana@exemplo.com');
  });

  it('excluir a categoria continua pedindo a palavra DELETAR', () => {
    const onDelete = vi.fn();
    abrir({}, { onDeleteCategory: onDelete });
    fireEvent.click(screen.getByRole('button', { name: 'Excluir categoria' }));
    const ok = screen.getByRole('button', { name: 'Confirmar exclusão' });
    expect(ok).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText('DELETAR'), { target: { value: 'deletar' } });
    expect(ok).toBeEnabled();
    fireEvent.click(ok);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

describe('Confirmação de exclusão', () => {
  it('Escape cancela sem apagar', () => {
    const onConfirm = vi.fn(); const onClose = vi.fn();
    render(<ConfirmDeleteModal isOpen itemName="Leitura" onConfirm={onConfirm} onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('Configurações', () => {
  it('mantém os campos, a senha, a posição do menu, a cópia dos dados e a exclusão', () => {
    render(<ProfileModal isOpen onClose={vi.fn()} user={{ id: 'u1', name: 'Ana Lima', username: 'ana', email: 'ana@exemplo.com' }} setUser={vi.fn()} showToast={vi.fn()} />);
    for (const n of ['Nome completo', 'E-mail']) expect(screen.getByLabelText(n)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeInTheDocument();
    for (const t of ['Alterar senha', 'Posição do menu', 'Exportar dados', 'Desativar sessão', 'Excluir conta permanentemente']) expect(screen.getByText(t)).toBeInTheDocument();
  });
});

describe('Seletores Tema, Idioma e Fuso horário (retirados a pedido do usuário em 28/12/2026: não tinham efeito)', () => {
  it('não aparecem mais, e salvar mantém os valores que já estavam guardados', () => {
    const onUpdateUser = vi.fn();
    const user = { id: 'u1', name: 'Ana Lima', username: 'ana', email: 'ana@exemplo.com', theme: 'AMOLED', language: 'English', timezone: 'UTC-4' };
    render(<ProfileModal isOpen onClose={vi.fn()} user={user} onUpdateUser={onUpdateUser} showToast={vi.fn()} />);
    expect(screen.queryByLabelText('Tema')).toBeNull();
    expect(screen.queryByLabelText('Idioma')).toBeNull();
    expect(screen.queryByLabelText('Fuso horário')).toBeNull();
    const linha = screen.getByText('Fuso horário').closest('.pm-fuso');
    expect(linha).toHaveTextContent('Segue o relógio do seu aparelho.');
    expect(linha.querySelector('em').textContent).not.toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(onUpdateUser.mock.calls[0][0]).toMatchObject({ theme: 'AMOLED', language: 'English', timezone: 'UTC-4' });
  });
});

describe('Folhas de estilo', () => {
  it('usam só as cores do tema (exceto branco, preto e o vermelho de apagar)', () => {
    for (const f of ['styles/estilo-janelas.css', 'styles/estilo-pessoas.css']) {
      const cores = (ler(f).replace(/\/\*[\s\S]*?\*\//g, '').match(/#[0-9a-f]{3,8}\b/gi) || []).map((c) => c.toLowerCase());
      expect(cores.filter((c) => !/^#(fff|000|0000|ffffff..|000000..|c42b3a)$/.test(c))).toEqual([]);
    }
  });
});
