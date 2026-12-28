/**
 * Ponte entre a tela e o treino guardado (fila do aparelho e servidor).
 * O servidor guarda séries; a tela guarda também tempos, passos e o que está na mão. Aqui um vira o outro. Funções puras.
 */

import { base, canonDe, exDe, nomeDe, semRepetir } from './exercicios.js';
import { paraExercicio, paraItem } from './fichaApp.js';
import { capaDe } from './fichas.js';
import * as P from './preparo.js';
import * as S from './sessao.js';

/** O que a sessão leva da ficha: os exercícios, como na tela antiga, e o que só a nova usa. */
export function conteudoDe(f) {
  return {
    exercises: f.semanas[0].itens.map((x) => { const e = paraExercicio(x, f.desc, (f.app?.exercises || []).find((y) => String(y.id) === x.aid)); return { id: x.aid, libraryId: e.libraryId || base(x.id), name: e.name, sets: e.sets, reps: e.reps, weightKg: e.weightKg, restSec: e.restSec, showWeight: e.showWeight, showRestTimer: e.showRestTimer, muscle: e.muscle, primary: e.primary, secondary: e.secondary, ...(e.metric ? { metric: e.metric } : {}) }; }),
    ...(f.antes?.length ? { antes: f.antes } : {}), ...(f.depois?.length ? { depois: f.depois } : {}), entre: f.desc.entre, ...(f.cor ? { cor: f.cor } : {})
  };
}
export const refDe = (ses) => ses.workoutRef || (ses.assignmentId ? `a:${ses.assignmentId}` : '');
const ms = (t, p) => { const n = Date.parse(t || ''); return Number.isFinite(n) ? n : p; };
const vale = (q) => ({ kg: q.weightKg > 0 ? q.weightKg : 0, reps: q.seconds ? 0 : q.reps || 0, seg: q.seconds || 0 });
const mesma = (a, b) => a.kg === b.kg && a.reps === b.reps && a.seg === b.seg;
const seriesDe = (ses, aid) => (ses.sets || []).filter((q) => q.exerciseKey === aid).sort((a, b) => a.setNo - b.setNo);
/** Série que veio de fora, sem o tempo dela: vale para carga e repetições, não para as contas de tempo. */
const semTempo = (q) => { const fim = ms(q.doneAt, Date.now()); return { ini: fim - 1000, fim, semT: true, ...vale(q) }; };

/** Ficha que está dentro da sessão. `f` é a ficha de hoje, só para a foto e a cor. */
export function fichaDaSessao(ses, f) {
  const c = ses.content || {}, itens = semRepetir((c.exercises || []).map(paraItem));
  return { id: refDe(ses), mod: 'forca', nome: ses.name, capa: f?.capa || capaDe(itens), cor: f?.cor || c.cor || null, dias: f?.dias || [], desc: { geral: null, por: {}, entre: Number.isFinite(c.entre) ? c.entre : 60 }, antes: c.antes || [], depois: c.depois || [], semanas: [{ itens }], ...(ses.assignmentId ? { prof: true } : {}) };
}
/** Monta o treino da tela a partir da sessão. Serve para começar, para continuar o da tela antiga e o de outro aparelho. */
export function deSessao(ses, hist, agora, f) {
  const ficha = fichaDaSessao(ses, f), ini = ses.pausedAt ? ms(ses.pausedAt, agora) : agora;
  if (!ficha.semanas[0].itens.length) return null;
  let s = { ...S.criar(ficha, hist, ini), sid: ses.id, ini: ini - (ses.elapsedMs || 0) };
  if (ses.sets?.length) s = retoma(comSeries(s, ses, hist), ini);
  return ses.pausedAt ? S.pausaTudo(s, ini) : s;
}
/** Aquecimento fica para trás quando já há série: a pessoa volta direto ao que falta. */
function retoma(s, agora) { const t = { ...s, pIni: null, corr: null, segura: null }, p = t.itens.findIndex((x) => !x.pulado && x.feitas.length < x.series); return p < 0 ? { ...t, fase: 'fim', toque: agora } : { ...t, at: p, fase: 'serie', serieIni: agora, toque: agora, mao: S.sugere(t.itens[p]) }; }

