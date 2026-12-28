import React from 'react';
import { fraseDoRegistro, isAccountActive, normalizeTicketStatus } from '../../domain/adminPortal';
import { Botao, data, faz, hora } from './pecas';

const DIAS_30 = 30 * 864e5;
const NOME_IMAGEM = { capa: 'Capa de turma', foto: 'Foto de profissional' };

/** O que espera uma decisão do admin, do mais antigo para o mais novo. */
export function pendencias({ contas, chamados, denuncias }) {
  return [
    ...chamados.filter((c) => normalizeTicketStatus(c.status) === 'aberto').map((c) => ({ id: `c-${c.id}`, em: c.created_at, titulo: c.subject || 'Chamado sem assunto', detalhe: `Chamado de ${c.user_name || 'alguém'}, sem resposta ${faz(c.created_at)}`, botao: 'Responder', ir: ['chamado', c.id] })),
    ...contas.filter((p) => !p.email_verified && isAccountActive(p)).map((p) => ({ id: `p-${p.id}`, em: p.created_at, titulo: `${p.name || p.username} não validou a conta`, detalhe: `Conta criada ${faz(p.created_at)}`, botao: 'Abrir ficha', ir: ['pessoa', p.id] })),
    ...denuncias.map((d) => ({ id: `d-${d.mediaKey}`, em: d.last, titulo: `${NOME_IMAGEM[d.kind] || 'Imagem'} denunciada`, detalhe: `${d.spaceName || 'Espaço removido'}, ${d.total} ${d.total === 1 ? 'denúncia' : 'denúncias'}, a última ${faz(d.last)}`, botao: 'Ver imagem', ir: ['tela', 'profissionais'] }))
  ].sort((a, b) => new Date(a.em) - new Date(b.em));
}

export function Registro({ logs, porDia }) {
  if (!logs.length) return <p className="vazio">Nada registrado.</p>;
  const linha = (l) => {
    const { quem, oque } = fraseDoRegistro(l);
    return <li key={l.id}><p title={l.ip && l.ip !== '0.0.0.0' ? `IP ${l.ip}` : undefined}><b>{quem}</b> {oque}</p><time dateTime={l.created_at}>{porDia ? hora(l.created_at) : faz(l.created_at)}</time></li>;
  };
  if (!porDia) return <ul className="log">{logs.map(linha)}</ul>;
  const dias = new Map();
  for (const l of logs) { const d = data(l.created_at); if (!dias.has(d)) dias.set(d, []); dias.get(d).push(l); }
  const hoje = data(new Date());
  return [...dias].map(([d, ls]) => <React.Fragment key={d}><h2>{d === hoje ? 'Hoje' : d}</h2><ul className="log">{ls.map(linha)}</ul></React.Fragment>);
}

export function Inicio({ dados, ir }) {
  const itens = pendencias(dados);
  const ativas = dados.contas.filter(isAccountActive).length;
  const novas = dados.contas.filter((p) => Date.now() - new Date(p.created_at) < DIAS_30).length;
  // Sem a lista de contas ou de chamados não dá para afirmar que está tudo em dia.
  const incompleto = dados.falhou.contas || dados.falhou.chamados || dados.falhou.denuncias;
  const titulo = itens.length === 1 ? 'Uma coisa espera por você' : itens.length ? `${itens.length} coisas esperam por você` : incompleto ? 'Início' : 'Tudo em dia';
  return (
    <>
      <header><h1>{titulo}</h1>{(itens.length > 0 || !incompleto) && <p>{itens.length ? 'A mais antiga vem primeiro.' : 'Nenhum chamado, conta ou denúncia pendente.'}</p>}</header>
      <div className="duas">
        <section aria-label="Pendências">
          {itens.length > 0 && <ul className="lista folha">{itens.map((i) => <li className="pend" key={i.id}><div><b>{i.titulo}</b><span>{i.detalhe}</span></div><Botao onClick={() => ir(...i.ir)}>{i.botao}</Botao></li>)}</ul>}
          <h2>Últimas atividades</h2>
          <Registro logs={dados.logs.slice(0, 5)} />
          <Botao tipo="txt" onClick={() => ir('registro')}>Ver o registro completo</Botao>
        </section>
        <aside className="nums"><h2>Contas</h2><dl>
          <div><dt>Ativas</dt><dd>{ativas} <small>de {dados.contas.length}</small></dd></div>
          <div><dt>Novas em 30 dias</dt><dd>{novas}</dd></div>
          <div><dt>Lista de espera</dt><dd>{dados.espera.length}</dd></div>
        </dl></aside>
      </div>
    </>
  );
}
