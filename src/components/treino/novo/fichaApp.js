/**
 * Ficha guardada no app <-> ficha da tela. Ida e volta sem perder nada: o que a tela não conhece passa adiante intacto.
 * No app a semana começa no domingo (0); na tela, na segunda (0).
 */
import { MUSCLES } from '../musculos.js';
import { metricOf } from '../treinoApi.js';
import { canonDe, exDe, idGuardado, musDe, musLimpos, nomeDe, novoAid, semRepetir } from './exercicios.js';
import { capaDe } from './fichas.js';
import { descansoDe } from './metricas.js';

const diaTela = (d) => (Number(d) + 6) % 7, diaApp = (d) => (d + 1) % 7;
const num = (v, p = 0) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : p; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const ehFoto = (c) => /^(data:image|https?:|blob:|\/)/.test(c || '');
/** A cor nova e o tema antigo mais parecido, para a tela antiga e a Agenda continuarem coerentes. */
const TEMA = { laranja: 'orange', dourado: 'orange', azul: 'blue', verde: 'green', roxo: 'purple', rosa: 'rose' };

/** Exercício da ficha ou da sessão -> linha da tela. */
export function paraItem(ex) {
  const id = canonDe(ex), e = exDe(id), tempo = metricOf(ex) === 'tempo';
  const reps = Math.max(0, Math.round(num(ex.reps))), limpos = musLimpos(ex.primary, ex.secondary), mus = limpos[0].length ? limpos : null, nome = String(ex.name || '').trim();
  return {
    id, aid: String(ex.id || novoAid()), series: Math.max(1, Math.min(30, Math.round(num(ex.sets, 1)) || 1)), reps: tempo ? 0 : Math.max(1, reps), seg: tempo ? Math.max(1, reps) : 0, desc: Math.max(0, Math.round(num(ex.restSec))), kg: Math.max(0, num(ex.weightKg)),
    ...(ex.showWeight === false ? { semCarga: true } : {}), ...(ex.showRestTimer === false ? { semPausa: true } : {}), ...(nome && nome !== e.nome ? { nome } : {}), ...(mus && !igual(mus, e.mus) ? { mus } : {})
  };
}
export function paraTela(w) {
  const itens = semRepetir((w.exercises || []).map(paraItem)), geral = Number.isFinite(w.pausaGeral) ? w.pausaGeral : null, por = {};
  itens.forEach((x, i) => { const auto = w.exercises[i].pausaAuto; if (geral === null || !Number.isFinite(auto)) { if (geral !== null && x.desc !== geral) por[x.id] = x.desc; return; } if (x.desc !== geral) por[x.id] = x.desc; x.desc = auto; });
  return {
    id: w.id, mod: 'forca', nome: w.name || 'Sem nome', sub: w.subtitle || '', dias: [...new Set((w.scheduledDays || []).map(diaTela))], hora: w.scheduledTime || '18:30',
    capa: w.bannerImage || w.capa || capaDe(itens), cor: w.cor || null, desc: { geral, por, entre: Number.isFinite(w.pausaEntre) ? w.pausaEntre : 60 }, antes: w.antes || [], depois: w.depois || [], semanas: [{ itens }], app: w
  };
}
/** Linha da tela -> exercício guardado, por cima do original quando ele existia. */
export function paraExercicio(x, desc, orig) {
  const mus = musDe(x), pausa = descansoDe(x, desc), nome = nomeDe(x), lib = idGuardado(x.id);
  return {
    ...orig, id: x.aid || novoAid(), ...(lib ? { libraryId: orig?.libraryId && canonDe({ ...orig, name: '' }) === x.id.split('#')[0] ? orig.libraryId : lib } : {}), name: nome,
    primary: mus[0], secondary: mus[1], muscle: orig?.muscle || (mus[0][0] ? MUSCLES[mus[0][0]] : ''), sets: x.series, reps: x.seg || x.reps, weightKg: x.kg || 0, restSec: pausa,
    showWeight: !x.semCarga, showRestTimer: !x.semPausa, ...(x.seg ? { metric: 'tempo' } : metricOf({ ...orig, name: nome }) === 'tempo' ? { metric: 'reps' } : {}), pausaAuto: pausa !== x.desc ? x.desc : undefined
  };
}
export function paraApp(f) {
  const orig = f.app || {}, porAid = new Map((orig.exercises || []).map((e) => [String(e.id), e])), foto = ehFoto(f.capa);
  const w = {
    theme: 'orange', ...orig, id: f.id, name: f.nome.trim() || orig.name || 'Sem nome', subtitle: (f.sub || '').trim(), scheduledDays: f.dias.map(diaApp), scheduledTime: f.hora || '18:30',
    bannerImage: foto ? f.capa : '', capa: foto ? undefined : f.capaMinha ? f.capa : orig.capa, cor: f.cor || undefined, pausaGeral: f.desc.geral ?? undefined, pausaEntre: f.desc.entre !== 60 ? f.desc.entre : undefined,
    antes: f.antes?.length ? f.antes : undefined, depois: f.depois?.length ? f.depois : undefined, exercises: f.semanas[0].itens.map((x) => paraExercicio(x, f.desc, porAid.get(x.aid)))
  };
  if (f.cor && f.cor !== orig.cor) w.theme = TEMA[f.cor];
  return JSON.parse(JSON.stringify(w)); // tira os campos vazios, como o servidor faria
}
/** Cada dia da ficha vira uma linha na semana. `id` é da linha, `fid` é da ficha. */
export const ocorrencias = (fichas) => fichas.flatMap((f) => f.dias.map((dia, k) => ({ ...f, id: `${f.id}@${k}`, fid: f.id, dia })));
/** Dias novos de cada ficha depois de mexer nas linhas da semana. */
export function diasDe(fichas, linhas) { return fichas.map((f) => { const dias = [...new Set(linhas.filter((l) => l.fid === f.id).map((l) => l.dia))]; return igual(dias, f.dias) ? f : { ...f, dias }; }); }
/** Linhas já treinadas nesta semana: cada treino feito vale por uma. Primeiro o mesmo dia; senão, a primeira que falta. */
export function feitasNaSemana(linhas, hist, segunda, diaSem) {
  const ok = new Set();
  const sobra = hist.filter((s) => s.quando >= segunda && s.itens.length).filter((s) => { const l = linhas.find((x) => x.fid === s.ficha && x.dia === diaSem(s.quando) && !ok.has(x.id)); if (l) ok.add(l.id); return !l; });
  for (const s of sobra) { const l = linhas.filter((x) => x.fid === s.ficha && !ok.has(x.id)).sort((a, b) => a.dia - b.dia)[0]; if (l) ok.add(l.id); }
  return [...ok];
}
/** Ficha do profissional: mesma tela, sem dia, sem cor própria e sem editar fora do que ele libera. */
export const daAtribuicao = (a) => ({ ...paraTela({ id: `a:${a.id}`, name: a.name, subtitle: '', exercises: a.content?.exercises || [] }), prof: true, atr: a });
export const novaFicha = (o = {}) => ({ id: `wo_${Date.now()}${Math.random().toString(36).slice(2, 5)}`, mod: 'forca', nome: '', sub: '', dias: [], hora: '18:30', capa: 'bracos', cor: null, desc: { geral: null, por: {}, entre: 60 }, antes: [], depois: [], semanas: [{ itens: [] }], app: null, ...o });
export function copia(f) { const itens = f.semanas[0].itens.map((x) => ({ ...x, aid: novoAid() })), o = f.app || {}, de = new Map(f.semanas[0].itens.map((x, i) => [x.aid, itens[i].aid])); return { ...f, id: `wo_${Date.now()}${Math.random().toString(36).slice(2, 5)}`, nome: `${f.nome} (cópia)`.slice(0, 40), dias: [], prof: undefined, atr: undefined, semanas: [{ itens }], app: { ...o, exercises: (o.exercises || []).map((e) => ({ ...e, id: de.get(String(e.id)) || novoAid() })) } }; }
