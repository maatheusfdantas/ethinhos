import React, { useState } from 'react';
import { ChevronDown, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { BotaoVidro } from '../../rx/Vidro';
import { aproximado, dur, hora, metricas, relampago, somaTipica, tiposDe, total } from '../../../domain/rotina';
import { periodoDoCeu } from '../../painel/LinhaDoAgora';
import { Cena } from './Cena';
import { IconePasso } from './pecas';

const dataLonga = (d) => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${d}T12:00:00`)).replace(/^./, (c) => c.toUpperCase());

/** Fim da rotina e registro de um dia: tempo total, tempo de cada passo e a correção deles. */
export function Registro({ h, rot, rec, hist, recem, ajustar, cor, corSimbolo, onSalvar, onApagar, onFechar }) {
  const [edita, setEdita] = useState(ajustar && rec.cron ? rec.passos : null);
  const passos = edita || rec.passos;
  const cron = rec.cron;
  const outros = hist.filter((r) => r.dia !== rec.dia);
  const tipos = tiposDe(rot, outros);
  const t = total({ passos });
  const apx = aproximado({ passos });
  const m = metricas(rot, outros);
  const rapido = cron && !apx && relampago(rec, somaTipica(rot, outros));
  const dif = m.medidas >= 3 && !rec.curta && !apx && !rapido && !edita ? Math.round((t - m.tipico) / 60) : null;
  const pulados = passos.filter((p) => p.estado === 'pulado').length;
  const troca = (i, novo) => setEdita(edita.map((p, k) => { if (k !== i) return p; const { aprox: _a, junto: _j, medido: _m, ...resto } = p; return { ...resto, ...novo }; }));
  const por = (i, seg) => troca(i, { estado: 'feito', seg: Math.max(60, Math.min(43200, seg)) });
  const inicio = rec.inicio ? new Date(rec.inicio) : null;

  const texto = edita ? 'Os tempos que você corrigir passam a valer nas médias.'
    : rapido ? 'Marcada de uma vez, então fica fora das médias. Dá para corrigir os tempos.'
      : dif != null ? (dif <= -1 ? `${-dif} min mais rápido do que o de sempre.` : dif >= 1 ? `${dif} min a mais do que o de sempre.` : 'No tempo de sempre.')
        : cron && apx && t ? 'Parte do tempo é aproximada, e essa parte não entra nas médias.'
          : `${passos.length - pulados} de ${passos.length} passos feitos.`;

  return (
    <Cena rotulo={`Registro de ${h.title}`} passos={passos} atual={passos.length} avanco={0} cor={cor} corSimbolo={corSimbolo} periodo={inicio && !recem ? periodoDoCeu(inicio.getHours() + inicio.getMinutes() / 60) : undefined}
      titulo={cron ? (t ? <>{apx && <small>cerca de </small>}{dur(t)}</> : 'Feita') : 'Feita'} texto={texto} onFechar={() => (edita && !ajustar ? setEdita(null) : onFechar())}
      topo={<>
        <GlassButton size="lg" className="rt-redondo" aria-label="Fechar registro" icon={<ChevronDown aria-hidden="true" />} onClick={onFechar} />
        <div className="rt-agora"><b>{h.title}</b><span>{dataLonga(rec.dia)}{rec.inicio ? `, começou às ${hora(rec.inicio)}` : ''}</span></div>
        {onApagar ? <GlassButton size="lg" className="rt-redondo" aria-label="Apagar este registro" title="Apagar este registro" icon={<Trash2 aria-hidden="true" />} onClick={onApagar} /> : <span />}
      </>}>
      <div className={`rt-cartao rt-tempos${edita ? ' editando' : ''}`}>
        <ol>
          {passos.map((p, i) => (
            <li key={p.id}>
              <IconePasso nome={p.nome} cor={cor} corSimbolo={corSimbolo} tamanho={34} apagado={p.estado === 'pulado'} />
              <span className="nome">{p.nome}
                {edita && p.medido > 0 && <button type="button" onClick={() => troca(i, { seg: p.medido })}>Medido: {dur(p.medido)}</button>}
                {edita && !p.medido && p.estado === 'feito' && tipos[p.id] && Math.abs(tipos[p.id].seg - (p.seg || 0)) > 59 && <button type="button" onClick={() => setEdita(edita.map((q, k) => (k === i ? { ...q, seg: Math.round(tipos[p.id].seg), aprox: true, junto: undefined } : q)))}>De sempre: {dur(tipos[p.id].seg)}</button>}
              </span>
              {!edita ? <em>{p.estado === 'pulado' ? 'pulado' : !cron ? 'feito' : p.seg == null ? 'sem tempo' : p.junto && p.seg < 10 ? <small>marcado junto</small> : <>{p.aprox && <small>cerca de </small>}{dur(p.seg)}</>}</em>
                : p.estado === 'pulado' ? <button type="button" className="rx-btn ghost tiny" onClick={() => troca(i, { estado: 'feito', seg: tipos[p.id] ? Math.round(tipos[p.id].seg) : null, aprox: true })}>Eu fiz</button>
                  : <span className="rt-passo">
                    <button type="button" aria-label={`Menos 1 minuto em ${p.nome}`} disabled={!(p.seg > 60)} onClick={() => por(i, p.seg - 60)}><Minus size={16} /></button>
                    <label><input inputMode="numeric" aria-label={`Minutos em ${p.nome}`} placeholder={p.seg == null ? '–' : `${p.seg} s`} value={p.seg >= 60 ? Math.round(p.seg / 60) : ''} onChange={(e) => { const n = parseInt(e.target.value, 10); if (n > 0) por(i, n * 60); else troca(i, { seg: null, aprox: true }); }} />{p.seg >= 60 && 'min'}</label>
                    <button type="button" aria-label={`Mais 1 minuto em ${p.nome}`} onClick={() => por(i, (p.seg || 0) + 60)}><Plus size={16} /></button>
                  </span>}
            </li>
          ))}
        </ol>
        <div className="rt-feito">
          {edita ? <><button type="button" className="rx-btn ghost" onClick={() => (ajustar ? onFechar() : setEdita(null))}>Cancelar</button><BotaoVidro onClick={() => { onSalvar({ ...rec, passos: edita }); setEdita(null); }}>Salvar tempos</BotaoVidro></>
            : <>{cron && <button type="button" className="rx-btn ghost" onClick={() => setEdita(rec.passos)}><Pencil size={16} aria-hidden="true" />Ajustar tempos</button>}<BotaoVidro onClick={onFechar}>{recem ? 'Concluir' : 'Fechar'}</BotaoVidro></>}
        </div>
      </div>
    </Cena>
  );
}
