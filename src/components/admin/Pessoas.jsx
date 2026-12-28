import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ABAS_DO_APP, isAccountActive, normalizeTicketStatus } from '../../domain/adminPortal';
import { passwordChecklist } from '../../domain/credentials';
import { Avatar, Botao, Chave, Seg, data, faz, primeiroNome } from './pecas';

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const FILTROS = {
  todas: () => true,
  validar: (p) => !p.email_verified && isAccountActive(p),
  desativadas: (p) => !isAccountActive(p),
  admins: (p) => p.role === 'admin'
};
const situacao = (p) => (!isAccountActive(p) ? ['Desativada', 'off'] : !p.email_verified ? ['Falta validar', 'falta'] : ['Ativa', '']);
const nomeDe = (p) => p.name || p.username || p.email;

export function Pessoas({ contas, aberta, abrir }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todas');
  const q = semAcento(busca.trim().replace(/^@/, ''));
  const lista = contas.filter(FILTROS[filtro]).filter((p) => !q || semAcento(`${p.name} ${p.username} ${p.email}`).includes(q));
  const n = (f) => contas.filter(FILTROS[f]).length;
  return (
    <>
      <header><h1>Pessoas</h1></header>
      <div className="barra">
        <label className="busca"><Search aria-hidden="true" /><input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail ou @" aria-label="Buscar pessoa" /></label>
        <Seg rotulo="Filtrar pessoas" valor={filtro} aoMudar={setFiltro} opcoes={[['todas', 'Todas', n('todas')], ['validar', 'Falta validar', n('validar')], ['desativadas', 'Desativadas', n('desativadas')], ['admins', 'Admins', n('admins')]]} />
      </div>
      {lista.length === 0 ? <p className="vazio">{q ? `Ninguém com “${busca.trim()}”.` : 'Ninguém aqui.'}</p> : (
        <ul className="lista folha">
          {lista.map((p) => {
            const [t, c] = situacao(p);
            return (
              <li key={p.id}>
                <button type="button" className="item gente" data-pessoa={p.id} aria-current={aberta === p.id ? 'true' : undefined} onClick={() => abrir(p.id)}>
                  <Avatar nome={nomeDe(p)} />
                  <span className="nome"><b>{nomeDe(p)}</b><span>{p.email}</span></span>
                  <span className="papel">{p.role === 'admin' ? 'Admin' : ''}</span>
                  <span className="quando">{p.last_login_at ? `Login ${faz(p.last_login_at)}` : 'Sem login registrado'}</span>
                  <span className={`sit ${c}`}>{t}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function TrocarSenha({ pessoa, trocar }) {
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const regras = passwordChecklist(senha.trim());
  if (!aberto) return <><p>Use quando a pessoa não consegue entrar.</p><Botao onClick={() => setAberto(true)}>Definir nova senha</Botao></>;
  const fecha = () => { setAberto(false); setSenha(''); };
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setEnviando(true); if (await trocar(pessoa, senha.trim())) fecha(); setEnviando(false); }}>
      <label>Nova senha<input value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus /></label>
      <ul className="regras">{regras.map((r) => <li key={r.id} className={r.ok ? 'ok' : ''}>{r.label}{r.ok && <span className="so-leitor"> (certo)</span>}</li>)}</ul>
      <div className="acoes"><button type="submit" className="b forte" disabled={enviando || !regras.every((r) => r.ok)}>Trocar senha</button><Botao onClick={fecha}>Cancelar</Botao></div>
    </form>
  );
}

const codigoVale = (p) => p.validation_token_preview && new Date(p.validation_token_expires_at) > new Date();
const comEspaco = (c) => String(c).replace(/^(\d{3})(\d{3})$/, '$1 $2');

export function Ficha({ pessoa: p, eu, chamados, abasDoApp, acoes, fechar, abrirChamado }) {
  const titulo = useRef(null);
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); titulo.current?.closest('.ficha')?.scrollTo?.(0, 0); }, [p.id]);
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open], .rx-overlay')) fechar(); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [fechar]);
  const [t, c] = situacao(p);
  const nome = nomeDe(p);
  const curto = primeiroNome(nome);
  const ativa = isAccountActive(p);
  const dela = chamados.filter((x) => x.user_id === p.id);
  return (
    <aside className="ficha" aria-label={`Ficha de ${nome}`}>
      <div className="cab"><Botao tipo="icone" aria-label="Fechar ficha" onClick={fechar}><X aria-hidden="true" /></Botao><Avatar nome={nome} /><h2 ref={titulo} tabIndex={-1}>{nome}</h2><p>@{p.username}<br />{p.email}</p></div>
      <dl className="fatos">
        <div><dt>Situação</dt><dd className={`sit ${c}`}>{t}</dd></div>
        <div><dt>Conta desde</dt><dd>{data(p.created_at)}</dd></div>
        <div><dt>Último login</dt><dd>{p.last_login_at ? faz(p.last_login_at) : 'Sem registro'}</dd></div>
      </dl>

      {!p.email_verified && ativa && (
        <section className="destaque"><h3>Falta validar a conta</h3>
          {codigoVale(p) ? <><p>Passe este código para {curto}. Vale até {data(p.validation_token_expires_at)}, {new Date(p.validation_token_expires_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</p><output>{comEspaco(p.validation_token_preview)}</output></> : <p>Sem isso a pessoa não consegue entrar. Valide você mesmo ou gere um código para ela digitar.</p>}
          <div className="acoes">
            {codigoVale(p) && <Botao tipo="forte" onClick={() => acoes.copiar(p.validation_token_preview)}>Copiar código</Botao>}
            <Botao tipo={codigoVale(p) ? '' : 'forte'} onClick={() => acoes.validar(p)}>Validar agora</Botao>
            <Botao onClick={() => acoes.gerarCodigo(p)}>{codigoVale(p) ? 'Gerar outro' : 'Gerar código de 48h'}</Botao>
          </div>
        </section>
      )}

      {dela.length > 0 && <section><h3>Chamados</h3><ul className="mini">{dela.map((x) => { const s = normalizeTicketStatus(x.status); return <li key={x.id}><button type="button" className="link" onClick={() => abrirChamado(x.id)}>{x.subject || 'Sem assunto'}</button><span>{s === 'resolvido' ? 'resolvido' : s === 'em_andamento' ? 'respondido' : 'sem resposta'}</span></li>; })}</ul></section>}

      {p.id === eu ? <section><p className="nota">Esta é a sua conta. Para você não ficar de fora do portal, aqui não dá para mudar seu papel, se desativar nem se excluir.</p></section> : (
        <>
          <section><h3>Papel</h3><Seg rotulo="Papel" valor={p.role} aoMudar={(v) => v !== p.role && acoes.papel(p, v)} opcoes={[['user', 'Pessoa'], ...(p.role === 'moderator' ? [['moderator', 'Moderação']] : []), ['admin', 'Admin']]} /><p className="nota">Admin entra neste portal e pode mudar outras contas.</p></section>
          <section><h3>Abas liberadas</h3><ul className="abas">{ABAS_DO_APP.map(([id, r]) => { const geral = abasDoApp[id] !== false; return <li className="liga" key={id}><span>{r}{!geral && <small>desligada para todos</small>}</span><Chave ligada={geral && p.permissions?.[id] !== false} disabled={!geral} rotulo={`${r} para ${nome}`} onClick={() => acoes.aba(p, id)} /></li>; })}</ul></section>
          <section><h3>Senha</h3><TrocarSenha key={p.id} pessoa={p} trocar={acoes.senha} /></section>
          <section><h3>Acesso</h3><div className="acoes">{ativa ? <Botao onClick={() => acoes.desativar(p)}>Desativar conta</Botao> : <Botao tipo="forte" onClick={() => acoes.reativar(p)}>Reativar conta</Botao>}<Botao tipo="perigo" onClick={() => acoes.excluir(p)}>Excluir conta</Botao></div></section>
        </>
      )}
    </aside>
  );
}
