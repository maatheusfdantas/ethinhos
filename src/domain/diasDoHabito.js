/**
 * Em que dias um hábito vale (28/12/2026). Regra única: Painel, Hábitos, Progresso, busca e Treino passam por aqui.
 * "Todo dia", "x por semana" e "x por mês" valem todos os dias: é a pessoa que escolhe em quais cumprir.
 */
const cfg = (h) => (h && typeof h.periodConfig === 'object' && h.periodConfig) || {};
const NOMES = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// Conta em UTC para o horário de verão nunca mudar o dia.
const ms = (iso) => { const [a, m, d] = String(iso).split('-').map(Number); return Date.UTC(a, m - 1, d); };
const isoDe = (t) => new Date(t).toISOString().slice(0, 10);
export const somaDias = (iso, n) => isoDe(ms(iso) + n * 864e5);
const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const numeros = (l) => (Array.isArray(l) ? [...new Set(l.map(Number).filter(Number.isInteger))] : []);

/** Dia em que o hábito foi criado: base para "a cada X dias". */
function criadoEm(h) {
  const t = Date.parse(h?.created_at || h?.createdAt || '') || Number(/^hab_(\d{13})/.exec(h?.id || '')?.[1]);
  return t ? localIso(new Date(t)) : null;
}

/** Dias da semana escolhidos (0 = domingo), ou null quando o hábito não depende deles. */
export function diasEscolhidos(h) {
  const c = cfg(h);
  const tipo = h?.periodType || 'day';
  if (tipo === 'week') return numeros(c.selectedDays).length ? numeros(c.selectedDays) : null;
  if (tipo !== 'day' || c.dayFrequency !== 'weekdays') return null;
  const dias = numeros(c.selectedDays).length ? numeros(c.selectedDays) : numeros(h.repeatDays);
  return dias.length ? dias : null;
}

/** O hábito aparece neste dia (AAAA-MM-DD)? Sem informação suficiente, aparece: nunca some por engano. */
export function valeNoDia(h, iso) {
  const c = cfg(h);
  const tipo = h?.periodType || 'day';
  const data = new Date(ms(iso));
  const semana = diasEscolhidos(h);
  if (semana) return semana.includes(data.getUTCDay());
  const dia = data.getUTCDate();
  if (tipo === 'month' || (tipo === 'day' && c.dayFrequency === 'month_days')) {
    const dias = numeros(c.selectedMonthDays);
    if (!dias.length) return true;
    // dia 31 em mês curto vale no último dia do mês
    const ultimo = new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 0)).getUTCDate();
    return dias.some((d) => Math.min(d, ultimo) === dia);
  }
  if (tipo === 'custom') {
    if (c.customIntervalType === 'even_days') return dia % 2 === 0;
    if (c.customIntervalType === 'odd_days') return dia % 2 === 1;
    const base = criadoEm(h);
    const passo = Math.max(1, Number(c.customIntervalDays) || 2);
    if (!base) return true;
    const n = Math.round((ms(iso) - ms(base)) / 864e5);
    return ((n % passo) + passo) % passo === 0;
  }
  return true;
}

/** Próximo dia, depois de `hoje`, em que o hábito vale. */
export function proximoDia(h, hoje) {
  for (let i = 1; i <= 62; i++) { const d = somaDias(hoje, i); if (valeNoDia(h, d)) return d; }
  return null;
}

/** "amanhã", "na sexta-feira" ou "em 10/01". */
export function quandoVolta(h, hoje) {
  const d = proximoDia(h, hoje);
  if (!d) return '';
  const n = Math.round((ms(d) - ms(hoje)) / 864e5);
  if (n === 1) return 'amanhã';
  const s = new Date(ms(d)).getUTCDay();
  return n < 7 ? `${s === 0 || s === 6 ? 'no' : 'na'} ${NOMES[s]}` : `em ${d.slice(8)}/${d.slice(5, 7)}`;
}

/** Dias da semana em texto: "Toda sexta-feira", "Segunda a sexta", "Seg, qua, sex". */
export function textoDosDias(dias) {
  const l = numeros(dias).sort((a, b) => (a + 6) % 7 - (b + 6) % 7);
  if (!l.length || l.length === 7) return 'Todo dia';
  if (l.length === 1) return `${l[0] === 0 || l[0] === 6 ? 'Todo' : 'Toda'} ${NOMES[l[0]]}`;
  if (l.join() === '1,2,3,4,5') return 'Segunda a sexta';
  if (l.join() === '6,0') return 'Sábado e domingo';
  const t = l.map((d) => CURTOS[d]).join(', ');
  return t[0].toUpperCase() + t.slice(1);
}
