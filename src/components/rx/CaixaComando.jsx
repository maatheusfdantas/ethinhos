import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CalendarPlus, CheckCircle2, Droplets, Plus, Search, StickyNote, Timer } from 'lucide-react';

/**
 * Fase 5 (decisão do usuário em 20/12/2026): caixa de comando ⌘K (Ctrl+K no Windows).
 * Entende atalhos em português e usa só ações que já existem no app:
 *   "agua 500"           registra água (em copos do tamanho configurado)
 *   "nota comprar pão"   guarda em Notas
 *   "foco"               abre o Foco
 *   "habito" / "evento"  abre a criação
 *   nome de um hábito    marca como feito hoje
 *   nome de uma tela     vai para ela
 */

export const TELAS_DO_COMANDO = [
  { id: 'dashboard', label: 'Painel', chaves: 'painel inicio home' },
  { id: 'habits', label: 'Hábitos', chaves: 'habitos rotinas' },
  { id: 'calendar', label: 'Agenda', chaves: 'agenda calendario compromissos' },
  { id: 'workouts', label: 'Treino', chaves: 'treino academia exercicios' },
  { id: 'focus', label: 'Foco', chaves: 'foco pomodoro concentracao' },
  { id: 'bad_habits', label: 'Maus hábitos', chaves: 'maus habitos vicios' },
  { id: 'notes', label: 'Notas', chaves: 'notas anotacoes' },
  { id: 'telemetry', label: 'Progresso', chaves: 'progresso analise' },
  { id: 'social', label: 'Comunidade', chaves: 'comunidade amigos social' },
  { id: 'espacos', label: 'Espaços', chaves: 'espacos' },
  { id: 'profile', label: 'Perfil', chaves: 'perfil conta' }
];

/** "⌘K" no Mac, "Ctrl+K" no resto. */
export const atalhoTexto = () => (typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '') ? '⌘K' : 'Ctrl+K');

export const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Lê o texto e devolve as ações possíveis, a melhor primeiro. */
export function interpretarComando(texto, { telas = TELAS_DO_COMANDO, habitos = [], glassMl = 250 } = {}) {
  const bruto = String(texto || '').trim();
  const t = semAcento(bruto);
  const acoes = [];
  if (!t) {
    acoes.push({ tipo: 'agua', copos: 1, rotulo: `Registrar ${glassMl} ml de água`, dica: 'agua 500' });
    acoes.push({ tipo: 'novo', modo: 'habit', rotulo: 'Novo hábito', dica: 'habito' });
    acoes.push({ tipo: 'novo', modo: 'event', rotulo: 'Novo compromisso', dica: 'evento' });
    acoes.push({ tipo: 'nota', texto: '', rotulo: 'Escrever uma nota', dica: 'nota seu texto' });
    for (const tela of telas) acoes.push({ tipo: 'ir', tab: tela.id, rotulo: `Ir para ${tela.label}` });
    return acoes;
  }

  const agua = t.match(/^agua(?:\s+(\d{1,4}))?\s*(ml)?$/);
  if (agua) {
    const ml = Math.min(3000, Math.max(1, Number(agua[1]) || glassMl));
    // A água é contada em copos: arredonda para o tamanho do copo e diz isso quando não bate.
    const copos = Math.max(1, Math.round(ml / glassMl));
    const total = copos * glassMl;
    acoes.push({ tipo: 'agua', copos, rotulo: `Registrar ${total} ml de água${total !== ml ? ` (${copos} ${copos === 1 ? 'copo' : 'copos'} de ${glassMl} ml)` : ''}` });
  }
  const nota = bruto.match(/^(?:nota|anotar|anota)\b[:\s]*(.*)$/i);
  if (nota) {
    const corpo = nota[1].trim();
    acoes.push({ tipo: 'nota', texto: corpo, rotulo: corpo ? `Guardar nota: "${corpo.slice(0, 60)}"` : 'Escrever uma nota' });
  }
  if (/^(habito|novo habito)\b/.test(t)) acoes.push({ tipo: 'novo', modo: 'habit', rotulo: 'Novo hábito' });
  if (/^(evento|compromisso|reuniao|novo evento|novo compromisso)\b/.test(t)) acoes.push({ tipo: 'novo', modo: 'event', rotulo: 'Novo compromisso' });
  if (/^foco\b/.test(t)) acoes.push({ tipo: 'ir', tab: 'focus', rotulo: 'Abrir o Foco' });

  for (const h of habitos) {
    if (h?.completed || !h?.title) continue;
    const nome = semAcento(h.title);
    if (t.length >= 2 && (nome.includes(t) || t.includes(nome))) acoes.push({ tipo: 'habito', id: h.id, rotulo: `Marcar "${h.title}" como feito hoje` });
  }
  for (const tela of telas) {
    const alvo = `${semAcento(tela.label)} ${tela.chaves}`;
    if (t.length >= 2 && alvo.split(/\s+/).some((p) => p.startsWith(t) || t.startsWith(p))) {
      if (!acoes.some((a) => a.tipo === 'ir' && a.tab === tela.id)) acoes.push({ tipo: 'ir', tab: tela.id, rotulo: `Ir para ${tela.label}` });
    }
  }
  if (!nota && acoes.length === 0) acoes.push({ tipo: 'nota', texto: bruto, rotulo: `Guardar nota: "${bruto.slice(0, 60)}"` });
  return acoes;
}

