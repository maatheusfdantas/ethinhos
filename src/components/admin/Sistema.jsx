import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import { ABAS_DO_APP } from '../../domain/adminPortal';
import { LabexTab } from '../labex/LabexTab';
import { Registro } from './Inicio';
import { Botao, Chave, Seg, faz } from './pecas';

function RegistroCompleto() {
  const [tipo, setTipo] = useState('');
  const [r, setR] = useState({ carregando: true, logs: [] });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vivo = true;
    setR((x) => ({ ...x, carregando: true, erro: false }));
    apiFetch(`/api/admin/logs${tipo ? `?tipo=${tipo}` : ''}`)
      .then(async (res) => { if (!res.ok) throw new Error('falhou'); return res.json(); })
      .then((d) => { if (vivo) setR({ logs: d.auditLogs || [] }); })
      .catch(() => { if (vivo) setR({ logs: [], erro: true }); });
    return () => { vivo = false; };
  }, [tipo, vez]);
  return (
    <section className="estreita">
      <label className="filtro">Mostrar<select value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">tudo</option><option value="admin">feito por admins</option><option value="seguranca">segurança</option><option value="conta">contas</option></select></label>
      {r.erro ? <p className="vazio">Não foi possível carregar o registro. <Botao tipo="txt" onClick={() => setVez(vez + 1)}>Tentar de novo</Botao></p>
        : r.carregando && !r.logs.length ? <p className="vazio" role="status">Carregando…</p>
          : <><Registro logs={r.logs} porDia />{r.logs.length >= 100 && <p className="nota">Mostrando os 100 mais recentes.</p>}</>}
    </section>
  );
}

export function Sistema({ parte, setParte, abas, espera, acoes }) {
  return (
    <>
      <header><h1>Sistema</h1></header>
      <Seg rotulo="Partes do sistema" valor={parte} aoMudar={setParte} opcoes={[['abas', 'Abas'], ['espera', 'Lista de espera', espera.length], ['registro', 'Registro'], ['labex', 'Labex']]} />
      {parte === 'abas' && (
        <section className="estreita"><p className="nota">Desligar uma aba esconde ela de todo mundo. Os dados ficam guardados. Para uma pessoa só, use a ficha dela.</p>
          <ul className="lista folha">{ABAS_DO_APP.map(([id, r]) => <li className="liga" key={id}><span>{r}</span><Chave ligada={abas[id] !== false} rotulo={`Mostrar ${r}`} onClick={() => acoes.abaGeral(id, r)} /></li>)}</ul></section>
      )}
      {parte === 'espera' && (
        <section className="estreita"><p className="nota">Quem pediu acesso pela página de apresentação. Copie o e-mail para fazer o convite você mesmo.</p>
          {espera.length ? <ul className="lista folha">{espera.map((w) => <li className="pend" key={w.id}><div><b>{w.name || w.email}</b><span>{[w.email, w.phone, faz(w.created_at)].filter(Boolean).join(', ')}</span></div><div className="acoes"><Botao onClick={() => acoes.copiar(w.email)}>Copiar e-mail</Botao><Botao tipo="perigo" onClick={() => acoes.tirarDaEspera(w)}>Remover</Botao></div></li>)}</ul> : <p className="vazio">Ninguém na lista de espera.</p>}</section>
      )}
      {parte === 'registro' && <RegistroCompleto />}
      {parte === 'labex' && <section className="labex" aria-label="Labex, laboratório de experimentos"><LabexTab /></section>}
    </>
  );
}
