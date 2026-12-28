import { describe, expect, it } from 'vitest';
import { base, canonDe, idGuardado, novoItem, porMusculo, registraServidor, semRepetir } from '../components/treino/novo/exercicios.js';
import { MUSCLES } from '../components/treino/musculos.js';
import { copia, diasDe, feitasNaSemana, novaFicha, ocorrencias, paraApp, paraTela } from '../components/treino/novo/fichaApp.js';
import { moverFicha } from '../components/treino/novo/fichas.js';
import { conteudoDe, deServidor, deSessao, diferencas, extraDe, sincroniza } from '../components/treino/novo/ponte.js';
import * as S from '../components/treino/novo/sessao.js';
import { percepcoes } from '../components/treino/novo/metricas.js';

const T0 = Date.parse('2026-12-21T18:00:00Z'), M = 60e3; // segunda
const antiga = () => ({
  id: 'wo_1', name: 'Pernas e costas', subtitle: 'Força', theme: 'green', bannerImage: '', scheduledDays: [1, 4], scheduledTime: '07:15', campoDesconhecido: { a: 1 },
  exercises: [
    { id: 'ex_1', libraryId: 'fe_leg_press', name: 'Leg Press 45°', primary: ['quadriceps'], secondary: ['gluteos'], muscle: 'Quadríceps', sets: 2, reps: 10, weightKg: 100, restSec: 90, showWeight: true, showRestTimer: true },
    { id: 'ex_2', name: 'Prancha Abdominal Isométrica', sets: 1, reps: 45, weightKg: 0, restSec: 45, showWeight: false, showRestTimer: false },
    { id: 'ex_3', name: 'Movimento Inventado do Zé', primary: ['biceps'], secondary: [], muscle: 'Bíceps', sets: 1, reps: 12, weightKg: 7.5, restSec: 0, showWeight: true, showRestTimer: true, nota: 'fica' }
  ]
});
const sessao = (o = {}) => ({ id: 'sess_1', name: 'Pernas e costas', workoutRef: 'wo_1', assignmentId: null, status: 'em_andamento', startedAt: new Date(T0).toISOString(), endedAt: null, pausedAt: null, elapsedMs: 0, content: conteudoDe(paraTela(antiga())), sets: [], ...o });
const serie = (k, n, kg, reps, seconds = null) => ({ exerciseKey: k, setNo: n, exerciseName: k, metric: 'kg', weightKg: kg, reps, seconds, doneAt: new Date(T0 + n * M).toISOString() });

describe('ficha guardada e ficha da tela', () => {
  it('abrir e guardar sem mexer mantém tudo o que a tela antiga usa', () => {
    const w = antiga(), v = paraApp(paraTela(w));
    for (const k of ['id', 'name', 'subtitle', 'theme', 'bannerImage', 'scheduledDays', 'scheduledTime', 'campoDesconhecido']) expect(v[k]).toEqual(w[k]);
    w.exercises.forEach((e, i) => { for (const k of ['id', 'name', 'sets', 'reps', 'weightKg', 'restSec', 'showWeight', 'showRestTimer']) expect(v.exercises[i][k], `${e.name}: ${k}`).toEqual(e[k]); });
    expect(v.exercises[0].libraryId).toBe('fe_leg_press');
    expect(v.exercises[2].nota).toBe('fica');
  });
  it('a segunda ida e volta não muda mais nada', () => { const v = paraApp(paraTela(antiga())); expect(paraApp(paraTela(v))).toEqual(v); });
  it('prancha vira tempo e o resto, repetições', () => { const [a, b] = paraTela(antiga()).semanas[0].itens; expect([a.reps, a.seg, b.reps, b.seg]).toEqual([10, 0, 0, 45]); });
  it('pausa geral guarda a de cada exercício por trás', () => {
    const f = paraTela(antiga()), g = { ...f, desc: { geral: 60, por: { [f.semanas[0].itens[2].id]: 30 }, entre: 90 } }, w = paraApp(g);
    expect(w.exercises.map((e) => e.restSec)).toEqual([60, 60, 30]);
    const de = paraTela(w); expect(de.desc.geral).toBe(60); expect(de.desc.entre).toBe(90); expect(de.semanas[0].itens[0].desc).toBe(90); expect(de.desc.por[de.semanas[0].itens[2].id]).toBe(30);
  });
  it('ficha nova é entendida pela tela antiga', () => {
    const w = paraApp(novaFicha({ nome: 'Nova', dias: [6], semanas: [{ itens: [novoItem('leg_press')] }] }));
    expect(w).toMatchObject({ name: 'Nova', scheduledDays: [0], theme: 'orange' }); expect(w.exercises[0]).toMatchObject({ libraryId: 'fe_leg_press', sets: 3, reps: 10, showWeight: true });
    expect(w.exercises[0].name).toBeTruthy();
  });
  it('cópia não divide id com a original', () => { const f = paraTela(antiga()), c = paraApp(copia(f)); expect(c.id).not.toBe('wo_1'); expect(c.exercises[2].nota).toBe('fica'); expect(c.exercises.some((e) => ['ex_1', 'ex_2', 'ex_3'].includes(e.id))).toBe(false); });
});

