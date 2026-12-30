import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const ouvirTema = (f) => { const o = new MutationObserver(f); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect(); };
export const useClaro = () => useSyncExternalStore(ouvirTema, () => document.documentElement.dataset.theme !== 'dark');

let tempo = 14; // um relógio só: o desenho continua de onde estava ao trocar de tema ou de tela
const QUADRO = 1000 / 30;
const CHEIAS = '.tela-cheia, .rt-cheia';
const AREA = 1.9e6; // teto de pontos desenhados por quadro

/** Desenha o fundo escolhido. Aparece aos poucos depois do primeiro quadro; se não der para desenhar, fica a luz que já estava embaixo. */
export function FundoVivo({ id, mexe }) {
  const tela = useRef(null);
  const claro = useClaro();
  const agora = useRef({});
  const [pronto, setPronto] = useState(false);
  useEffect(() => { agora.current = { id, mexe, claro, sujo: true }; }, [id, mexe, claro]);
  useEffect(() => {
    const cv = tela.current;
    let vivo = true, motor, raf = 0, antes = 0, escala = 1, lentos = 0, visto = '', Motor;
    const quadro = (ts) => {
      if (!vivo) return;
      raf = requestAnimationFrame(quadro);
      const passou = ts - antes, e = agora.current;
      if (passou < QUADRO - 3) return;
      const L = cv.clientWidth, A = cv.clientHeight;
      if (!L || !A) { antes = ts; return; } // escondido: nem monta o desenho
      if (visto && !cv.closest(CHEIAS) && document.querySelector(CHEIAS)) { antes = ts; return; } // coberto por uma tela cheia: não gasta
      const dens = Math.min(Math.min(devicePixelRatio || 1, 1.5) * escala, Math.sqrt(AREA / (L * A)));
      const w = Math.round(L * dens), h = Math.round(A * dens), medida = `${w}x${h}`;
      // aparelho que não acompanha: menos pontos em vez de engasgar a tela
      if (e.mexe && passou < 400) { lentos = passou > 58 ? lentos + 1 : Math.max(0, lentos - .5); if (lentos > 24 && escala > .4) { escala *= .7; lentos = 0; } }
      antes = ts;
      if (e.mexe) tempo += Math.min(passou / 1000, .1);
      else if (!e.sujo && visto === medida) return;
      motor ??= new Motor(cv, true);
      if (motor.desenha(e.id, w, h, { t: tempo, claro: e.claro, dens })) { e.sujo = false; visto = medida; setPronto(true); }
      else if (!motor.gl) { visto = ''; setPronto(false); }
    };
    import('./motor').then((m) => { if (vivo) { Motor = m.Motor; raf = requestAnimationFrame(quadro); } }).catch(() => { /* sem internet: fica a luz */ });
    return () => { vivo = false; cancelAnimationFrame(raf); motor?.solta(); };
  }, []);
  // O vidro dos botões guarda uma imagem do que está atrás e só a refaz quando o <html> muda.
  useEffect(() => {
    if (!pronto) return undefined;
    const r = document.documentElement.style, avisa = () => r.setProperty('--fundo-vivo', `${id}-${Date.now()}`);
    const t = [60, 700].map((ms) => setTimeout(avisa, ms));
    return () => { t.forEach(clearTimeout); r.removeProperty('--fundo-vivo'); };
  }, [pronto, id, claro]);
  return <canvas ref={tela} className="luz-viva" data-pronto={pronto} data-fundo={id} aria-hidden="true" />;
}
