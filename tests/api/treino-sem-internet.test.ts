// @vitest-environment node
/** Etapa 1 do Treino novo: registro feito sem conexão chega depois, no dia certo e sem repetir. */
import { beforeAll, describe, expect, it } from 'vitest';
import { applyMigrations } from '../helpers/d1';
import { call, insertUser, login, makeEnv } from '../helpers/api';

const env = makeEnv();
let A = '';
let B = '';
const ficha = { exercises: [{ id: 'ex_a', name: 'Agachamento', sets: 2, reps: 8, weightKg: 40 }] };
const H = 3600000;
const ha = (ms: number) => new Date(Date.now() - ms).toISOString();
const x = (setNo: number, ms: number, extra = {}) => ({ exerciseKey: 'ex_a', exerciseName: 'Agachamento', setNo, metric: 'kg', weightKg: 40, reps: 8, doneAt: ha(ms), ...extra });
const api = (token: string, url: string, method: string, body: Record<string, unknown>) => call(env, `/api/treino/${url}`, { method, token, body: { enviadoEm: ha(0), ...body } });
const perto = (iso: string, ms: number) => expect(Math.abs(Date.parse(iso) - (Date.now() - ms))).toBeLessThan(5000);
const completa = (id: string, extra = {}) => ({ id, name: 'Treino A', workoutRef: 'wo_1', content: ficha, startedAt: ha(27 * H), endedAt: ha(26 * H), elapsedMs: 50 * 60000, sets: [x(1, 26.8 * H), x(2, 26.5 * H)], ...extra });

beforeAll(async () => {
  applyMigrations(env.DB);
  await call(env, '/api/health');
  await insertUser(env, { id: 'usr_fa', username: 'filaa', email: 'fa@exemplo.com', password: 'FilaA#Senha-forte1' });
  await insertUser(env, { id: 'usr_fb', username: 'filab', email: 'fb@exemplo.com', password: 'FilaB#Senha-forte1' });
  A = await login(env, 'filaa', 'FilaA#Senha-forte1');
  B = await login(env, 'filab', 'FilaB#Senha-forte1');
});

