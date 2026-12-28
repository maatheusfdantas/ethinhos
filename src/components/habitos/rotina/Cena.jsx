import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { Ceu, periodoDoCeu, quebrarNome } from '../../painel/LinhaDoAgora';
import { useTemaClaro } from '../../painel/useTemaClaro';
import { useFecharComEsc } from '../../../hooks/useFecharComEsc';
import { IconePasso } from './pecas';

const PONTOS = 480;
/** Arco do sol: sobe e desce entre as duas pontas do horizonte. */
const curva = (W, H) => {
  const topo = 34;
  const chao = H - 104;
  const x = (u) => 12 + u * (W - 24);
  const y = (u) => chao - (chao - topo) * Math.sin(Math.PI * u) ** .62;
  const pts = Array.from({ length: PONTOS + 1 }, (_, i) => [x(i / PONTOS), y(i / PONTOS)]);
  return { chao, x, y, d: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') };
};

/** O caminho da rotina no céu da hora: um passo por trecho, e o sol (a lua, à noite) anda com o tempo. */
function Caminho({ passos, atual, avanco, cor, corSimbolo, noite, aoMedir }) {
  const caixa = useRef(null);
  const [tam, setTam] = useState({ W: 0, H: 0 });
  useLayoutEffect(() => {
    const el = caixa.current;
    const medir = () => setTam((a) => (a.W === el.clientWidth && a.H === el.clientHeight ? a : { W: el.clientWidth, H: el.clientHeight }));
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const g = useMemo(() => (tam.W && tam.H ? curva(tam.W, tam.H) : null), [tam]);
  const n = passos.length;
  const u = Math.max(0, Math.min(1, (atual + avanco) / n));
  const sol = g && [g.x(u), g.y(u)];
  useLayoutEffect(() => { if (sol) aoMedir(caixa.current, sol, g.chao); });
  const vao = tam.W / n;
  const icone = Math.round(Math.max(20, Math.min(44, vao * .52)));
  return (
    <div className={`rt-caminho${noite ? ' noite' : ''}`} ref={caixa} aria-hidden="true">
      {g && (
        <>
          <svg width={tam.W} height={tam.H}>
            <path d={`M0 ${g.chao}H${tam.W}`} className="chao" />
            <path d={g.d} className="falta" />
          </svg>
          <div className="rt-andou" style={{ width: sol[0] }}><svg width={tam.W} height={tam.H}><path d={g.d} /></svg></div>
          {passos.map((p, i) => {
            const c = (i + .5) / n;
            const est = p.estado === 'espera' ? (i === atual ? 'agora' : 'vem') : p.estado;
            return (
              <div key={p.id} className={`rt-pt ${est}`} style={{ left: g.x(c), top: g.y(c) + 22, width: vao }}>
                {vao >= 24 ? <IconePasso nome={p.nome} cor={cor} corSimbolo={corSimbolo} tamanho={icone} feito={p.estado === 'feito'} apagado={p.estado === 'pulado'} /> : <i />}
                {vao >= 88 && <span>{quebrarNome(p.nome, Math.floor(vao / 7.6)).map((l, k) => <React.Fragment key={k}>{k > 0 && <br />}{l}</React.Fragment>)}</span>}
              </div>
            );
          })}
          <i className="rt-sol" style={{ transform: `translate(${sol[0].toFixed(1)}px, ${sol[1].toFixed(1)}px)` }}>{u >= 1 && <Check size={16} strokeWidth={3} />}</i>
        </>
      )}
    </div>
  );
}

/** Tela cheia da rotina: céu da hora, caminho, título enorme à esquerda e o que fazer à direita. */
export function Cena({ rotulo, topo, passos, atual, avanco, cor, corSimbolo, titulo, texto, children, onFechar, periodo }) {
  const claro = useTemaClaro();
  const tela = useRef(null);
  const agora = new Date();
  const per = periodo || periodoDoCeu(agora.getHours() + agora.getMinutes() / 60);
  useFecharComEsc(true, onFechar);
  useEffect(() => {
    const antes = document.activeElement;
    const app = document.getElementById('root');
    const rolagem = document.body.style.overflow;
    // escondido, e não só coberto: o vidro dos botões desenha o que está atrás dele na página
    if (app) { app.inert = true; app.style.visibility = 'hidden'; }
    document.body.style.overflow = 'hidden';
    // sem rolar: no celular a tela tem de abrir pelo começo
    const foco = tela.current.querySelectorAll('[data-foco] button');
    foco[foco.length - 1]?.focus({ preventScroll: true });
    return () => { if (app) { app.inert = false; app.style.visibility = ''; } document.body.style.overflow = rolagem; if (antes?.isConnected) antes.focus?.(); };
  }, []);
  // a luz do céu nasce onde o sol está na tela
  const aoMedir = (el, [x, y], chao) => {
    const a = el.getBoundingClientRect();
    const t = tela.current;
    const b = t.getBoundingClientRect();
    t.style.setProperty('--rt-x', `${(a.left - b.left + x).toFixed(0)}px`);
    t.style.setProperty('--rt-y', `${(a.top - b.top + t.scrollTop + y).toFixed(0)}px`);
    t.style.setProperty('--rt-hz', `${(a.top - b.top + t.scrollTop + chao).toFixed(0)}px`);
  };
  return createPortal(
    <div className="rt-cheia" role="dialog" aria-modal="true" aria-label={rotulo} ref={tela}>
      <div className="rt-palco">
        <Ceu periodo={per} claro={claro} />
        <header className="rt-topo">{topo}</header>
        <div className="rt-esq">
          <Caminho passos={passos} atual={atual} avanco={avanco} cor={cor} corSimbolo={corSimbolo} noite={per === 'night'} aoMedir={aoMedir} />
          <div className="rt-tit"><h2>{titulo}</h2>{texto && <p>{texto}</p>}</div>
        </div>
        <div className="rt-dir" data-foco>{children}</div>
      </div>
    </div>,
    document.body
  );
}
