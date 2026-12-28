import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { isTicketResolved, normalizeTicketStatus } from '../../domain/adminPortal';
import { AdminSupportGrant } from '../support/AdminSupportGrant';
import { Botao, Seg, faz, primeiroNome } from './pecas';

const telaLarga = '(min-width: 900px)';
function useLarga() {
  const [larga, setLarga] = useState(() => window.matchMedia?.(telaLarga).matches ?? true);
  useEffect(() => {
    const m = window.matchMedia?.(telaLarga);
    if (!m?.addEventListener) return undefined;
    const muda = () => setLarga(m.matches);
    m.addEventListener('change', muda);
    return () => m.removeEventListener('change', muda);
  }, []);
  return larga;
}

const semResposta = (c) => !String(c.admin_reply || '').trim();
const estado = (c) => (isTicketResolved(c) ? (semResposta(c) ? 'Resolvido sem resposta gravada' : `Resolvido, aberto ${faz(c.created_at)}`) : normalizeTicketStatus(c.status) === 'aberto' ? `Sem resposta ${faz(c.created_at)}` : `Respondido ${faz(c.updated_at)}`);

export function Chamados({ chamados, contas, escolhido, escolher, rascunhos, rascunhar, acoes, abrirPessoa }) {
  const larga = useLarga();
  const atualFixo = chamados.find((c) => c.id === escolhido);
  const [caixa, setCaixa] = useState(atualFixo && isTicketResolved(atualFixo) ? 'resolvidos' : 'abertos');
  const abertos = chamados.filter((c) => !isTicketResolved(c));
  const resolvidos = chamados.filter(isTicketResolved);
  const lista = caixa === 'abertos'
    ? [...abertos].sort((a, b) => (normalizeTicketStatus(a.status) === 'aberto' ? 0 : 1) - (normalizeTicketStatus(b.status) === 'aberto' ? 0 : 1) || new Date(a.created_at) - new Date(b.created_at))
    : resolvidos;
  const atual = lista.find((c) => c.id === escolhido) || (larga ? lista[0] : null);
  const reabrir = async (c) => { if (await acoes.situacao(c, 'aberto')) { setCaixa('abertos'); escolher(c.id); } };
  return (
    <>
      <header><h1>Chamados</h1></header>
      <div className="caixa" data-aberto={Boolean(atual)}>
        <div className="fila">
          <Seg rotulo="Filtrar chamados" valor={caixa} aoMudar={(v) => { setCaixa(v); escolher(null); }} opcoes={[['abertos', 'Abertos', abertos.length], ['resolvidos', 'Resolvidos', resolvidos.length]]} />
          {lista.length ? <ul className="lista folha">{lista.map((c) => (
            <li key={c.id}><button type="button" className="item" aria-current={atual?.id === c.id ? 'true' : undefined} onClick={() => escolher(c.id)}><b>{c.subject || 'Sem assunto'}</b><span>{c.user_name || 'Alguém'}</span><span className={semResposta(c) ? 'falta' : ''}>{estado(c)}</span></button></li>
          ))}</ul> : <p className="vazio">Nenhum chamado {caixa === 'abertos' ? 'aberto' : 'resolvido'}.</p>}
        </div>
        {atual && <Conversa key={atual.id} c={atual} conta={contas.find((p) => p.id === atual.user_id)} voltar={() => escolher(null)} texto={rascunhos[atual.id] || ''} escrever={(t) => rascunhar(atual.id, t)} acoes={acoes} reabrir={reabrir} abrirPessoa={abrirPessoa} />}
      </div>
    </>
  );
}

function Conversa({ c, conta, voltar, texto, escrever, acoes, reabrir, abrirPessoa }) {
  const campo = useRef(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const resolvido = isTicketResolved(c);
  const nome = c.user_name || conta?.name || 'Alguém';
  const enviar = async (e) => {
    e.preventDefault();
    if (enviando) return;
    if (!texto.trim()) { setErro('Escreva a resposta antes de enviar.'); campo.current?.focus(); return; }
    setEnviando(true);
    const ok = await acoes.responder(c, texto.trim(), e.nativeEvent.submitter?.value === 'resolver');
    setEnviando(false);
    if (ok) escrever('');
  };
  return (
    <article className="conversa folha" aria-label={c.subject || 'Chamado'}>
      <div className="topo"><Botao tipo="icone" className="so-cel" aria-label="Voltar para a lista" onClick={voltar}><ChevronLeft aria-hidden="true" /></Botao><div><h2>{c.subject || 'Sem assunto'}</h2>{conta ? <button type="button" className="link" onClick={() => abrirPessoa(conta.id)}>{nome}</button> : <span className="nota">{nome}</span>}{c.category && <p className="nota">{c.category}{c.priority ? `, prioridade ${String(c.priority).toLowerCase()}` : ''}</p>}</div>
        {resolvido ? <Botao onClick={() => reabrir(c)}>Reabrir</Botao> : <Botao onClick={() => acoes.situacao(c, 'resolvido')}>Marcar como resolvido</Botao>}</div>
      <div className="fala"><p>{c.message || c.description}</p><time dateTime={c.created_at}>{primeiroNome(nome)}, {faz(c.created_at)}</time></div>
      {!semResposta(c) && <div className="fala minha"><p>{c.admin_reply}</p><time dateTime={c.updated_at}>Equipe Ethos</time></div>}
      {resolvido && semResposta(c) && <p className="aviso-fixo">Este chamado foi resolvido sem resposta gravada, então a pessoa não recebeu nada. Reabra para responder.</p>}
      <div className="dados"><AdminSupportGrant key={c.id} ticketId={c.id} /></div>
      {!resolvido && (
        <form onSubmit={enviar}>
          <label htmlFor="pa-resposta">{semResposta(c) ? 'Resposta' : 'Trocar a resposta enviada'}</label>
          <textarea id="pa-resposta" ref={campo} rows={4} value={texto} placeholder={`Escreva para ${primeiroNome(nome)}`} onChange={(e) => { setErro(''); escrever(e.target.value); }} aria-describedby="pa-resposta-erro" />
          <p className="erro" id="pa-resposta-erro" role="alert">{erro}</p>
          <div className="acoes"><button type="submit" className="b" value="responder" disabled={enviando}>Responder</button><button type="submit" className="b forte" value="resolver" disabled={enviando}>Responder e resolver</button></div>
        </form>
      )}
    </article>
  );
}
