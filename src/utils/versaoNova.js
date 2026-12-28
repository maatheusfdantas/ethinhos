/**
 * Descobre se o site publicou uma versão nova enquanto esta aba estava aberta.
 * Cada publicação muda o nome dos arquivos principais; basta comparar os que esta aba carregou
 * com os que a página inicial entrega agora. Não usa servidor nem banco.
 */
const ARQUIVO = /\/assets\/[^"'\s>]+\.(?:js|css)/g;
const MIN = 60_000;
export const INTERVALO = 10 * MIN;
export const CONFIRMAR = 20_000;
export const LEMBRAR = 4 * 60 * MIN;

/** Assinatura da versão descrita por uma página, ou '' se ela não for a do Ethos (sem internet, login do Wi-Fi, modo de desenvolvimento). */
export function assinatura(html) {
  const nomes = [...new Set(String(html).match(ARQUIVO) || [])].sort();
  return nomes.some((n) => n.endsWith('.js')) ? nomes.join('|') : '';
}

// Lida uma vez, ao abrir: depois o próprio app acrescenta outros arquivos à página.
const DESTA_ABA = typeof document === 'undefined' ? '' : assinatura(document.head?.innerHTML + document.body?.innerHTML);

async function noSite() {
  try {
    const r = await fetch('/', { cache: 'no-store', credentials: 'same-origin' });
    return r.ok ? assinatura(await r.text()) : '';
  } catch { return ''; }
}

/**
 * Chama `avisar(versao)` quando houver versão nova. Só avisa depois de duas leituras iguais seguidas:
 * logo após publicar, o site alterna por alguns segundos entre a antiga e a nova.
 */
export function vigiarVersao(avisar, { atual = DESTA_ABA, ler = noSite } = {}) {
  if (!atual) return () => {};
  let ultima = Date.now(), vista = '', lendo = false, fim = false, espera = null;
  const conferir = async () => {
    if (lendo || fim) return;
    lendo = true; clearTimeout(espera); ultima = Date.now();
    const v = await ler();
    lendo = false;
    if (fim || !v) return;
    if (v === atual) { vista = ''; avisar(null); return; }
    if (v === vista) { avisar(v); return; }
    vista = v;
    espera = setTimeout(conferir, CONFIRMAR);
  };
  const voltou = () => { if (document.visibilityState !== 'hidden' && Date.now() - ultima >= MIN) conferir(); };
  const relogio = setInterval(() => { if (document.visibilityState !== 'hidden') conferir(); }, INTERVALO);
  document.addEventListener('visibilitychange', voltou);
  window.addEventListener('focus', voltou);
  window.addEventListener('vite:preloadError', conferir); // parte do app que já não existe no site
  return () => {
    fim = true; clearInterval(relogio); clearTimeout(espera);
    document.removeEventListener('visibilitychange', voltou);
    window.removeEventListener('focus', voltou);
    window.removeEventListener('vite:preloadError', conferir);
  };
}

/** Sessão de foco correndo neste aparelho: o aviso espera ela acabar ou pausar. */
export function emFoco(agora = Date.now(), storage = globalThis.localStorage) {
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (!k.startsWith('ethos_foco_sessao_v1_')) continue;
      const s = JSON.parse(storage.getItem(k));
      if (s?.tipo === 'focus' && !s.pausadoEm && agora < s.inicio + s.duracaoMs + (s.pausaMs || 0)) return true;
    }
  } catch { /* sem armazenamento */ }
  return false;
}