const ICONES = { agua: Droplets, nota: StickyNote, habito: CheckCircle2, ir: ArrowRight };
const iconeDe = (a) => (a.tipo === 'novo' ? (a.modo === 'event' ? CalendarPlus : Plus) : a.tipo === 'ir' && a.tab === 'focus' ? Timer : ICONES[a.tipo] || ArrowRight);

export function CaixaComando({ telas = TELAS_DO_COMANDO, habitos = [], glassMl = 250, onExecutar, aberta = false, setAberta }) {
  const [texto, setTexto] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);
  const voltarFoco = useRef(null);

  const fechar = () => {
    setAberta?.(false);
    setTexto('');
    setSel(0);
    const el = voltarFoco.current;
    voltarFoco.current = null;
    if (el && typeof el.focus === 'function') setTimeout(() => el.focus(), 0);
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        voltarFoco.current = document.activeElement;
        setAberta?.((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setAberta]);

  useEffect(() => {
    if (aberta) {
      if (!voltarFoco.current || voltarFoco.current === document.body) voltarFoco.current = document.activeElement;
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setTexto('');
    }
  }, [aberta]);

  const acoes = useMemo(() => interpretarComando(texto, { telas, habitos, glassMl }), [texto, telas, habitos, glassMl]);
  useEffect(() => { setSel(0); }, [texto]);

  if (!aberta) return null;

  const executar = (a) => {
    if (!a) return;
    fechar();
    onExecutar?.(a);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); fechar(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((i) => Math.min(acoes.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); executar(acoes[sel]); }
  };

  return (
    <div className="rx-overlay cx-fundo" onClick={fechar}>
      <div className="cx-caixa" role="dialog" aria-modal="true" aria-label="Buscar ou registrar" onClick={(e) => e.stopPropagation()}>
        <div className="cx-campo">
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls="cx-lista"
            aria-activedescendant={acoes[sel] ? `cx-op-${sel}` : undefined}
            aria-label="O que você quer fazer?"
            placeholder='Ex.: "agua 500", "nota ligar pro médico", "foco"'
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            spellCheck="false"
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="cx-lista" role="listbox" className="cx-lista" aria-label="Ações">
          {acoes.map((a, i) => {
            const Icone = iconeDe(a);
            return (
              <li
                key={`${a.tipo}-${a.tab || a.id || a.modo || i}`}
                id={`cx-op-${i}`}
                role="option"
                aria-selected={i === sel}
                className={i === sel ? 'sel' : ''}
                onMouseEnter={() => setSel(i)}
                onClick={() => executar(a)}
              >
                <Icone size={17} aria-hidden="true" />
                <span>{a.rotulo}</span>
                {a.dica && <code>{a.dica}</code>}
              </li>
            );
          })}
        </ul>
        <p className="cx-rodape">↑ ↓ para escolher · Enter para fazer · {atalhoTexto()} abre e fecha</p>
      </div>
    </div>
  );
}
