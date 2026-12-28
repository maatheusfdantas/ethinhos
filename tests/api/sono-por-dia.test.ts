// @vitest-environment node
/** Sono por dia (28/12/2026): a noite registrada leva o dia dela e só um registro de verdade a substitui. */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { applyMigrations } from '../helpers/d1';
import { call, insertUser, login, makeEnv } from '../helpers/api';

const noite = (date: string | undefined, bedTime = '23:00', wakeTime = '06:30') => ({ bedTime, wakeTime, logged: true, ...(date ? { date } : {}) });

async function conta(comColuna: boolean) {
  const env = makeEnv();
  applyMigrations(env.DB);
  if (!comColuna) await env.DB.prepare('ALTER TABLE health DROP COLUMN sleep_date').run();
  await call(env, '/api/health');
  await insertUser(env, { id: 'usr_ana', username: 'ana', email: 'ana@exemplo.com', password: 'ana#Senha-forte1' });
  const token = await login(env, 'ana', 'ana#Senha-forte1');
  return {
    post: (body: object) => call(env, '/api/user/usr_ana/health', { method: 'POST', token, body }),
    sync: (health: object) => call(env, '/api/user/usr_ana/sync', { method: 'PUT', token, body: { health } }),
    sono: async () => (await call(env, '/api/user/usr_ana/data', { token })).json.health.sleep
  };
}

beforeAll(() => { vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 }))); });

describe('sono por dia, no servidor', () => {
  it('grava e devolve o dia; água depois não mexe na noite', async () => {
    const c = await conta(true);
    expect((await c.post({ waterGlasses: 1, sleep: noite('2026-12-28') })).status).toBe(200);
    expect(await c.sono()).toEqual(noite('2026-12-28'));
    await c.post({ waterGlasses: 2, sleep: { bedTime: '01:00', wakeTime: '05:00', logged: false, date: '2026-12-27' } });
    await c.post({ waterGlasses: 3 });
    await c.sync({ waterGlasses: 4, sleep: { bedTime: '01:00', wakeTime: '05:00', logged: false } });
    expect(await c.sono()).toEqual(noite('2026-12-28'));
  });

  it('a noite nova substitui a antiga; a antiga, vinda de aparelho atrasado, não volta', async () => {
    const c = await conta(true);
    await c.post({ waterGlasses: 0, sleep: noite('2026-12-27') });
    await c.sync({ waterGlasses: 0, sleep: noite('2026-12-28', '22:00', '07:00') });
    expect(await c.sono()).toEqual(noite('2026-12-28', '22:00', '07:00'));
    await c.sync({ waterGlasses: 1, sleep: noite('2026-12-27') });
    await c.post({ waterGlasses: 1, sleep: noite(undefined, '02:00') });
    expect(await c.sono()).toEqual(noite('2026-12-28', '22:00', '07:00'));
  });

  it('registro sem dia, ou com dia inválido, volta com dia nulo', async () => {
    const c = await conta(true);
    await c.post({ waterGlasses: 0, sleep: noite("2026-12-28'; DROP") });
    expect(await c.sono()).toEqual({ ...noite(undefined), date: null });
  });

  it('sem a coluna nova, continua gravando como antes e não manda o campo', async () => {
    const c = await conta(false);
    expect((await c.post({ waterGlasses: 1, sleep: noite('2026-12-28') })).status).toBe(200);
    expect(await c.sono()).toEqual(noite(undefined));
    expect((await c.sync({ waterGlasses: 1, sleep: noite('2026-12-29', '21:00') })).status).toBe(200);
    expect(await c.sono()).toEqual(noite(undefined, '21:00'));
  });
});