describe('exercícios', () => {
  it('desconhecido continua com o nome e o músculo da ficha', () => { const id = canonDe(antiga().exercises[2]); expect(id.startsWith('nome:')).toBe(true); expect(idGuardado(id)).toBeNull(); });
  it('músculo fora da lista conhecida é ignorado, em vez de derrubar a tela', () => {
    const f = paraTela({ id: 'w', name: 'X', exercises: [{ id: 'e', name: 'Coisa', primary: ['peito', 'biceps'], secondary: ['constructor'], sets: 1, reps: 1 }, { id: 'e2', name: 'Outra', primary: ['nada'], sets: 1, reps: 1 }] });
    expect(Object.keys(porMusculo(f.semanas[0].itens)).filter((k) => !MUSCLES[k])).toEqual([]);
  });
  it('repetido na mesma ficha ganha outra chave', () => { const l = semRepetir([novoItem('leg_press'), novoItem('leg_press')]); expect(l.map((x) => x.id)).toEqual(['leg_press', 'leg_press#2']); expect(base(l[1].id)).toBe('leg_press'); });
  it('o criado pela pessoa entra na lista com o id dele', () => { registraServidor({ exercicios: [], personalizados: [{ id: 'pz_1', name: 'Meu', primary: ['biceps'], secondary: [], metric: 'tempo' }] }); expect(idGuardado('pz_1')).toBe('pz_1'); expect(novoItem('pz_1').seg).toBe(25); });
});

describe('semana', () => {
  const f = paraTela(antiga()), g = { ...f, id: 'wo_2', nome: 'B', dias: [1] }, linhas = ocorrencias([f, g]);
  it('uma ficha com dois dias aparece duas vezes', () => expect(linhas.map((l) => [l.fid, l.dia])).toEqual([['wo_1', 0], ['wo_1', 3], ['wo_2', 1]]));
  it('mudar uma linha muda só aquele dia', () => { const r = moverFicha(linhas, 'wo_1@0', 1); expect(r.troca.fid).toBe('wo_2'); expect(diasDe([f, g], r.fichas).map((x) => x.dias)).toEqual([[1, 3], [0]]); });
  it('não põe a mesma ficha duas vezes no mesmo dia', () => expect(moverFicha(linhas, 'wo_1@0', 3).fichas).toBe(linhas));
  it('cada treino feito vale por um dia só', () => {
    const h = [{ ficha: 'wo_1', quando: T0, itens: [{}] }];
    const dia = () => 0; expect(feitasNaSemana(linhas, h, T0 - M, dia)).toEqual(['wo_1@0']);
    expect(feitasNaSemana(linhas, [...h, { ...h[0], quando: T0 + M }], T0 - M, dia)).toEqual(['wo_1@0', 'wo_1@1']);
  });
});

