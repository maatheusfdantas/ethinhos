// Tema da interface: escuro (padrão da base v6, aprovada em 19/12/2026) ou claro. Fica no navegador.
const CHAVE = 'ethos_tema';
export const TEMAS = ['claro', 'escuro'];

export function lerTema(storage = globalThis.localStorage) {
  try {
    const t = storage?.getItem(CHAVE);
    return TEMAS.includes(t) ? t : 'escuro';
  } catch {
    return 'escuro';
  }
}

/** Aplica no <html> (data-theme="dark" liga os tokens escuros de roxo.css). */
export function aplicarTema(tema, doc = globalThis.document) {
  if (!doc?.documentElement) return;
  if (tema === 'escuro') doc.documentElement.dataset.theme = 'dark';
  else delete doc.documentElement.dataset.theme;
}

export function salvarTema(tema, storage = globalThis.localStorage) {
  try { storage?.setItem(CHAVE, tema); } catch { /* sem armazenamento: vale só nesta visita */ }
  aplicarTema(tema);
}

// Menu lateral recolhido (só ícones) no computador
const CHAVE_MENU = 'ethos_menu_recolhido';
export function lerMenuRecolhido(storage = globalThis.localStorage) {
  try { return storage?.getItem(CHAVE_MENU) === '1'; } catch { return false; }
}
export function salvarMenuRecolhido(v, storage = globalThis.localStorage) {
  try { storage?.setItem(CHAVE_MENU, v ? '1' : '0'); } catch { /* sem armazenamento */ }
}

// Estilo do menu no computador (28/12/2026): trilho de ícones (padrão), barra no topo ou barra embaixo. Fica no navegador, como o tema.
const CHAVE_ESTILO_MENU = 'ethos_menu_estilo';
export const ESTILOS_MENU = ['trilho', 'topo', 'dock'];
export const AVISO_MENU = 'ethos:menu-estilo';
let menuDaVisita = null; // sem armazenamento, a escolha vale só nesta visita
export function lerEstiloMenu(storage = globalThis.localStorage) {
  let v = menuDaVisita;
  try { v = storage?.getItem(CHAVE_ESTILO_MENU) || v; } catch { /* sem armazenamento */ }
  return ESTILOS_MENU.includes(v) ? v : 'trilho';
}
export function salvarEstiloMenu(v, storage = globalThis.localStorage) {
  if (!ESTILOS_MENU.includes(v)) return;
  menuDaVisita = null;
  try { storage?.setItem(CHAVE_ESTILO_MENU, v); } catch { menuDaVisita = v; }
  globalThis.dispatchEvent?.(new Event(AVISO_MENU));
}
