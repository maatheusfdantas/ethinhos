// @vitest-environment node
/** Etapas 2 e 3 do Treino novo: detalhes do fim (tempos, aquecimento, final, como foi) e histórico com séries. */
import { beforeEach, describe, expect, it } from 'vitest';
import { applyMigrations } from '../helpers/d1';
import { call, insertUser, login, makeEnv } from '../helpers/api';
import { eraseUserData } from '../../functions/api/_lib/erase.js';

let env: any;
let A = '';
let B = '';
const ficha = { exercises: [{ id: 'ex_a', name: 'Agachamento', sets: 1, reps: 8, weightKg: 40 }] };
const extra = { series: [['ex_a', 1, 10, 30, 60]], antes: [{ nome: 'Caminhar', seg: 300 }], depois: [{ nome: 'Alongar', seg: null }], sentiu: 'certo' };
const api = (token: string, url: string, method = 'GET', body?: any) => call(env, `/api/treino/${url}`, { method, token, body });
const treina = async (token: string, id: string, x: any = extra) => {
  await api(token, 'sessoes', 'POST', { id, name: 'A', content: ficha });
  await api(token, `sessoes/${id}/series`, 'PUT', { exerciseKey: 'ex_a', exerciseName: 'Agachamento', setNo: 1, metric: 'kg', weightKg: 40, reps: 8 });
  return api(token, `sessoes/${id}/finalizar`, 'POST', { extra: x });
};
const historico = async (token: string, q = '?series=1') => (await api(token, `historico${q}`)).json.sessions;

beforeEach(async () => {
  env = makeEnv();
  applyMigrations(env.DB);
  await call(env, '/api/health');
  await insertUser(env, { id: 'usr_na', username: 'novoa', email: 'na@exemplo.com', password: 'NovoA#Senha-forte1' });
  await insertUser(env, { id: 'usr_nb', username: 'novob', email: 'nb@exemplo.com', password: 'NovoB#Senha-forte1' });
  A = await login(env, 'novoa', 'NovoA#Senha-forte1');
  B = await login(env, 'novob', 'NovoB#Senha-forte1');
});

describe('detalhes do treino', () => {
  it('finalizar guarda e o histórico devolve séries e detalhes', async () => {
    expect((await treina(A, 'sess_novo_01')).status).toBe(200);
    const [s] = await historico(A);
    expect(s.extra).toEqual(extra);
    expect(s.sets).toHaveLength(1);
    expect(s.sets[0]).toMatchObject({ exerciseKey: 'ex_a', weightKg: 40, reps: 8 });
  });
  it('sem pedir as séries, a resposta antiga não muda', async () => {
    await treina(A, 'sess_novo_01');
    const [s] = await historico(A, '');
    expect(s.extra).toBeUndefined();
    expect(s.doneSets).toBe(1);
  });
  it('reenviar o fim atualiza os detalhes sem repetir o treino', async () => {
    await treina(A, 'sess_novo_01');
    await api(A, 'sessoes/sess_novo_01/finalizar', 'POST', { extra: { ...extra, sentiu: 'dificil' } });
    const l = await historico(A);
    expect(l).toHaveLength(1);
    expect(l[0].extra.sentiu).toBe('dificil');
  });
  it('treino inteiro enviado depois também leva os detalhes', async () => {
    const t = (m: number) => new Date(Date.now() - m * 60000).toISOString();
    const r = await api(A, 'sessoes/completa', 'POST', { id: 'sess_novo_02', name: 'A', content: ficha, startedAt: t(60), endedAt: t(20), enviadoEm: t(0), elapsedMs: 40 * 60000, sets: [{ exerciseKey: 'ex_a', exerciseName: 'Agachamento', setNo: 1, metric: 'kg', weightKg: 40, reps: 8, doneAt: t(30) }], extra });
    expect(r.status).toBe(201);
    expect((await historico(A))[0].extra).toEqual(extra);
  });
  it('sem a tabela 0018 o treino é gravado do mesmo jeito', async () => {
    await env.DB.prepare('DROP TABLE workout_session_extra').run();
    const r = await treina(A, 'sess_novo_03');
    expect(r.status).toBe(200);
    expect(r.json.session.status).toBe('concluida');
    const [s] = await historico(A);
    expect(s.sets).toHaveLength(1);
    expect(s.extra).toBeUndefined();
  });
  it('conteúdo inválido é descartado', async () => {
    await treina(A, 'sess_novo_04', { series: [['ex_a', 99, 1, 1, 1], 'x', null], sentiu: 'morri', antes: 'oi', outro: 1 });
    expect((await historico(A))[0].extra).toBeUndefined();
  });
  it('outra conta não vê nem altera', async () => {
    await treina(A, 'sess_novo_01');
    expect(await historico(B)).toHaveLength(0);
    expect((await api(B, 'sessoes/sess_novo_01/finalizar', 'POST', { extra: { sentiu: 'facil' } })).status).toBe(404);
    expect((await historico(A))[0].extra.sentiu).toBe('certo');
  });
  it('sai na exportação e some com a conta', async () => {
    await treina(A, 'sess_novo_01');
    await treina(B, 'sess_novo_09');
    const e = await call(env, '/api/account/export', { token: A });
    expect(JSON.stringify(e.json)).toContain('"workout_details":[{"session_id":"sess_novo_01"');
    await eraseUserData(env.DB, 'usr_na');
    const l = (await env.DB.prepare('SELECT user_id FROM workout_session_extra').all()).results;
    expect(l.map((x: any) => x.user_id)).toEqual(['usr_nb']);
  });
});