describe('treino enviado depois', () => {
  it('treino completo guarda a hora do aparelho, entra com outra sessão aberta e reenviar não duplica', async () => {
    await api(A, 'sessoes', 'POST', { id: 'sess_aberta_1', name: 'Outro', content: ficha });
    const corpo = completa('sess_off_0001');
    const r = await api(A, 'sessoes/completa', 'POST', corpo);
    expect(r.status).toBe(201);
    expect(r.json.session).toMatchObject({ status: 'concluida', workoutRef: 'wo_1' });
    perto(r.json.session.startedAt, 27 * H);
    perto(r.json.session.endedAt, 26 * H);
    expect(Math.abs(r.json.session.elapsedMs - 50 * 60000)).toBeLessThan(1000);
    const de = await api(A, 'sessoes/completa', 'POST', corpo);
    expect(de.json.session.sets).toHaveLength(2);
    expect(de.json.session.elapsedMs).toBe(r.json.session.elapsedMs);
    // Reenvio que demorou 40 s para chegar: o relógio do servidor já andou, o treino não
    const lento = await api(A, 'sessoes/completa', 'POST', { ...corpo, enviadoEm: ha(40000) });
    expect(lento.json.session).toMatchObject({ endedAt: r.json.session.endedAt, elapsedMs: r.json.session.elapsedMs });
    const h = await call(env, '/api/treino/historico', { token: A });
    expect(h.json.sessions.filter((s: any) => s.id === 'sess_off_0001')).toHaveLength(1);
    expect((await call(env, '/api/treino/sessao-aberta', { token: A })).json.session.id).toBe('sess_aberta_1');
  });

  it('se a criação já tinha chegado, completa encerra a mesma sessão', async () => {
    const r = await api(A, 'sessoes/completa', 'POST', { id: 'sess_aberta_1', name: 'Outro', content: ficha, startedAt: ha(0), endedAt: ha(0), elapsedMs: 0, sets: [x(1, 0)] });
    expect(r.json.session).toMatchObject({ id: 'sess_aberta_1', status: 'incompleta' });
    expect((await call(env, '/api/treino/sessao-aberta', { token: A })).json.session).toBeNull();
  });

  it('relógio do aparelho 5 horas adiantado é corrigido pela hora do envio', async () => {
    const r = await api(A, 'sessoes', 'POST', { id: 'sess_relogio1', name: 'R', content: ficha, startedAt: ha(-4 * H), enviadoEm: ha(-5 * H) });
    perto(r.json.session.startedAt, H);
  });

  it('pausa e fim usam o tempo medido no aparelho', async () => {
    let r = await api(A, 'sessoes/sess_relogio1/pausa', 'POST', { pausado: true, em: ha(30 * 60000), elapsedMs: 20 * 60000 });
    expect(Math.abs(r.json.session.elapsedMs - 20 * 60000)).toBeLessThan(5000);
    r = await api(A, 'sessoes/sess_relogio1/finalizar', 'POST', { endedAt: ha(10 * 60000), elapsedMs: 25 * 60000 });
    perto(r.json.session.endedAt, 10 * 60000);
    expect(Math.abs(r.json.session.elapsedMs - 25 * 60000)).toBeLessThan(5000);
  });

  it('finalizar repetido devolve a sessão, sem erro e sem mudar o fim', async () => {
    const a = (await call(env, '/api/treino/sessoes/sess_relogio1', { token: A })).json.session;
    const r = await api(A, 'sessoes/sess_relogio1/finalizar', 'POST', { endedAt: ha(0), elapsedMs: 9 });
    expect(r.status).toBe(200);
    expect(r.json.session.endedAt).toBe(a.endedAt);
  });

  it('série feita sem conexão entra na sessão já encerrada; sem hora do aparelho continua recusada', async () => {
    const r = await api(A, 'sessoes/sess_relogio1/series', 'PUT', x(1, 20 * 60000));
    expect(r.json.session.sets).toHaveLength(1);
    expect((await api(A, 'sessoes/sess_relogio1/series', 'PUT', x(2, 15 * 60000))).json.session.status).toBe('concluida');
    expect((await api(A, 'sessoes/sess_relogio1/series', 'PUT', x(2, 0, { doneAt: undefined }))).status).toBe(409);
    expect((await api(A, 'sessoes/sess_relogio1/pausa', 'POST', { pausado: true })).status).toBe(409);
  });

  it('registro mais velho não cobre o mais novo', async () => {
    const r = await api(A, 'sessoes/sess_relogio1/series', 'PUT', x(1, 25 * 60000, { weightKg: 10 }));
    expect(r.json.session.sets.find((s: any) => s.setNo === 1).weightKg).toBe(40);
  });

  it('nunca grava na conta errada', async () => {
    expect((await api(B, 'sessoes/completa', 'POST', completa('sess_off_0001'))).status).toBe(409);
    expect((await api(B, 'sessoes/completa', 'POST', completa('sess_off_0002', { conta: 'usr_fa' }))).status).toBe(401);
    expect((await api(B, 'sessoes', 'POST', { id: 'sess_off_0003', name: 'x', content: ficha, conta: 'usr_fa' })).status).toBe(401);
    expect((await call(env, '/api/treino/historico', { token: B })).json.sessions).toHaveLength(0);
  });

  it('série inválida ou data ilegível não grava nada', async () => {
    expect((await api(A, 'sessoes/completa', 'POST', completa('sess_off_0004', { sets: [x(1, H), x(99, H)] }))).status).toBe(400);
    expect((await api(A, 'sessoes/completa', 'POST', completa('sess_off_0004', { startedAt: 'ontem' }))).status).toBe(400);
    expect((await call(env, '/api/treino/sessoes/sess_off_0004', { token: A })).status).toBe(404);
  });

  it('ficha de profissional encerrada: o treino feito fica com a pessoa, sem vínculo', async () => {
    const r = await api(A, 'sessoes/completa', 'POST', completa('sess_off_0005', { assignmentId: 'nao_existe_mais' }));
    expect(r.json.session).toMatchObject({ assignmentId: null, workoutRef: null, status: 'concluida' });
  });

  it('a exportação traz treinos e séries, só da própria conta', async () => {
    const a = (await call(env, '/api/account/export', { token: A })).json;
    expect(a.workout_sessions.map((s: any) => s.id)).toContain('sess_off_0001');
    expect(a.workout_sessions[0].content.exercises).toHaveLength(1);
    expect(a.workout_sets.length).toBeGreaterThan(3);
    const b = (await call(env, '/api/account/export', { token: B })).json;
    expect([b.workout_sessions, b.workout_sets]).toEqual([[], []]);
  });
});
