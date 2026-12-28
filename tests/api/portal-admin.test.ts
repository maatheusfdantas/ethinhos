// @vitest-environment node
/** Portal admin: cada ação grava de verdade o que a tela diz que gravou. */
import { beforeAll, describe, expect, it } from 'vitest';
import { call, insertUser, login, loginFull, makeEnv } from '../helpers/api';

const env = makeEnv();
const SENHA = 'Teste#Senha-forte-1';
let adm = '';
let ana = '';
let ticket = '';

const contaDe = async (id: string) =>
  (await call(env, '/api/admin/users', { token: adm })).json.users.find((u: any) => u.id === id);
const ticketDaAna = async () =>
  (await call(env, '/api/support/tickets', { token: ana })).json.tickets.find((t: any) => t.id === ticket);

beforeAll(async () => {
  await call(env, '/api/health');
  await insertUser(env, { id: 'usr_adm', username: 'chefe', email: 'chefe@ethos.test', password: SENHA, role: 'admin' });
  await insertUser(env, { id: 'usr_ana', username: 'ana', email: 'ana@ethos.test', password: SENHA });
  adm = await login(env, 'chefe', SENHA);
  ana = await login(env, 'ana', SENHA);
  ticket = (await call(env, '/api/support/tickets', { method: 'POST', token: ana, body: { subject: 'Meta', message: 'Voltou' } })).json.ticket.id;
});

describe('Chamados', () => {
  const responde = (body: unknown, id = ticket) => call(env, `/api/admin/tickets/${id}`, { method: 'PUT', token: adm, body });

  it('a resposta do admin chega à pessoa que abriu o chamado', async () => {
    expect((await responde({ admin_reply: 'Já corrigimos.', status: 'resolvido' })).status).toBe(200);
    expect(await ticketDaAna()).toMatchObject({ admin_reply: 'Já corrigimos.', status: 'resolvido' });
  });

  it('aceita o que uma aba antiga do portal ainda envia', async () => {
    expect((await responde({ adminReply: 'Reaberto.', status: 'open' })).status).toBe(200);
    expect(await ticketDaAna()).toMatchObject({ admin_reply: 'Reaberto.', status: 'aberto' });
  });

  it('mudar só a situação não apaga a resposta', async () => {
    await responde({ status: 'resolvido' });
    expect(await ticketDaAna()).toMatchObject({ admin_reply: 'Reaberto.', status: 'resolvido' });
  });

  it('não diz que deu certo quando nada foi gravado', async () => {
    expect((await responde({ admin_reply: 'x' }, 'nao_existe')).status).toBe(404);
    expect((await responde({ admin_reply: '   ' })).status).toBe(400);
    expect((await responde({})).status).toBe(400);
    expect((await responde({ status: 'qualquer' })).status).toBe(400);
  });
});

describe('Contas', () => {
  const liga = (is_active: unknown, id = 'usr_ana') =>
    call(env, `/api/admin/user/${id}/toggle-active`, { method: 'POST', token: adm, body: is_active === undefined ? {} : { is_active } });

  it('desativar encerra a sessão aberta na hora e reativar devolve o acesso', async () => {
    const sessao = await loginFull(env, 'ana', SENHA);
    expect((await call(env, '/api/user/usr_ana/data', { token: ana })).status).toBe(200);

    expect((await liga(false)).status).toBe(200);
    expect((await contaDe('usr_ana')).is_active).toBe(false);
    expect((await call(env, '/api/user/usr_ana/data', { token: ana })).status).toBe(401);
    expect((await call(env, '/api/user/usr_ana/habit', { method: 'POST', token: ana, body: { id: 'h1', title: 'Ler' } })).status).toBe(401);
    expect((await call(env, '/api/auth/refresh', { method: 'POST', body: { refreshToken: sessao.refreshToken } })).status).toBe(401);

    expect((await liga(true)).status).toBe(200);
    expect((await contaDe('usr_ana')).is_active).toBe(true);
    expect((await call(env, '/api/user/usr_ana/data', { token: ana })).status).toBe(200);
  });

  it('sem dizer o estado desejado, recusa e não muda a conta', async () => {
    expect((await liga(undefined)).status).toBe(400);
    expect((await contaDe('usr_ana')).is_active).toBe(true);
  });

  it('o admin não consegue se trancar para fora, e conta inexistente dá 404', async () => {
    expect((await liga(false, 'usr_adm')).status).toBe(400);
    expect((await liga(false, 'usr_nada')).status).toBe(404);
  });

  it('o plano é gravado, e plano desconhecido é recusado sem erro interno', async () => {
    const plano = (body: unknown) => call(env, '/api/admin/user/usr_ana/subscription', { method: 'POST', token: adm, body });
    expect((await plano({ subscription_tier: 'Pro' })).status).toBe(200);
    expect((await contaDe('usr_ana')).subscription_tier).toBe('Pro');
    expect((await plano({ tier: 'Pro' })).status).toBe(400);
  });

  it('ativar e desativar ficam no registro de atividades', async () => {
    const tipos = (await call(env, '/api/admin/logs', { token: adm })).json.auditLogs.map((l: any) => l.event_type);
    expect(tipos).toContain('ADMIN_ACCOUNT_DEACTIVATED');
    expect(tipos).toContain('ADMIN_ACCOUNT_ACTIVATED');
  });
});
