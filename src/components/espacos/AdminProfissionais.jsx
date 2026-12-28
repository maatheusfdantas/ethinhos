import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Avatar, Botao, data, faz, primeiroNome } from '../admin/pecas';
import { MODEL_OPTIONS, espacosApi } from './espacosApi';

const EVENT_TEXT = {
  PRO_ACTIVATED: (h) => `Ativou @${h.target} como ${MODEL_OPTIONS.find((m) => m.id === h.model)?.label || h.model} (espaço “${h.spaceName}”).`,
  PRO_SUSPENDED: (h) => `Suspendeu @${h.target}.`,
  PRO_REACTIVATED: (h) => `Reativou @${h.target}.`,
  PRO_MODEL_CHANGED: (h) => `Trocou o tipo de @${h.target}: ${MODEL_OPTIONS.find((m) => m.id === h.de)?.label || h.de} para ${MODEL_OPTIONS.find((m) => m.id === h.para)?.label || h.para}.`
};

const rotuloDo = (id) => MODEL_OPTIONS.find((m) => m.id === id)?.label || id;
const Tipos = () => MODEL_OPTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>);
const NOME_IMAGEM = { capa: 'Capa de turma', foto: 'Foto do profissional' };

/**
 * Portal admin > Profissionais: quem pode abrir um espaço. O admin não vê dados de alunos nem de pacientes.
 * `perguntar` abre a janela de confirmação do portal.
 */
