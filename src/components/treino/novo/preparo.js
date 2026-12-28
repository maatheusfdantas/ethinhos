/** Aquecimento e final guiados. Só contas e regras: recebe o estado do treino e o horário, devolve outro estado.
 *  Fase 'aquece' anda por s.antes; fase 'solta' anda por s.depois. s.pIni é a hora em que o relógio do passo começou, ou nulo se está parado. */
import { CATALOGO } from './dados/catalogo.js';
import { MUSCULOS } from './dados/musculos-catalogo.js';
import { casa, musDe as musItem, nomeDe, porMusculo } from './exercicios.js';

const porNome = (n) => CATALOGO.find((c) => c.nome === n), musDe = (id) => MUSCULOS[id].split('|').map((l) => (l ? l.split(',') : []));
const UM_LADO = new Set(['hamstring_stretch', 'quad_stretch', 'calf_stretch_hands_against_wall', 'kneeling_hip_flexor', 'triceps_stretch', 'worlds_greatest_stretch', 'n_alpeito', 'n_alombro']);
const PERNA = musDe('walking_treadmill');
const novo = (o) => ({ nome: '', como: '', seg: 0, lados: false, auto: false, mus: PERNA, fez: 0, ok: false, feito: false, ...o });
const estica = (n) => { const c = porNome(n) || porNome('Alongamento completo de mobilidade'); return novo({ nome: n, como: c.como, seg: 60, lados: UM_LADO.has(c.id), auto: true, mus: musDe(c.id) }); };
function leve(x, seg) {
  const corpo = casa(x.id);
  return novo({ nome: nomeDe(x), sobre: 'Uma série leve de', como: x.seg ? 'Segure pouco tempo, só para sentir a posição.' : corpo ? 'Devagar, parando bem antes de cansar.' : 'Com pouco ou nenhum peso, devagar.', leve: x.seg ? '10 s' : `${Math.min(10, x.reps)}`, un: x.seg ? 'segurando leve' : 'repetições leves', prev: seg, mus: musItem(x) });
}
/** Cada linha de "antes" e "depois" da ficha vira um ou mais passos. A soma dos tempos é a da ficha. */
function passos([txt, min, o], f) {
  if (o?.t === 'geral') { const x = / e uma série/.test(txt) ? f.semanas[0].itens?.[0] : null, fim = min >= 2 ? 60 : 30, [nome] = txt.split(' e uma série'); return [novo({ nome, seg: min * 60 - (x ? fim : 0), como: /Bicicleta/.test(nome) ? 'Pedale leve. Ainda dá para conversar.' : /Esteira/.test(nome) ? 'Caminhe leve. Ainda dá para conversar.' : 'Suba os joelhos num ritmo leve e solte os braços.' }), ...(x ? [leve(x, fim)] : [])]; }
  if (o?.t === 'alonga') return o.l.map(estica);
  if (o?.t === 'calma') {
    const v = Object.entries(porMusculo(f.semanas[0].itens)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
    return [...o.l.map(estica), novo({ nome: 'Respirar', como: 'Puxe o ar pelo nariz e solte devagar, até o corpo acalmar.', seg: (min - o.l.length) * 60, auto: true, mus: [v, []] })];
  }
  return [novo({ nome: txt, como: 'Num ritmo em que ainda dá para conversar.', seg: min * 60 })];
}
export const passosDe = (f) => ({ antes: (f.antes || []).flatMap((x) => passos(x, f)), depois: (f.depois || []).flatMap((x) => passos(x, f)) });

export const emPasso = (s) => s.fase === 'aquece' || s.fase === 'solta';
export const grupo = (s) => (s.fase === 'aquece' ? 'antes' : 'depois');
export const atual = (s) => s[grupo(s)][s.pas];
export const pendente = (s, g) => (s[g] || []).findIndex((x) => !x.ok);
/** Milissegundos já feitos e os que faltam no passo atual. */
export const conta = (s, agora) => atual(s).fez + (s.pIni === null ? 0 : Math.max(0, agora - s.pIni));
export const falta = (s, agora) => Math.max(0, atual(s).seg * 1000 - conta(s, agora));
export const segundoLado = (s, agora) => atual(s).lados && conta(s, agora) >= atual(s).seg * 500;
const troca = (s, o) => ({ ...s, [grupo(s)]: s[grupo(s)].map((x, i) => (i === s.pas ? { ...x, ...o } : x)) });
export const entra = (s, g, i, agora) => ({ ...s, fase: g === 'antes' ? 'aquece' : 'solta', pas: i, pIni: null, toque: agora });
export const inicia = (s, agora) => (s.pIni === null && atual(s).seg ? { ...s, pIni: agora, toque: agora } : s);
export const para = (s, agora) => (s.pIni === null ? s : { ...troca(s, { fez: conta(s, agora) }), pIni: null, toque: agora });
export const ajusta = (s, d, agora) => (falta(s, agora) + d * 1000 < 5000 ? s : { ...troca(s, { seg: atual(s).seg + d }), toque: agora });
/** Fecha o passo e abre o seguinte. Só o alongamento emenda sozinho. Quem decide o que vem depois do último é o esporte, em "sai". */
function fecha(s, o, agora, sai) {
  const andava = s.pIni !== null, t = { ...troca(s, { ...o, ok: true }), pIni: null, toque: agora }, g = grupo(s), i = pendente(t, g), fim = g === 'depois' && (o.fez || o.feito) ? { fimP: agora } : {};
  if (i < 0) return sai({ ...t, ...fim }, agora); const n = t[g][i]; return { ...t, ...fim, pas: i, pIni: andava && n.auto && atual(s).auto ? agora : null };
}
export const pronto = (s, agora, sai) => fecha(s, { feito: true }, agora, sai);
export const pula = (s, agora, sai) => { const fez = conta(s, agora); return fecha(s, { fez, feito: fez >= 10e3 }, agora, sai); };
/** Pula tudo o que falta deste grupo, guardando o tempo já feito. */
export function tudo(s, agora, sai) { let r = s; const f = s.fase, g = grupo(s); r = para(r, agora); r = { ...r, [g]: r[g].map((x) => (x.ok ? x : { ...x, ok: true, feito: x.fez >= 10e3 })), ...(g === 'depois' && atual(r).fez >= 10e3 ? { fimP: agora } : {}) }; return sai({ ...r, fase: f }, agora); }
/** Fecha os passos que já acabaram. Se a tela dormiu, pode passar por vários. */
export function passa(s, agora, sai) { let r = s; while (emPasso(r) && r.pIni !== null && conta(r, agora) >= atual(r).seg * 1000) { const total = atual(r).seg * 1000; r = fecha(r, { fez: total, feito: true }, r.pIni + total - atual(r).fez, sai); } return r; }
export const venceu = (s, agora) => emPasso(s) && s.pIni !== null && falta(s, agora) <= 0;
/** Voltar a um passo pulado pela lista. */
export const irPasso = (s, g, i, agora) => entra({ ...s, [g]: s[g].map((x, k) => (k === i ? { ...x, ok: false } : x)) }, g, i, agora);
export const feitoEm = (s, agora) => [...(s.antes || []), ...(s.depois || [])].reduce((t, x) => t + x.fez, 0) + (emPasso(s) && s.pIni !== null ? Math.max(0, agora - s.pIni) : 0);
/** O que vai para o registro: só o que foi feito. Série leve entra sem tempo. */
export function feitos(s) { const r = {}; for (const g of ['antes', 'depois']) { const l = (s[g] || []).filter((x) => x.feito).map((x) => ({ nome: x.leve ? `${x.nome}, série leve` : x.nome, seg: x.leve ? null : Math.round(x.fez / 1000) })); if (l.length) r[g] = l; } return r; }
