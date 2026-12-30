import React, { useEffect, useLayoutEffect, useReducer, useSyncExternalStore } from 'react';
import { Waves } from 'lucide-react';
import { AVISO_FUNDO, AVISO_TOM, corDaAba, lerFundo, lerFundoVivo, lerTom, LUZ, salvarFundo } from './fundo';
import { FundoVivo } from './fundos/FundoVivo';

/** A escolha guardada, relida quando a chave muda e quando a aba troca (o Treino guarda a mesma escolha por conta própria). */
export function useFundo(aba) {
  const [, reler] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    window.addEventListener(AVISO_FUNDO, reler);
    return () => window.removeEventListener(AVISO_FUNDO, reler);
  }, []);
  useEffect(reler, [aba]);
  return lerFundo();
}

/** O fundo em movimento escolhido em Configurações, ou nada quando a escolha é a luz na cor da aba. */
export function CamadaViva() {
  const mexe = useFundo();
  const id = lerFundoVivo();
  return id === LUZ ? null : <FundoVivo id={id} mexe={mexe} />;
}

const ouveTom = (f) => { window.addEventListener(AVISO_TOM, f); return () => window.removeEventListener(AVISO_TOM, f); };

/** Luz de fundo do app. Também diz ao <html> a cor da aba aberta; no login e no portal admin ela não é montada. */
export function FundoDeLuz({ aba }) {
  const mexe = useFundo(aba);
  const tom = useSyncExternalStore(ouveTom, lerTom);
  const cor = (aba === 'workouts' && tom) || corDaAba(aba);
  useLayoutEffect(() => { document.documentElement.dataset.cor = cor; }, [cor]);
  useEffect(() => () => { delete document.documentElement.dataset.cor; }, []);
  return <div className="luz" data-mexe={mexe} aria-hidden="true"><i /><i /><i /><CamadaViva /></div>;
}

/** Liga e desliga o movimento do fundo. Fica no menu lateral e no menu do celular. */
export function BotaoFundo({ className = 'rx-nav-btn', mini = false }) {
  const mexe = useFundo();
  return (
    <button type="button" role="switch" aria-checked={mexe} className={`${className} luz-btn`} onClick={() => salvarFundo(!lerFundo())} title={mini ? 'Fundo animado' : undefined} aria-label="Fundo animado" data-testid="fundo-botao">
      <span className="rx-tile"><Waves className="rx-i" strokeWidth={1.9} /></span>
      <span className="lbl">Fundo animado</span>
      <span className="luz-chave lbl" aria-hidden="true" />
    </button>
  );
}
