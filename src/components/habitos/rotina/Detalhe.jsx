import React from 'react';
import { ListChecks, Play, Timer } from 'lucide-react';
import { AbasVidro, BotaoVidro } from '../../rx/Vidro';
import { aproximado, dur, hora, horaMin, horarios, metricas, relampago, somaTipica, tiposDe, total } from '../../../domain/rotina';
import { IconePasso, useRelogio } from './pecas';

const N = ({ s }) => { const [n, ...u] = dur(s).split(' '); return u.length === 1 ? <>{n}<small> {u[0]}</small></> : <>{dur(s)}</>; };

/** Parte da rotina no cartão do hábito escolhido: tempo, passos, botões e registros. */
export function DetalheRotina({ h, rot, hist, sessao, cor, corSimbolo, curta, setCurta, valeHoje, onIniciar, onContinuar, onJaFiz, onVer, registroHoje }) {
  const agora = useRelogio(30000);
  const tipos = tiposDe(rot, hist);
  const soma = somaTipica(rot, hist, curta);
  const q = rot.cron ? horarios(rot, soma, agora) : null;
  const andando = sessao?.rid === h.id;
  const temCurta = rot.passos.some((p) => p.opcional) && rot.passos.some((p) => !p.opcional);
  const medido = rot.passos.some((p) => tipos[p.id]?.fonte === 'medido');
  const livre = !h.completed && !andando && valeHoje;
  // Um horário só, o que ajuda a decidir agora
  const atrasa = q?.alvo && q.comecar < agora && q.alvo > agora;
  const quando = !q ? null : q.alvo && q.comecar > agora ? [hora(q.comecar), `comece até, para terminar às ${hora(q.alvo)}`] : livre ? [hora(q.fim), atrasa ? `termina, começando agora. Passa das ${hora(q.alvo)}` : 'termina, começando agora'] : q.alvo ? [hora(q.comecar), `comece até, para terminar às ${hora(q.alvo)}`] : null;

  return (
    <div className="rt-det">
      {rot.cron && (
        <div className="rt-nums">
          <div><b>{soma ? <N s={soma} /> : '–'}</b><span>{soma ? (medido ? 'costuma levar' : 'previsto') : 'sem tempo ainda, o app aprende na primeira vez'}</span></div>
          {quando && <div><b>{quando[0]}</b><span>{quando[1]}</span></div>}
        </div>
      )}
      {livre && temCurta && <AbasVidro rotulo="Versão da rotina" className="rt-abas" larga valor={curta ? 'curta' : 'completa'} aoMudar={(v) => setCurta(v === 'curta')} opcoes={[{ valor: 'completa', rotulo: 'Completa' }, { valor: 'curta', rotulo: 'Curta' }]} />}
      <ol className="rt-passos" aria-label="Passos">
        {rot.passos.map((p) => (
          <li key={p.id} className={curta && p.opcional && livre ? 'fora' : ''}>
            <IconePasso nome={p.nome} cor={cor} corSimbolo={corSimbolo} tamanho={34} />
            <span>{p.nome}{p.opcional && <small>pode faltar</small>}</span>
            {rot.cron && <em>{tipos[p.id] ? dur(tipos[p.id].seg) : ''}</em>}
          </li>
        ))}
      </ol>
      <div className="rt-acoes">
        {andando ? <BotaoVidro onClick={onContinuar} icone={<Play aria-hidden="true" />}>Continuar</BotaoVidro>
          : livre ? <><BotaoVidro onClick={onIniciar} icone={<Play aria-hidden="true" />}>Iniciar rotina</BotaoVidro><button type="button" className="rx-btn ghost" onClick={onJaFiz}>Já fiz</button></>
            : registroHoje ? <button type="button" className="rx-btn ghost" onClick={() => onVer(registroHoje)}>Ver o registro de hoje</button> : null}
      </div>
      {rot.cron && <Registros rot={rot} hist={hist} onVer={onVer} usual={somaTipica(rot, hist)} />}
    </div>
  );
}

