import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, Contrast, ExternalLink, House, Inbox, RefreshCw, SlidersHorizontal, Users } from 'lucide-react';
import { apiFetch, getActiveUserId } from '../utils/api';
import { ABAS_DO_APP, isTicketResolved, normalizeTicketStatus } from '../domain/adminPortal';
import { lerTema, salvarTema } from './rx/tema';
import { espacosApi } from './espacos/espacosApi';
import { AdminProfissionais } from './espacos/AdminProfissionais';
import { Botao, Janela, primeiroNome } from './admin/pecas';
import { Inicio } from './admin/Inicio';
import { Ficha, Pessoas } from './admin/Pessoas';
import { Chamados } from './admin/Chamados';
import { Sistema } from './admin/Sistema';
import '../styles/portal-admin.css';

/**
 * Portal admin (protótipo aprovado em 28/12/2026, em prototipos/portal-admin).
 * Início mostra o que espera uma decisão; Pessoas, Chamados, Profissionais e Sistema são o trabalho do dia.
 * Toda ação espera a resposta do servidor: só diz que deu certo depois de gravar.
 */
const TELAS = [['inicio', 'Início', House], ['pessoas', 'Pessoas', Users], ['chamados', 'Chamados', Inbox], ['profissionais', 'Profissionais', Briefcase], ['sistema', 'Sistema', SlidersHorizontal]];
const FONTES = {
  contas: ['/api/admin/users', 'users'],
  chamados: ['/api/admin/tickets', 'tickets'],
  espera: ['/api/admin/waitlist', 'waitlist'],
  logs: ['/api/admin/logs', 'auditLogs']
};
const VAZIO = { contas: [], chamados: [], espera: [], logs: [], denuncias: [], falhou: {} };

function guardaAbas(abas) {
  try {
    localStorage.setItem('ethos_system_modules', JSON.stringify(abas));
    window.dispatchEvent(new CustomEvent('ethos:system-modules', { detail: abas }));
  } catch { /* sem armazenamento: vale o que o servidor devolver na próxima abertura */ }
}

