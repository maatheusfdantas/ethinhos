/**
 * Os exercícios que a tela conhece. A base são os 316 do catálogo; entram também os criados pela pessoa,
 * os do espaço de um profissional e os que só existem dentro de uma ficha antiga.
 *
 * Um exercício tem um id só ("canônico"), qualquer que seja a ficha: é o que junta o histórico dele.
 * Repetido na mesma ficha, ganha "#2", "#3"; `base()` devolve o id sem isso.
 */
import { CATALOGO } from './dados/catalogo.js';
import { MUSCULOS } from './dados/musculos-catalogo.js';
import { MUSCLES, normalizeSearch } from '../musculos.js';
import { resolveExerciseWithMuscles } from '../TreinoAtivo.jsx';

export const SEM = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
export const SEML = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

/** Só os músculos que o desenho do corpo tem: uma ficha antiga ou importada pode trazer outro nome. */
export const musLimpos = (p, s) => [p, s].map((l) => (Array.isArray(l) ? l.filter((k) => Object.hasOwn(MUSCLES, k)) : []));

const LONGE = new Set(['cardio', 'alonga']); // entram antes ou depois das séries, não como exercício de séries
const lugares = (c) => (!c.eq.length ? ['c', 'h', 'a'] : c.eq.every((alt) => alt.some((e) => e === 'halter' || e === 'banco')) ? ['h', 'a'] : ['a']);
const partes = (t) => t.split('|').map((l) => (l ? l.split(',') : []));
const chave = (t) => normalizeSearch(t).replace(/[^a-z0-9]+/g, ' ').trim();

const daBase = CATALOGO.filter((c) => !LONGE.has(c.padrao)).map((c) => ({ id: c.id, nome: c.nome, como: c.como.replace(/\.$/, ''), onde: lugares(c), nivel: c.dif, seg: c.seg, mus: partes(MUSCULOS[c.id]) }));
const todos = new Map(daBase.map((e) => [e.id, e]));
const porNome = new Map(daBase.map((e) => [chave(e.nome), e.id]));
const apelidos = new Map(); // nome em inglês e outros, só para a busca

/** Exercícios da lista de reserva da tela antiga, que têm outro id no catálogo. */
const MESMO = { fe_bench_press: 'barbell_bench_press_medium_grip', fe_incline_db_press: 'incline_dumbbell_press', fe_cable_crossover: 'cable_crossover', fe_lat_pulldown: 'wide_grip_lat_pulldown', fe_barbell_row: 'bent_over_barbell_row', fe_deadlift: 'barbell_deadlift', fe_barbell_squat: 'barbell_squat', fe_leg_press: 'leg_press', fe_romanian_deadlift: 'romanian_deadlift', fe_calf_raise: 'standing_calf_raises', fe_shoulder_press: 'dumbbell_shoulder_press', fe_lateral_raise: 'side_lateral_raise', fe_barbell_curl: 'barbell_curl', fe_triceps_pushdown: 'triceps_pushdown_rope_attachment', fe_plank: 'plank' };

let lista = null;
const mudou = () => { lista = null; };
/** Tudo o que dá para pôr numa ficha, do mais simples para o mais difícil. Os da pessoa vêm primeiro. */
export const biblioteca = () => (lista ||= [...todos.values()].filter((e) => !e.solto).sort((a, b) => (b.meu ? 1 : 0) - (a.meu ? 1 : 0) || a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR')));

export const base = (id) => String(id).split('#')[0];
const NADA = { id: '', nome: 'Exercício', como: '', onde: ['a'], nivel: 2, seg: false, mus: [[], []] };
export const exDe = (id) => todos.get(base(id)) || NADA;
const de = (x) => (typeof x === 'string' ? { id: x } : x);
/** Nome e músculos de um item: o que foi escrito na ficha vale mais que o catálogo. */
export const nomeDe = (x) => de(x).nome || exDe(de(x).id).nome;
export const musDe = (x) => de(x).mus || exDe(de(x).id).mus;
export const comoDe = (x) => exDe(de(x).id).como;
export const musculoCurto = (x) => musDe(x)[0].map((k) => MUSCLES[k]).join(' e ');

/** Exercícios criados pela pessoa ou pelo espaço, e nomes em inglês para a busca. */
export function registraServidor(lib) {
  for (const e of lib?.exercicios || []) { const id = e.id.replace(/^fe_/, ''); if (todos.has(id)) apelidos.set(id, [...(e.aliases || []), e.name, e.originalName, e.group, e.equipment].filter(Boolean).join(' ')); }
  for (const e of lib?.personalizados || []) todos.set(e.id, { id: e.id, nome: e.name, como: (e.instructions?.[0] || '').replace(/\.$/, ''), onde: e.equipment ? ['h', 'a'] : ['a', 'h', 'c'], nivel: 1, seg: e.metric === 'tempo', mus: musLimpos(e.primary, e.secondary), meu: true });
  mudou();
}
/** Id canônico de um exercício guardado numa ficha ou numa sessão. O que o catálogo não tem é registrado com o que a ficha sabe. */
export function canonDe(ex) {
  const lib = String(ex.libraryId || '');
  const sem = lib.replace(/^fe_/, '');
  if (lib && todos.has(sem) && !todos.get(sem).solto) return sem;
  if (todos.has(lib) && !todos.get(lib).solto) return lib;
  if (MESMO[lib]) return MESMO[lib];
  const n = chave(ex.name || '');
  if (!lib && porNome.has(n)) return porNome.get(n);
  const id = lib || `nome:${n || 'sem nome'}`;
  if (!todos.has(id)) {
    const r = resolveExerciseWithMuscles(ex, null);
    todos.set(id, { id, nome: ex.name || 'Exercício', como: '', onde: ['a'], nivel: 2, seg: false, mus: musLimpos(r.primary, r.secondary), solto: true });
  }
  return id;
}
/** O id que vai para a ficha guardada, igual ao da biblioteca do servidor. */
export const idGuardado = (id) => { const b = base(id), e = todos.get(b); return b.startsWith('nome:') ? null : e && !e.meu && !e.solto ? `fe_${b}` : b; };
export const casa = (id) => exDe(id).onde.includes('c');
export function combinaBusca(e, q) { const alvo = chave([e.nome, apelidos.get(e.id) || '', ...e.mus.flat().map((k) => MUSCLES[k])].join(' ')); return chave(q).split(' ').every((p) => alvo.includes(p)); }

/** Séries por músculo: principal conta 1, apoio conta meia. */
export function porMusculo(itens) {
  const r = {};
  for (const x of itens) { const n = typeof x.series === 'number' ? x.series : x.feitas?.length || 0, [p, s] = musDe(x); p.forEach((k) => { r[k] = (r[k] || 0) + n; }); s.forEach((k) => { r[k] = (r[k] || 0) + n / 2; }); }
  return r;
}
let nAid = 0;
export const novoAid = () => `ex_${Date.now()}_${(nAid += 1).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Um exercício recém-escolhido: 3 séries de 10, ou 25 segundos quando é por tempo. */
export function novoItem(id) {
  const b = base(id), e = exDe(b);
  return { id: b, aid: novoAid(), series: 3, reps: e.seg ? 0 : 10, seg: e.seg ? 25 : 0, desc: e.seg ? 45 : 75, kg: 0 };
}
/** Repetidos na mesma lista recebem "#2", "#3": cada linha tem a sua chave. */
export function semRepetir(itens) { const n = {}; return itens.map((x) => { const b = base(x.id), k = (n[b] = (n[b] || 0) + 1); return { ...x, id: k > 1 ? `${b}#${k}` : b }; }); }
