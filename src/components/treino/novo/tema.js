/** Tema do app, lido do <html>. */
export const temaAtual = () => document.documentElement.dataset.theme || 'light';
export const ouvirTema = (f) => { const o = new MutationObserver(f); o.observe(document.documentElement, { attributeFilter: ['data-theme'] }); return () => o.disconnect(); };
