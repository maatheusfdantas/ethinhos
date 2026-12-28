import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { requestLeave } from '../hooks/useUnsavedGuard';
import { emFoco, LEMBRAR, vigiarVersao } from '../utils/versaoNova';
import '../styles/aviso-versao.css';

const SEM_TEXTO = ['checkbox', 'radio', 'range', 'button', 'submit', 'search', 'file', 'color'];

function recarregar() {
  // a pessoa já respondeu à pergunta do Ethos: evita a segunda, do navegador
  window.addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), { capture: true, once: true });
  window.location.reload();
}

/** Avisa que há versão nova e só atualiza quando a pessoa pede. */
export function AvisoVersao({ vigiar = vigiarVersao, atualizar = recarregar }) {
  const [versao, setVersao] = useState(null);
  const [fechado, setFechado] = useState(null); // { versao, em }
  const [foco, setFoco] = useState(emFoco);
  const [texto, setTexto] = useState(false);
  const digitados = useRef(new Set());

  useEffect(() => vigiar(setVersao), [vigiar]);

  useEffect(() => {
    const anota = (e) => { if (e.target?.matches?.('input, textarea') && !SEM_TEXTO.includes(e.target.type)) digitados.current.add(e.target); };
    document.addEventListener('input', anota, true);
    return () => document.removeEventListener('input', anota, true);
  }, []);

  useEffect(() => {
    if (!versao) return undefined;
    const ver = () => { setFoco(emFoco()); setFechado((f) => (f && Date.now() - f.em >= LEMBRAR ? null : f)); };
    ver();
    const t = setInterval(ver, 5000);
    return () => clearInterval(t);
  }, [versao]);

  const aparece = Boolean(versao) && !foco && fechado?.versao !== versao;
  const pedir = () => {
    const sobrou = [...digitados.current].some((c) => c.isConnected && c.value.trim());
    if (sobrou && !texto) { setTexto(true); return; }
    requestLeave(atualizar);
  };
  const fechar = () => { setTexto(false); setFechado({ versao, em: Date.now() }); };

  return (
    <div className="av-lugar" role="status">
      {aparece && (
        <div className={texto ? 'av av-pergunta' : 'av'}>
          <RefreshCw className="av-ic" size={20} aria-hidden="true" />
          <p>
            <b>{texto ? 'Seu texto pode não estar salvo' : 'Versão nova'}</b>
            <span>{texto ? 'Ao atualizar, ele se perde.' : 'Atualize para ver.'}</span>
          </p>
          <button type="button" className="av-ok" onClick={pedir}>{texto ? 'Atualizar mesmo assim' : 'Atualizar'}</button>
          <button type="button" className="av-x" onClick={fechar} aria-label="Agora não" title="Agora não"><X size={18} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
