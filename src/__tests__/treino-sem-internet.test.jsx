/** Etapa 1 do Treino novo: queda de rede em cada ponto do treino, com um servidor de mentira que guarda estado. */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

const srv = { rede: true, perde: 0, sessoes: {}, pedidos: [], recusa: null };
const aberta = () => Object.values(srv.sessoes).find((s) => s.status === 'em_andamento') || null;
const copia = (o) => JSON.parse(JSON.stringify(o));
function atende(url, method, b) {
  const nova = (st) => ({ id: b.id, name: b.name, workoutRef: b.workoutRef, content: b.content, plannedSets: 2, status: st, startedAt: b.startedAt, pausedAt: null, elapsedMs: 0, sets: [] });
  const poe = (s, x) => { s.sets = [...s.sets.filter((y) => !(y.exerciseKey === x.exerciseKey && y.setNo === x.setNo)), x]; };
  if (url.includes('/historico')) return [200, { sessions: Object.values(srv.sessoes).filter((s) => s.status !== 'em_andamento').map((s) => ({ ...s, doneSets: s.sets.length })), exercises: [] }];
  if (url.endsWith('/sessao-aberta')) return [200, { session: aberta() }];
  if (url.includes('/ultimas')) return [200, { last: {} }];
  if (url.endsWith('/completa')) {
    const s = srv.sessoes[b.id] || nova('concluida');
    srv.sessoes[b.id] = Object.assign(s, { status: 'concluida', endedAt: b.endedAt });
    b.sets.forEach((x) => poe(s, x));
    return [201, { session: s }];
  }
  if (url === '/api/treino/sessoes') {
    if (srv.sessoes[b.id]) return [200, { session: srv.sessoes[b.id], resumed: true }];
    if (aberta()) return [200, { session: aberta(), resumed: true }];
    srv.sessoes[b.id] = nova('em_andamento');
    return [201, { session: srv.sessoes[b.id] }];
  }
  const m = url.match(/sessoes\/([^/]+)(\/\w+)?$/);
  if (!m) return [200, {}];
  const s = srv.sessoes[m[1]];
  if (!s) return [404, { error: 'Sessão não encontrada.' }];
  if (!m[2] && method === 'DELETE') { delete srv.sessoes[m[1]]; return [200, {}]; }
  if (m[2] === '/series' && method === 'PUT') poe(s, b);
  if (m[2] === '/series' && method === 'DELETE') s.sets = s.sets.filter((y) => !(y.exerciseKey === b.exerciseKey && y.setNo === b.setNo));
  if (m[2] === '/pausa') s.pausedAt = b.pausado ? b.em : null;
  if (m[2] === '/finalizar') { s.status = s.sets.length >= 2 ? 'concluida' : 'incompleta'; s.endedAt = b.endedAt; }
  return [200, { session: s }];
}
vi.mock('../utils/api', () => ({
  apiFetch: vi.fn(async (url, o = {}) => {
    const b = o.body ? JSON.parse(o.body) : null;
    if (!srv.rede) throw new TypeError('Failed to fetch');
    srv.pedidos.push({ url, method: o.method, b });
    const [status, json] = srv.recusa?.(url) || atende(url, o.method, b);
    if (srv.perde > 0 && o.method !== 'GET') { srv.perde -= 1; throw new TypeError('resposta perdida'); }
    const j = copia(json);
    return { ok: status < 300, status, json: async () => j };
  })
}));

const CH = 'ethos_treino_fila_u1';
const EX = { id: 'ex_1', name: 'Agachamento', sets: 2, reps: 8, weightKg: 40, restSec: 0 };
const FICHA = { name: 'Treino A', workoutRef: 'wo_1', content: { exercises: [EX] } };
const S = (setNo, extra = {}) => ({ exerciseKey: 'ex_1', exerciseName: 'Agachamento', setNo, metric: 'kg', weightKg: 40, reps: 8, ...extra });
let fila;
/** Página recarregada: módulo novo, mesmo localStorage. */
async function abre(conta = 'u1') {
  fila?.usarConta(null);
  vi.resetModules();
  fila = await import('../components/treino/filaTreino');
  fila.usarConta(conta);
  await fila.enviar();
}
const todas = () => Object.values(srv.sessoes);
const guardado = () => JSON.parse(localStorage.getItem(CH));

beforeEach(async () => {
  localStorage.clear();
  Object.assign(srv, { rede: true, perde: 0, sessoes: {}, pedidos: [], recusa: null });
  await abre();
});
afterEach(() => { fila.usarConta(null); });

