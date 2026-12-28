// @vitest-environment node
/** Registros das rotinas: posse por conta, regravação do dia, limites, exclusão da conta e tabela ausente. */
import { beforeEach, describe, expect, it } from 'vitest';
import { applyMigrations } from '../helpers/d1';
import { call, insertUser, login, makeEnv } from '../helpers/api';
import { eraseUserData } from '../../functions/api/_lib/erase.js';

let env: any;
let A = '';
let B = '';
const hoje = new Date().toISOString().slice(0, 10);
const reg = (seg = 120) => ({ inicio: 1, fim: 2, curta: false, cron: true, pausa: 0, passos: [{ id: 'p1', nome: 'Levantar', estado: 'feito', seg }, { id: 'p2', nome: 'Café', estado: 'pulado', seg: 0 }] });
const api = (token: string, url: string, method = 'GET', body?: any, headers?: any) => call(env, `/api/rotinas${url}`, { method, token, body, headers });

beforeEach(async () => {
  env = makeEnv();
  applyMigrations(env.DB);
  await call(env, '/api/health');
  await insertUser(env, { id: 'usr_ra', username: 'rotinaa', email: 'ra@exemplo.com', password: 'RotinaA#Senha-forte1' });
  await insertUser(env, { id: 'usr_rb', username: 'rotinab', email: 'rb@exemplo.com', password: 'RotinaB#Senha-forte1' });
  A = await login(env, 'rotinaa', 'RotinaA#Senha-forte1');
  B = await login(env, 'rotinab', 'RotinaB#Senha-forte1');
});

describe('registros das rotinas', () => {
  it('grava, regrava o mesmo dia sem duplicar e apaga', async () => {
    expect((await api(A, `/hab_1/${hoje}`, 'PUT', reg())).status).toBe(200);
    await api(A, `/hab_1/${hoje}`, 'PUT', reg(300));
    const l = (await api(A, '')).json.registros;
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ rid: 'hab_1', dia: hoje });
    expect(l[0].passos[0].seg).toBe(300);
    await api(A, `/hab_1/${hoje}`, 'DELETE');
    expect((await api(A, '')).json.registros).toHaveLength(0);
  });
  it('cada conta só vê e apaga o que é dela', async () => {
    await api(A, `/hab_1/${hoje}`, 'PUT', reg());
    expect((await api(B, '')).json.registros).toHaveLength(0);
    await api(B, `/hab_1/${hoje}`, 'DELETE');
    expect((await api(A, '')).json.registros).toHaveLength(1);
    expect((await call(env, '/api/rotinas', {})).status).toBe(401);
  });
  it('recusa registro sem passos, data inválida e data fora do período', async () => {
    expect((await api(A, `/hab_1/${hoje}`, 'PUT', { passos: [] })).status).toBe(400);
    expect((await api(A, '/hab_1/2026-99-99', 'PUT', reg())).status).toBe(400);
    expect((await api(A, '/hab_1/2020-01-01', 'PUT', reg())).status).toBe(400);
  });
  it('excluir a conta leva os registros dela e deixa os dos outros', async () => {
    await api(A, `/hab_1/${hoje}`, 'PUT', reg());
    await api(B, `/hab_2/${hoje}`, 'PUT', reg());
    await eraseUserData(env.DB, 'usr_ra');
    const r = await env.DB.prepare('SELECT user_id FROM habit_routine_log').all();
    expect(r.results.map((x: any) => x.user_id)).toEqual(['usr_rb']);
  });
  it('sem a tabela 0020 responde 503 e não derruba nada', async () => {
    await env.DB.prepare('DROP TABLE habit_routine_log').run();
    expect((await api(A, '')).status).toBe(503);
    expect((await api(A, `/hab_1/${hoje}`, 'PUT', reg())).status).toBe(503);
  });
});
