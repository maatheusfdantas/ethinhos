import React, { useEffect, useLayoutEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTitle, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { CORES, corDoTipo, DO_ESPORTE, DO_TIPO } from './cores';
import { semMov } from './pecas';
import { AVISO_FUNDO, pintarFundo, salvarFundo } from '../../rx/fundo';
import { CamadaViva } from '../../rx/FundoDeLuz';

const lido = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento, vale só nesta visita */ } };
/** O fundo começa se mexendo, menos para quem pediu menos movimento no aparelho. As escolhas feitas aqui valem mais e ficam guardadas. Sem escolha, a cor é a Multicolor. */
export function useAparencia(ficha, doDia) {
  const [mexe, setMexe] = useState(() => { const g = lido('treino-fundo'); return g ? g === 'mexe' : !semMov(); }), [cor, setCor] = useState(() => { const g = lido('treino-cor'); return CORES[g] ? g : 'multi'; });
  // O vidro do kit só relê as cores quando o estilo do <html> muda. A segunda vez é para depois da troca suave de cor.
  // no Multicolor, as abas usam a cor do treino do dia
  const multi = cor === 'multi', corDe = (f) => f?.cor || (multi && f ? corDoTipo(f) : undefined), tom = corDe(ficha) || (multi ? (doDia ? corDe(doDia) : null) : cor);
  useEffect(() => { const r = document.documentElement.style, k = tom || DO_ESPORTE.forca; r.setProperty('--tom', k); const t = [120, 500].map((ms) => setTimeout(() => r.setProperty('--tom', `${k}-${ms}`), ms)); return () => t.forEach(clearTimeout); }, [tom]);
  useEffect(() => () => document.documentElement.style.removeProperty('--tom'), []);
  // dentro do app há um fundo só, o do Ethos: o Treino diz a cor dele, e o menu lateral acompanha
  useLayoutEffect(() => { pintarFundo(tom || null); }, [tom]);
  useLayoutEffect(() => () => pintarFundo(null), []);
  useEffect(() => { const ouve = (e) => setMexe(e.detail); window.addEventListener(AVISO_FUNDO, ouve); return () => window.removeEventListener(AVISO_FUNDO, ouve); }, []);
  return { mexe, cor, tom, corDe, ponto: (f) => (multi ? { background: CORES[corDe(f)][2] } : undefined), setMexe: salvarFundo, setCor: (v) => { setCor(v); guarda('treino-cor', v); } };
}
/** Três luzes em camadas próprias: só elas se movem, o resto da tela não é redesenhado. */
export const Fundo = () => <div className="fundo" aria-hidden="true"><div><i className="fa" /><i className="fb" /><i className="fc" /></div><CamadaViva /></div>;
/** O tema claro ou escuro fica no topo do app; aqui, só o que é do Treino. */
export const Aparencia = ({ escuro, mexe, setMexe, cor, setCor }) => <GlassPopover><GlassPopoverTrigger aria-label="Aparência do Treino" className="w-12 !px-0"><SlidersHorizontal /></GlassPopoverTrigger>
  <GlassPopoverContent over="edge" align="end" className="apar tn-apar"><GlassPopoverTitle>Aparência do Treino</GlassPopoverTitle>
    <fieldset className="tons"><legend>Cor: {cor === 'multi' ? 'multicolor' : CORES[cor][0].toLowerCase()}</legend><div><label className="cada"><input type="radio" name="tn-cor" checked={cor === 'multi'} onChange={() => setCor('multi')} />Multicolor<span aria-hidden="true">{Object.values(DO_TIPO).map(([, k]) => <b key={k} style={{ background: CORES[k][2] }} />)}</span></label>{Object.entries(CORES).map(([k, [nome, , tom]]) => <label key={k}><input type="radio" name="tn-cor" aria-label={nome} checked={cor === k} onChange={() => setCor(k)} /><i style={{ background: tom }} /></label>)}</div></fieldset>{cor === 'multi' && <ul className="tipos">{Object.values(DO_TIPO).map(([n, k]) => <li key={k}><i style={{ background: CORES[k][2] }} />{n}</li>)}</ul>}<p className="nota">As fotos não mudam.</p><div className="apar-l"><Switch label="Fundo em movimento" labelSide="left" checked={mexe} onChange={setMexe} theme={escuro ? 'dark' : 'light'} /></div><GlassPopoverClose variant="solid">Pronto</GlassPopoverClose></GlassPopoverContent></GlassPopover>;
