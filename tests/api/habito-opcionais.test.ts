// @vitest-environment node
/** Prioridade e esforço são opcionais: em branco continuam em branco depois de gravar. */
import { expect, it } from 'vitest';
import { call, insertUser, login, makeEnv } from '../helpers/api';

it('hábito sem prioridade nem esforço volta sem eles; pedido antigo mantém o padrão', async () => {
  const env = makeEnv();
  await call(env, '/api/health');
  await insertUser(env, { id: 'usr_ana', username: 'ana', email: 'ana@ethos.test', password: 'Teste#Senha-forte-1' });
  const token = await login(env, 'ana', 'Teste#Senha-forte-1');
  const cria = (body: unknown) => call(env, '/api/user/usr_ana/habit', { method: 'POST', token, body });
  expect((await cria({ id: 'h1', title: 'Trocar a cama', priority: '', effort: '', repeatDays: [5], periodConfig: { dayFrequency: 'weekdays', selectedDays: [5] } })).status).toBe(201);
  expect((await cria({ id: 'h2', title: 'Ler' })).status).toBe(201);
  const habits = (await call(env, '/api/user/usr_ana/data', { token })).json.habits;
  expect(habits.find((h: any) => h.id === 'h1')).toMatchObject({ priority: '', effort: '', repeatDays: [5], periodConfig: { dayFrequency: 'weekdays', selectedDays: [5] } });
  expect(habits.find((h: any) => h.id === 'h2')).toMatchObject({ priority: 'Média', effort: 'Médio' });
});