export function AdminProfissionais({ showToast, perguntar, denuncias = [], aoResolverDenuncia }) {
  const [lista, setLista] = useState({ profissionais: [], historico: [], loaded: false, error: '' });
  const [q, setQ] = useState('');
  const [found, setFound] = useState(undefined);
  const [model, setModel] = useState('personal');
  const [spaceName, setSpaceName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await espacosApi.adminLista();
      setLista({ ...r, loaded: true, error: '' });
    } catch (e) {
      setLista((l) => ({ ...l, loaded: true, error: e.code === 'espacos_indisponivel' ? 'Os espaços profissionais ainda não estão disponíveis.' : e.message }));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    if (busy) return false;
    setBusy(true);
    try {
      await fn();
      if (ok) showToast?.(ok);
      await load();
      return true;
    } catch (e) {
      showToast?.(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const search = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    try {
      const r = await espacosApi.adminBusca(q.trim());
      setFound(r.conta);
      if (r.conta) setSpaceName(r.conta.name || '');
    } catch (err) {
      showToast?.(err.message);
    }
  };

  const ativar = async (e) => {
    e.preventDefault();
    if (await run(() => espacosApi.adminAtivar({ userId: found.id, model, spaceName }), `${primeiroNome(found.name)} agora tem modo profissional.`)) { setFound(undefined); setQ(''); }
  };
  const suspender = (p) => perguntar({ titulo: `Suspender ${p.name}?`, texto: 'O espaço fica fechado para o profissional no próximo pedido. Vínculos, turmas e registros ficam guardados, e reativar devolve tudo.', ok: 'Suspender', confirma: () => run(() => espacosApi.adminAlterar(p.userId, { status: 'suspenso' }), `${p.name} suspenso.`) });
  const trocar = (p, para) => perguntar({ titulo: `Trocar o tipo de ${p.name}?`, texto: `De ${p.modelLabel} para ${rotuloDo(para)}. Nada é convertido nem apagado: o que era do tipo anterior fica guardado.`, ok: 'Trocar', confirma: () => run(() => espacosApi.adminAlterar(p.userId, { model: para }), 'Tipo trocado.') });
  const resolver = async (d, acao) => {
    if (await run(() => espacosApi.resolverDenuncia(d.mediaKey, acao), acao === 'remover' ? 'Imagem removida.' : 'Denúncia arquivada.')) aoResolverDenuncia?.(d.mediaKey);
  };

  return (
    <>
      <header><h1>Profissionais</h1><p>Quem pode abrir um espaço no Ethos. Você não vê dados de alunos nem de pacientes.</p></header>
      {denuncias.length > 0 && (
        <section><h2>{denuncias.length === 1 ? 'Imagem denunciada' : `${denuncias.length} imagens denunciadas`}</h2>
          <ul className="lista folha">{denuncias.map((d) => (
            <li className="denuncia" key={d.mediaKey}>
              {d.url ? <img className="img" src={d.url} alt={`${NOME_IMAGEM[d.kind] || 'Imagem'} denunciada`} /> : <div className="img">imagem já removida</div>}
              <div><b>{NOME_IMAGEM[d.kind] || 'Imagem'}, {d.spaceName || 'espaço removido'}</b><span>{d.total} {d.total === 1 ? 'denúncia' : 'denúncias'}, a última {faz(d.last)}</span>{d.reasons.length > 0 && <span>Motivo: {d.reasons.join('; ')}</span>}
                <div className="acoes"><Botao tipo="perigo" disabled={busy} onClick={() => perguntar({ titulo: 'Remover esta imagem?', texto: 'Ela some do espaço e não pode ser recuperada.', ok: 'Remover imagem', tipo: 'perigo-cheio', confirma: () => resolver(d, 'remover') })}>Remover imagem</Botao><Botao disabled={busy} onClick={() => resolver(d, 'ignorar')}>Manter</Botao></div></div>
            </li>
          ))}</ul></section>
      )}
      <section><h2>Contas com modo profissional</h2>
        {lista.error ? <p className="vazio">{lista.error}</p> : !lista.loaded ? <p className="vazio" role="status">Carregando…</p> : lista.profissionais.length === 0 ? <p className="vazio">Nenhuma ainda.</p> : (
          <ul className="lista folha">{lista.profissionais.map((p) => (
            <li className="pro" key={p.userId}>
              <div className="quem"><Avatar nome={p.name} /><div><b>{p.name}</b><span>{p.spaceName}, {p.people} {p.people === 1 ? 'pessoa' : 'pessoas'}</span></div></div>
              <select aria-label={`Tipo de ${p.name}`} value={p.model} disabled={busy} onChange={(e) => trocar(p, e.target.value)}><Tipos /></select>
              <span className={`sit ${p.status === 'ativo' ? '' : 'off'}`}>{p.status === 'ativo' ? `Desde ${data(p.approvedAt)}` : 'Suspenso'}</span>
              {p.status === 'ativo' ? <Botao tipo="perigo" disabled={busy} onClick={() => suspender(p)}>Suspender</Botao> : <Botao disabled={busy} onClick={() => run(() => espacosApi.adminAlterar(p.userId, { status: 'ativo' }), `${p.name} reativado.`)}>Reativar</Botao>}
            </li>
          ))}</ul>
        )}</section>
      <section><h2>Ativar modo profissional</h2><p className="nota">A pessoa continua com a conta dela e ganha a área Meu espaço.</p>
        <form className="barra" onSubmit={search}><label className="busca"><Search aria-hidden="true" /><input value={q} onChange={(e) => { setQ(e.target.value); setFound(undefined); }} placeholder="@ ou e-mail da conta" aria-label="@ ou e-mail da conta" autoCapitalize="none" autoComplete="off" /></label><button type="submit" className="b">Buscar</button></form>
        {found === null && <p className="vazio">Nenhuma conta com esse @ ou e-mail.</p>}
        {found && (
          <form className="folha ativar" onSubmit={ativar}>
            <div className="quem"><Avatar nome={found.name} /><div><b>{found.name}</b><span>@{found.username}, conta desde {data(found.createdAt)}</span></div></div>
            {found.pro ? <p>Esta conta já é {rotuloDo(found.pro.model)}{found.pro.status === 'ativo' ? '' : ' e está suspensa'}. Use a lista acima.</p> : (
              <><label>Tipo<select value={model} onChange={(e) => setModel(e.target.value)}><Tipos /></select></label><label>Nome do espaço<input value={spaceName} onChange={(e) => setSpaceName(e.target.value)} minLength={2} required /></label><button type="submit" className="b forte" disabled={busy}>Ativar</button></>
            )}
          </form>
        )}</section>
      {lista.historico.length > 0 && <section><h2>Histórico</h2><ul className="log">{lista.historico.map((h, i) => <li key={i}><p>{(EVENT_TEXT[h.type] || (() => h.type))(h)}</p><time dateTime={h.at}>{faz(h.at)}</time></li>)}</ul></section>}
    </>
  );
}
