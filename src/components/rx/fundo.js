import { FUNDOS_VIVOS } from './fundos/lista';

// Estilo do Treino no sistema (decisão do usuário em 27/12/2026): a cor de cada aba e a escolha do fundo em movimento.
// Progresso, Comunidade, Espaços e Perfil ainda são sugestão; os outros foram aprovados.
export const COR_DA_ABA = {
  dashboard: 'roxo', focus: 'roxo', profile: 'roxo',
  habits: 'verde', telemetry: 'verde',
  calendar: 'azul', bad_habits: 'azul', espacos: 'azul',
  workouts: 'laranja', alimentacao: 'rosa', social: 'rosa', notes: 'dourado'
};
export const corDaAba = (id) => COR_DA_ABA[id] || (String(id).startsWith('pro-') ? 'azul' : 'roxo');

// Mesma chave do Treino: uma escolha só para o app inteiro.
const CHAVE = 'treino-fundo';
export const AVISO_FUNDO = 'ethos:fundo';
const menosMovimento = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Sem escolha guardada, o fundo se mexe, menos para quem pediu menos movimento no aparelho. */
export function lerFundo(storage = globalThis.localStorage) {
  try {
    const v = storage?.getItem(CHAVE);
    if (v === 'mexe' || v === 'parado') return v === 'mexe';
  } catch { /* sem armazenamento */ }
  return !menosMovimento();
}
export function salvarFundo(mexe, storage = globalThis.localStorage) {
  try { storage?.setItem(CHAVE, mexe ? 'mexe' : 'parado'); } catch { /* sem armazenamento: vale só nesta visita */ }
  globalThis.dispatchEvent?.(new CustomEvent(AVISO_FUNDO, { detail: mexe }));
}

// Qual fundo aparece (29/12/2026): a luz na cor da aba (padrão) ou um dos fundos em movimento. Fica no navegador, como o tema.
const CHAVE_VIVO = 'ethos_fundo';
export const LUZ = 'luz';
let vivoDaVisita = null; // sem armazenamento, a escolha vale só nesta visita
export function lerFundoVivo(storage = globalThis.localStorage) {
  let v = vivoDaVisita;
  try { v = storage?.getItem(CHAVE_VIVO) || v; } catch { /* sem armazenamento */ }
  return FUNDOS_VIVOS.some((f) => f.id === v) ? v : LUZ;
}
export function salvarFundoVivo(id, storage = globalThis.localStorage) {
  if (id !== LUZ && !FUNDOS_VIVOS.some((f) => f.id === id)) return;
  vivoDaVisita = null;
  try { storage?.setItem(CHAVE_VIVO, id); } catch { vivoDaVisita = id; }
  globalThis.dispatchEvent?.(new CustomEvent(AVISO_FUNDO, { detail: lerFundo() }));
}

// O Treino tem uma cor por tipo de treino: enquanto está aberto, é ela que pinta o fundo e o menu.
export const AVISO_TOM = 'ethos:tom';
let tom = null;
export const lerTom = () => tom;
export function pintarFundo(cor) {
  if (tom === cor) return;
  tom = cor;
  globalThis.dispatchEvent?.(new Event(AVISO_TOM));
}
