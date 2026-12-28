/** Regras das fichas: aqui cada linha é um treino em um dia. Funções puras. */
import { previsto, soma } from './metricas.js';
import { porMusculo } from './exercicios.js';

export const DESC0 = { geral: null, por: {}, entre: 60 };
const REGIAO = { pernas: ['quadriceps', 'gluteos', 'posteriores', 'panturrilhas', 'adutores', 'abdutores'], costas: ['dorsal', 'dorso_medio', 'trapezio', 'lombar', 'biceps', 'deltoide_posterior'], bracos: ['peitoral', 'triceps', 'deltoide_anterior', 'deltoide_lateral'] };
/** A foto da ficha de força segue a região que ela mais trabalha. */
export function capaDe(itens) { const v = porMusculo(itens), n = Object.entries(REGIAO).map(([k, l]) => [k, soma(l, (m) => v[m] || 0)]).sort((a, b) => b[1] - a[1])[0]; return n[1] ? n[0] : 'bracos'; }

export function minDe(f, w = 0) {
  const s = f.semanas[Math.min(w, f.semanas.length - 1)];
  return s.itens.length ? previsto(s.itens, f.desc) + soma([...(f.antes || []), ...(f.depois || [])], (x) => x[1]) : 0;
}

/** Muda uma linha de dia. Se o dia já tem ficha, as duas trocam de lugar. A mesma ficha não fica duas vezes no mesmo dia. */
export function moverFicha(linhas, id, dia) {
  const f = linhas.find((x) => x.id === id); if (!f || f.dia === dia || dia < 0 || dia > 6 || linhas.some((x) => x.fid === f.fid && x.dia === dia)) return { fichas: linhas, troca: null };
  const troca = linhas.find((x) => x.dia === dia && !linhas.some((y) => y.fid === x.fid && y.dia === f.dia)) || null;
  return { fichas: linhas.map((x) => (x.id === id ? { ...x, dia } : x.id === troca?.id ? { ...x, dia: f.dia } : x)), troca };
}
export const mudarPosicao = (l, de, para) => { const a = [...l], [x] = a.splice(de, 1); a.splice(para, 0, x); return a; };
/** Primeiro dia sem ficha, de preferência com um dia de folga antes. */
export function diaLivre(ocupados) { return [0, 2, 4, 1, 3, 5, 6].find((d) => !ocupados.includes(d)) ?? 0; }
/** Próximo treino que ainda não foi feito, a partir de hoje. */
export function proxima(fichas, hoje, feitas) { for (let k = 0; k < 14; k++) { const d = (hoje + k) % 7, f = fichas.find((x) => x.dia === d && !(hoje + k < 7 && feitas.includes(x.id))); if (f) return { f, k, d }; } return null; }
/** Os próximos treinos depois de hoje, de qualquer modalidade, na ordem em que chegam. */
export function proximas(fichas, hoje, feitas, n = 3) { const l = []; for (let k = 1; k < 7; k++) { const d = (hoje + k) % 7; fichas.filter((x) => x.dia === d && !(hoje + k < 7 && feitas.includes(x.id))).forEach((f) => l.push({ f, k, d })); } return l.slice(0, n); }
