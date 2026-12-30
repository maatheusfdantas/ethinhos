import React, { useEffect, useRef } from 'react';
import { useFundo } from './FundoDeLuz';
import { lerFundoVivo, LUZ, salvarFundo, salvarFundoVivo } from './fundo';
import { FUNDOS_VIVOS } from './fundos/lista';
import { useClaro } from './fundos/FundoVivo';
import '../../styles/fundos.css';

const OPCOES = [{ id: LUZ, nome: 'Cor da aba', frase: 'Luz suave que muda com a tela' }, ...FUNDOS_VIVOS];

/** Escolha do fundo do app, com cada opção desenhada como fica no tema atual. Vale na hora. */
export function EscolhaFundo() {
  const mexe = useFundo();
  const atual = lerFundoVivo();
  const claro = useClaro();
  const grade = useRef(null);
  // um desenho só para todas as amostras, copiado para cada quadrinho que está à vista
  useEffect(() => {
    let vivo = true, motor, raf = 0, antes = 0, t = 14, feito = false;
    const telas = [...grade.current.querySelectorAll('canvas')], vistas = new Set(telas);
    const olho = globalThis.IntersectionObserver && new IntersectionObserver((es) => es.forEach((e) => { vistas[e.isIntersecting ? 'add' : 'delete'](e.target); feito = false; }));
    telas.forEach((c) => olho?.observe(c));
    const quadro = (ts) => {
      if (!vivo) return;
      raf = requestAnimationFrame(quadro);
      if (ts - antes < 48 || (!mexe && feito)) return;
      if (mexe) t += Math.min((ts - antes) / 1000, .1);
      antes = ts; feito = true;
      let montou = false; // um desenho novo por quadro: montar todos juntos travaria a janela ao abrir
      for (const c of vistas) {
        const w = Math.round(c.clientWidth * 1.5), h = Math.round(c.clientHeight * 1.5);
        if (!w || !h) continue;
        if (!motor.prog.has(c.dataset.id)) { if (montou) { feito = false; continue; } montou = true; }
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        if (motor.desenha(c.dataset.id, w, h, { t, claro, dens: .75 })) c.getContext('2d')?.drawImage(motor.cv, 0, motor.cv.height - h, w, h, 0, 0, w, h);
      }
    };
    import('./fundos/motor').then(({ Motor }) => { if (!vivo) return; motor = new Motor(document.createElement('canvas')); raf = requestAnimationFrame(quadro); }).catch(() => { /* sem internet: ficam os nomes */ });
    return () => { vivo = false; cancelAnimationFrame(raf); olho?.disconnect(); motor?.solta(); };
  }, [claro, mexe]);
  const setas = (e) => {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    const n = (OPCOES.findIndex((o) => o.id === atual) + passo + OPCOES.length) % OPCOES.length;
    salvarFundoVivo(OPCOES[n].id);
    e.currentTarget.querySelectorAll('[role="radio"]')[n]?.focus();
  };
  return (
    <>
      <div className="ef" role="radiogroup" aria-label="Fundo do app" ref={grade} onKeyDown={setas}>
        {OPCOES.map(({ id, nome, frase }) => (
          <button key={id} type="button" role="radio" aria-checked={atual === id} tabIndex={atual === id ? 0 : -1} onClick={() => salvarFundoVivo(id)}>
            <span className={`ef-a ${id === LUZ ? 'ef-luz' : ''}`} aria-hidden="true">{id !== LUZ && <canvas data-id={id} />}</span>
            <b>{nome}</b><small>{frase}</small>
          </button>
        ))}
      </div>
      <button type="button" className="pm-linha" role="switch" aria-checked={mexe} aria-label="Fundo em movimento" onClick={() => salvarFundo(!mexe)}>
        <span>Fundo em movimento<small>Desligado, o fundo fica parado e gasta menos bateria.</small></span>
        <i className="pm-chave" aria-hidden="true" />
      </button>
    </>
  );
}