describe('fila do treino', () => {
  it('sem rede do começo ao fim: um treino, duas séries, uma vez só, com a hora em que foi feito', async () => {
    srv.rede = false;
    const { session } = await fila.iniciar(FICHA);
    await fila.serie(session, S(1));
    await fila.serie(session, S(2));
    const fim = await fila.finalizar(session);
    expect(fim.session).toMatchObject({ status: 'concluida', doneSets: 2 });
    expect(fila.situacao()).toMatchObject({ guardado: true, atual: null });
    expect(todas()).toHaveLength(0);
    srv.rede = true;
    await fila.enviar();
    expect(todas()).toHaveLength(1);
    expect(todas()[0].sets).toHaveLength(2);
    expect(todas()[0].endedAt).toBe(fim.session.endedAt);
    expect(fila.situacao().pendente).toBe(false);
    expect(localStorage.getItem(CH)).toBeNull();
  }, 15000);

  it('queda entre séries, ao desfazer, na pausa e ao encerrar termina igual', async () => {
    const { session } = await fila.iniciar(FICHA);
    await fila.serie(session, S(1));
    srv.rede = false;
    await fila.serie(session, S(2, { weightKg: 50 }));
    await fila.serie(session, S(3));
    await fila.desfazer(session, { exerciseKey: 'ex_1', setNo: 3 });
    expect((await fila.pausa(session, true)).session.pausedAt).toBeTruthy();
    expect(todas()[0].sets).toHaveLength(1);
    srv.rede = true;
    await fila.enviar();
    expect(todas()[0].sets.map((x) => [x.setNo, x.weightKg]).sort()).toEqual([[1, 40], [2, 50]]);
    expect(todas()[0].pausedAt).toBeTruthy();
    srv.rede = false;
    await fila.finalizar(session);
    srv.rede = true;
    await fila.enviar();
    expect(todas()).toHaveLength(1);
    expect(todas()[0].status).toBe('concluida');
  }, 15000);

  it('resposta perdida depois de gravar: reenviar não duplica treino nem série', async () => {
    srv.perde = 1;
    const { session } = await fila.iniciar(FICHA);
    srv.perde = 1;
    await fila.serie(session, S(1));
    srv.perde = 1;
    await fila.finalizar(session);
    srv.perde = 0;
    await fila.enviar();
    expect(todas()).toHaveLength(1);
    expect(todas()[0].sets).toHaveLength(1);
    expect(aberta()).toBeNull();
  }, 15000);

  it('desfazer uma série que o servidor recebeu mas cuja resposta se perdeu', async () => {
    const { session } = await fila.iniciar(FICHA);
    srv.perde = 1;
    await fila.serie(session, S(1));
    await fila.desfazer(session, { exerciseKey: 'ex_1', setNo: 1 });
    await fila.enviar();
    expect(todas()[0].sets).toHaveLength(0);
  }, 15000);

  it('criação recebida com resposta perdida: série desfeita antes do reenvio não sobra', async () => {
    srv.perde = 1;
    const { session } = await fila.iniciar(FICHA);
    srv.rede = false;
    await fila.serie(session, S(1));
    await fila.desfazer(session, { exerciseKey: 'ex_1', setNo: 1 });
    srv.rede = true;
    await fila.enviar();
    expect(todas()).toHaveLength(1);
    expect(todas()[0].sets).toHaveLength(0);
  }, 15000);

  it('recarregar a página com registro pendente não perde nada', async () => {
    srv.rede = false;
    const { session } = await fila.iniciar(FICHA);
    await fila.serie(session, S(1));
    await abre();
    expect(fila.situacao().atual).toMatchObject({ id: session.id, name: 'Treino A' });
    expect(fila.situacao().atual.sets).toHaveLength(1);
    srv.rede = true;
    await fila.enviar();
    expect(todas()[0].sets).toHaveLength(1);
  }, 15000);

  it('dois aparelhos: nada vai para o treino errado; a pessoa escolhe', async () => {
    srv.rede = false;
    const { session } = await fila.iniciar(FICHA);
    await fila.serie(session, S(1));
    srv.sessoes.outra = { id: 'outra', name: 'Treino B', content: { exercises: [EX] }, plannedSets: 2, status: 'em_andamento', startedAt: new Date().toISOString(), elapsedMs: 0, sets: [S(1, { weightKg: 99 })] };
    srv.rede = true;
    await fila.enviar();
    expect(fila.situacao().conflito.id).toBe('outra');
    expect(srv.sessoes.outra.sets[0].weightKg).toBe(99);
    const fechada = await fila.escolher('outro');
    expect(fechada.id).toBe(session.id);
    await fila.enviar();
    expect(srv.sessoes[session.id].sets).toHaveLength(1);
    expect(fila.situacao()).toMatchObject({ conflito: null, atual: { id: 'outra' } });
    expect(srv.sessoes.outra.sets).toHaveLength(1);
  }, 15000);

  it('dois aparelhos: continuar o daqui encerra o outro com o que ele tinha', async () => {
    srv.rede = false;
    const { session } = await fila.iniciar(FICHA);
    await fila.serie(session, S(1));
    srv.sessoes.outra = { id: 'outra', name: 'B', content: {}, plannedSets: 2, status: 'em_andamento', startedAt: new Date().toISOString(), elapsedMs: 0, sets: [S(1)] };
    srv.rede = true;
    await fila.enviar();
    await fila.escolher('este');
    await fila.enviar();
    expect(srv.sessoes.outra.status).toBe('incompleta');
    expect(srv.sessoes[session.id]).toMatchObject({ status: 'em_andamento' });
    expect(srv.sessoes[session.id].sets).toHaveLength(1);
  }, 15000);

  it('outra conta não vê nem envia; a fila espera a dona voltar', async () => {
    srv.rede = false;
    const { session } = await fila.iniciar(FICHA);
    await fila.serie(session, S(1));
    fila.usarConta(null);
    srv.rede = true;
    fila.usarConta('u2');
    await fila.enviar();
    expect(fila.situacao().atual).toBeNull();
    expect(todas()).toHaveLength(0);
    expect(guardado().atual.s.sets).toHaveLength(1);
    fila.usarConta('u1');
    await fila.enviar();
    expect(todas()[0].sets).toHaveLength(1);
    expect(srv.pedidos.filter((p) => p.method !== 'GET').every((p) => p.b.conta === 'u1')).toBe(true);
  }, 15000);

  it('recusa do servidor não apaga nada e pode ser tentada de novo', async () => {
    const { session } = await fila.iniciar(FICHA);
    srv.recusa = (u) => (u.endsWith('/series') ? [400, { error: 'Série inválida.' }] : null);
    await fila.serie(session, S(1));
    expect(fila.situacao().erro).toBe('Série inválida.');
    expect(guardado().atual.s.sets).toHaveLength(1);
    srv.recusa = null;
    await fila.tentarDeNovo();
    expect(todas()[0].sets).toHaveLength(1);
    expect(fila.situacao().erro).toBe('');
  }, 15000);

  it('valor impossível é recusado na hora, sem entrar na fila', async () => {
    const { session } = await fila.iniciar(FICHA);
    await expect(fila.serie(session, S(1, { weightKg: 5000 }))).rejects.toThrow(/Confira os valores/);
    expect(fila.situacao().pendente).toBe(false);
  });

  it('reiniciar sem rede apaga também no servidor quando ela volta', async () => {
    const { session } = await fila.iniciar(FICHA);
    srv.rede = false;
    await fila.descartar(session);
    fila.conferir(srv.sessoes[session.id], fila.marca());
    expect(fila.situacao().atual).toBeNull();
    srv.rede = true;
    await fila.enviar();
    expect(todas()).toHaveLength(0);
  }, 15000);

  it('leitura antiga do servidor não derruba o treino recém-começado', async () => {
    const desde = fila.marca();
    const { session } = await fila.iniciar(FICHA);
    fila.conferir(null, desde);
    expect(fila.situacao().atual.id).toBe(session.id);
  });
});