describe('treino aberto e séries guardadas', () => {
  const nova = (o, h = []) => deSessao(sessao(o), h, T0);
  const conclui = (s, t) => S.concluir(s.fase === 'pausa' ? S.pularPausa(s, t - 1000) : s, t);
  it('concluir manda uma série com carga e repetições', () => {
    const a = nova(), b = conclui(a, T0 + M);
    expect(diferencas(a, b)).toEqual([{ faz: 'serie', corpo: expect.objectContaining({ exerciseKey: 'ex_1', setNo: 1, metric: 'kg', weightKg: 100, reps: 10, seconds: null }) }]);
    expect(diferencas(b, b)).toEqual([]);
  });
  it('desfazer e apagar do meio renumeram sem deixar sobra', () => {
    let s = nova(); s = conclui(s, T0 + M); s = S.comMao(S.pularPausa(s, T0 + 2 * M), { kg: 110 }); s = S.concluir(s, T0 + 3 * M);
    const b = S.apagaSerie(S.corrige({ ...s, at: 0 }, 0)), d = diferencas(s, b);
    expect(d.map((x) => [x.faz, x.corpo.setNo, x.corpo.weightKg])).toEqual([['serie', 1, 110], ['desfazer', 2, undefined]]);
  });
  it('troca vira chave própria e volta em outro aparelho no lugar certo', () => {
    let s = nova(); s = S.trocar(s, novoItem('barbell_squat'), [], T0); const b = conclui(s, T0 + M), [d] = diferencas(s, b);
    expect(d.corpo.exerciseKey).toBe('tr~0~barbell_squat');
    const outro = nova({ sets: [{ ...d.corpo, doneAt: new Date(T0 + M).toISOString() }] });
    expect(outro.itens.map((x) => base(x.id))[0]).toBe('barbell_squat'); expect(outro.itens.length).toBe(3); expect(outro.itens[0].feitas.length).toBe(1);
  });
  it('série feita em outro aparelho entra; sem novidade, o estado é o mesmo objeto', () => {
    const s = nova(); expect(sincroniza(s, sessao(), [], T0 + M)).toBe(s);
    const r = sincroniza(s, sessao({ sets: [serie('ex_1', 1, 80, 8)] }), [], T0 + M); expect(r.itens[0].feitas[0]).toMatchObject({ kg: 80, reps: 8 });
  });
  it('minha própria série de volta do servidor não perde o tempo dela', () => { const s = conclui(nova(), T0 + M), r = sincroniza(s, sessao({ sets: [serie('ex_1', 1, 100, 10)] }), [], T0 + 2 * M); expect(r).toBe(s); });
  it('pausar para o relógio e continuar não estica o treino', () => {
    const s = S.pausaTudo(nova(), T0 + M), c = S.continuaTudo(s, T0 + 31 * M); expect(c.paradaEm).toBeNull(); expect(T0 + 31 * M - c.ini).toBe(M);
  });
  it('o que vai ao servidor volta igual ao que a tela contou', () => {
    let s = nova(), t = T0; for (let k = 0; k < 4 && s.fase !== 'fim'; k++) { t += M; s = conclui(s, t); }
    s = { ...S.encerrar(s, t), sentiu: 'certo' };
    const r = S.registro(s), sets = s.itens.flatMap((x) => x.feitas.map((q, i) => ({ exerciseKey: x.aid, exerciseName: x.nome || x.id, setNo: i + 1, weightKg: q.kg || null, reps: q.seg ? null : q.reps, seconds: q.seg || null })));
    const v = deServidor({ ...sessao(), status: 'concluida', elapsedMs: r.seg * 1000, sets, extra: JSON.parse(JSON.stringify(extraDe(s))) });
    expect(v.temTempo).toBe(true); expect(v.sentiu).toBe('certo'); expect(v.seg).toBe(r.seg);
    expect(v.itens.map((x) => x.feitas)).toEqual(r.itens.map((x) => x.feitas));
  });
  it('treino da tela antiga entra no histórico sem inventar tempo', () => { const v = deServidor({ ...sessao(), status: 'incompleta', elapsedMs: 600000, sets: [serie('ex_1', 1, 100, 10)] }); expect(v.temTempo).toBe(false); expect(v.itens[0].feitas).toEqual([{ ini: 0, dur: 0, desc: 0, kg: 100, reps: 10, seg: 0 }]); expect(v.incompleta).toBe(true); });
});
describe('descobertas', () => {
  it('dois treinos no mesmo dia contam como um dia', () => { const x = (d) => ({ quando: d, itens: [{ id: 'leg_press', plan: 60, series: 1, feitas: [{ kg: 10, reps: 1, desc: 0 }] }] }), dia = 864e5, h = [T0 - 7 * dia, T0 - 7 * dia + M, T0, T0 + M].map(x); expect(percepcoes(h, T0 + 2 * M).find((p) => p.k === 'dia').num).toBe('2 de 8'); });
});