export function AdminPortalTab({ onSwitchToApp }) {
  const [tela, setTela] = useState('inicio');
  const [parte, setParte] = useState('abas');
  const [pessoa, setPessoa] = useState(null);
  const [chamado, setChamado] = useState(null);
  const [rascunhos, setRascunhos] = useState({});
  const [dados, setDados] = useState(VAZIO);
  const [abas, setAbas] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [janela, setJanela] = useState(null);
  const [aviso, setAviso] = useState('');
  const [tema, setTema] = useState(lerTema);
  const principal = useRef(null);
  const relogio = useRef(0);
  const eu = getActiveUserId() || '';

  const avisa = useCallback((t) => { setAviso(t); clearTimeout(relogio.current); relogio.current = setTimeout(() => setAviso(''), 4000); }, []);
  useEffect(() => () => clearTimeout(relogio.current), []);

  const carrega = useCallback(async () => {
    setCarregando(true);
    const falhou = {};
    const le = async (nome, url, campo) => {
      try {
        const r = await apiFetch(url);
        if (!r.ok) throw new Error('falhou');
        const d = await r.json();
        return Array.isArray(d[campo]) ? d[campo] : [];
      } catch { falhou[nome] = true; return null; }
    };
    const [listas, denuncias] = await Promise.all([
      Promise.all(Object.entries(FONTES).map(async ([nome, [url, campo]]) => [nome, await le(nome, url, campo)])),
      espacosApi.denunciasMidia().then((r) => r.denuncias || [], (e) => { if (e?.code !== 'midia_indisponivel') falhou.denuncias = true; return null; }),
      apiFetch('/api/admin/system/modules').then((r) => (r.ok ? r.json() : null), () => null).then((d) => { if (d?.modules) { setAbas(d.modules); guardaAbas(d.modules); } })
    ]);
    // Se uma lista falhar, fica na tela a última que chegou.
    setDados((ant) => ({ ...ant, ...Object.fromEntries(listas.filter(([, l]) => l)), ...(denuncias ? { denuncias } : {}), falhou }));
    setCarregando(false);
  }, []);
  useEffect(() => {
    // Versões antigas guardavam aqui os códigos de 48h em texto puro.
    try { localStorage.removeItem('ethos_admin_recent_tokens'); } catch { /* sem armazenamento */ }
    carrega();
    // Voltar para a janela depois de um tempo traz o que chegou enquanto isso.
    let saiu = 0;
    const troca = () => { if (document.hidden) saiu = Date.now(); else if (saiu && Date.now() - saiu > 60e3) carrega(); };
    document.addEventListener('visibilitychange', troca);
    return () => document.removeEventListener('visibilitychange', troca);
  }, [carrega]);

  const abreTela = (t) => { setTela(t); setPessoa(null); setChamado(null); window.scrollTo?.(0, 0); principal.current?.focus({ preventScroll: true }); };
  const ir = (tipo, id) => {
    if (tipo === 'tela') return abreTela(id);
    if (tipo === 'registro') { setParte('registro'); return abreTela('sistema'); }
    if (tipo === 'pessoa') { abreTela('pessoas'); return setPessoa(id); }
    abreTela('chamados');
    return setChamado(id);
  };
  const fechaFicha = useCallback(() => {
    setPessoa((id) => { requestAnimationFrame(() => document.querySelector(`[data-pessoa="${CSS.escape(String(id))}"]`)?.focus({ preventScroll: true })); return null; });
  }, []);

  /** Envia e só segue se o servidor confirmou. Devolve a resposta, ou null depois de avisar o motivo. */
  const envia = async (url, method, corpo, falha) => {
    try {
      const r = await apiFetch(url, { method, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) return d || {};
      avisa(d?.error || falha);
    } catch { avisa(`${falha} Confira a internet e tente de novo.`); }
    return null;
  };
  const mudaConta = (id, campos) => setDados((d) => ({ ...d, contas: d.contas.map((p) => (p.id === id ? { ...p, ...campos } : p)) }));
  const mudaChamado = (id, campos) => setDados((d) => ({ ...d, chamados: d.chamados.map((c) => (c.id === id ? { ...c, ...campos, updated_at: new Date().toISOString() } : c)) }));
  const naConta = (p, acao, corpo, falha) => envia(`/api/admin/user/${encodeURIComponent(p.id)}/${acao}`, 'POST', corpo, falha);
  const nome = (p) => p.name || p.username || p.email;

  const acoes = {
    async copiar(texto) {
      try { await navigator.clipboard.writeText(texto); avisa('Copiado.'); } catch { avisa(`Não deu para copiar. O texto é: ${texto}`); }
    },
    async validar(p) {
      if (await naConta(p, 'verify-account', null, 'Não foi possível validar a conta.')) { mudaConta(p.id, { email_verified: true, validation_token_preview: null }); avisa(`${primeiroNome(nome(p))} já pode entrar.`); }
    },
    async gerarCodigo(p) {
      const r = await naConta(p, 'generate-token-48h', null, 'Não foi possível gerar o código.');
      if (!r) return;
      mudaConta(p.id, { validation_token_preview: r.token, email_verified: false, validation_token_expires_at: new Date(Date.now() + 48 * 36e5).toISOString() });
      avisa(r.emailSent && !r.sandboxRedirected ? 'Código gerado e enviado por e-mail.' : 'Código gerado. Passe para a pessoa: ele não foi por e-mail.');
    },
    papel(p, role) {
      const vira = role === 'admin';
      setJanela({
        titulo: vira ? `Tornar ${nome(p)} admin?` : `Tirar ${nome(p)} dos admins?`,
        texto: vira ? 'A pessoa poderá abrir este portal, mudar contas e responder chamados. Vale no próximo login dela.' : 'A pessoa deixa de abrir este portal. A conta no app continua igual.',
        ok: vira ? 'Tornar admin' : 'Tirar',
        confirma: async () => { if (await naConta(p, 'role', { role }, 'Não foi possível mudar o papel.')) { mudaConta(p.id, { role }); avisa('Papel alterado.'); } }
      });
    },
    async aba(p, id) {
      const antes = p.permissions || {};
      const permissions = { ...Object.fromEntries(ABAS_DO_APP.map(([a]) => [a, true])), ...antes, [id]: antes[id] === false };
      mudaConta(p.id, { permissions });
      if (!(await naConta(p, 'permissions', { permissions }, 'Não foi possível salvar as abas.'))) mudaConta(p.id, { permissions: antes });
    },
    async senha(p, newPassword) {
      const ok = await naConta(p, 'reset-password', { newPassword }, 'Não foi possível trocar a senha.');
      if (ok) avisa('Senha trocada. Passe a nova para a pessoa.');
      return Boolean(ok);
    },
    desativar(p) {
      setJanela({ titulo: `Desativar a conta de ${nome(p)}?`, texto: 'A pessoa sai do app em até 30 segundos e não consegue entrar. Os dados ficam guardados.', ok: 'Desativar', confirma: async () => { if (await naConta(p, 'toggle-active', { is_active: false }, 'Não foi possível desativar a conta.')) { mudaConta(p.id, { is_active: false }); avisa('Conta desativada.'); } } });
    },
    async reativar(p) {
      if (await naConta(p, 'toggle-active', { is_active: true }, 'Não foi possível reativar a conta.')) { mudaConta(p.id, { is_active: true }); avisa(`${primeiroNome(nome(p))} pode entrar de novo.`); }
    },
    excluir(p) {
      setJanela({
        titulo: `Excluir a conta de ${nome(p)}?`, texto: 'Apaga a conta e tudo o que ela registrou, para sempre. Para só impedir o acesso, desative.', ok: 'Excluir para sempre', tipo: 'perigo-cheio', campo: `@${p.username}`,
        confirma: async () => {
          if (!(await envia(`/api/admin/user/${encodeURIComponent(p.id)}`, 'DELETE', null, 'Não foi possível excluir a conta.'))) return;
          setPessoa(null);
          setDados((d) => ({ ...d, contas: d.contas.filter((x) => x.id !== p.id), chamados: d.chamados.filter((c) => c.user_id !== p.id) }));
          avisa('Conta excluída.');
        }
      });
    },
    async responder(c, admin_reply, resolver) {
      const status = resolver ? 'resolvido' : 'em_andamento';
      if (!(await envia(`/api/admin/tickets/${encodeURIComponent(c.id)}`, 'PUT', { status, admin_reply }, 'A resposta não foi enviada.'))) return false;
      mudaChamado(c.id, { status, admin_reply });
      setChamado(resolver ? null : c.id);
      avisa(resolver ? 'Resposta enviada e chamado resolvido.' : 'Resposta enviada.');
      return true;
    },
    async situacao(c, status) {
      if (!(await envia(`/api/admin/tickets/${encodeURIComponent(c.id)}`, 'PUT', { status }, 'Não foi possível mudar o chamado.'))) return false;
      mudaChamado(c.id, { status });
      if (status === 'resolvido') setChamado(null);
      avisa(status === 'resolvido' ? 'Chamado resolvido.' : 'Chamado reaberto.');
      return true;
    },
    abaGeral(id, r) {
      const liga = abas[id] === false;
      const salva = async () => {
        const modules = { ...Object.fromEntries(ABAS_DO_APP.map(([a]) => [a, true])), ...abas, [id]: liga };
        if (!(await envia('/api/admin/system/modules', 'PUT', { modules }, 'Não foi possível salvar. A aba continua como estava.'))) return;
        setAbas(modules);
        guardaAbas(modules);
        avisa(liga ? `${r} voltou para todos.` : `${r} escondida de todos.`);
      };
      if (liga) return salva();
      return setJanela({ titulo: `Esconder ${r} de todo mundo?`, texto: 'A aba some do menu de todas as contas. Os dados ficam guardados e você pode ligar de novo.', ok: 'Esconder', confirma: salva });
    },
    tirarDaEspera(w) {
      setJanela({ titulo: `Remover ${w.name || w.email} da lista?`, texto: 'O contato é apagado da lista de espera.', ok: 'Remover', tipo: 'perigo-cheio', confirma: async () => { if (await envia(`/api/admin/waitlist/${encodeURIComponent(w.id)}`, 'DELETE', null, 'Não foi possível remover.')) { setDados((d) => ({ ...d, espera: d.espera.filter((x) => x.id !== w.id) })); avisa('Removido.'); } } });
    }
  };

  const aberta = tela === 'pessoas' && dados.contas.find((p) => p.id === pessoa);
  const contagem = { chamados: dados.chamados.filter((c) => !isTicketResolved(c) && normalizeTicketStatus(c.status) === 'aberto').length, profissionais: dados.denuncias.length };
  const primeira = carregando && !dados.contas.length;
  const caiu = Object.keys(dados.falhou).length > 0;
  const trocaTema = () => { const t = tema === 'escuro' ? 'claro' : 'escuro'; salvarTema(t); setTema(t); };

  return (
    <div className="pa" data-ficha={Boolean(aberta)}>
      <nav className="menu" aria-label="Portal admin">
        <div className="marca"><b>Ethos</b><span>Portal admin</span></div>
        <ul>{TELAS.map(([id, r, Icone]) => <li key={id}><button type="button" aria-current={tela === id ? 'page' : undefined} onClick={() => abreTela(id)}><Icone aria-hidden="true" /><span>{r}</span>{contagem[id] > 0 && <em aria-label={`${contagem[id]} esperando`}>{contagem[id]}</em>}</button></li>)}</ul>
        <div className="pe">
          <button type="button" onClick={carrega} disabled={carregando}><RefreshCw aria-hidden="true" /><span>{carregando ? 'Atualizando…' : 'Atualizar'}</span></button>
          <button type="button" onClick={trocaTema}><Contrast aria-hidden="true" /><span>Tema {tema === 'escuro' ? 'claro' : 'escuro'}</span></button>
          <button type="button" onClick={onSwitchToApp}><ExternalLink aria-hidden="true" /><span>Abrir o app</span></button>
        </div>
      </nav>
      <main className="tela" ref={principal} tabIndex={-1} aria-busy={carregando}>
        {caiu && !carregando && <p className="aviso-fixo" role="alert">Parte dos dados não carregou, então esta tela pode estar incompleta. <Botao tipo="txt" onClick={carrega}>Tentar de novo</Botao></p>}
        {primeira ? <p className="vazio" role="status">Carregando…</p> : (
          <>
            {tela === 'inicio' && <Inicio dados={dados} ir={ir} />}
            {tela === 'pessoas' && <Pessoas contas={dados.contas} aberta={aberta?.id} abrir={setPessoa} />}
            {tela === 'chamados' && <Chamados chamados={dados.chamados} contas={dados.contas} escolhido={chamado} escolher={setChamado} rascunhos={rascunhos} rascunhar={(id, t) => setRascunhos((r) => ({ ...r, [id]: t }))} acoes={acoes} abrirPessoa={(id) => ir('pessoa', id)} />}
            {tela === 'profissionais' && <AdminProfissionais showToast={avisa} perguntar={setJanela} denuncias={dados.denuncias} aoResolverDenuncia={(k) => setDados((d) => ({ ...d, denuncias: d.denuncias.filter((x) => x.mediaKey !== k) }))} />}
            {tela === 'sistema' && <Sistema parte={parte} setParte={setParte} abas={abas} espera={dados.espera} acoes={acoes} />}
          </>
        )}
      </main>
      {aberta && <Ficha pessoa={aberta} eu={eu} chamados={dados.chamados} abasDoApp={abas} acoes={acoes} fechar={fechaFicha} abrirChamado={(id) => ir('chamado', id)} />}
      {janela && <Janela {...janela} fechar={() => setJanela(null)} />}
      <p className="torrada" role="status" data-on={Boolean(aviso)}>{aviso}</p>
    </div>
  );
}
