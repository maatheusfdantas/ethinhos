import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AdminPortalTab } from '../components/AdminPortalTab';
import { apiFetch } from '../utils/api';

vi.mock('../utils/api', () => ({ apiFetch: vi.fn(), getActiveUserId: () => 'eu' }));

const conta = (id, name, extra = {}) => ({ id, name, username: id, email: `${id}@ethos.test`, role: 'user', is_active: true, email_verified: true, permissions: {}, created_at: '2026-12-01T10:00:00Z', ...extra });
const respostas = {
  '/api/admin/users': { users: [conta('eu', 'Admin', { role: 'admin' }), conta('ana', 'Ana'), conta('bia', 'Bia', { is_active: false }), conta('caio', 'Caio', { email_verified: false, created_at: '2026-12-10T10:00:00Z' })] },
  '/api/admin/waitlist': { waitlist: [{ id: 'w1', name: 'Gabi', email: 'gabi@ethos.test' }] },
  '/api/admin/tickets': {
    tickets: [
      { id: 't1', user_id: 'ana', subject: 'Meta de água', message: 'Volta sozinha', status: 'aberto', user_name: 'Ana', created_at: '2026-12-20T10:00:00Z' },
      { id: 't2', user_id: 'ana', subject: 'Tablet', message: 'Duas colunas', status: 'resolvido', user_name: 'Ana', created_at: '2026-12-02T10:00:00Z' }
    ]
  },
  '/api/admin/logs': { auditLogs: [{ id: 'l1', event_type: 'LOGIN_FAILED', actor: 'ana', metadata: '{}', created_at: '2026-12-28T10:00:00Z' }] },
  '/api/admin/system/modules': { modules: { notes: true } },
  '/api/admin/profissionais': {
    profissionais: [{ userId: 'pro1', name: 'Davi', spaceName: 'Estúdio', people: 2, model: 'personal', modelLabel: 'Personal', status: 'ativo', approvedAt: '2026-12-01T10:00:00Z' }],
    historico: [{ type: 'PRO_REACTIVATED', target: 'davi', at: '2026-12-02T10:00:00Z' }]
  },
  '/api/admin/midia/denuncias': { denuncias: [] }
};
let falha = null;
let fora = [];

beforeEach(() => {
  falha = null;
  fora = [];
  localStorage.clear();
  apiFetch.mockReset();
  apiFetch.mockImplementation(async (url, opts) => {
    if (opts?.method && opts.method !== 'GET' && falha) return { ok: false, json: async () => ({ error: falha }) };
    if (fora.includes(url)) return { ok: false, json: async () => ({}) };
    return { ok: true, json: async () => respostas[url] || {} };
  });
});

const pedido = (trecho) => apiFetch.mock.calls.find(([u, o]) => u.includes(trecho) && o?.method && o.method !== 'GET');
const enviado = (trecho) => { const c = pedido(trecho); return c && JSON.parse(c[1].body); };
const botao = (name, raiz = screen) => raiz.getByRole('button', { name });
const abre = async (tela) => {
  render(<AdminPortalTab />);
  await screen.findByRole('heading', { name: 'Contas' });
  if (tela) fireEvent.click(botao(tela));
};
const ficha = async (id) => { await abre('Pessoas'); fireEvent.click(botao(new RegExp(`${id}@`))); return within(screen.getByRole('complementary', { name: /^Ficha de/ })); };

