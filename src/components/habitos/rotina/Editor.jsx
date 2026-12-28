import React, { useRef, useState } from 'react';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { MAX_PASSOS, novoPasso, ROTINA_NOVA, separarPassos } from '../../../domain/rotina';
import { IconePasso } from './pecas';
import '../../../styles/rotina.css';

/** Chave "Rotina" dentro de Funções especiais, na criação e na edição de um hábito. */
export function FuncoesEspeciais({ rotina, onChange, guardada }) {
  const chave = (nome, dica, ligada, aoTocar) => (
    <button type="button" role="switch" aria-checked={ligada} className="pm-linha" onClick={aoTocar}>
      <span><b>{nome}</b><small>{dica}</small></span><i className="pm-chave" aria-hidden="true" />
    </button>
  );
  return (
    <div className="rt-funcoes">
      {chave('Rotina', 'Vários passos seguidos, com o tempo de cada um. Conta como um hábito só.', Boolean(rotina), () => onChange(rotina ? null : guardada || ROTINA_NOVA))}
      {rotina && chave('Cronometrar', 'Desligado, você só segue a sequência.', rotina.cron, () => onChange({ ...rotina, cron: !rotina.cron }))}
      {rotina?.cron && (
        <label className="pm-linha rt-ate"><span><b>Terminar até</b><small>Opcional. O app diz a que horas começar.</small></span>
          <input type="time" className="cr-in" value={rotina.ate} onChange={(e) => onChange({ ...rotina, ate: e.target.value })} /></label>
      )}
    </div>
  );
}

/** Lista de passos: escrever vários de uma vez, arrastar (ou usar as setas) para ordenar. */
export function EditorPassos({ rotina, onChange, cor, corSimbolo }) {
  const [texto, setTexto] = useState('');
  const lista = useRef(null);
  const campo = useRef(null);
  const arrasta = useRef(null);
  const { passos, cron } = rotina;
  const mudar = (ps) => onChange({ ...rotina, passos: ps });
  const troca = (k, novo) => mudar(passos.map((p, i) => (i === k ? { ...p, ...novo } : p)));
  const adicionar = () => {
    const novos = separarPassos(texto).map(novoPasso);
    if (novos.length) mudar([...passos, ...novos].slice(0, MAX_PASSOS));
    setTexto('');
  };
  const mover = (de, para) => {
    if (de === para || para < 0 || para >= passos.length) return;
    const ps = [...passos];
    ps.splice(para, 0, ps.splice(de, 1)[0]);
    mudar(ps);
  };
  const focar = (sel) => setTimeout(() => (lista.current?.querySelector(sel) || campo.current)?.focus(), 0);

  const pegar = (e, k) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const lis = [...lista.current.children];
    const rola = lista.current.closest('.cr-body, .hb-ed-corpo');
    const caixas = lis.map((x) => x.getBoundingClientRect());
    arrasta.current = { k, para: k, y: e.clientY, lis, rola, rol0: rola?.scrollTop || 0, meios: caixas.map((q) => q.top + q.height / 2), alt: caixas[k].height };
    lis[k].classList.add('indo');
  };
  const arrastar = (e) => {
    const a = arrasta.current;
    if (!a) return;
    if (a.rola) { const q = a.rola.getBoundingClientRect(); if (e.clientY > q.bottom - 44) a.rola.scrollTop += 9; else if (e.clientY < q.top + 44) a.rola.scrollTop -= 9; }
    const dy = e.clientY - a.y + (a.rola?.scrollTop || 0) - a.rol0;
    a.lis[a.k].style.transform = `translateY(${dy}px)`;
    a.para = a.meios.filter((m, i) => i !== a.k && m < a.meios[a.k] + dy).length;
    a.lis.forEach((x, i) => { if (i !== a.k) x.style.transform = i > a.k && i <= a.para ? `translateY(${-a.alt}px)` : i < a.k && i >= a.para ? `translateY(${a.alt}px)` : ''; });
  };
  const soltar = () => {
    const a = arrasta.current;
    if (!a) return;
    arrasta.current = null;
    a.lis.forEach((x) => { x.style.transform = ''; x.classList.remove('indo'); });
    mover(a.k, a.para);
  };

  return (
    <div className="rt-editor">
      <p className="cr-l lbl">Passos, na ordem em que você faz</p>
      {passos.length > 0 && (
        <ol ref={lista}>
          {passos.map((p, k) => (
            <li key={p.id}>
              <button type="button" className="rt-pega" data-pega={k} aria-label={`Mover ${p.nome}, posição ${k + 1} de ${passos.length}. Use as setas para cima e para baixo.`}
                onPointerDown={(e) => pegar(e, k)} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar}
                onKeyDown={(e) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (d) { e.preventDefault(); mover(k, k + d); focar(`[data-pega="${Math.max(0, Math.min(passos.length - 1, k + d))}"]`); } }}><GripVertical size={17} /></button>
              <IconePasso nome={p.nome} cor={cor} corSimbolo={corSimbolo} tamanho={36} />
              <div className="rt-ed-tx">
                <input aria-label={`Nome do passo ${k + 1}`} maxLength={60} value={p.nome} onChange={(e) => troca(k, { nome: e.target.value })} />
                <button type="button" className="rt-falta" aria-pressed={p.opcional} aria-label={`${p.nome} pode faltar`} onClick={() => troca(k, { opcional: !p.opcional })}>{p.opcional ? 'Pode faltar' : 'Sempre'}</button>
              </div>
              {cron && <label className="rt-min"><input inputMode="numeric" placeholder="–" aria-label={`Minutos previstos em ${p.nome}, opcional`} value={p.previsto ?? ''} onChange={(e) => { const n = parseInt(e.target.value, 10); troca(k, { previsto: n > 0 ? Math.min(720, n) : null }); }} />min</label>}
              <button type="button" className="rt-tirar" aria-label={`Tirar ${p.nome}`} onClick={() => { mudar(passos.filter((_, i) => i !== k)); focar(`li:nth-child(${Math.min(k + 1, passos.length - 1)}) input`); }}><Trash2 size={16} /></button>
            </li>
          ))}
        </ol>
      )}
      {passos.length < MAX_PASSOS && (
        <div className="rt-add">
          <input ref={campo} className="cr-in" aria-label="Adicionar passo" maxLength={400} autoComplete="off" placeholder={passos.length ? 'Próximo passo' : 'Levantar, lavar o rosto, escovar os dentes'} value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={adicionar}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } }} />
          <button type="button" className="rx-icon-btn" aria-label="Adicionar passo à lista" onClick={() => { adicionar(); campo.current?.focus(); }}><Plus size={19} /></button>
        </div>
      )}
      <p className="rt-dica">{passos.length < 2 ? 'Escreva vários de uma vez, separados por vírgula. São pelo menos 2 passos.' : cron ? 'Os minutos são opcionais, o app aprende com o uso. Toque em “Sempre” para marcar o que pode faltar na versão curta.' : 'Toque em “Sempre” para marcar o que pode faltar na versão curta.'}</p>
    </div>
  );
}
