/* Protótipo do Portal admin. Nada aqui fala com o servidor. */
const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const P = (id) => D.pessoas.find((p) => p.id === id);
const S = { tela: 'inicio', filtro: 'todas', busca: '', pessoa: null, chamado: null, caixa: 'abertos', sis: 'abas', logf: 'tudo', codigo: null, senha: false, achado: null, rasc: {} };

const SVG = {
  inicio: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pessoas: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  chamados: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
  profissionais: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect x="2" y="6" width="20" height="14" rx="2"/>',
  sistema: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  fechar: '<path d="M18 6 6 18M6 6l12 12"/>', voltar: '<path d="m15 18-6-6 6-6"/>', busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  tema: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>', app: '<path d="M15 3h6v6M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>'
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`;
const b = (acao, texto, cls = '', extra = '') => `<button type="button" class="b ${cls}" data-a="${acao}" ${extra}>${texto}</button>`;
const id = (v) => `data-id="${v}"`;

const faz = (d) => {
  const h = (agora - d) / 36e5;
  if (h < 1) return 'agora há pouco';
  if (h < 24) return `há ${Math.round(h)} ${Math.round(h) === 1 ? 'hora' : 'horas'}`;
  const n = Math.round(h / 24);
  return n < 31 ? `há ${n} ${n === 1 ? 'dia' : 'dias'}` : `em ${data(d)}`;
};
const data = (d) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ de /g, ' ').replace('.', '');
const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const nomes = (n) => n.split(' ');
const iniciais = (n) => (nomes(n)[0][0] + (nomes(n).length > 1 ? nomes(n).at(-1)[0] : '')).toUpperCase();
const av = (n) => `<span class="av" aria-hidden="true">${esc(iniciais(n))}</span>`;
const aberto = (c) => c.st !== 'resolvido';
const semResposta = () => D.chamados.filter((c) => c.st === 'aberto').sort((x, y) => x.em - y.em);
const semValidar = () => D.pessoas.filter((p) => !p.validada && p.ativa).sort((x, y) => x.desde - y.desde);
const situacao = (p) => !p.ativa ? ['Desativada', 'off'] : !p.validada ? ['Falta validar', 'falta'] : ['Ativa', ''];
const registra = (oque, tipo = 'admin') => D.log.unshift({ tipo, quem: 'Você', oque, em: agora });

let relogio;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(relogio); relogio = setTimeout(() => a.classList.remove('on'), 3200); }

const TELAS = [['inicio', 'Início'], ['pessoas', 'Pessoas'], ['chamados', 'Chamados'], ['profissionais', 'Profissionais'], ['sistema', 'Sistema']];
function menu() {
  const n = { chamados: semResposta().length, profissionais: D.denuncias.length };
  const escuro = document.documentElement.dataset.tema === 'escuro';
  return `<div class="marca"><b>Ethos</b><span>Portal admin</span></div>
  <ul>${TELAS.map(([t, r]) => `<li><button type="button" data-a="ir" data-id="${t}" ${S.tela === t ? 'aria-current="page"' : ''}>${ic(t)}<span>${r}</span>${n[t] ? `<em aria-label="${n[t]} pendentes">${n[t]}</em>` : ''}</button></li>`).join('')}</ul>
  <div class="pe">
    <button type="button" data-a="tema">${ic('tema')}<span>Tema ${escuro ? 'claro' : 'escuro'}</span></button>
    <button type="button" data-a="app">${ic('app')}<span>Abrir o app</span></button>
    <small>Protótipo com dados fictícios</small>
  </div>`;
}

const seg = (acao, atual, ops, rotulo) => `<div class="seg" role="group" aria-label="${rotulo}">${ops.map(([v, t, n]) => `<button type="button" data-a="${acao}" data-id="${v}" aria-pressed="${atual === v}">${t}${n ? ` <i>${n}</i>` : ''}</button>`).join('')}</div>`;
const linhaLog = (l) => `<li><p><b>${esc(l.quem)}</b> ${esc(l.oque)}</p><time>${faz(l.em)}</time></li>`;

const VER = {
  inicio() {
    const itens = [
      ...semResposta().map((c) => ({ em: c.em, t: c.assunto, d: `Chamado de ${P(c.de).nome}, sem resposta ${faz(c.em)}`, b: b('abrir-chamado', 'Responder', '', id(c.id)) })),
      ...D.denuncias.map((d) => ({ em: d.em, t: `${d.o} denunciada`, d: `${d.espaco}, ${d.n} denúncias ${faz(d.em)}`, b: b('ir', 'Ver imagem', '', id('profissionais')) })),
      ...semValidar().map((p) => ({ em: p.desde, t: `${p.nome} não validou a conta`, d: `Conta criada ${faz(p.desde)}`, b: b('abrir-pessoa', 'Abrir ficha', '', id(p.id)) }))
    ].sort((x, y) => x.em - y.em);
    const ativas = D.pessoas.filter((p) => p.ativa).length;
    const novas = D.pessoas.filter((p) => agora - p.desde < 30 * 864e5).length;
    return `<header><h1>${itens.length === 0 ? 'Tudo em dia' : itens.length === 1 ? 'Uma coisa espera por você' : `${itens.length} coisas esperam por você`}</h1>
      <p>${itens.length ? 'A mais antiga vem primeiro.' : 'Nenhum chamado, conta ou denúncia pendente.'}</p></header>
    <div class="duas">
      <section aria-label="Pendências">${itens.length ? `<ul class="lista folha">${itens.map((i) => `<li class="pend"><div><b>${esc(i.t)}</b><span>${esc(i.d)}</span></div>${i.b}</li>`).join('')}</ul>` : ''}
        <h2>Últimas atividades</h2><ul class="log">${D.log.slice(0, 5).map(linhaLog).join('')}</ul>${b('ver-log', 'Ver o registro completo', 'txt')}</section>
      <aside class="nums"><h2>Contas</h2><dl>
        <div><dt>Ativas</dt><dd>${ativas} <small>de ${D.pessoas.length}</small></dd></div>
        <div><dt>Novas em 30 dias</dt><dd>${novas}</dd></div>
        <div><dt>Profissionais</dt><dd>${D.prof.filter((p) => p.ativo).length}</dd></div>
        <div><dt>Lista de espera</dt><dd>${D.espera.length}</dd></div></dl></aside>
    </div>`;
  },

  pessoas() {
    const c = (f) => D.pessoas.filter(FILTRO[f]).length;
    return `<header><h1>Pessoas</h1></header>
      <div class="barra"><label class="busca">${ic('busca')}<input id="busca" type="search" placeholder="Nome, e-mail ou @" aria-label="Buscar pessoa" value="${esc(S.busca)}"></label>
      ${seg('filtro', S.filtro, [['todas', 'Todas', c('todas')], ['validar', 'Falta validar', c('validar')], ['off', 'Desativadas', c('off')], ['admin', 'Admins', c('admin')]], 'Filtrar pessoas')}</div>
      <div id="lista">${listaPessoas()}</div>`;
  },

  chamados() {
    const l = D.chamados.filter((c) => S.caixa === 'abertos' ? aberto(c) : !aberto(c)).sort((x, y) => (x.st === y.st ? 0 : x.st === 'aberto' ? -1 : 1) || x.em - y.em);
    const largo = matchMedia('(min-width: 900px)').matches;
    let at = D.chamados.find((c) => c.id === S.chamado);
    if (!at && largo) at = l[0];
    return `<header><h1>Chamados</h1></header>
    <div class="caixa" data-aberto="${!!S.chamado}">
      <div class="fila">${seg('caixa', S.caixa, [['abertos', 'Abertos', D.chamados.filter(aberto).length], ['resolvidos', 'Resolvidos', D.chamados.filter((c) => !aberto(c)).length]], 'Filtrar chamados')}
        ${l.length ? `<ul class="lista folha">${l.map((c) => `<li><button type="button" class="item" data-a="abrir-chamado" data-id="${c.id}" ${at?.id === c.id ? 'aria-current="true"' : ''}><b>${esc(c.assunto)}</b><span>${esc(P(c.de)?.nome || 'Conta excluída')}</span><span class="${c.st === 'aberto' ? 'falta' : ''}">${c.st === 'aberto' ? `Sem resposta ${faz(c.em)}` : c.st === 'resolvido' ? `Resolvido, aberto ${faz(c.em)}` : `Respondido ${faz(c.respEm)}`}</span></button></li>`).join('')}</ul>` : `<p class="vazio">Nenhum chamado ${S.caixa === 'abertos' ? 'aberto' : 'resolvido'}.</p>`}</div>
      ${at ? conversa(at) : '<div class="conversa vazia"></div>'}
    </div>`;
  },

  profissionais() {
    const a = S.achado && P(S.achado);
    const ja = a && D.prof.find((p) => p.id === a.id);
    return `<header><h1>Profissionais</h1><p>Quem pode abrir um espaço no Ethos. Você não vê dados de alunos nem de pacientes.</p></header>
    ${D.denuncias.length ? `<section><h2>Imagem denunciada</h2><div class="folha denuncia">${D.denuncias.map((d) => `<div class="img" role="img" aria-label="Imagem denunciada (exemplo)">imagem denunciada</div><div><b>${esc(d.o)}, ${esc(d.espaco)}</b><span>${d.n} denúncias, a última ${faz(d.em)}</span><span>Motivo: ${esc(d.motivo)}</span><div class="acoes">${b('den-tirar', 'Remover imagem', 'perigo', id(d.id))}${b('den-manter', 'Manter', '', id(d.id))}</div></div>`).join('')}</div></section>` : ''}
    <section><h2>Contas com modo profissional</h2><ul class="lista folha">${D.prof.map((p) => `<li class="pro"><div class="quem">${av(P(p.id).nome)}<div><b>${esc(P(p.id).nome)}</b><span>${esc(p.espaco)}, ${p.gente} ${p.gente === 1 ? 'pessoa' : 'pessoas'}</span></div></div>
      <label class="sel"><span class="so-leitor">Tipo de ${esc(P(p.id).nome)}</span><select data-a="modelo" data-id="${p.id}">${Object.entries(MODELOS).map(([v, t]) => `<option value="${v}" ${v === p.modelo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <span class="sit ${p.ativo ? '' : 'off'}">${p.ativo ? `Desde ${data(p.desde)}` : 'Suspenso'}</span>
      ${p.ativo ? b('suspender', 'Suspender', 'perigo', id(p.id)) : b('voltar-prof', 'Reativar', '', id(p.id))}</li>`).join('')}</ul></section>
    <section><h2>Ativar modo profissional</h2><p class="nota">A pessoa continua com a conta dela e ganha a área Meu espaço.</p>
      <form class="barra" data-f="achar"><label class="busca">${ic('busca')}<input name="q" placeholder="@ ou e-mail da conta" aria-label="@ ou e-mail da conta" autocomplete="off"></label><button class="b">Buscar</button></form>
      ${S.achado === '' ? '<p class="vazio">Nenhuma conta com esse @ ou e-mail.</p>' : ''}
      ${a ? `<form class="folha ativar" data-f="ativar"><div class="quem">${av(a.nome)}<div><b>${esc(a.nome)}</b><span>@${a.user}, conta desde ${data(a.desde)}</span></div></div>${ja ? `<p>Esta conta já é ${MODELOS[ja.modelo]}.</p>` : `<label>Tipo<select name="modelo">${Object.entries(MODELOS).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label><label>Nome do espaço<input name="espaco" value="${esc(a.nome)}" required></label><button class="b forte">Ativar</button>`}</form>` : ''}</section>`;
  },

  sistema() {
    return `<header><h1>Sistema</h1></header>${seg('sis', S.sis, [['abas', 'Abas'], ['espera', 'Lista de espera', D.espera.length], ['log', 'Registro'], ['labex', 'Labex']], 'Partes do sistema')}${SIS[S.sis]()}`;
  }
};

const SIS = {
  abas: () => `<section class="estreita"><p class="nota">Desligar uma aba esconde ela de todo mundo. Os dados ficam guardados. Para uma pessoa só, use a ficha dela.</p>
    <ul class="lista folha">${ABAS.map(([k, t]) => `<li class="liga"><span>${t}</span>${chave('aba', k, D.abas[k], `Mostrar ${t}`)}</li>`).join('')}</ul></section>`,
  espera: () => `<section class="estreita"><p class="nota">Quem pediu acesso pela página de apresentação. Copie o e-mail para fazer o convite você mesmo.</p>
    ${D.espera.length ? `<ul class="lista folha">${D.espera.map((w) => `<li class="pend"><div><b>${esc(w.nome)}</b><span>${esc(w.email)}, ${faz(w.em)}</span></div><div class="acoes">${b('copiar', 'Copiar e-mail', '', id(w.email))}${b('tirar-espera', 'Remover', 'perigo', id(w.id))}</div></li>`).join('')}</ul>` : '<p class="vazio">Ninguém na lista de espera.</p>'}</section>`,
  log() {
    const l = D.log.filter((x) => S.logf === 'tudo' || x.tipo === S.logf);
    const dias = Object.groupBy ? Object.groupBy(l, (x) => data(x.em)) : l.reduce((o, x) => ((o[data(x.em)] ||= []).push(x), o), {});
    return `<section class="estreita"><label class="filtro">Mostrar<select data-a="logf">${[['tudo', 'tudo'], ['admin', 'feito por admins'], ['seguranca', 'segurança'], ['conta', 'contas']].map(([v, t]) => `<option value="${v}" ${S.logf === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${Object.entries(dias).map(([d, xs]) => `<h2>${d === data(agora) ? 'Hoje' : d}</h2><ul class="log">${xs.map((x) => `<li><p><b>${esc(x.quem)}</b> ${esc(x.oque)}</p><time>${hora(x.em)}</time></li>`).join('')}</ul>`).join('')}</section>`;
  },
  labex: () => `<section class="estreita"><p class="nota">Onde ficam os testes visuais antes de entrar no app: paletas, ícones, botões e animações. Continua igual ao de hoje, só muda de lugar.</p><div class="folha ativar"><p>São 9 experimentos em análise.</p>${b('labex', 'Abrir o Labex')}</div></section>`
};

const FILTRO = { todas: () => true, validar: (p) => !p.validada && p.ativa, off: (p) => !p.ativa, admin: (p) => p.papel === 'admin' };
const limpa = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaPessoas() {
  const q = limpa(S.busca.trim().replace(/^@/, ''));
  const l = D.pessoas.filter(FILTRO[S.filtro]).filter((p) => !q || limpa(`${p.nome} ${p.user} ${p.email}`).includes(q));
  if (!l.length) return `<p class="vazio">${q ? `Ninguém com “${esc(S.busca.trim())}”.` : 'Ninguém aqui.'}</p>`;
  return `<ul class="lista folha">${l.map((p) => { const [t, c] = situacao(p); return `<li><button type="button" class="item gente" data-a="abrir-pessoa" data-id="${p.id}" ${S.pessoa === p.id ? 'aria-current="true"' : ''}>${av(p.nome)}<span class="nome"><b>${esc(p.nome)}</b><span>${esc(p.email)}</span></span><span class="papel">${p.papel === 'admin' ? 'Admin' : ''}</span><span class="quando">${p.ultimo ? `Entrou ${faz(p.ultimo)}` : 'Nunca entrou'}</span><span class="sit ${c}">${t}</span></button></li>`; }).join('')}</ul>`;
}

function conversa(c) {
  const p = P(c.de);
  const res = !aberto(c);
  return `<article class="conversa folha" aria-label="${esc(c.assunto)}">
    <div class="topo">${b('fechar-chamado', ic('voltar') + '<span class="so-leitor">Voltar para a lista</span>', 'icone so-cel')}<div><h2>${esc(c.assunto)}</h2>${p ? `<button type="button" class="link" data-a="abrir-pessoa" data-id="${p.id}">${esc(p.nome)}</button>` : ''}</div>${res ? b('reabrir', 'Reabrir', '', id(c.id)) : b('resolver', 'Marcar como resolvido', '', id(c.id))}</div>
    <div class="fala"><p>${esc(c.texto)}</p><time>${esc(nomes(p?.nome || 'Pessoa')[0])}, ${faz(c.em)}</time></div>
    ${c.resp ? `<div class="fala minha"><p>${esc(c.resp)}</p><time>Você, ${faz(c.respEm)}</time></div>` : ''}
    <p class="dados">${c.libera ? `${esc(nomes(p.nome)[0])} liberou ${c.libera.o} até ${c.libera.ate}. ${b('ver-dados', 'Ver dados liberados', 'txt', id(c.id))}` : 'Você não vê os dados desta pessoa. Se precisar, peça a liberação pelo próprio chamado.'}</p>
    ${res ? '' : `<form data-f="responder" data-id="${c.id}"><label for="resposta">${c.resp ? 'Trocar a resposta enviada' : 'Resposta'}</label><textarea id="resposta" rows="4" placeholder="Escreva para ${esc(nomes(p?.nome || 'a pessoa')[0])}">${esc(S.rasc[c.id] ?? '')}</textarea><p class="erro" role="alert"></p><div class="acoes"><button class="b" value="so">Responder</button><button class="b forte" value="fim">Responder e resolver</button></div></form>`}
  </article>`;
}

const chave = (a, k, on, rot, off) => `<button type="button" role="switch" class="chave" aria-checked="${on}" aria-label="${esc(rot)}" data-a="${a}" data-id="${k}" ${off ? 'disabled' : ''}><i></i></button>`;
const regra = (v) => [['8 caracteres', v.length >= 8], ['uma letra maiúscula', /[A-ZÀ-Ý]/.test(v)], ['um símbolo, como ! ou #', /[^A-Za-z0-9À-ÿ\s]/.test(v)]];

function ficha() {
  const p = P(S.pessoa);
  if (!p) return '';
  const eu = p.id === D.eu;
  const [t, cl] = situacao(p);
  const ch = D.chamados.filter((c) => c.de === p.id);
  return `<div class="cab">${b('fechar-ficha', ic('fechar') + '<span class="so-leitor">Fechar ficha</span>', 'icone')}${av(p.nome)}<h2 tabindex="-1">${esc(p.nome)}</h2><p>@${p.user}<br>${esc(p.email)}</p></div>
  <dl class="fatos"><div><dt>Situação</dt><dd class="sit ${cl}">${t}</dd></div><div><dt>Conta desde</dt><dd>${data(p.desde)}</dd></div><div><dt>Último acesso</dt><dd>${p.ultimo ? faz(p.ultimo) : 'Nunca entrou'}</dd></div></dl>
  ${!p.validada && p.ativa ? `<section class="destaque"><h3>Falta validar a conta</h3>${S.codigo ? `<p>Passe este código para ${esc(nomes(p.nome)[0])}. Vale por 48 horas.</p><output>${S.codigo}</output><div class="acoes">${b('copiar', 'Copiar código', 'forte', id(S.codigo.replace(' ', '')))}</div>` : `<p>Sem isso a pessoa não consegue entrar. Valide você mesmo ou gere um código para ela digitar.</p><div class="acoes">${b('validar', 'Validar agora', 'forte')}${b('codigo', 'Gerar código de 48h')}</div>`}</section>` : ''}
  ${ch.length ? `<section><h3>Chamados</h3><ul class="mini">${ch.map((c) => `<li><button type="button" class="link" data-a="abrir-chamado" data-id="${c.id}">${esc(c.assunto)}</button><span>${c.st === 'aberto' ? 'sem resposta' : c.st === 'resolvido' ? 'resolvido' : 'respondido'}</span></li>`).join('')}</ul></section>` : ''}
  ${eu ? '<section><p class="nota">Esta é a sua conta. Para não ficar de fora do portal, você não pode mudar seu papel, se desativar nem se excluir.</p></section>' : `
  <section><h3>Papel</h3>${seg('papel', p.papel, [['user', 'Pessoa'], ['admin', 'Admin']], 'Papel')}<p class="nota">Admin entra neste portal e pode mudar outras contas.</p></section>
  <section><h3>Abas liberadas</h3><ul class="abas">${ABAS.map(([k, r]) => `<li class="liga"><span>${r}${D.abas[k] ? '' : '<small>desligada para todos</small>'}</span>${chave('aba-p', k, p.abas[k] && D.abas[k], `${r} para ${p.nome}`, !D.abas[k])}</li>`).join('')}</ul></section>
  <section><h3>Senha</h3>${S.senha ? `<form data-f="senha"><label for="nova">Nova senha</label><input id="nova" type="text" autocomplete="off" spellcheck="false"><ul class="regras" id="regras">${regra('').map(([r]) => `<li>${r}</li>`).join('')}</ul><div class="acoes"><button class="b forte" disabled>Trocar senha</button>${b('senha-nao', 'Cancelar')}</div></form>` : `<p>Use quando a pessoa não consegue entrar.</p>${b('senha', 'Definir nova senha')}`}</section>
  <section><h3>Acesso</h3><div class="acoes">${p.ativa ? b('desativar', 'Desativar conta') : b('reativar', 'Reativar conta', 'forte')}${b('excluir', 'Excluir conta', 'perigo')}</div></section>`}`;
}

/* ---------- desenhar ---------- */
function desenha(topo) {
  const at = document.activeElement;
  const foco = at?.dataset?.a && `[data-a="${at.dataset.a}"]${at.dataset.id ? `[data-id="${at.dataset.id}"]` : ''}`;
  const onde = at?.closest?.('#menu,#tela,#ficha')?.id;
  const fr = $('#ficha').scrollTop;
  $('#menu').innerHTML = menu();
  $('#tela').innerHTML = VER[S.tela]();
  $('#ficha').innerHTML = ficha();
  $('#ficha').hidden = !S.pessoa;
  document.body.dataset.ficha = !!S.pessoa;
  document.body.dataset.tela = S.tela;
  $('#ficha').scrollTop = fr;
  if (topo) scrollTo(0, 0);
  if (foco && onde) $(`#${onde} ${foco}`)?.focus({ preventScroll: true });
}

function pergunta({ t, d, ok, cls = 'forte', campo, faz: fn }) {
  const j = $('#janela');
  j.innerHTML = `<form method="dialog"><h2 id="janela-t">${esc(t)}</h2><p>${esc(d)}</p>${campo ? `<label>Digite <b>${esc(campo)}</b> para confirmar<input autocomplete="off" spellcheck="false"></label>` : ''}<div class="acoes"><button class="b" value="nao">Cancelar</button><button class="b ${cls}" value="ok" ${campo ? 'disabled' : ''}>${ok}</button></div></form>`;
  if (campo) $('input', j).oninput = (e) => { $('[value=ok]', j).disabled = e.target.value.trim() !== campo; };
  // Enter no campo não pode cancelar nem confirmar antes da hora
  if (campo) $('input', j).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); const o = $('[value=ok]', j); if (!o.disabled) o.click(); } };
  j.returnValue = '';
  j.onclose = () => { if (j.returnValue === 'ok') { fn(); desenha(); } };
  j.showModal();
}

const A = {
  ir(v) { Object.assign(S, { tela: v, pessoa: null, chamado: null, codigo: null, senha: false }); desenha(true); $('#tela').focus({ preventScroll: true }); },
  tema() { const h = document.documentElement; h.dataset.tema = h.dataset.tema === 'escuro' ? 'claro' : 'escuro'; desenha(); },
  app() { aviso('No portal de verdade, isto abre o app.'); },
  labex() { aviso('No portal de verdade, isto abre o Labex de hoje.'); },
  'ver-log'() { S.sis = 'log'; A.ir('sistema'); },
  filtro(v) { S.filtro = v; desenha(); }, caixa(v) { S.caixa = v; S.chamado = null; desenha(); }, sis(v) { S.sis = v; desenha(); }, logf(v) { S.logf = v; desenha(); },
  'abrir-pessoa'(v) { Object.assign(S, { tela: 'pessoas', pessoa: v, codigo: null, senha: false }); if (!FILTRO[S.filtro](P(v))) S.filtro = 'todas'; desenha(); $('#ficha').scrollTop = 0; $('#ficha h2').focus({ preventScroll: true }); },
  'fechar-ficha'() { const v = S.pessoa; S.pessoa = null; desenha(); $(`#lista [data-id="${v}"]`)?.focus({ preventScroll: true }); },
  'abrir-chamado'(v) { const c = D.chamados.find((x) => x.id === v); Object.assign(S, { tela: 'chamados', pessoa: null, chamado: v, caixa: aberto(c) ? 'abertos' : 'resolvidos' }); desenha(true); },
  'fechar-chamado'() { S.chamado = null; desenha(true); },
  resolver(v) { const c = D.chamados.find((x) => x.id === v); c.st = 'resolvido'; S.chamado = null; registra(`resolveu o chamado “${c.assunto}”`); aviso('Chamado resolvido.'); desenha(); },
  reabrir(v) { const c = D.chamados.find((x) => x.id === v); c.st = c.resp ? 'em_andamento' : 'aberto'; S.caixa = 'abertos'; S.chamado = v; aviso('Chamado reaberto.'); desenha(); },
  'ver-dados'(v) { const c = D.chamados.find((x) => x.id === v); pergunta({ t: `Ver os dados de ${nomes(P(c.de).nome)[0]}?`, d: `Só leitura: ${c.libera.o}. A visita fica registrada e aparece para a pessoa.`, ok: 'Ver dados', faz() { registra(`viu os dados que ${P(c.de).nome} liberou`); aviso('No portal de verdade, abre os dados liberados.'); } }); },
  copiar(v) { navigator.clipboard?.writeText(v).then(() => aviso('Copiado.'), () => aviso(`Copie: ${v}`)); },
  validar() { const p = P(S.pessoa); p.validada = true; registra(`validou a conta de ${p.nome}`); aviso(`${nomes(p.nome)[0]} já pode entrar.`); desenha(); },
  codigo() { S.codigo = '000 000'; registra(`gerou um código de 48h para ${P(S.pessoa).nome}`); desenha(); },
  papel(v) { const p = P(S.pessoa); if (p.papel === v) return; const n = p.nome; pergunta(v === 'admin' ? { t: `Tornar ${n} admin?`, d: 'A pessoa poderá abrir este portal, mudar contas e responder chamados.', ok: 'Tornar admin', faz() { p.papel = v; registra(`tornou ${n} admin`); aviso('Papel alterado.'); } } : { t: `Tirar ${n} dos admins?`, d: 'A pessoa deixa de abrir este portal. A conta no app continua igual.', ok: 'Tirar', faz() { p.papel = v; registra(`tirou ${n} dos admins`); aviso('Papel alterado.'); } }); },
  'aba-p'(k) { const p = P(S.pessoa); p.abas[k] = !p.abas[k]; const r = ABAS.find((x) => x[0] === k)[1]; registra(`${p.abas[k] ? 'liberou' : 'tirou'} ${r} para ${p.nome}`); desenha(); },
  aba(k) { const r = ABAS.find((x) => x[0] === k)[1]; if (!D.abas[k]) { D.abas[k] = true; registra(`mostrou ${r} para todos`); aviso(`${r} voltou para todos.`); return desenha(); } pergunta({ t: `Esconder ${r} de todo mundo?`, d: `A aba some do menu das ${D.pessoas.length} contas. Os dados ficam guardados e você pode ligar de novo.`, ok: 'Esconder', faz() { D.abas[k] = false; registra(`escondeu ${r} de todos`); aviso(`${r} escondida.`); } }); },
  senha() { S.senha = true; desenha(); $('#nova').focus(); }, 'senha-nao'() { S.senha = false; desenha(); },
  desativar() { const p = P(S.pessoa); pergunta({ t: `Desativar a conta de ${p.nome}?`, d: 'A pessoa sai do app na hora e não consegue entrar. Os dados ficam guardados.', ok: 'Desativar', faz() { p.ativa = false; registra(`desativou a conta de ${p.nome}`); aviso('Conta desativada.'); } }); },
  reativar() { const p = P(S.pessoa); p.ativa = true; registra(`reativou a conta de ${p.nome}`); aviso(`${nomes(p.nome)[0]} pode entrar de novo.`); desenha(); },
  excluir() { const p = P(S.pessoa); pergunta({ t: `Excluir a conta de ${p.nome}?`, d: 'Apaga a conta e tudo o que ela registrou, para sempre. Para só impedir o acesso, desative.', ok: 'Excluir para sempre', cls: 'perigo-cheio', campo: `@${p.user}`, faz() { D.pessoas = D.pessoas.filter((x) => x !== p); D.chamados = D.chamados.filter((c) => c.de !== p.id); D.prof = D.prof.filter((x) => x.id !== p.id); S.pessoa = null; registra(`excluiu a conta de ${p.nome}`); aviso('Conta excluída.'); } }); },
  suspender(v) { const n = P(v).nome; pergunta({ t: `Suspender ${n}?`, d: 'O espaço fica fechado para o profissional. Turmas e registros ficam guardados, e reativar devolve tudo.', ok: 'Suspender', faz() { D.prof.find((x) => x.id === v).ativo = false; registra(`suspendeu ${n} como profissional`); aviso('Suspenso.'); } }); },
  'voltar-prof'(v) { D.prof.find((x) => x.id === v).ativo = true; registra(`reativou ${P(v).nome} como profissional`); aviso('Reativado.'); desenha(); },
  'den-tirar'(v) { pergunta({ t: 'Remover esta imagem?', d: 'Ela some do espaço e não pode ser recuperada.', ok: 'Remover imagem', cls: 'perigo-cheio', faz() { D.denuncias = D.denuncias.filter((d) => d.id !== v); registra('removeu uma imagem denunciada'); aviso('Imagem removida.'); } }); },
  'den-manter'(v) { D.denuncias = D.denuncias.filter((d) => d.id !== v); registra('manteve uma imagem denunciada'); aviso('Denúncia arquivada.'); desenha(); },
  'tirar-espera'(v) { const w = D.espera.find((x) => x.id === v); pergunta({ t: `Remover ${w.nome} da lista?`, d: 'O contato é apagado da lista de espera.', ok: 'Remover', cls: 'perigo-cheio', faz() { D.espera = D.espera.filter((x) => x.id !== v); registra(`removeu ${w.nome} da lista de espera`); aviso('Removido.'); } }); }
};

document.addEventListener('click', (e) => { const el = e.target.closest('button[data-a]'); if (el) A[el.dataset.a]?.(el.dataset.id); });
document.addEventListener('change', (e) => {
  if (e.target.dataset.a === 'logf') return A.logf(e.target.value);
  if (e.target.dataset.a !== 'modelo') return;
  const x = D.prof.find((p) => p.id === e.target.dataset.id), v = e.target.value;
  e.target.value = x.modelo;
  pergunta({ t: `Trocar o tipo de ${P(x.id).nome}?`, d: `De ${MODELOS[x.modelo]} para ${MODELOS[v]}. Nada é apagado: o que era do tipo anterior fica guardado.`, ok: 'Trocar', faz() { x.modelo = v; registra(`trocou o tipo de ${P(x.id).nome} para ${MODELOS[v]}`); aviso('Tipo trocado.'); } });
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'busca') { S.busca = e.target.value; $('#lista').innerHTML = listaPessoas(); }
  if (e.target.id === 'resposta') { S.rasc[e.target.form.dataset.id] = e.target.value; $('.erro', e.target.form).textContent = ''; }
  if (e.target.id === 'nova') { const r = regra(e.target.value); $('#regras').innerHTML = r.map(([t, ok]) => `<li ${ok ? 'class="ok"' : ''}>${t}${ok ? '<span class="so-leitor"> (certo)</span>' : ''}</li>`).join(''); $('.b.forte', e.target.form).disabled = !r.every((x) => x[1]); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.dataset.f; if (!f) return; e.preventDefault();
  if (f === 'responder') {
    const c = D.chamados.find((x) => x.id === e.target.dataset.id), t = (S.rasc[c.id] || '').trim();
    if (!t) { $('.erro', e.target).textContent = 'Escreva a resposta antes de enviar.'; $('#resposta').focus(); return; }
    const fim = e.submitter?.value === 'fim';
    Object.assign(c, { resp: t, respEm: agora, st: fim ? 'resolvido' : 'em_andamento' }); delete S.rasc[c.id];
    S.chamado = fim ? null : c.id; registra(`respondeu o chamado “${c.assunto}”`); aviso(fim ? 'Resposta enviada e chamado resolvido.' : 'Resposta enviada.'); desenha();
  }
  if (f === 'senha') { S.senha = false; registra(`trocou a senha de ${P(S.pessoa).nome}`); aviso('Senha trocada. Passe a nova para a pessoa.'); desenha(); }
  if (f === 'achar') { const q = limpa(e.target.q.value.trim().replace(/^@/, '')); if (!q) return; S.achado = D.pessoas.find((p) => p.user === q || p.email === q)?.id || ''; desenha(); }
  if (f === 'ativar') { const p = P(S.achado); D.prof.push({ id: p.id, modelo: e.target.modelo.value, espaco: e.target.espaco.value, gente: 0, ativo: true, desde: agora }); S.achado = null; registra(`ativou ${p.nome} como profissional`); aviso(`${nomes(p.nome)[0]} agora tem modo profissional.`); desenha(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.pessoa && !$('#janela').open) A['fechar-ficha'](); });
matchMedia('(min-width: 900px)').addEventListener('change', () => desenha());
desenha();
