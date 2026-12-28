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

describe('Proteções e registro', () => {
  const papel = (id: string, role: string, token = adm) => call(env, `/api/admin/user/${id}/role`, { method: 'POST', token, body: { role } });

  it('admin rebaixado deixa de abrir o portal na hora, sem esperar o token vencer', async () => {
    await insertUser(env, { id: 'usr_lia', username: 'lia', email: 'lia@ethos.test', password: SENHA, role: 'admin' });
    const lia = await login(env, 'lia', SENHA);
    expect((await call(env, '/api/admin/users', { token: lia })).status).toBe(200);
    expect((await papel('usr_lia', 'user')).status).toBe(200);
    expect((await call(env, '/api/admin/users', { token: lia })).status).toBe(403);
    expect((await call(env, '/api/user/usr_lia/data', { token: lia })).status).toBe(200);
  });

  it('o admin não tira o próprio papel nem exclui a própria conta', async () => {
    expect((await papel('usr_adm', 'user')).status).toBe(400);
    expect((await call(env, '/api/admin/user/usr_adm', { method: 'DELETE', token: adm })).status).toBe(400);
    expect((await contaDe('usr_adm')).role).toBe('admin');
  });

  it('a lista traz o último login, e nada para quem nunca entrou', async () => {
    await insertUser(env, { id: 'usr_nunca', username: 'nunca', email: 'nunca@ethos.test', password: SENHA });
    expect((await contaDe('usr_ana')).last_login_at).toMatch(/^20/);
    expect((await contaDe('usr_nunca')).last_login_at).toBeNull();
  });

  it('o registro traz nomes e filtra por tipo sem misturar', async () => {
    await call(env, '/api/auth/login', { method: 'POST', body: { login: 'ana', password: 'errada' } });
    await call(env, '/api/admin/user/usr_ana/permissions', { method: 'POST', token: adm, body: { permissions: { notes: false } } });
    const le = async (tipo: string) => (await call(env, `/api/admin/logs${tipo && `?tipo=${tipo}`}`, { token: adm })).json.auditLogs;
    const deAdmin = await le('admin');
    expect(deAdmin.find((l: any) => l.event_type === 'ADMIN_PERMISSIONS_UPDATED')).toMatchObject({ actor_name: 'chefe', target_name: 'ana' });
    expect(deAdmin.some((l: any) => l.event_type === 'ADMIN_TICKET_REPLIED' && l.target_name === 'ana')).toBe(true);
    expect(deAdmin.some((l: any) => /LOGIN|DENIED/.test(l.event_type))).toBe(false);
    const risco = (await le('seguranca')).map((l: any) => l.event_type);
    expect(risco).toEqual(expect.arrayContaining(['LOGIN_FAILED', 'ADMIN_ACCESS_DENIED']));
    expect(risco.some((e: string) => e === 'LOGIN_SUCCESS' || e === 'ADMIN_ROLE_UPDATED')).toBe(false);
    const conta = (await le('conta')).map((l: any) => l.event_type);
    expect(conta).toContain('LOGIN_SUCCESS');
    expect((await le('')).length).toBe(deAdmin.length + risco.length + conta.length);
  });

  it('sem envio de e-mail configurado, o código não é dado como enviado', async () => {
    const r = await call(env, '/api/admin/user/usr_ana/generate-token-48h', { method: 'POST', token: adm });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ emailSent: false });
    expect(r.json.token).toMatch(/^\d{6}$/);
  });

  it('todo evento que o servidor grava tem frase em português', async () => {
    const { fraseDoRegistro } = await import('../../src/domain/adminPortal.js');
    const { readdirSync, readFileSync } = await import('node:fs');
    const fontes = readdirSync('functions', { recursive: true }).map(String).filter((f) => f.endsWith('.js')).map((f) => readFileSync(`functions/${f}`, 'utf8')).join('\n');
    const eventos = [...new Set([...fontes.matchAll(/'((?:[A-Z0-9]+_)+[A-Z0-9]+)'/g)].map((m) => m[1]!))].filter((e) => new RegExp(`(eventType:[^\\n]*|audit\\([^\\n]*)'${e}'`).test(fontes));
    expect(eventos.length).toBeGreaterThan(30);
    expect(eventos.filter((e) => fraseDoRegistro({ event_type: e, target: '{}' }).oque.startsWith('registrou '))).toEqual([]);
  });
});