describe('tela sem internet', () => {
  it('registra, avisa que guardou, conclui com pontos uma vez e mostra no histórico', async () => {
    const { TreinoTab } = await import('../components/treino/TreinoTab');
    const fim = vi.fn();
    render(<TreinoTab workouts={[{ id: 'wo_1', name: 'Treino A', scheduledDays: [], exercises: [{ ...EX, sets: 1 }] }]} setWorkouts={() => {}} user={{ id: 'u1' }} showToast={() => {}} onCompleteWorkout={fim} />);
    await waitFor(() => expect(srv.pedidos.some((p) => p.url.endsWith('/sessao-aberta'))).toBe(true));
    srv.rede = false;
    fireEvent.click(screen.getByRole('button', { name: /Iniciar treino/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Concluir série 1/i }, { timeout: 4000 }));
    expect(await screen.findByText('Guardado neste aparelho.')).toBeTruthy();
    expect(screen.getByTestId('tr-sets-done').textContent).toBe('1');
    const fecha = await screen.findByTestId('tr-all-done');
    await waitFor(() => expect(fecha.querySelector('button').disabled).toBe(false), { timeout: 3000 });
    fireEvent.click(fecha.querySelector('button'));
    fireEvent.click(await screen.findByRole('button', { name: 'Finalizar agora' }));
    await screen.findByText(/Treino concluído/i, {}, { timeout: 4000 });
    fireEvent.click(screen.getByRole('button', { name: /Voltar ao Treino/i }));
    expect(screen.queryByText(/Não foi possível carregar o histórico/)).toBeNull();
    expect(screen.queryByText(/Nenhuma sessão ainda/)).toBeNull();
    srv.rede = true;
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await waitFor(() => expect(todas()).toHaveLength(1));
    expect(todas()[0].sets).toHaveLength(1);
    expect(fim).toHaveBeenCalledTimes(1);
  }, 20000);
});
