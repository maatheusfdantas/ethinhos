/**
 * Fase 5 (decisão do usuário em 20/12/2026): dia mínimo, folga e data de término dos hábitos.
 * Tudo fica no period_config do hábito (sem migração) e nada é apagado:
 * - periodConfig.essencial: o hábito continua na tela num "dia mínimo";
 * - periodConfig.folga: { ate: 'AAAA-MM-DD' | null }: de folga até a data (inclusive) ou até a pessoa voltar;
 * - periodConfig.terminaEm: 'AAAA-MM-DD': depois dessa data o hábito sai de hoje e fica em "Fora de hoje".
 * O dia mínimo vale só para o dia em que foi ligado e fica guardado neste aparelho.
 * Hábitos fora de hoje não entram no registro do dia, então não contam como falha nem quebram a sequência.
 */

import { valeNoDia } from './diasDoHabito';

export const DIA_MINIMO_KEY = 'ethos_dia_minimo_v1';
export const EVENTO_DIA_MINIMO = 'ethos:dia-minimo';

const cfg = (h) => (h && typeof h.periodConfig === 'object' && h.periodConfig) || {};

export const ehEssencial = (h) => Boolean(cfg(h).essencial);

/** 'ativo' | 'folga' | 'encerrado' | 'outroDia' (hoje não é dia dele) | 'minimo' (pausado só hoje pelo dia mínimo). */
export function situacaoDoHabito(h, hoje, diaMinimo = false) {
  const c = cfg(h);
  if (c.terminaEm && String(c.terminaEm) < hoje) return 'encerrado';
  if (c.folga && (!c.folga.ate || String(c.folga.ate) >= hoje)) return 'folga';
  // marcado hoje mesmo fora do dia dele: continua na lista, para não perder o registro
  if (!h?.completed && !valeNoDia(h, hoje)) return 'outroDia';
  // hábito já feito hoje continua contando: o dia mínimo só pausa o que ainda falta
  if (diaMinimo && !c.essencial && !h?.completed) return 'minimo';
  return 'ativo';
}

export function separarHabitos(habits, hoje, diaMinimo = false) {
  const out = { ativos: [], folga: [], encerrados: [], outroDia: [], minimo: [] };
  for (const h of Array.isArray(habits) ? habits : []) {
    const s = situacaoDoHabito(h, hoje, diaMinimo);
    if (s === 'ativo') out.ativos.push(h);
    else if (s === 'folga') out.folga.push(h);
    else if (s === 'encerrado') out.encerrados.push(h);
    else if (s === 'outroDia') out.outroDia.push(h);
    else out.minimo.push(h);
  }
  return out;
}

/** Só os hábitos que valem hoje. Sem nada fora de hoje, devolve a mesma lista. */
export function habitosDeHoje(habits, hoje, diaMinimo = false) {
  if (!Array.isArray(habits)) return habits;
  const { ativos } = separarHabitos(habits, hoje, diaMinimo);
  return ativos.length === habits.length ? habits : ativos;
}

/**
 * Tipo do dia para o registro diário: 'minimo' com o dia mínimo ligado; 'folga' quando a pessoa tem
 * hábitos mas nenhum vale hoje (todos de folga, encerrados ou de outros dias); senão 'normal'.
 */
export function tipoDoDia(habits, habitosHoje, diaMinimo = false) {
  if (diaMinimo) return 'minimo';
  if (Array.isArray(habits) && habits.length > 0 && Array.isArray(habitosHoje) && habitosHoje.length === 0) return 'folga';
  return 'normal';
}

/** Devolve o hábito com o period_config alterado (null apaga a chave). */
export function comConfig(h, patch) {
  const next = { ...cfg(h) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === false) delete next[k];
    else next[k] = v;
  }
  return { ...h, periodConfig: next };
}

const chave = (uid) => `${DIA_MINIMO_KEY}_${uid || 'default'}`;

export function diaMinimoAtivo(uid, hoje) {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(chave(uid)) === hoje;
  } catch {
    return false;
  }
}

export function definirDiaMinimo(uid, dia) {
  try {
    if (dia) localStorage.setItem(chave(uid), dia);
    else localStorage.removeItem(chave(uid));
  } catch {
    // sem armazenamento: o dia mínimo vale só enquanto a tela está aberta
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENTO_DIA_MINIMO));
}

/** Data AAAA-MM-DD em texto curto, ex.: 25/12. */
export const dataCurta = (iso) => {
  const [, m, d] = String(iso || '').split('-');
  return d && m ? `${d}/${m}` : '';
};
