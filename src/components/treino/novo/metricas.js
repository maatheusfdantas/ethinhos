/** Contas da telemetria. Tudo sai das séries registradas; nada é estimado por sensor. */
import { musDe, nomeDe, porMusculo } from './exercicios.js';
import { diaSem, inicioDoDia } from './util.js';
export const DIA = 864e5, soma = (l, f = (x) => x) => l.reduce((t, x) => t + f(x), 0);
export const series = (s) => (s.itens || []).flatMap((x) => x.feitas.map((q) => ({ ...q, id: x.id, nome: x.nome, plan: x.plan })));
export const volume = (s) => soma(series(s), (q) => q.kg * q.reps);
export const minutos = (s) => Math.round((s.seg || 0) / 60);
export const topo = (s, id) => Math.max(0, ...(s.itens?.find((x) => x.id === id)?.feitas.map((q) => q.kg) || []));
/** Segundos de aquecimento e final. Não são série nem troca de exercício. */
export const preparo = (s) => soma([...(s.antes || []), ...(s.depois || [])], (x) => x.seg || 0);
export function resumo(s) { const q = series(s), trab = soma(q, (x) => x.dur), pausas = q.filter((x) => x.desc); return { volume: volume(s), min: minutos(s), series: q.length, reps: soma(q, (x) => x.reps), trabalho: trab, descanso: soma(q, (x) => x.desc), troca: Math.max(0, s.seg - trab - soma(q, (x) => x.desc) - preparo(s)), preparo: preparo(s), pausa: pausas.length ? Math.round(soma(pausas, (x) => x.desc) / pausas.length) : 0, porMin: s.seg > preparo(s) ? Math.round(volume(s) / ((s.seg - preparo(s)) / 60)) : 0 }; }
export const anterior = (h, s) => h.filter((x) => x.ficha === s.ficha && x.quando < s.quando).at(-1) || null;
export function recordes(h, s) { return (s.itens || []).filter((x) => { const antes = Math.max(0, ...h.filter((y) => y.quando < s.quando).map((y) => topo(y, x.id))); return antes > 0 && topo(s, x.id) > antes; }).map((x) => ({ id: x.id, nome: x.nome, kg: topo(s, x.id), antes: Math.max(...h.filter((y) => y.quando < s.quando).map((y) => topo(y, x.id))) })); }
export const segunda = (t) => { const d = inicioDoDia(t); d.setDate(d.getDate() - diaSem(t)); return d.getTime(); };
export function porSemana(h, f, n = 8, agora = Date.now()) { const s0 = segunda(agora); return Array.from({ length: n }, (_, i) => { const a = new Date(s0); a.setDate(a.getDate() - (n - 1 - i) * 7); const b = new Date(a); b.setDate(b.getDate() + 7); const l = h.filter((x) => x.quando >= a.getTime() && x.quando < b.getTime()); return { ini: a.getTime(), v: f(l), n: l.length, atual: i === n - 1 }; }); }
export function musculosDe(l) { const r = {}; for (const s of l) for (const [k, v] of Object.entries(porMusculo(s.itens))) r[k] = (r[k] || 0) + v; return r; }
export const ultimaVez = (h, k) => h.filter((s) => s.itens.some((x) => musDe(x)[0].includes(k))).at(-1)?.quando || null;
/** Soma acumulada de segunda a domingo, uma camada por semana. A atual para no dia de hoje. */
export function camadasSemana(h, f, n = 6, agora = Date.now()) {
  // O dia de hoje só entra na conta depois de treinado: antes disso, comparar com o mesmo dia já feito seria injusto.
  const s0 = segunda(agora), h0 = diaSem(agora), hoje = h0 && !f(h.filter((x) => x.quando >= s0 + h0 * DIA)) ? h0 - 1 : h0;
  return Array.from({ length: n }, (_, i) => { const a = new Date(s0); a.setDate(a.getDate() - (n - 1 - i) * 7); const b = new Date(a); b.setDate(b.getDate() + 7); const atual = i === n - 1, l = h.filter((x) => x.quando >= a.getTime() && x.quando < b.getTime()); return { ini: a.getTime(), atual, v: Array.from({ length: atual ? hoje + 1 : 7 }, (_x, d) => f(l.filter((x) => diaSem(x.quando) <= d))) }; });
}
/** Soma acumulada do dia 1 ao fim do mês. Só entra mês com registros desde antes de começar, para não comparar com um mês pela metade. */
export function camadasMes(h, f, n = 3, agora = Date.now()) {
  const hj = new Date(agora), d0 = hj.getDate(), prim = h.length ? h[0].quando : Infinity, hoje = d0 > 1 && !f(h.filter((x) => x.quando >= inicioDoDia(agora).getTime())) ? d0 - 1 : d0;
  return Array.from({ length: n }, (_, i) => { const a = new Date(hj.getFullYear(), hj.getMonth() - (n - 1 - i), 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 1), atual = i === n - 1, dias = Math.round((b - a) / DIA), l = h.filter((x) => x.quando >= a.getTime() && x.quando < b.getTime()); return { ini: a.getTime(), atual, v: Array.from({ length: atual ? hoje : dias }, (_x, d) => f(l.filter((x) => new Date(x.quando).getDate() <= d + 1))) }; }).filter((c) => c.atual || prim < c.ini);
}
/** Treinos agrupados por semana, da mais nova para a mais antiga. */
export function semanasDe(h) { const g = []; [...h].reverse().forEach((s) => { const k = segunda(s.quando); if (g.at(-1)?.k !== k) g.push({ k, l: [] }); g.at(-1).l.push(s); }); return g; }
/** Uma descoberta só: primeiro o que tem a ver com o treino de hoje; depois, o que dá para ajustar. */
export function maisUtil(l, ficha) { const ids = (ficha?.semanas[0].itens || []).map((x) => x.id.split('#')[0]), p = l.find((x) => x.k === 'pausa'); return (p && ids.includes(p.id) ? p : l.find((x) => x.id && ids.includes(x.id))) || p || l[0] || null; }
/** Uma camada por treino do exercício: peso movido em cada série. */
export function camadasExercicio(h, id, n = 6) {
  return h.flatMap((s) => { const x = s.itens.find((y) => y.id === id); return x ? [{ ini: s.quando, kg: topo(s, id), v: x.feitas.map((q) => (q.kg ? q.kg * q.reps : q.seg || q.reps)) }] : []; }).slice(-n).map((c, i, l) => ({ ...c, atual: i === l.length - 1 }));
}
/** Frases tiradas dos registros. Cada uma leva o número e a origem; sem dado suficiente, não aparece. */
export function percepcoes(h, agora = Date.now()) {
  const l = [], f = h; if (f.length < 4) return l;
  const dias = [0, 1, 2, 3, 4, 5, 6].map((i) => new Set(f.filter((s) => agora - s.quando < 56 * DIA && diaSem(s.quando) === i).map((s) => inicioDoDia(s.quando).getTime())).size), m = dias.indexOf(Math.max(...dias)), dia = { k: 'dia', num: `${dias[m]} de 8`, txt: `${['segundas', 'terças', 'quartas', 'quintas', 'sextas', 'sábados', 'domingos'][m]} com treino feito`, de: 'Seu dia mais firme nas últimas 8 semanas', v: dias };
  const g = [...new Set(f.flatMap((s) => s.itens.map((x) => x.id)))].map((id) => { const v = f.map((s) => topo(s, id)).filter(Boolean); return { id, de: v[0], para: v.at(-1), v }; }).filter((x) => x.v.length > 2 && x.para > x.de);
  const maior = [...g].sort((a, b) => b.para - b.de - (a.para - a.de))[0]; if (maior) l.push({ k: 'carga', num: `+${fmt(maior.para - maior.de)} kg`, txt: `no ${nomeDe(maior.id).toLowerCase()} em ${maior.v.length} treinos`, de: `De ${fmt(maior.de)} para ${fmt(maior.para)} kg`, v: maior.v, id: maior.id });
  const ex = {}; f.slice(-9).forEach((s) => s.itens.forEach((x) => x.feitas.forEach((q) => { if (q.desc) (ex[x.id] ||= []).push(q.desc - x.plan); }))); const pior = Object.entries(ex).map(([k, v]) => [k, soma(v) / v.length]).sort((a, b) => b[1] - a[1])[0]; if (pior && pior[1] > 12) l.push({ k: 'pausa', num: `${Math.round(pior[1])} s`, txt: `a mais de descanso em ${nomeDe(pior[0]).toLowerCase()}`, de: 'Média dos últimos treinos, contra o planejado', id: pior[0], extra: Math.round(pior[1]) });
  l.push(dia);
  const c = ['peitoral', 'dorsal', 'quadriceps', 'posteriores', 'gluteos', 'abdomen', 'panturrilhas', 'deltoide_lateral', 'biceps', 'triceps'], mu = musculosDe(h.filter((s) => agora - s.quando < 14 * DIA)), menos = c.sort((a, b) => (mu[a] || 0) - (mu[b] || 0))[0]; l.push({ k: 'musculo', num: `${fmt(mu[menos] || 0)} séries`, m: menos, txt: 'em 14 dias, o menor número entre os músculos principais', de: 'Principal conta 1, apoio conta meia' }); return l;
}
export const fmt = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/** Duração prevista com o descanso escolhido. desc: null = automático; por exercício vence o geral. */
export const descansoDe = (x, d) => d.por[x.id] ?? d.geral ?? x.desc;
export const previsto = (itens, d) => Math.round((soma(itens, (x) => x.series * (x.seg || x.reps * 4) + (x.series - 1) * descansoDe(x, d)) + Math.max(0, itens.length - 1) * d.entre) / 60);
