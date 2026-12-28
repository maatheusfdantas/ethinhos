// @vitest-environment node
/**
 * Partida do servidor (28/12/2026): cada instância nova fazia 40 idas ao banco antes da primeira resposta
 * (38 ALTER TABLE sempre recusados). Agora confere o esquema numa consulta e só cria o que falta.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, insertUser, login, makeEnv } from '../helpers/api';
import { applyMigrations, FakeD1Database } from '../helpers/d1';

/** Conta as idas ao banco: cada first/all/run é uma; um batch inteiro também é uma. */
class BancoContado extends FakeD1Database {
  idas: string[] = [];
  private contar(st: ReturnType<FakeD1Database['prepare']>): ReturnType<FakeD1Database['prepare']> {
    const alvo = st as unknown as Record<string, unknown>;
    for (const m of ['first', 'all', 'run'] as const) {
      const original = (st[m] as (...a: unknown[]) => unknown).bind(st);
      alvo[m] = (...a: unknown[]) => { this.idas.push(st.sql); return original(...a); };
    }
    const bind = st.bind.bind(st);
    alvo.bind = (...v: unknown[]) => this.contar(bind(...v));
    return st;
  }
  override prepare(sql: string) { return this.contar(super.prepare(sql)); }
  override async batch(sts: Parameters<FakeD1Database['batch']>[0]) { this.idas.push(`batch de ${sts.length}`); return super.batch(sts); }
}

const colunas = (db: FakeD1Database, t: string) => (db.raw.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);
/** Módulo novo = instância nova do servidor (d1Initialized volta a false). */
const acordar = async (DB: BancoContado, extra = {}) => {
  vi.resetModules();
  const { ensureDatabaseReady } = await import('../../functions/api/_lib/db.js');
  DB.idas = [];
  await ensureDatabaseReady({ DB, ...extra });
  return DB.idas;
};

describe('partida do servidor', () => {
  let DB: BancoContado;
  beforeEach(() => { DB = new BancoContado(); });

  it('com o banco pronto, faz uma única consulta e nenhuma alteração', async () => {
    await acordar(DB);
    const idas = await acordar(DB);
    expect(idas).toHaveLength(1);
    expect(idas[0]).toMatch(/^SELECT name, sql FROM sqlite_master/);
  });

  it('com o banco das migrações oficiais, não tenta alterar nada', async () => {
    applyMigrations(DB);
    await acordar(DB);
    const idas = await acordar(DB);
    expect(idas).toHaveLength(1);
  });

  it('na mesma instância, a segunda chamada não vai ao banco', async () => {
    await acordar(DB);
    const { ensureDatabaseReady } = await import('../../functions/api/_lib/db.js');
    DB.idas = [];
    await ensureDatabaseReady({ DB });
    expect(DB.idas).toEqual([]);
  });

  it('banco vazio: cria as tabelas com todas as colunas', async () => {
    await acordar(DB);
    expect(colunas(DB, 'users')).toEqual(expect.arrayContaining(['email_verified', 'bio', 'page_preferences', 'weight']));
    expect(colunas(DB, 'habits')).toEqual(expect.arrayContaining(['done_date', 'completion_style', 'subclass_id']));
    expect(colunas(DB, 'events')).toEqual(expect.arrayContaining(['priority', 'conflict_policy', 'energy_level']));
    expect(colunas(DB, 'friends').length).toBeGreaterThan(0);
  });

  it('banco antigo: acrescenta só a coluna que falta e mantém os dados', async () => {
    await acordar(DB);
    DB.raw.exec("INSERT INTO tags (id, user_id, name, color, bg) VALUES ('t1', 'u1', 'Casa', '#fff', '#000')");
    DB.raw.exec('ALTER TABLE tags DROP COLUMN icon');
    DB.raw.exec('DROP TABLE friends');
    const idas = await acordar(DB);
    expect(idas.filter((s) => s.startsWith('ALTER'))).toEqual(["ALTER TABLE tags ADD COLUMN icon TEXT NOT NULL DEFAULT 'Bookmark'"]);
    expect(idas).toContain('batch de 1');
    expect(DB.raw.prepare('SELECT name, icon FROM tags').get()).toMatchObject({ name: 'Casa', icon: 'Bookmark' });
    expect(colunas(DB, 'friends').length).toBeGreaterThan(0);
  });

  it('cria o administrador inicial só com senha definida e banco sem usuários', async () => {
    await acordar(DB);
    expect(DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get()).toMatchObject({ n: 0 });
    expect((await acordar(DB, { ADMIN_INITIAL_PASSWORD: 'senha-so-de-teste-1' })).some((s) => s.startsWith('INSERT'))).toBe(true);
    expect(DB.raw.prepare('SELECT username FROM users').all()).toEqual([expect.objectContaining({ username: 'admin' })]);
    expect((await acordar(DB, { ADMIN_INITIAL_PASSWORD: 'senha-so-de-teste-1' })).some((s) => s.startsWith('INSERT'))).toBe(false);
  });
});

describe('abertura do app', () => {
  it('traz os dados da pessoa em duas idas ao banco, sem dados de outra conta', async () => {
    const DB = new BancoContado();
    applyMigrations(DB);
    const env = makeEnv({ DB });
    await call(env, '/api/system/modules');
    await insertUser(env, { id: 'usr_a', username: 'ana', email: 'ana@x.com', password: 'Senha#123456' });
    DB.raw.exec("INSERT INTO habits (id, user_id, title, category, icon_name, created_at) VALUES ('h1', 'usr_a', 'Ler', 'Casa', 'Book', '2026-12-28'), ('h2', 'usr_b', 'De outra pessoa', 'Casa', 'Book', '2026-12-28')");
    DB.raw.exec("INSERT INTO tags (id, user_id, name, color, bg) VALUES ('t1', 'usr_a', 'Casa', '#fff', '#000')");
    const token = await login(env, 'ana', 'Senha#123456');
    DB.idas = [];
    const r = await call(env, '/api/user/usr_a/data', { token });
    expect(r.status).toBe(200);
    expect(DB.idas).toHaveLength(2);
    expect(r.json.habits.map((h: { title: string }) => h.title)).toEqual(['Ler']);
    expect(r.json.tags.map((c: { name: string }) => c.name)).toContain('Casa');
    expect(r.json.user).toMatchObject({ id: 'usr_a', username: 'ana' });
    expect(r.json.health.waterGlasses).toBe(0);
    expect(r.json.badHabits).toEqual([]);
  });
});
