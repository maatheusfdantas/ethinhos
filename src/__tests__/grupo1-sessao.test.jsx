/**
 * Grupo 1 (26/12/2026): sessão que não pode ser renovada avisa o App; queda de rede não encerra a sessão.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../App.jsx', () => ({ default: () => null }));

const token = (sub, n) => `x.${btoa(JSON.stringify({ sub, n }))}.y`;
const resposta = (status, corpo = {}) => ({ ok: status < 400, status, json: async () => corpo });
let renovar;
let valido;
const nativo = vi.fn(async (url, init) => {
  if (url === '/api/auth/refresh') return renovar(JSON.parse(init.body).refreshToken);
  return resposta(new Headers(init.headers).get('Authorization') === `Bearer ${valido}` ? 200 : 401);
});
const vencida = vi.fn();
const original = window.fetch;

beforeAll(async () => {
  document.body.innerHTML = '<div id="root"></div>';
  window.fetch = nativo;
  window.addEventListener('ethos:sessao-vencida', vencida);
  await import('../main.jsx');
});
afterAll(() => {
  window.removeEventListener('ethos:sessao-vencida', vencida);
  window.fetch = original;
});
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vencida.mockClear();
  valido = 'novo';
  localStorage.setItem('ethos_current_user', JSON.stringify({ id: 'u1' }));
  localStorage.setItem('ethos_access_token', 'velho');
  localStorage.setItem('ethos_refresh_token', token('u1', 1));
});

describe('sessão', () => {
  it('renovação recusada pelo servidor avisa que a sessão venceu', async () => {
    renovar = () => resposta(401);
    await window.fetch('/api/user/u1/data');
    expect(vencida).toHaveBeenCalledTimes(1);
  });
  it('sem internet ou com o servidor fora do ar, a sessão continua', async () => {
    renovar = () => { throw new Error('rede'); };
    await window.fetch('/api/user/u1/data');
    renovar = () => resposta(503);
    await window.fetch('/api/user/u1/data');
    expect(vencida).not.toHaveBeenCalled();
  });
  it('renovação aceita repete o pedido e não avisa', async () => {
    renovar = () => resposta(200, { accessToken: 'novo' });
    expect((await window.fetch('/api/user/u1/data')).status).toBe(200);
    expect(vencida).not.toHaveBeenCalled();
  });
  it('aba antiga usa a renovação mais nova guardada por outra aba', async () => {
    sessionStorage.setItem('ethos_refresh_token', token('u1', 0));
    renovar = (t) => (t === token('u1', 1) ? resposta(200, { accessToken: 'novo' }) : resposta(401));
    expect((await window.fetch('/api/user/u1/data')).status).toBe(200);
    expect(vencida).not.toHaveBeenCalled();
  });
  it('sem ninguém conectado, um 401 não avisa', async () => {
    localStorage.clear();
    await window.fetch('/api/user/u1/data');
    expect(vencida).not.toHaveBeenCalled();
  });
});