/** As séries da sessão mandam. O que a tela já tinha com o mesmo valor mantém o seu tempo. */
function comSeries(s, ses, hist) {
  const itens = s.itens.map((x) => { const l = seriesDe(ses, x.aid).map((q, i) => (x.feitas[i] && mesma(x.feitas[i], vale(q)) ? x.feitas[i] : semTempo(q))); return l.length === x.feitas.length && l.every((q, i) => q === x.feitas[i]) ? x : { ...x, feitas: l, carga: x.carga || l.some((q) => q.kg) }; });
  // exercício trocado em outro aparelho: entra logo depois do original, com o que faltava
  const tem = new Set(itens.map((x) => x.aid));
  for (const k of new Set((ses.sets || []).map((q) => q.exerciseKey))) {
    if (tem.has(k)) continue; const t = S.lerTroca(k), l = seriesDe(ses, k); if (!l.length) continue;
    const id = t ? t.id : canonDe({ name: l[0].exerciseName }), j = t ? itens.findIndex((x) => x.aid === s.ordem[t.ordem]) : -1, o = itens[j], novo = S.criar({ id: '', nome: '', dias: [], desc: s.ficha.desc, semanas: [{ itens: [{ id, aid: k, series: Math.max(l.length, o ? o.series - o.feitas.length : 1), reps: l[0].reps || 0, seg: l[0].seconds || 0, desc: o?.plan ?? 60, kg: 0 }] }] }, hist, Date.now()).itens[0];
    const y = { ...novo, feitas: l.map(semTempo), carga: novo.carga || l.some((q) => q.weightKg > 0) };
    if (o && !o.feitas.length) itens.splice(j, 1, y); else if (o) itens.splice(j, 1, { ...o, series: o.feitas.length }, y); else itens.push(y);
  }
  return { ...s, itens };
}
/** Traz para a tela o que mudou fora dela: série de outro aparelho, pausa, correção. Sem novidade, devolve o mesmo objeto. */
export function sincroniza(s, ses, hist, agora, f) {
  if (!s || s.sid !== ses.id) return deSessao(ses, hist, agora, f);
  const t = comSeries(s, ses, hist), mudou = t.itens.length !== s.itens.length || t.itens.some((x, i) => x !== s.itens[i]);
  let r = s;
  if (mudou) { const noAt = t.itens.findIndex((x) => x.aid === s.itens[s.at].aid); r = noAt < 0 || (s.fase === 'serie' && t.itens[noAt].feitas.length >= t.itens[noAt].series) || (s.fase === 'fim' && s.itens.length !== t.itens.length) ? retoma(t, agora) : { ...t, at: noAt }; }
  if (ses.pausedAt && !r.paradaEm) r = S.pausaTudo(r, Math.min(agora, ms(ses.pausedAt, agora)));
  else if (!ses.pausedAt && r.paradaEm) r = S.continuaTudo(r, agora);
  return r;
}
/** O que mudou nas séries entre dois momentos, na língua da fila. Reenviar o mesmo não cria série nova. */
export function diferencas(a, b) {
  const l = [], de = (s) => new Map((s?.itens || []).map((x) => [x.aid, x])), A = de(a), B = de(b);
  for (const [aid, x] of B) x.feitas.forEach((q, i) => { const y = A.get(aid)?.feitas[i]; if (!y || !mesma(y, q)) l.push({ faz: 'serie', corpo: { exerciseKey: aid, exerciseName: nomeDe(x).slice(0, 120), setNo: i + 1, metric: q.seg ? 'tempo' : q.kg ? 'kg' : 'reps', weightKg: q.kg || null, reps: q.seg ? null : q.reps, seconds: q.seg || null } }); });
  for (const [aid, x] of A) for (let i = x.feitas.length; i > (B.get(aid)?.feitas.length || 0); i--) l.push({ faz: 'desfazer', corpo: { exerciseKey: aid, setNo: i } });
  return l;
}
/** O que vai junto no fim: tempos de cada série, como foi, aquecimento e final. Só o que foi medido. */
export function extraDe(s) {
  const r = S.registro(s); if (!r) return null;
  const porIni = r.temTempo ? temposDe(s) : null;
  return { ...(porIni ? { series: porIni } : {}), ...(s.sentiu ? { sentiu: s.sentiu } : {}), ...P.feitos(s) };
}
/** [chave, número, começo em segundos, duração, pausa depois]. As contas são as mesmas do registro. */
function temposDe(s) {
  const um = { ...s, itens: s.itens.map((x, i) => ({ ...x, id: `i${i}` })) }, r = S.registro(um);
  return r.itens.flatMap((x) => x.feitas.map((q, k) => [s.itens[+x.id.slice(1)].aid, k + 1, q.ini, q.dur, q.desc]));
}
/** Sessão encerrada -> registro do histórico, no formato que as contas entendem. */
export function deServidor(ses) {
  const ex = ses.content?.exercises || [], ordem = new Map(ex.map((e, i) => [String(e.id), i])), grupos = new Map();
  for (const q of [...(ses.sets || [])].sort((a, b) => a.setNo - b.setNo)) { if (!grupos.has(q.exerciseKey)) grupos.set(q.exerciseKey, []); grupos.get(q.exerciseKey).push(q); }
  const extra = ses.extra || {}, tempo = new Map((extra.series || []).map(([k, n, ...t]) => [`${k}|${n}`, t])), temTempo = tempo.size > 0 && (ses.sets || []).every((q) => tempo.has(`${q.exerciseKey}|${q.setNo}`)), itens = [];
  const lugar = (k) => ordem.get(k) ?? S.lerTroca(k)?.ordem ?? 99;
  for (const [k, l] of [...grupos].sort((a, b) => (temTempo ? tempo.get(`${a[0]}|${a[1][0].setNo}`)[0] - tempo.get(`${b[0]}|${b[1][0].setNo}`)[0] : lugar(a[0]) - lugar(b[0])))) {
    const e = ex[ordem.get(k)], tr = S.lerTroca(k), x = e ? paraItem(e) : { id: tr ? canonDe({ libraryId: tr.id, name: l[0].exerciseName }) : canonDe({ name: l[0].exerciseName }) }, id = base(x.id), nome = l[0].exerciseName;
    const feitas = l.map((q) => { const t = temTempo ? tempo.get(`${k}|${q.setNo}`) : [0, 0, 0]; return { ini: t[0], dur: t[1], desc: t[2], ...vale(q) }; }), ja = itens.find((y) => y.id === id);
    if (ja) ja.feitas.push(...feitas); else itens.push({ id, ...(nome && nome !== exDe(id).nome ? { nome } : {}), ...(x.mus ? { mus: x.mus } : {}), plan: x.desc ?? 60, meta: { series: x.series || l.length, reps: x.reps || 0, seg: x.seg || 0 }, feitas });
  }
  return { id: ses.id, ficha: refDe(ses), mod: 'forca', nome: ses.name, quando: ms(ses.startedAt, 0), seg: Math.round((ses.elapsedMs || 0) / 1000), itens, temTempo, incompleta: ses.status === 'incompleta', ...(extra.antes ? { antes: extra.antes } : {}), ...(extra.depois ? { depois: extra.depois } : {}), ...(extra.sentiu ? { sentiu: extra.sentiu } : {}) };
}