describe('Portal admin', () => {
  it('o início lista só o que espera decisão, do mais antigo para o mais novo', async () => {
    await abre();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('2 coisas esperam por você');
    const itens = within(screen.getByRole('region', { name: 'Pendências' })).getAllByRole('listitem').slice(0, 2).map((i) => i.textContent);
    expect(itens[0]).toContain('Caio não validou a conta');
    expect(itens[1]).toContain('Meta de água');
    expect(screen.getByText('Ativas').nextSibling).toHaveTextContent('3 de 4');
  });

  it('com falha de carregamento avisa e não afirma que está tudo em dia', async () => {
    fora = ['/api/admin/tickets', '/api/admin/users'];
    await abre();
    expect(screen.queryByText('Tudo em dia')).toBeNull();
    fora = [];
    fireEvent.click(botao('Tentar de novo', within(screen.getByRole('alert'))));
    expect(await screen.findByText('2 coisas esperam por você')).toBeInTheDocument();
  });

  it('reativar manda o estado desejado', async () => {
    const f = await ficha('bia');
    fireEvent.click(botao('Reativar conta', f));
    await waitFor(() => expect(enviado('bia/toggle-active')).toEqual({ is_active: true }));
    expect(await f.findByRole('button', { name: 'Desativar conta' })).toBeInTheDocument();
  });

  it('desativar e mudar papel perguntam antes', async () => {
    const f = await ficha('ana');
    fireEvent.click(botao('Desativar conta', f));
    expect(pedido('ana/')).toBeUndefined();
    fireEvent.click(botao('Cancelar'));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(botao('Admin', f));
    fireEvent.click(botao('Tornar admin'));
    await waitFor(() => expect(enviado('ana/role')).toEqual({ role: 'admin' }));
  });

  it('excluir só libera depois de digitar o @ exato', async () => {
    const f = await ficha('ana');
    fireEvent.click(botao('Excluir conta', f));
    const ok = botao('Excluir para sempre');
    expect(ok).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: /@ana/ }), { target: { value: '@ana' } });
    fireEvent.click(ok);
    await waitFor(() => expect(pedido('/api/admin/user/ana')[1].method).toBe('DELETE'));
    await waitFor(() => expect(screen.queryByText('ana@ethos.test')).toBeNull());
  });

  it('na própria conta não oferece ações que deixam o admin de fora', async () => {
    const f = await ficha('eu');
    for (const n of ['Desativar conta', 'Excluir conta', 'Pessoa']) expect(f.queryByRole('button', { name: n })).toBeNull();
  });

  it('aba da pessoa volta ao que era se o servidor recusar', async () => {
    const f = await ficha('ana');
    falha = 'Não deu.';
    const chave = f.getByRole('switch', { name: /^Notas para/ });
    fireEvent.click(chave);
    expect(await screen.findByText('Não deu.')).toBeInTheDocument();
    expect(chave).toHaveAttribute('aria-checked', 'true');
  });

  it('a resposta vai no campo que o servidor grava', async () => {
    await abre('Responder');
    fireEvent.change(screen.getByLabelText('Resposta'), { target: { value: 'Corrigido' } });
    fireEvent.click(botao('Responder e resolver'));
    await waitFor(() => expect(enviado('/tickets/t1')).toEqual({ status: 'resolvido', admin_reply: 'Corrigido' }));
    expect(await screen.findByText('Nenhum chamado aberto.')).toBeInTheDocument();
  });

  it('se o servidor recusa, mostra o motivo e guarda o texto digitado', async () => {
    await abre('Responder');
    falha = 'Chamado não encontrado.';
    const campo = screen.getByLabelText('Resposta');
    fireEvent.change(campo, { target: { value: 'Corrigido' } });
    fireEvent.click(botao('Responder e resolver'));
    expect(await screen.findByText('Chamado não encontrado.')).toBeInTheDocument();
    expect(campo).toHaveValue('Corrigido');
  });

  it('chamado resolvido sem resposta gravada diz isso', async () => {
    await abre(/^Chamados/);
    fireEvent.click(botao(/^Resolvidos/));
    expect(screen.getByText(/resolvido sem resposta gravada, então/)).toBeInTheDocument();
  });

  it('esconder uma aba de todos pergunta antes e grava', async () => {
    await abre('Sistema');
    fireEvent.click(screen.getByRole('switch', { name: 'Mostrar Notas' }));
    expect(pedido('system/modules')).toBeUndefined();
    fireEvent.click(botao('Esconder'));
    await waitFor(() => expect(enviado('system/modules').modules).toMatchObject({ notes: false, habits: true }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('ethos_system_modules')).notes).toBe(false));
  });

  it('registro em português, lista de espera sem botões que não fazem nada', async () => {
    await abre('Sistema');
    fireEvent.click(botao('Registro'));
    expect(await screen.findByText(/tentativa de login recusada/)).toBeInTheDocument();
    expect(screen.queryByText('LOGIN_FAILED')).toBeNull();
    expect(screen.queryByText(/Backup/)).toBeNull();
    fireEvent.click(botao(/^Lista de espera/));
    expect(screen.getByText('Gabi')).toBeInTheDocument();
    expect(screen.queryByText(/Convidar/)).toBeNull();
  });

  it('profissionais: suspender pergunta antes e o histórico continua lá', async () => {
    await abre('Profissionais');
    expect(await screen.findByText('Reativou @davi.')).toBeInTheDocument();
    fireEvent.click(botao('Suspender'));
    expect(pedido('profissionais/')).toBeUndefined();
    fireEvent.click(botao('Suspender', within(screen.getByRole('dialog'))));
    await waitFor(() => expect(enviado('pro1')).toEqual({ status: 'suspenso' }));
  });
});
