import React, { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { abandonada, aproximado, dia, dur, fecharComSempre, iniciar as nova, jaFiz, registro, rotinaDe, separarJuntos, tiposDe, total } from '../../../domain/rotina';
import { coresDoHabito } from '../../rx/IconeRelevo';
import { DetalheRotina, JaFiz } from './Detalhe';
import { Fazer } from './Fazer';
import { apagar, definirFechada, definirSessao, guardar, marcarDia, marcarHoje, rotinasAgora, useRotinas } from './guardado';
import { Registro } from './Registro';
import '../../../styles/rotina.css';

const feitos = (n) => `${n} ${n === 1 ? 'passo' : 'passos'}`;

/** Tudo o que a aba Hábitos precisa da função especial Rotina, num lugar só. */
export function useRotina({ todos, setHabits, recordDayStatus, showToast, onLogSubclassEffort, minimo }) {
  const { sessao, registros: hist, fechada } = useRotinas();
  const [tela, setTela] = useState(null); // { tipo: 'fazer' | 'registro' | 'jafiz', ... }
  const [versao, setVersao] = useState({}); // curta ou completa, por hábito
  const achar = (id) => todos.find((h) => h.id === id);
  const corDe = (h) => ({ cor: h.color || h.periodConfig?.color || 'var(--rx-m-habitos)', corSimbolo: coresDoHabito(h).corSimbolo });
  const curtaDe = (h) => versao[h.id] ?? Boolean(minimo && rotinaDe(h)?.passos.some((p) => p.opcional) && rotinaDe(h).passos.some((p) => !p.opcional));

  // Marca (ou reabre) o hábito no dia do registro: hoje na lista, dias passados no registro diário.
  const marcar = (h, data, feito, conta = false) => {
    if (data !== dia(Date.now())) { marcarDia(h, data, feito); return; }
    const alvo = h.target || 1;
    setHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, completed: feito, current: feito ? alvo : 0 } : x)));
    recordDayStatus(h.id, feito);
    if (conta && feito && !h.completed && h.subclassName && onLogSubclassEffort) onLogSubclassEffort(h.category, h.subclassName, 1);
    marcarHoje(h.id, { current: feito ? alvo : 0, completed: feito });
  };
  const concluir = (h, rec, conta = true) => { guardar(rec); marcar(h, rec.dia, true, conta); };
  const tirar = (h, rec, msg) => {
    apagar(rec);
    marcar(h, rec.dia, false);
    showToast?.(msg, () => concluir(h, rec, false));
  };

  const terminar = (h, s) => {
    const rot = rotinaDe(h);
    separarJuntos(s, tiposDe(rot, hist));
    const rec = registro(s, rot.cron);
    concluir(h, rec);
    definirSessao(null);
    return rec;
  };

  // Parada há horas (ou desde ontem): fecha com o tempo de sempre e avisa.
  const conferir = useRef(null);
  conferir.current = () => {
    const s = rotinasAgora().sessao;
    if (!s || !todos.length || !abandonada(s, Date.now())) return;
    const h = achar(s.rid);
    const rot = rotinaDe(h);
    setTela((t) => (t?.tipo === 'fazer' ? null : t));
    if (!rot) { definirSessao(null); return; }
    const copia = structuredClone(s);
    fecharComSempre(copia, tiposDe(rot, hist), copia.mexeu);
    definirFechada(terminar(h, copia));
  };
  const carregou = todos.length > 0;
  useEffect(() => {
    // marca feita sem internet e ainda não enviada: a lista que veio do servidor não sabe dela
    const { marcas } = rotinasAgora();
    if (carregou && Object.keys(marcas).length) setHabits((prev) => prev.map((x) => (marcas[x.id]?.dia === dia(Date.now()) ? { ...x, completed: marcas[x.id].completed, current: marcas[x.id].current } : x)));
    conferir.current();
    const i = setInterval(() => conferir.current(), 30000);
    const volta = () => { if (document.visibilityState === 'visible') conferir.current(); };
    document.addEventListener('visibilitychange', volta);
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', volta); };
  }, [carregou, setHabits]);

  const iniciar = (h) => {
    if (sessao && sessao.rid !== h.id) {
      const outra = achar(sessao.rid);
      if (outra) { showToast?.(`"${outra.title}" está em andamento. Termine ou descarte antes de começar outra.`); return; }
    }
    if (sessao?.rid !== h.id) definirSessao(nova(rotinaDe(h), Date.now(), curtaDe(h)));
    setTela({ tipo: 'fazer', id: h.id });
  };
  const fechar = () => setTela(null);
  const registroDe = (h, data) => hist.find((r) => r.rid === h.id && r.dia === data);
  /** Bolinha da lista: pendente pergunta o tempo; feita reabre (e guarda o registro para desfazer). */
  const alternar = (h) => {
    if (!h.completed) { setTela(sessao?.rid === h.id ? { tipo: 'fazer', id: h.id } : { tipo: 'jafiz', id: h.id }); return true; }
    const rec = registroDe(h, dia(Date.now()));
    if (!rec) return false;
    tirar(h, rec, `${h.title} reaberta.`);
    return true;
  };

  const meta = (h) => {
    const rot = rotinaDe(h);
    if (sessao?.rid === h.id) return `Em andamento, passo ${sessao.atual + 1} de ${sessao.passos.length}`;
    const rec = h.completed && registroDe(h, dia(Date.now()));
    if (rec && total(rec) >= 60) return `${feitos(rot.passos.length)}, feita em ${aproximado(rec) ? 'cerca de ' : ''}${dur(total(rec))}`;
    const v = Object.values(tiposDe(rot, hist));
    const soma = rot.cron && v.every(Boolean) ? v.reduce((a, t) => a + t.seg, 0) : 0;
    return `${feitos(rot.passos.length)}${soma ? `, cerca de ${dur(soma)}` : ''}`;
  };

  const h = tela && achar(tela.id);
  const rot = rotinaDe(h);
  let telas = null;
  if (h && rot) {
    if (tela.tipo === 'fazer' && sessao?.rid === h.id) {
      telas = <Fazer h={h} rot={rot} sessao={sessao} hist={hist} {...corDe(h)} onSair={fechar}
        onFim={(s) => { const rec = terminar(h, s); setTela({ tipo: 'registro', id: h.id, dia: rec.dia, recem: true }); }}
        onDescartar={() => { const s = sessao; definirSessao(null); fechar(); showToast?.('Esta vez foi descartada.', () => definirSessao(s)); }} />;
    } else if (tela.tipo === 'registro') {
      const rec = registroDe(h, tela.dia);
      if (rec) telas = <Registro key={rec.dia} h={h} rot={rot} rec={rec} hist={hist} recem={tela.recem} ajustar={tela.ajustar} {...corDe(h)} onFechar={fechar}
        onSalvar={(r) => { guardar(r); if (fechada) definirFechada(null); if (tela.ajustar) fechar(); }}
        onApagar={() => { fechar(); tirar(h, rec, 'Registro apagado.'); }} />;
    } else if (tela.tipo === 'jafiz') {
      telas = <JaFiz h={h} rot={rot} hist={hist} curta={curtaDe(h)} onFechar={fechar}
        onFeito={(seg) => { concluir(h, { ...jaFiz(rot, hist, Date.now(), seg, curtaDe(h)), cron: rot.cron }); fechar(); showToast?.(`${h.title} feita.`, () => { const r = registroDe(h, dia(Date.now())) || { rid: h.id, dia: dia(Date.now()) }; apagar(r); marcar(h, r.dia, false); }); }} />;
    }
  }

  const hf = fechada && achar(fechada.rid);
  const aviso = hf ? (
    <div className="hb-minimo-faixa rt-aviso" role="status">
      <Timer size={18} aria-hidden="true" />
      <p><b>{hf.title} ficou aberta{fechada.dia === dia(Date.now()) ? '' : ' de um dia para o outro'}.</b> Fechei com o tempo de sempre{total(fechada) ? `, cerca de ${dur(total(fechada))}` : ''}.</p>
      <div>
        {fechada.cron && rotinaDe(hf) && <button type="button" className="rx-btn ghost tiny" onClick={() => setTela({ tipo: 'registro', id: hf.id, dia: fechada.dia, ajustar: true })}>Ajustar tempos</button>}
        <button type="button" className="rx-btn ghost tiny" onClick={() => tirar(hf, fechada, `${hf.title} voltou a ficar pendente.`)}>Não terminei</button>
        <button type="button" className="rx-btn ghost tiny" onClick={() => definirFechada(null)}>Está certo</button>
      </div>
    </div>
  ) : null;

  const detalhe = (x, valeHoje) => {
    const r = rotinaDe(x);
    return r && <DetalheRotina key={x.id} h={x} rot={r} hist={hist} sessao={sessao} {...corDe(x)} valeHoje={valeHoje} curta={curtaDe(x)} setCurta={(v) => setVersao((a) => ({ ...a, [x.id]: v }))}
      onIniciar={() => iniciar(x)} onContinuar={() => iniciar(x)} onJaFiz={() => setTela({ tipo: 'jafiz', id: x.id })} registroHoje={registroDe(x, dia(Date.now()))}
      onVer={(rec) => setTela({ tipo: 'registro', id: x.id, dia: rec.dia })} />;
  };

  return { hist, meta, iniciar, alternar, aviso, telas, detalhe, andando: (x) => sessao?.rid === x.id };
}
