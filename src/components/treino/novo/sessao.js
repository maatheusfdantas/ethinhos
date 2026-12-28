/** Treino de força em andamento. Só contas e regras: recebe o estado e o horário, devolve outro estado. */
import { base, casa } from './exercicios.js';
import { descansoDe } from './metricas.js';
import * as P from './preparo.js';

const ESQUECIDO = 20 * 60e3;
const ultimaDe = (hist, id) => { const b = base(id); return [...hist].reverse().find((s) => s.itens.some((x) => x.id === b))?.itens.find((x) => x.id === b)?.feitas || null; };
/** A carga aparece quando há peso anotado, na ficha ou na última vez, ou quando o exercício usa equipamento. A ficha pode mandar esconder. */
const comCargaDe = (x, ult) => !x.seg && !x.semCarga && (x.kg > 0 || !casa(x.id) || !!ult?.some((q) => q.kg));
const novo = (x, hist, desc) => { const ult = ultimaDe(hist, x.id); return { id: x.id, aid: x.aid, ...(x.nome ? { nome: x.nome } : {}), ...(x.mus ? { mus: x.mus } : {}), series: x.series, pede: x.series, reps: x.reps, seg: x.seg || 0, kg: x.kg || 0, plan: x.semPausa ? 0 : descansoDe(x, desc), ...(x.semCarga ? { semCarga: true } : {}), ult, feitas: [], pulado: false, carga: comCargaDe(x, ult) }; };
/** O que já vem preenchido: a carga de hoje, a da última vez ou a da ficha; as repetições da ficha. */
export const sugere = (x) => ({ kg: x.carga ? x.feitas.at(-1)?.kg ?? x.ult?.[0].kg ?? x.kg : 0, reps: x.reps, seg: x.seg ? x.feitas.at(-1)?.seg || x.ult?.[0].seg || x.seg : 0 });
const falta = (x) => !x.pulado && x.feitas.length < x.series;
const proximo = (s) => { for (let k = 1; k <= s.itens.length; k++) { const i = (s.at + k) % s.itens.length; if (falta(s.itens[i])) return i; } return -1; };
const noItem = (s, i, f) => ({ ...s, itens: s.itens.map((x, k) => (k === i ? f(x) : x)) });
const comeca = (s, i, agora) => ({ ...s, at: i, fase: 'serie', serieIni: agora, mao: sugere(s.itens[i]), corr: null, segura: null, toque: agora });

/** `tr~2~leg_press`: leg press no lugar do 3º exercício da ficha. Vai no servidor como chave da série e volta sem perder o sentido. */
export const chaveDaTroca = (ordem, id) => `tr~${ordem}~${base(id)}`.slice(0, 80);
export const lerTroca = (aid) => { const m = /^tr~(\d+)~(.+)$/.exec(aid || ''); return m ? { ordem: +m[1], id: m[2] } : null; };
const ordemDe = (s, x) => lerTroca(x.aid)?.ordem ?? Math.max(0, s.ordem.indexOf(x.aid));

