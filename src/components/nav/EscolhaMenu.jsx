import React, { useSyncExternalStore } from 'react';
import { AVISO_MENU, lerEstiloMenu, salvarEstiloMenu } from '../rx/tema';

const ouvir = (f) => { window.addEventListener(AVISO_MENU, f); window.addEventListener('storage', f); return () => { window.removeEventListener(AVISO_MENU, f); window.removeEventListener('storage', f); }; };
export function useEstiloMenu() { return useSyncExternalStore(ouvir, lerEstiloMenu); }

const OPCOES = [['trilho', 'Ao lado', 'Ícones na lateral. Os nomes aparecem ao pousar o mouse.'], ['topo', 'No topo', 'Uma linha em cima, com os módulos em grupos.'], ['dock', 'Embaixo', 'Uma barra flutuante com os módulos principais.']];

/** Escolha do estilo do menu no computador. Vale na hora. Fica no menu da conta e nas Configurações. */
export function EscolhaMenu({ compacto = false }) {
  const atual = useEstiloMenu();
  const setas = (e) => {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    const daqui = [...e.currentTarget.querySelectorAll('[role="radio"]')].indexOf(document.activeElement);
    const n = (Math.max(0, daqui) + passo + OPCOES.length) % OPCOES.length;
    const alvo = e.currentTarget.querySelectorAll('[role="radio"]')[n];
    if (!compacto) salvarEstiloMenu(OPCOES[n][0]); // no menu da conta a troca muda o menu de lugar: só ao confirmar
    alvo?.focus();
  };
  const escolher = (id) => {
    salvarEstiloMenu(id);
    if (compacto) requestAnimationFrame(() => document.querySelector('.em-c [aria-checked="true"]')?.focus({ preventScroll: true }));
  };
  return (
    <div className={`em${compacto ? ' em-c' : ''}`}>
      <span className="em-t" id={compacto ? 'em-tc' : 'em-t'}>Posição do menu</span>
      <div className="em-o" role="radiogroup" aria-labelledby={compacto ? 'em-tc' : 'em-t'} onKeyDown={setas}>
        {OPCOES.map(([id, nome, frase]) => (
          <button key={id} type="button" role="radio" aria-checked={atual === id} tabIndex={atual === id ? 0 : -1} onClick={() => escolher(id)}>
            <i className={`em-d ${id}`} aria-hidden="true" /><b>{nome}</b>{!compacto && <small>{frase}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
