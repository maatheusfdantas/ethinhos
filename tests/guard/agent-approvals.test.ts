// @vitest-environment node
/** Aprovações do usuário que chegam ao GitHub (pedido do usuário em 28/12/2026). */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { approvalsFile, evaluate, validApprovals } from '../../scripts/agent-guard.mjs';

const branch = 'agent/teste-20261228';
const A = 'src/components/A.jsx';
const reg = (o = {}) => ({ tipo: 'large-removal', arquivo: A, linhas: 300, aprovadoPor: 'usuário: aprovo a redução', ...o });
const big = (deleted = 300) => ({ status: 'M', path: A, added: 1, deleted, oldLines: 400 });
const ci = (approvals: unknown[], changes: unknown[] = [big()]) => evaluate({ changes, scope: null, cfg: { dirs: ['src/components'] }, isAgentBranch: true, ci: true, approvals } as never);

describe('regra da aprovação registrada', () => {
  it('sem registro o GitHub continua barrando; com registro passa e mostra', () => {
    expect(ci([]).errors.join()).toMatch(/Remoção muito grande/);
    const r = ci([reg()]);
    expect(r.errors).toEqual([]); expect(r.used).toHaveLength(1);
  });
  it('uma linha a mais do que o aprovado volta a barrar', () => {
    expect(ci([reg()], [big(301)]).errors.join()).toMatch(/maior que a aprovada/);
  });
  it('aprovar um arquivo não aprova outro, e aprovar redução não aprova apagar', () => {
    expect(ci([reg({ arquivo: 'src/components/B.jsx' })]).errors).toHaveLength(1);
    const del = { status: 'D', path: A, added: 0, deleted: 400, oldLines: 400 };
    expect(ci([reg()], [del]).errors.join()).toMatch(/arquivo protegido/);
    expect(ci([reg({ tipo: 'delete' })], [del]).errors).toEqual([]);
  });
  it('não aprova regras, segredos nem dependências', () => {
    const r = evaluate({ changes: [{ status: 'M', path: 'AGENTS.md', added: 1, deleted: 0, oldLines: 9 }, { status: 'A', path: '.env', added: 1, deleted: 0, oldLines: 0 }], scope: null, cfg: {}, isAgentBranch: true, ci: true, depsAdded: ['x'], approvals: [reg({ arquivo: 'AGENTS.md' }), reg({ arquivo: '.env' })] } as never);
    expect(r.errors).toHaveLength(3);
  });
  it('registro de outra branch, com curinga, sem frase ou sem linhas não vale', () => {
    const v = (a: unknown, b = branch) => validApprovals({ branch: b, aprovacoes: [a] }, branch);
    expect(v(reg())).toHaveLength(1);
    expect(v(reg(), 'agent/outra')).toEqual([]);
    for (const ruim of [reg({ arquivo: 'src/**' }), reg({ aprovadoPor: 'ok' }), reg({ linhas: undefined }), reg({ linhas: '300' }), null]) expect(v(ruim)).toEqual([]);
    expect(validApprovals(null, branch)).toEqual([]);
  });
});

describe('do comando até a checagem do GitHub', () => {
  // Sem as variáveis GIT_*, para nunca agir no repositório real quando roda dentro de um hook.
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))), GITHUB_HEAD_REF: branch };
  let dir = '';
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const node = (script: string, ...a: string[]) => {
    try { return { code: 0, out: execFileSync('node', [resolve('scripts', script), ...a], { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; } catch (e: any) { return { code: e.status, out: String(e.stdout) + String(e.stderr) }; }
  };
  beforeEach(() => {
    dir = realpathSync(mkdtempSync(join(tmpdir(), 'ethos-aprov-')));
    git('init', '-q', '-b', 'main');
    expect(realpathSync(git('rev-parse', '--show-toplevel').trim())).toBe(dir);
    git('config', 'user.email', 't@t'); git('config', 'user.name', 't');
    mkdirSync(join(dir, 'src/components'), { recursive: true });
    writeFileSync(join(dir, '.gitignore'), '.agent-scope.json\n');
    writeFileSync(join(dir, '.agent-protected.json'), JSON.stringify({ dirs: ['src/components'] }));
    writeFileSync(join(dir, A), Array.from({ length: 400 }, (_, i) => `// linha ${i}`).join('\n') + '\n');
    git('add', '-A'); git('commit', '-q', '-m', 'base');
    git('update-ref', 'refs/remotes/origin/main', 'HEAD'); git('checkout', '-q', '-b', branch);
    node('agent-scope.mjs', 'init', 'teste', A);
    writeFileSync(join(dir, A), Array.from({ length: 100 }, (_, i) => `// linha ${i}`).join('\n') + '\n');
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const checar = () => node('agent-guard.mjs', '--range', 'origin/main', '--ci');

  it('barra sem aprovação; com o comando e o commit, passa e mostra a frase; mais linhas, barra de novo', () => {
    git('commit', '-qam', 'reduz');
    expect(checar().code).toBe(1);
    expect(node('agent-scope.mjs', 'allow-large-removal', A, '--aprovado-por', 'usuário: aprovo a redução').code).toBe(0);
    expect(JSON.parse(readFileSync(join(dir, approvalsFile(branch)), 'utf8')).aprovacoes[0].linhas).toBe(300);
    git('add', '-A');
    expect(node('agent-guard.mjs', '--staged').code).toBe(0);
    git('commit', '-qm', 'registro');
    rmSync(join(dir, '.agent-scope.json')); // o GitHub não tem o arquivo local
    const ok = checar();
    expect(ok.code).toBe(0); expect(ok.out).toMatch(/::warning.*usuário: aprovo a redução/);
    writeFileSync(join(dir, A), '// vazio\n'); git('commit', '-qam', 'reduz mais');
    expect(checar().out).toMatch(/maior que a aprovada/);
  });
  it('o comando recusa sem frase do usuário e com curinga, e não grava nada', () => {
    expect(node('agent-scope.mjs', 'allow-large-removal', A).code).toBe(2);
    expect(node('agent-scope.mjs', 'allow-delete', 'src/**', '--aprovado-por', 'usuário: aprovo').code).toBe(2);
    expect(existsSync(join(dir, '.agent-approvals'))).toBe(false);
  });
});
