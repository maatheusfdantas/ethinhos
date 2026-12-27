import React, { useState, useSyncExternalStore } from 'react';
import { CloudOff, GitFork, TriangleAlert } from 'lucide-react';
import { BotaoVidro } from '../rx/Vidro';
import * as fila from './filaTreino';

const conta = (n) => `${n} ${n === 1 ? 'série' : 'séries'}`;

/** Diz o que ainda está só neste aparelho e resolve dois treinos abertos. Sem nada a dizer, não aparece. */
export function AvisoDaFila({ showToast, onEncerrada }) {
  const f = useSyncExternalStore(fila.assinar, fila.situacao);
  const [ocupado, setOcupado] = useState(false);
  const faz = async (fn) => {
    setOcupado(true);
    try { return await fn(); } catch { showToast?.('Não deu certo agora. Confira a conexão e tente de novo.'); return null; } finally { setOcupado(false); }
  };

  if (f.conflito) {
    const escolhe = (qual) => faz(async () => { const s = await fila.escolher(qual); if (s) onEncerrada?.(s); });
    return (
      <div className="tr-note tr-fila" role="alert">
        <GitFork size={18} aria-hidden="true" />
        <div>
          <b>Você tem dois treinos abertos.</b> Aqui: {f.atual.name}, {conta(f.atual.sets.length)}. Em outro aparelho: {f.conflito.name}, {conta(f.conflito.sets?.length || 0)}. O que você não escolher é encerrado com as séries já feitas.
          <div className="tr-fila-acts">
            <BotaoVidro type="button" pequeno disabled={ocupado} onClick={() => escolhe('este')}>Continuar o daqui</BotaoVidro>
            <button type="button" className="rx-btn ghost tiny" disabled={ocupado} onClick={() => escolhe('outro')}>Continuar o outro</button>
          </div>
        </div>
      </div>
    );
  }
  if (f.erro) {
    return (
      <div className="tr-note tr-fila" role="alert">
        <TriangleAlert size={18} aria-hidden="true" />
        <div>
          <b>Este treino não foi enviado.</b> {f.erro} Ele continua guardado neste aparelho.
          <div className="tr-fila-acts"><button type="button" className="rx-btn ghost tiny" disabled={ocupado} onClick={() => faz(fila.tentarDeNovo)}>Tentar de novo</button></div>
        </div>
      </div>
    );
  }
  if (!f.guardado) return null;
  return (
    <div className="tr-note tr-fila" role="status">
      <CloudOff size={18} aria-hidden="true" />
      <div>{f.gravou ? <><b>Guardado neste aparelho.</b> Envio quando a internet voltar.</> : <><b>Sem conexão e sem espaço para guardar.</b> Não feche esta página até a internet voltar.</>}</div>
    </div>
  );
}
