import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ListOrdered } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { relogio } from './metricas';

/** Relógio, sons e peças que as telas de fazer o treino dividem. */
export const tempo = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return h ? `${h}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : relogio(s); };
export function useAgora(ms = 250) { const [t, set] = useState(() => Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return t; }
/** A tela cheia rola dentro dela mesma. */
export const aoTopo = () => document.querySelector('.tela-cheia')?.scrollTo(0, 0);
/** Avisa que a pausa acabou: vibra onde existe e toca duas notas curtas. */
let som = null;
export const liga = () => { try { som ||= new AudioContext(); som.resume(); } catch { /* sem áudio, segue em silêncio */ } };
export const toca = (notas = [660, 880]) => { navigator.vibrate?.([120, 60, 120]); if (!som) return; notas.forEach((f, i) => { const o = som.createOscillator(), g = som.createGain(), t = som.currentTime + i * 0.16; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24); o.connect(g).connect(som.destination); o.start(t); o.stop(t + 0.26); }); };
/** A tela não apaga enquanto o treino está aberto, onde o aparelho permite. */
export function useAcesa() { useEffect(() => { let k = null, vivo = true; const pede = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').then((x) => { if (vivo) k = x; else x.release(); }).catch(() => {}); pede(); document.addEventListener('visibilitychange', pede); return () => { vivo = false; document.removeEventListener('visibilitychange', pede); k?.release().catch(() => {}); }; }, []); }
export const Topo = ({ s, sair, total, passo, abrir, oQue }) => <header><GlassButton size="lg" className="w-12 !px-0" aria-label="Sair da tela sem parar o treino" icon={<ChevronDown />} onClick={sair} /><p className="fz-t"><span className="sr-only">Tempo de treino </span>{tempo(total)}<small>{s.ficha.nome}</small></p><GlassButton size="lg" iconPosition="start" icon={<ListOrdered />} aria-label={`${oQue} ${passo[0]} de ${passo[1]}. Ver todos`} onClick={abrir}>{`${passo[0]} de ${passo[1]}`}</GlassButton></header>;
/** Anel grande que esvazia com o tempo. */
export function Anel2({ parte, valor, sob, menos, mais, rotulo, passo }) {
  const C = 2 * Math.PI * 92;
  return <div className="pausa">{menos && <button aria-label={passo[0]} onClick={menos}>{passo[2]}</button>}<div className="pausa-a" role="timer" aria-label={rotulo}><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" /><circle cx="100" cy="100" r="92" className="on" transform="rotate(-90 100 100)" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.max(0, Math.min(1, parte))) }} /></svg><b>{valor}</b><small>{sob}</small></div>{mais && <button aria-label={passo[1]} onClick={mais}>{passo[3]}</button>}</div>;
}
export function useFoco(chave) { const pri = useRef(null), antes = useRef(chave); useEffect(() => { if (antes.current !== chave) { antes.current = chave; pri.current?.querySelector('button')?.focus({ preventScroll: true }); } }, [chave]); return pri; }
