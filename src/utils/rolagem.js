/**
 * Ao recarregar, o navegador tentava voltar à posição anterior enquanto o app ainda montava a tela e
 * errava: no celular, a página descia cerca de 100 px a cada recarga. O app passa a abrir sempre no topo.
 */
export function abrirNoTopo(historico = window.history) {
  if (historico && 'scrollRestoration' in historico) historico.scrollRestoration = 'manual';
}
