/** Contas da função especial Rotina: tempo de sempre, esquecimento, voltar, passos marcados juntos e médias. */
import { describe, expect, it } from 'vitest';
import * as R from '../domain/rotina';

const T = new Date(2026, 11, 28, 7).getTime();
const M = 60e3;
const rot = { id: 'r', cron: true, ate: '', passos: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B', opcional: true }, { id: 'c', nome: 'C', previsto: 5 }] };
const vez = (a, b, c) => ({ rid: 'r', dia: '2026-12-01', cron: true, inicio: T, passos: [['a', a], ['b', b], ['c', c]].map(([id, seg]) => ({ id, estado: 'feito', seg })) });
const hist = [vez(120, 60, 300), vez(180, 60, 300), vez(5400, 60, 300)];
const tipos = R.tiposDe(rot, hist);

describe('contas da rotina', () => {
  it('só dá o tempo da rotina quando conhece todos os passos', () => {
    expect(R.somaTipica(rot, [], false)).toBeNull();
    expect(R.tipicoPasso(rot, [], 'c')).toMatchObject({ seg: 300, fonte: 'previsto' });
    expect(R.tipicoPasso(rot, hist, 'a').seg).toBe(180); // um dia de 90 min não puxa a média
  });
  it('mede, pausa e, se a pessoa esqueceu, usa o tempo de sempre fora das médias', () => {
    const s = R.iniciar(rot, T, false);
    R.feito(s, tipos, T + 2 * M);
    R.pausar(s, T + 3 * M); R.pausar(s, T + 13 * M);
    R.feito(s, tipos, T + 13.5 * M);
    expect(s.passos.map((p) => p.seg)).toEqual([120, 90, 0]);
    expect(R.esqueceu(s, tipos, T + 40 * M)).toBe(true);
    R.feito(s, tipos, T + 40 * M);
    const r = R.registro(s);
    expect(r.passos[2]).toMatchObject({ seg: 300, aprox: true });
    expect(R.total(r)).toBe(510);
    expect(R.tipicoPasso(rot, [r], 'c').fonte).toBe('previsto');
  });
  it('voltar devolve o tempo e a ordem pode mudar', () => {
    const s = R.iniciar(rot, T);
    R.feito(s, tipos, T + 2 * M); R.voltar(s, T + 2.5 * M); R.feito(s, tipos, T + 3 * M);
    expect(s.passos[0].seg).toBe(180);
    R.irPara(s, 2, T + 4 * M); R.feito(s, tipos, T + 6 * M);
    expect(s.atual).toBe(1);
    R.feito(s, tipos, T + 7 * M);
    expect(s.passos[1].seg).toBe(120);
    expect(s.fim).toBe(T + 7 * M);
  });
  it('parada por horas é dada como esquecida; a versão curta tira o que pode faltar', () => {
    const s = R.iniciar(rot, T);
    expect(R.abandonada(s, T + 120 * M)).toBe(false);
    expect(R.abandonada(s, T + 240 * M)).toBe(true);
    R.fecharComSempre(s, tipos, T);
    expect(R.total(R.registro(s))).toBe(540);
    expect(R.iniciar(rot, T, true).passos.map((p) => p.id)).toEqual(['a', 'c']);
  });
  it('passos marcados de uma vez repartem o tempo e não ensinam nada', () => {
    const s = R.iniciar(rot, T);
    R.feito(s, tipos, T + 5 * M); R.feito(s, tipos, T + 5 * M + 2000); R.feito(s, tipos, T + 5 * M + 4000);
    R.separarJuntos(s, tipos);
    const r = R.registro(s);
    expect(Math.abs(R.total(r) - 304)).toBeLessThanOrEqual(1);
    expect(r.passos.every((p) => p.junto)).toBe(true);
    expect(R.tipicoPasso(rot, [r], 'a')).toBeNull();
  });
  it('já fiz não muda as medidas', () => {
    const r = R.jaFiz(rot, hist, T, 1080);
    expect(R.total(r)).toBe(1080);
    expect(R.metricas(rot, [...hist, r]).medidas).toBe(3);
  });
  it('lê vários passos de uma frase e diz a que horas começar', () => {
    expect(R.separarPassos('levantar, lavar o rosto e tomar café')).toEqual(['Levantar', 'Lavar o rosto', 'Tomar café']);
    expect(R.horarios({ ate: '08:00' }, 1800, T).comecar).toBe(new Date(2026, 11, 28, 7, 30).getTime());
  });
});
