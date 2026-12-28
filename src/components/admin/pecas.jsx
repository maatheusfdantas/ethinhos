import React, { useEffect, useRef, useState } from 'react';

/* Peças pequenas do Portal admin. Estilo em src/styles/portal-admin.css. */

const DIA = 864e5;
export const data = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ de /g, ' ').replace('.', '') : '');
export const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');

/** "há 3 horas", "há 2 dias" ou "em 4 nov 2026". */
export function faz(iso, agora = Date.now()) {
  const t = new Date(iso).getTime();
  if (!iso || Number.isNaN(t)) return '';
  const h = Math.max(0, agora - t) / 36e5;
  if (h < 1) return 'agora há pouco';
  if (h < 24) { const n = Math.floor(h); return `há ${n} ${n === 1 ? 'hora' : 'horas'}`; }
  const n = Math.floor((agora - t) / DIA);
  return n < 31 ? `há ${n} ${n === 1 ? 'dia' : 'dias'}` : `em ${data(iso)}`;
}

export const primeiroNome = (nome) => String(nome || '').trim().split(/\s+/)[0] || 'a pessoa';
export function iniciais(nome) {
  const p = String(nome || '').trim().split(/\s+/).filter(Boolean);
  return p.length ? (p[0][0] + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase() : '?';
}

export const Avatar = ({ nome }) => <span className="av" aria-hidden="true">{iniciais(nome)}</span>;

export const Botao = ({ tipo = '', className = '', ...r }) => <button type="button" className={`b ${tipo} ${className}`} {...r} />;

/** Escolha de uma entre poucas opções. opcoes: [[valor, rótulo, quantidade?]] */
export function Seg({ rotulo, valor, opcoes, aoMudar }) {
  return (
    <div className="seg" role="group" aria-label={rotulo}>
      {opcoes.map(([v, t, n]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => aoMudar(v)}>{t}{n ? <i> {n}</i> : null}</button>)}
    </div>
  );
}

export const Chave = ({ ligada, rotulo, ...r }) => <button type="button" role="switch" className="chave" aria-checked={ligada} aria-label={rotulo} {...r}><i /></button>;

/** Pergunta antes de uma ação séria. `campo` exige digitar um texto exato. */
export function Janela({ titulo, texto, ok, tipo = 'forte', campo, confirma, fechar }) {
  const ref = useRef(null);
  const [digitado, setDigitado] = useState('');
  useEffect(() => {
    const d = ref.current;
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    return () => { if (d.open) d.close?.(); };
  }, []);
  const livre = !campo || digitado.trim() === campo;
  return (
    <dialog ref={ref} aria-labelledby="pa-janela" onCancel={(e) => { e.preventDefault(); fechar(); }}>
      <form onSubmit={(e) => { e.preventDefault(); if (!livre) return; fechar(); confirma(); }}>
        <h2 id="pa-janela">{titulo}</h2>
        <p>{texto}</p>
        {campo && <label>Digite <b>{campo}</b> para confirmar<input value={digitado} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>}
        <div className="acoes"><Botao onClick={fechar}>Cancelar</Botao><button type="submit" className={`b ${tipo}`} disabled={!livre}>{ok}</button></div>
      </form>
    </dialog>
  );
}
