import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AdminPortalTab } from '../components/AdminPortalTab';
import { apiFetch } from '../utils/api';

vi.mock('../utils/api', () => ({ apiFetch: vi.fn() }));

const conta = (id, name, is_active) => ({ id, name, username: id, email: `${id}@ethos.test`, role: 'user', is_active, permissions: {} });
const respostas = {
  '/api/admin/users': { users: [conta('ana', 'Ana', true), conta('bia', 'Bia', false)] },
  '/api/admin/waitlist': { waitlist: [{ id: 'w1', name: 'Gabi', email: 'gabi@ethos.test' }] },
  '/api/admin/tickets': {
    tickets: [
      { id: 't1', subject: 'Meta de água', message: 'Volta sozinha', status: 'aberto', user_name: 'Ana' },
      { id: 't2', subject: 'Tablet', message: 'Duas colunas', status: 'resolvido', user_name: 'Ana' }
    ]
  },
  '/api/admin/logs': { auditLogs: [{ id: 'l1', event_type: 'LOGIN_FAILED', actor: 'ana', target: '{}', ip: '198.51.100.9', created_at: '2026-12-28T10:00:00Z' }] }
};
let falha = null;

beforeEach(() => {
  falha = null;
  localStorage.clear();
  apiFetch.mockReset();
  apiFetch.mockImplementation(async (url, opts) => {
    if (opts?.method && falha) return { ok: false, json: async () => ({ error: falha }) };
    return { ok: true, json: async () => respostas[url] || {} };
  });
});

const enviado = (trecho) => {
  const c = apiFetch.mock.calls.find(([u, o]) => u.includes(trecho) && o?.method);
  return c && JSON.parse(c[1].body);
};
const abre = async (aba) => {
  render(<AdminPortalTab />);
  await screen.findByText('Bia');
  if (aba) fireEvent.click(screen.getByRole('button', { name: aba }));
};
const cartao = (rotulo) => within(screen.getByText(rotulo).parentElement.parentElement);

describe('Portal admin', () => {
  it('conta só quem está ativo e os chamados realmente abertos', async () => {
    await abre();
    expect(cartao('Usuários Ativos').getByText('1')).toBeInTheDocument();
    expect(cartao('Chamados Pendentes').getByText('1')).toBeInTheDocument();
  });

  it('reativar manda o estado desejado', async () => {
    await abre();
    fireEvent.click(within(screen.getByText('Bia').closest('tr')).getByText('Bloqueado'));
    await waitFor(() => expect(enviado('bia/toggle-active')).toEqual({ is_active: true }));
  });

  it('a resposta vai no campo que o servidor grava', async () => {
    await abre(/^Suporte/);
    fireEvent.click(screen.getByText('Em Aberto'));
    fireEvent.change(screen.getByPlaceholderText('Digite uma resposta ao usuário...'), { target: { value: 'Corrigido' } });
    fireEvent.click(screen.getByText('Responder e Finalizar'));
    await waitFor(() => expect(enviado('/tickets/t1')).toEqual({ status: 'resolvido', admin_reply: 'Corrigido' }));
  });

  it('se o servidor recusa, mostra o motivo e guarda o texto digitado', async () => {
    await abre(/^Suporte/);
    fireEvent.click(screen.getByText('Em Aberto'));
    falha = 'Chamado não encontrado.';
    const campo = screen.getByPlaceholderText('Digite uma resposta ao usuário...');
    fireEvent.change(campo, { target: { value: 'Corrigido' } });
    fireEvent.click(screen.getByText('Responder e Finalizar'));
    expect(await screen.findByText('Chamado não encontrado.')).toBeInTheDocument();
    expect(campo).toHaveValue('Corrigido');
  });

  it('mostra os registros e não oferece botões que não fazem nada', async () => {
    await abre(/Auditoria/);
    expect(screen.getByText('LOGIN_FAILED')).toBeInTheDocument();
    expect(screen.queryByText(/Backup/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Waitlist/ }));
    expect(screen.getByText('Gabi')).toBeInTheDocument();
    expect(screen.queryByText(/Convidar/)).toBeNull();
  });
});