export function criar(ficha, hist, agora) {
  const s = { v: 1, ficha: { id: ficha.id, mod: 'forca', nome: ficha.nome, capa: ficha.capa, cor: ficha.cor, dias: ficha.dias, desc: ficha.desc, ...(ficha.prof ? { prof: true } : {}) }, ini: agora, ordem: ficha.semanas[0].itens.map((x) => x.aid), itens: ficha.semanas[0].itens.map((x) => novo(x, hist, ficha.desc)) };
  const t = { ...comeca(s, 0, agora), ...P.passosDe(ficha) }; return t.antes.length ? P.entra(t, 'antes', 0, agora) : t;
}
const pausa = (s, i, dur, agora) => ({ ...s, at: i, fase: 'pausa', pausaIni: agora, pausaAte: agora + dur * 1000, mao: sugere(s.itens[i]), corr: null, segura: null, toque: agora });
/** Acabaram as séries: vem o final da ficha, se houver e se a pessoa treinou. */
const acaba = (s, agora) => { const t = { ...s, fase: 'fim', corr: null, segura: null, toque: agora }, i = P.pendente(s, 'depois'); return i >= 0 && feitasDe(s) ? P.entra(t, 'depois', i, agora) : t; };
/** Depois do aquecimento, as séries. Depois do final, o resumo; ou as séries que ficaram para trás, se a pessoa adiantou o final. */
export const sai = (s, agora) => { const p = falta(s.itens[s.at]) ? s.at : proximo(s); return p >= 0 ? comeca(s, p, agora) : s.fase === 'aquece' ? acaba(s, agora) : { ...s, fase: 'fim', toque: agora }; };
const segue = (s, agora) => { if (falta(s.itens[s.at])) return s.itens[s.at].plan ? pausa(s, s.at, s.itens[s.at].plan, agora) : comeca(s, s.at, agora); const p = proximo(s); return p < 0 ? acaba(s, agora) : s.ficha.desc.entre && s.itens[s.at].plan ? pausa(s, p, s.ficha.desc.entre, agora) : comeca(s, p, agora); };
export function concluir(s, agora, seg) {
  if (s.fase !== 'serie' || s.itens[s.at].feitas.length >= 30) return s;
  const x = s.itens[s.at], q = { ini: s.segura ?? s.serieIni, fim: agora, kg: x.carga ? s.mao.kg : 0, reps: x.seg ? 0 : s.mao.reps, seg: x.seg ? seg ?? s.mao.seg : 0 };
  return segue(noItem(s, s.at, (y) => ({ ...y, feitas: [...y.feitas, q] })), agora);
}
/** A pausa acabou sozinha? A série começa na hora em que ela terminou, não na hora em que a tela percebeu. */
export const passa = (s, agora) => (s?.fase === 'pausa' && agora >= s.pausaAte ? { ...comeca({ ...s }, s.at, s.pausaAte), mao: s.mao, corr: s.corr, toque: s.toque } : s && P.emPasso(s) ? P.passa(s, agora, sai) : s);
export const venceu = (s, agora) => (s.fase === 'pausa' ? agora >= s.pausaAte : P.venceu(s, agora));
export const pularPausa = (s, agora) => (s.fase === 'pausa' ? { ...comeca(s, s.at, agora), mao: s.mao } : s);
export const maisPausa = (s, d, agora) => (s.fase === 'pausa' ? { ...s, pausaAte: Math.max(agora, s.pausaAte + d * 1000), toque: agora } : s);
export const comMao = (s, o) => ({ ...s, mao: { ...s.mao, ...o } });
export const irPara = (s, i, agora) => comeca(noItem(s, i, (x) => ({ ...x, pulado: false, series: Math.max(x.series, x.feitas.length + 1) })), i, agora);
export function pular(s, agora) { const t = noItem(s, s.at, (x) => ({ ...x, pulado: true })), p = proximo(t); return p < 0 ? acaba(t, agora) : comeca(t, p, agora); }
/** Troca só o que falta: séries já feitas do exercício antigo continuam no registro. A chave da troca diz no lugar de qual exercício ele entrou. */
export function trocar(s, item, hist, agora) {
  const x = s.itens[s.at], y = { ...novo({ ...item, aid: chaveDaTroca(ordemDe(s, x), item.id) }, hist, s.ficha.desc), series: Math.max(1, x.series - x.feitas.length), pede: Math.max(1, x.series - x.feitas.length) }, l = [...s.itens];
  if (x.feitas.length) l.splice(s.at, 1, { ...x, series: x.feitas.length }, y); else l.splice(s.at, 1, y);
  return comeca({ ...s, itens: l }, x.feitas.length ? s.at + 1 : s.at, agora);
}
export const comCarga = (s) => ({ ...noItem(s, s.at, (x) => ({ ...x, carga: true })), mao: { ...s.mao, kg: s.mao.kg || s.itens[s.at].kg || 1 } });
/** Corrigir abre os valores da série feita sem mexer no relógio. */
export const corrige = (s, i) => ({ ...s, corr: s.corr?.i === i ? null : { i, ...s.itens[s.at].feitas[i] } });
export const comCorr = (s, o) => ({ ...s, corr: { ...s.corr, ...o } });
export const guardaCorr = (s) => ({ ...noItem(s, s.at, (x) => ({ ...x, feitas: x.feitas.map((q, k) => (k === s.corr.i ? { ...q, kg: s.corr.kg, reps: s.corr.reps, seg: s.corr.seg } : q)) })), corr: null });
export const apagaSerie = (s) => ({ ...noItem(s, s.at, (x) => ({ ...x, feitas: x.feitas.filter((_, k) => k !== s.corr.i) })), corr: null });
export const encerrar = (s, agora) => ({ ...s, fase: 'fim', corr: null, segura: null, toque: agora });
export const voltaAoTreino = (s, agora) => { const p = falta(s.itens[s.at]) ? s.at : proximo(s); return p < 0 ? irPara(s, s.at, agora) : comeca(s, p, agora); };
export const feitasDe = (s) => s.itens.reduce((t, x) => t + x.feitas.length, 0);
export const parado = (s, agora) => s.fase !== 'fim' && agora - Math.max(s.toque, s.fase === 'pausa' ? s.pausaAte : P.emPasso(s) && s.pIni !== null ? s.pIni + P.atual(s).seg * 1000 : 0) > ESQUECIDO;
/** Volta de um treino esquecido: o tempo parado sai da conta, para trás e para a frente. */
export function retomar(s, agora) {
  const d = agora - s.toque, t = { ...s, ini: s.ini + d, itens: s.itens.map((x) => ({ ...x, feitas: x.feitas.map((q) => ({ ...q, ini: q.ini + d, fim: q.fim + d })) })) };
  return P.emPasso(s) ? { ...t, pIni: null, toque: agora } : comeca(t, s.at, agora);
}
/** Vira registro do histórico, no mesmo formato dos outros treinos. */
export function registro(s) {
  const l = s.itens.flatMap((x, i) => x.feitas.map((q) => ({ ...q, i }))).sort((a, b) => a.ini - b.ini); if (!l.length) return null;
  // Ninguém toca em "começar": o que passa de 6 s por repetição era pausa, não exercício.
  l.forEach((q) => { const teto = (q.seg ? q.seg : q.reps * 6) * 1000; if (q.fim - q.ini > teto) q.ini = q.fim - teto; });
  const t0 = Math.min(s.ini, l[0].ini), r = (t) => Math.round((t - t0) / 1000), porItem = {};
  l.forEach((q, k) => { const n = l[k + 1]; (porItem[q.i] ||= []).push({ ini: r(q.ini), dur: Math.max(1, r(q.fim) - r(q.ini)), desc: n?.i === q.i ? Math.max(0, r(n.ini) - r(q.fim)) : 0, kg: q.kg, reps: q.reps, seg: q.seg }); });
  const itens = Object.keys(porItem).sort((a, b) => porItem[a][0].ini - porItem[b][0].ini).map((i) => ({ id: base(s.itens[i].id), ...(s.itens[i].nome ? { nome: s.itens[i].nome } : {}), ...(s.itens[i].mus ? { mus: s.itens[i].mus } : {}), plan: s.itens[i].plan, meta: { series: s.itens[i].pede ?? s.itens[i].series, reps: s.itens[i].reps, seg: s.itens[i].seg }, feitas: porItem[i] }));
  return { id: s.sid || `r${t0}`, temTempo: !l.some((q) => q.semT), ficha: s.ficha.id, mod: 'forca', nome: s.ficha.nome, quando: t0, itens: junta(itens), seg: Math.max(r(l.at(-1).fim), s.fimP ? r(s.fimP) : 0), ...P.feitos(s), ...(s.sentiu ? { sentiu: s.sentiu } : {}) };
}
const junta = (l) => { const r = []; l.forEach((x) => { const y = r.find((z) => z.id === x.id); if (y) y.feitas.push(...x.feitas); else r.push({ ...x }); }); return r; };
export const passoKg = (kg, d) => { const p = kg < 20 || (kg === 20 && d < 0) ? 1 : 2.5; return Math.max(0, Math.round((kg + d * p) * 4) / 4); };
/** Todas as horas andam junto: o tempo parado some da conta sem mexer na duração das séries. */
const desloca = (s, d) => ({ ...s, ini: s.ini + d, toque: s.toque + d, serieIni: s.serieIni + d, ...(s.pausaIni ? { pausaIni: s.pausaIni + d, pausaAte: s.pausaAte + d } : {}), ...(s.segura ? { segura: s.segura + d } : {}), ...(s.pIni ? { pIni: s.pIni + d } : {}), ...(s.fimP ? { fimP: s.fimP + d } : {}), itens: s.itens.map((x) => ({ ...x, feitas: x.feitas.map((q) => ({ ...q, ini: q.ini + d, fim: q.fim + d })) })) });
/** Parar o treino inteiro: o relógio, a pausa e o passo ficam onde estão até continuar. */
export const pausaTudo = (s, agora) => (s.paradaEm || s.fase === 'fim' ? s : { ...s, paradaEm: agora });
export const continuaTudo = (s, agora) => (s.paradaEm ? { ...desloca(s, Math.max(0, agora - s.paradaEm)), paradaEm: null, toque: agora } : s);
/** O histórico chegou depois de o treino começar: completa a "última vez" sem mexer no que a pessoa já ajustou. */
export function comHist(s, hist) {
  let mudou = false; const itens = s.itens.map((x) => { if (x.ult) return x; const ult = ultimaDe(hist, x.id); if (!ult) return x; mudou = true; return { ...x, ult, carga: x.carga || comCargaDe(x, ult) }; });
  if (!mudou) return s; const a = s.itens[s.at], m = sugere(a), solto = !a.feitas.length && s.mao.kg === m.kg && s.mao.reps === m.reps && s.mao.seg === m.seg;
  return { ...s, itens, mao: solto ? sugere(itens[s.at]) : s.mao };
}
/** Hora do fim de verdade: a última série ou o último passo do final, não a hora em que a pessoa tocou em guardar. */
export const fimDe = (s) => Math.max(0, ...s.itens.flatMap((x) => x.feitas.map((q) => q.fim)), s.fimP || 0) || s.toque;