function Registros({ rot, hist, usual, onVer }) {
  const rs = hist.filter((r) => r.rid === rot.id && r.cron && total(r) > 0).slice(-14);
  if (!rs.length) return null;
  const m = metricas(rot, hist);
  const max = Math.max(...rs.map(total));
  const fora = (r) => aproximado(r) || relampago(r, usual);
  const demora = m.passos.filter((p) => p.tipico?.n).sort((a, b) => b.tipico.seg - a.tipico.seg)[0];
  const pulado = [...m.passos].sort((a, b) => b.pulos - a.pulos)[0];
  const dif = m.antes ? Math.round((m.agora - m.antes) / 60) : 0;
  const frase = !m.antes ? (m.medidas < 6 ? `${m.medidas === 1 ? '1 vez medida' : `${m.medidas} vezes medidas`}. Com 6, dá para ver a evolução.` : '') : dif <= -1 ? `${-dif} min mais rápido do que no começo.` : dif >= 1 ? `${dif} min a mais do que no começo.` : 'O tempo está estável.';
  const fatos = [
    m.medidas >= 3 && ['Costuma ficar entre', `${dur(m.de)} e ${dur(m.ate)}`],
    demora && ['O que mais demora', `${demora.nome}, ${dur(demora.tipico.seg)}`],
    pulado?.pulos > 0 && ['O que você mais pula', `${pulado.nome}, ${pulado.pulos} de ${pulado.vezes}`],
    m.comeca != null && ['Costuma começar às', horaMin(m.comeca)]
  ].filter(Boolean);
  return (
    <section className="rt-reg" aria-label="Registros da rotina">
      <div className="hb-detail-box-head"><span><Timer size={13} /> Tempo de cada vez</span><small>{frase}</small></div>
      <ul className="rt-barras">
        {rs.map((r) => {
          const t = `${r.dia.slice(8)}/${r.dia.slice(5, 7)}: ${aproximado(r) ? 'cerca de ' : ''}${dur(total(r))}${r.curta ? ', versão curta' : ''}`;
          return <li key={r.dia}><button type="button" className={fora(r) ? 'apx' : r.curta ? 'cur' : ''} aria-label={t} title={t} onClick={() => onVer(r)}><b><i style={{ height: `${Math.max(6, (total(r) / max) * 100)}%` }} /></b><span>{Number(r.dia.slice(8))}</span></button></li>;
        })}
      </ul>
      {(rs.some(fora) || rs.some((r) => r.curta)) && <p className="rt-leg">{rs.some(fora) && <span><i className="apx" />aproximado, fora das médias</span>}{rs.some((r) => r.curta && !fora(r)) && <span><i className="cur" />versão curta</span>}</p>}
      <dl>{fatos.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    </section>
  );
}

/** "Já fiz": conta como feita sem cronometrar e sem mexer nas médias. */
export function JaFiz({ h, rot, hist, curta, onFechar, onFeito }) {
  const soma = somaTipica(rot, hist, curta);
  const [qual, setQual] = React.useState('sempre');
  const [min, setMin] = React.useState('');
  const [erro, setErro] = React.useState('');
  const enviar = (e) => {
    e.preventDefault();
    const n = parseInt(min, 10);
    if (rot.cron && qual === 'min' && !(n > 0 && n <= 720)) { setErro('Escreva os minutos, de 1 a 720.'); return; }
    onFeito(rot.cron && qual === 'min' ? n * 60 : null);
  };
  return (
    <div className="rx-overlay" onClick={onFechar}>
      <form className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="rt-jf-t" onClick={(e) => e.stopPropagation()} onSubmit={enviar} style={{ maxWidth: 420 }}>
        <h2 id="rt-jf-t">{rot.cron ? 'Quanto tempo levou?' : `Já fez ${h.title}?`}</h2>
        <p className="rx-sub">{rot.cron ? 'Uma ideia já basta. Conta como feita hoje e não muda as suas médias.' : 'Conta como feita hoje.'}</p>
        {rot.cron && (
          <div className="rt-opcoes" role="radiogroup" aria-label="Quanto tempo levou">
            <button type="button" role="radio" aria-checked={qual === 'sempre'} onClick={() => { setQual('sempre'); setErro(''); }}><ListChecks size={18} /><span><b>{soma ? 'O tempo de sempre' : 'Não sei agora'}</b><small>{soma ? dur(soma) : 'Fica sem tempo, dá para ajustar depois'}</small></span></button>
            <div className="rt-op-min"><button type="button" role="radio" aria-checked={qual === 'min'} onClick={() => setQual('min')}><Timer size={18} /><span><b>Outro tempo</b><small>Em minutos</small></span></button>
              <input className="es-input" inputMode="numeric" aria-label="Minutos" placeholder={soma ? String(Math.round(soma / 60)) : '40'} value={min} onFocus={() => setQual('min')} onChange={(e) => { setMin(e.target.value); setErro(''); }} /></div>
          </div>
        )}
        <p className="rt-erro" role="alert">{erro}</p>
        <div className="rt-pe"><button type="button" className="rx-btn ghost" onClick={onFechar}>Cancelar</button><BotaoVidro type="submit">Marcar como feita</BotaoVidro></div>
      </form>
    </div>
  );
}
