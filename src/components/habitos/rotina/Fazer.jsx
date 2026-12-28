import React, { useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, ListOrdered, Pause, Play, SkipForward, Trash2, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { BotaoVidro } from '../../rx/Vidro';
import { aindaEstou, decorrido, dur, esqueceu, fecharComSempre, feito, hora, irPara, pausar, pular, relogio, tiposDe, usarSempre, voltar } from '../../../domain/rotina';
import { Cena } from './Cena';
import { mexer } from './guardado';
import { IconePasso, useRelogio, useTelaAcesa } from './pecas';

/** Um passo por vez. O tempo corre sozinho e continua certo com a tela apagada, porque é conta de horário. */
export function Fazer({ h, rot, sessao: s, hist, cor, corSimbolo, onSair, onFim, onDescartar }) {
  const agora = useRelogio();
  const [lista, setLista] = useState(false);
  const [acesa, setAcesa] = useState(false);
  useTelaAcesa(acesa);
  const botao = useRef(null);
  const tipos = tiposDe(rot, hist);
  const p = s.passos[s.atual];
  const n = s.passos.length;
  const t = tipos[p.id];
  const seg = decorrido(s, agora);
  const cron = rot.cron;
  const parado = Boolean(s.pausouEm);
  const duvida = cron && esqueceu(s, tipos, agora);
  const restam = s.passos.filter((x, k) => x.estado === 'espera' && k !== s.atual);
  const prox = s.passos.slice(s.atual + 1).find((x) => x.estado === 'espera') || restam[0];
  const falta = t && restam.every((x) => tipos[x.id]) ? Math.max(0, t.seg - seg) + restam.reduce((a, x) => a + tipos[x.id].seg, 0) : null;
  const corridos = (agora - s.inicio) / 1000;
  const avanco = !cron ? .5 : Math.min(.96, t ? seg / t.seg : 1 - Math.exp(-seg / 240));

  const agir = (fn) => {
    const novo = mexer((x) => fn(x, Date.now()));
    if (novo.fim) onFim(novo);
    else setTimeout(() => botao.current?.querySelector('button')?.focus({ preventScroll: true }), 0);
  };
  const concluir = () => agir((x, q) => feito(x, tipos, q, cron));

  return (
    <Cena rotulo={`Rotina ${h.title}`} passos={s.passos} atual={s.atual} avanco={avanco} cor={cor} corSimbolo={corSimbolo} titulo={p.nome}
      texto={!cron || duvida ? '' : parado ? 'Em pausa' : t ? `${t.fonte === 'medido' ? 'Costuma levar' : 'Previsto para'} ${dur(t.seg)}` : 'Primeira vez com tempo, o app está aprendendo'}
      onFechar={(e) => { if (lista) setLista(false); else { e?.preventDefault?.(); onSair(); } }}
      topo={<>
        <GlassButton size="lg" className="rt-redondo" aria-label="Sair, a rotina continua contando" title="Sair, a rotina continua contando" icon={<ChevronDown aria-hidden="true" />} onClick={onSair} />
        <div className="rt-agora"><b>{cron ? relogio(corridos) : h.title}</b><span>{cron ? h.title : `Desde as ${hora(s.inicio)}`}</span></div>
        <GlassButton size="lg" className="rt-qtd" aria-haspopup="dialog" aria-expanded={lista} aria-label={`Passo ${s.atual + 1} de ${n}, ver todos`} icon={<ListOrdered aria-hidden="true" />} onClick={() => setLista((v) => !v)}>{`${s.atual + 1} de ${n}`}</GlassButton>
      </>}>
      <div className="rt-cartao">
        {cron ? <p className={`rt-relogio${parado ? ' parado' : ''}${seg >= 3600 ? ' longo' : ''}`} role="timer" aria-label="Tempo neste passo">{relogio(seg)}</p>
          : <p className="rt-relogio">{s.atual + 1}<small>de {n}</small></p>}
        {duvida && (
          <div className="rt-duvida" role="status">
            <p><b>Ainda está em {p.nome}?</b> {t ? `O normal é ${dur(t.seg)}.` : 'Já faz um tempo.'} Sem resposta, entra o tempo de sempre.</p>
            <div>
              <button type="button" className="rx-btn ghost tiny" onClick={() => agir((x, q) => aindaEstou(x, q))}>Ainda estou</button>
              <button type="button" className="rx-btn ghost tiny" onClick={() => agir((x, q) => { feito(x, tipos, q, cron); })}>Já passei</button>
              <button type="button" className="rx-btn ghost tiny" onClick={() => agir((x, q) => { usarSempre(x.passos[x.atual], tipos); fecharComSempre(x, tipos, q); })}>Terminei tudo</button>
            </div>
          </div>
        )}
        <div ref={botao} className="rt-feito"><BotaoVidro onClick={concluir} icone={<Check aria-hidden="true" />}>{prox ? 'Feito' : 'Feito, terminar'}</BotaoVidro></div>
      </div>
      <div className="rt-abaixo">
        <button type="button" disabled={!s.trilha.length} onClick={() => agir((x, q) => voltar(x, q))}><ArrowLeft size={18} aria-hidden="true" />Voltar</button>
        <button type="button" onClick={() => agir((x, q) => pular(x, q))}><SkipForward size={18} aria-hidden="true" />Pular</button>
        {cron && <button type="button" onClick={() => agir((x, q) => pausar(x, q))}>{parado ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}{parado ? 'Retomar' : 'Pausar'}</button>}
      </div>
      <p className="rt-depois">{prox ? <>Depois vem <b>{prox.nome}</b>{cron && tipos[prox.id] ? `, ${dur(tipos[prox.id].seg)}` : ''}</> : 'É o último passo.'}{falta != null && cron && !parado && !duvida && <span>Termina perto das {hora(agora + falta * 1000)}</span>}</p>

      {lista && (
        <div className="rt-lista" role="dialog" aria-label="Passos desta vez">
          <div className="rt-lista-t"><b>Passos</b><button type="button" className="rx-icon-btn" autoFocus aria-label="Fechar lista" onClick={() => setLista(false)}><X size={18} /></button></div>
          <ol>
            {s.passos.map((x, i) => (
              <li key={x.id}>
                <button type="button" aria-current={i === s.atual ? 'step' : undefined} disabled={x.estado !== 'espera' || i === s.atual} onClick={() => { setLista(false); agir((y, q) => irPara(y, i, q)); }}>
                  <IconePasso nome={x.nome} cor={cor} corSimbolo={corSimbolo} tamanho={34} feito={x.estado === 'feito'} apagado={x.estado === 'pulado'} />
                  <span>{x.nome}</span>
                  <em>{i === s.atual ? 'agora' : x.estado === 'pulado' ? 'pulado' : x.estado === 'feito' ? (cron ? `${x.aprox ? 'cerca de ' : ''}${dur(x.seg)}` : 'feito') : 'fazer agora'}</em>
                </button>
              </li>
            ))}
          </ol>
          {'wakeLock' in navigator && <button type="button" role="switch" aria-checked={acesa} className="pm-linha" onClick={() => setAcesa((v) => !v)}><span><b>Manter a tela acesa</b><small>Gasta mais bateria.</small></span><i className="pm-chave" aria-hidden="true" /></button>}
          <button type="button" className="rt-descartar" onClick={onDescartar}><Trash2 size={16} aria-hidden="true" />Descartar esta vez</button>
        </div>
      )}
    </Cena>
  );
}
