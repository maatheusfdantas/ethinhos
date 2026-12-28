const $ = (q, r = document) => r.querySelector(q);
const CHAVE = 'proto-rotina-1';
const tela = $('#tela'), topo = $('#topo'), janela = $('#janela');
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const novoId = () => Math.random().toString(36).slice(2, 9);

let E;
try { E = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* começa do zero */ }
if (!E?.habitos) E = dadosDeTeste(Date.now());
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch { /* vale só nesta visita */ } };
const agora = () => Date.now() + E.desvio;

let vista = E.sessao ? { t: 'fazer' } : { t: 'lista' }, sel = 'manha', curta = {}, form = null, acordada = null;

/* ---------- textos de tempo ---------- */
const dur = (s) => {
  if (s == null) return 'sem tempo';
  if (s < 60) return `${Math.round(s)} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
};
const relogio = (s) => {
  s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, d = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${d(m)}:${d(s % 60)}` : `${m}:${d(s % 60)}`;
};
const horaMin = (m) => `${Math.floor(m / 60) % 24}h${String(Math.round(m % 60)).padStart(2, '0')}`;
const hora = (t) => { const d = new Date(t); return horaMin(d.getHours() * 60 + d.getMinutes()); };
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const textoDias = (d) => d.length === 7 ? 'Todo dia' : [1, 2, 3, 4, 5].every((x) => d.includes(x)) && d.length === 5 ? 'Dias úteis' : d.map((x) => DIAS[x]).join(', ');
const nPassos = (n) => `${n} ${n === 1 ? 'passo' : 'passos'}`;

const I = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${{
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pausa: '<path d="M9 6v12M15 6v12"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
  pega: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
  rotina: '<path d="M4 6h3M4 12h3M4 18h3M11 6h9M11 12h9M11 18h5"/>', relogio: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 1.5M10 2.5h4"/>',
  lapis: '<path d="m5 19 1-4L16 5l3 3L9 18z"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',
  seta: '<path d="m15 6-6 6 6 6"/>', baixo: '<path d="m7 10 5 5 5-5"/>'
}[n]}</svg>`;

/* ---------- consultas ---------- */
const hab = (id) => E.habitos.find((h) => h.id === id);
const hoje = () => L.dia(agora());
const feitoHoje = (h) => h.rotina ? E.hist.find((r) => r.rid === h.id && r.dia === hoje()) : h.feito;
const deHoje = (h) => h.dias.includes(new Date(agora()).getDay());
const avisar = (t) => { const a = $('#aviso'); a.textContent = ''; requestAnimationFrame(() => { a.textContent = t; a.classList.add('on'); }); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('on'), 4200); };
const passosDe = (h, c) => h.passos.filter((p) => !c || !p.opcional);

/* A fita: cada passo ocupa a largura do tempo que costuma levar. Aparece em todas as telas da rotina. */
const fita = (ps) => `<div class="fita" aria-hidden="true">${ps.map((p) => `<i class="${p.c || ''}" style="flex-grow:${Math.max(p.seg || 60, 45)}"><b style="width:${p.pc ?? 100}%"></b></i>`).join('')}</div>`;

/* ---------- topo ---------- */
function pintarTopo() {
  topo.innerHTML = `<strong>Ethos</strong><span>Protótipo, dados inventados</span>
    <button class="so-icone" data-a="tema" aria-label="Trocar entre claro e escuro">${I('sol')}</button>`;
}

/* ---------- lista ---------- */
function linha(h) {
  const f = feitoHoje(h), s = E.sessao?.rid === h.id ? E.sessao : null;
  if (!h.rotina) return `<li><button class="bola ${f ? 'on' : ''}" data-a="marcar" data-id="${h.id}" aria-pressed="${Boolean(f)}" aria-label="${esc(h.nome)}">${f ? I('ok') : ''}</button>
    <div class="nome"><b>${esc(h.nome)}</b><small>${textoDias(h.dias)}</small></div></li>`;
  const tot = L.somaTipica(h, E.hist);
  const sub = s ? `Em andamento, passo ${s.passos.filter((p) => p.estado !== 'espera').length + 1} de ${s.passos.length}`
    : f ? `Feita${f.cron && L.total(f) ? `, ${L.aproximado(f) ? 'cerca de ' : ''}${dur(L.total(f))}` : ''}` : `${nPassos(h.passos.length)}${h.cron && tot ? `, cerca de ${dur(tot)}` : ''}`;
  return `<li class="${sel === h.id ? 'sel' : ''}"><span class="bola rot ${f ? 'on' : ''}" aria-hidden="true">${I(f ? 'ok' : 'rotina')}</span>
    <button class="nome" data-a="abrir" data-id="${h.id}" ${sel === h.id ? 'aria-current="true"' : ''}><b>${esc(h.nome)}</b><small>${sub}</small></button>
    ${f ? '' : `<button class="bt ${s ? 'cheio' : ''}" data-a="${s ? 'continuar' : 'iniciar'}" data-id="${h.id}" aria-label="${s ? 'Continuar' : 'Iniciar'} ${esc(h.nome)}">${s ? 'Continuar' : 'Iniciar'}</button>`}</li>`;
}
function pintarLista() {
  const hs = E.habitos.filter(deHoje), n = hs.filter(feitoHoje).length, outros = E.habitos.filter((h) => !deHoje(h));
  const d = new Date(agora()).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fx = E.fechada && E.hist.find((r) => r.id === E.fechada);
  tela.className = `lista ${vista.t === 'detalhe' ? 'no-detalhe' : ''}`;
  tela.innerHTML = `<section class="col-lista"><p class="data">${d[0].toUpperCase() + d.slice(1)}</p><h1>Hábitos</h1>
    <p class="resumo"><b>${n} de ${hs.length}</b> feitos hoje.</p>
    ${fx ? `<div class="nota" role="status"><p><b>${esc(hab(fx.rid)?.nome)} ficou aberta, então fechamos com o tempo de sempre.</b> Ela não entra nas suas médias.</p>
      <div class="acoes"><button class="bt cheio" data-a="corrigir">Ajustar tempos</button><button class="bt" data-a="nao-terminei">Não terminei</button><button class="bt liso" data-a="tudo-bem">Está certo</button></div></div>` : ''}
    <ul class="habitos">${hs.map(linha).join('')}</ul>
    ${outros.length ? `<h2 class="sec">Em outros dias</h2><ul class="habitos">${outros.map((h) => `<li><span class="bola rot" aria-hidden="true">${I('rotina')}</span><button class="nome" data-a="abrir" data-id="${h.id}"><b>${esc(h.nome)}</b><small>${textoDias(h.dias)}</small></button></li>`).join('')}</ul>` : ''}
    <button class="bt novo" data-a="novo">${I('mais')}Novo hábito</button></section>
    <section class="col-det" aria-label="Detalhes da rotina">${detalhe(hab(sel))}</section>`;
}

function detalhe(h) {
  if (!h?.rotina) return '';
  const c = Boolean(curta[h.id]), ps = passosDe(h, c), tipos = L.tiposDe(h, E.hist), soma = L.somaTipica(h, E.hist, c);
  const f = feitoHoje(h), s = E.sessao?.rid === h.id, temCurta = h.passos.some((p) => p.opcional) && h.passos.some((p) => !p.opcional);
  let quando = '';
  if (h.cron && soma && !f && !s && deHoje(h)) {
    const fim = agora() + soma * 1000;
    if (h.ate) {
      const [hh, mm] = h.ate.split(':').map(Number), alvo = new Date(agora()); alvo.setHours(hh, mm, 0, 0);
      const ini = alvo.getTime() - soma * 1000;
      quando = ini > agora() ? `Comece até <b>${hora(ini)}</b> para terminar às ${hora(alvo)}.`
        : alvo < agora() ? `Começando agora, você termina às <b>${hora(fim)}</b>. Para terminar às ${hora(alvo)}, comece até <b>${hora(ini)}</b>.`
        : `Começando agora, você termina às <b>${hora(fim)}</b>.${alvo > agora() ? ` Passa das ${hora(alvo)}${temCurta && !c ? ', a versão curta ajuda' : ''}.` : ''}`;
    } else quando = `Começando agora, você termina às <b>${hora(fim)}</b>.`;
  }
  return `<button class="bt liso voltar-lista" data-a="lista">${I('seta')}Hábitos</button>
    <div class="det-topo"><h2>${esc(h.nome)}</h2><button class="so-icone" data-a="editar" data-id="${h.id}" aria-label="Editar ${esc(h.nome)}">${I('lapis')}</button></div>
    ${h.cron ? `<p class="grande">${soma ? dur(soma) : 'Sem tempo ainda'}</p><p class="explica">${soma ? (ps.some((p) => tipos[p.id]?.fonte === 'medido') ? 'é o que ela costuma levar' : 'é o que você previu') : 'Na primeira vez, o app aprende quanto ela leva.'}</p>${soma ? fita(ps.map((p) => ({ seg: tipos[p.id]?.seg }))) : ''}` : `<p class="explica">Sem cronômetro, só a sequência.</p>`}
    <ol class="passos">${h.passos.map((p) => `<li class="${c && p.opcional ? 'fora' : ''}"><span>${esc(p.nome)}${p.opcional ? '<small>pode faltar</small>' : ''}</span>${h.cron ? `<em>${tipos[p.id] ? dur(tipos[p.id].seg) : ''}</em>` : ''}</li>`).join('')}</ol>
    ${f ? `<div class="acoes"><button class="bt" data-a="ver-registro" data-id="${f.id}">Ver o registro de hoje</button></div>` : s ? `<div class="acoes"><button class="bt cheio" data-a="continuar">Continuar</button></div>` : !deHoje(h) ? `<p class="quando">Hoje não é dia desta rotina.</p>` : `
      ${temCurta ? `<div class="troca" role="group" aria-label="Versão">${['Completa', 'Curta'].map((t, i) => `<button data-a="versao" data-id="${h.id}" data-v="${i}" aria-pressed="${c === Boolean(i)}">${t}</button>`).join('')}</div>` : ''}
      ${quando ? `<p class="quando">${quando}</p>` : ''}
      <div class="acoes"><button class="bt cheio" data-a="iniciar" data-id="${h.id}">${I('play')}Iniciar</button><button class="bt" data-a="ja-fiz" data-id="${h.id}">Já fiz</button></div>`}
    ${h.cron ? registros(h) : ''}`;
}

/* ---------- registros ---------- */
function registros(h) {
  const m = L.metricas(h, E.hist), rs = E.hist.filter((r) => r.rid === h.id && r.cron).slice(-14);
  if (!rs.length) return `<h3>Registros</h3><p class="explica">Aparecem depois da primeira vez.</p>`;
  const us = L.somaTipica(h, E.hist), max = Math.max(...rs.map(L.total), 1), demora = m.passos.filter((p) => p.tipico?.n).sort((a, b) => b.tipico.seg - a.tipico.seg)[0];
  const pulado = [...m.passos].sort((a, b) => b.pulos - a.pulos)[0], dif = m.antes ? Math.round((m.agora - m.antes) / 60) : 0;
  const fatos = [];
  if (m.medidas >= 3) fatos.push(['Costuma ficar entre', `${dur(m.de)} e ${dur(m.ate)}`]);
  if (demora) fatos.push(['O que mais demora', `${esc(demora.nome)}, ${dur(demora.tipico.seg).replace(' ', '&nbsp;')}`]);
  if (pulado?.pulos) fatos.push(['O que mais pula', `${esc(pulado.nome)}, ${pulado.pulos}&nbsp;de&nbsp;${pulado.vezes}`]);
  if (m.comeca != null) fatos.push(['Costuma começar às', horaMin(m.comeca)]);
  const frase = m.antes ? (dif <= -1 ? `Você está ${-dif} min mais rápido do que no começo.` : dif >= 1 ? `Ela está levando ${dif} min a mais do que no começo.` : 'O tempo está estável.') : `${m.medidas === 1 ? '1 vez medida' : `${m.medidas} vezes medidas`} até agora. Com 6, dá para ver a evolução.`;
  return `<h3>Registros</h3><p class="explica">${frase}</p>
    <ul class="barras" aria-label="Últimas vezes">${rs.map((r) => { const a = L.aproximado(r) || L.relampago(r, us), d = r.dia.slice(8) + '/' + r.dia.slice(5, 7), t = `${d}: ${a ? 'cerca de ' : ''}${dur(L.total(r))}${r.curta ? ', versão curta' : ''}`;
    return `<li><button data-a="ver-registro" data-id="${r.id}" class="${a ? 'apx' : r.curta ? 'cur' : ''}" aria-label="${t}"><b><i style="height:${Math.max(4, L.total(r) / max * 100)}%"></i></b><span>${r.dia.slice(8)}</span><em>${dur(L.total(r))}</em></button></li>`; }).join('')}</ul>
    <p class="legenda">${rs.some((r) => L.aproximado(r) || L.relampago(r, us)) ? '<span class="k apx"></span>aproximado, fora das médias' : ''}${rs.some((r) => r.curta) ? '<span class="k cur"></span>versão curta' : ''}</p>
    <dl class="fatos">${fatos.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}

/* ---------- fazer ---------- */
function pintarFazer() {
  const s = E.sessao, h = hab(s.rid), p = s.passos[s.atual], tipos = L.tiposDe(h, E.hist), t = tipos[p.id];
  const ok = s.passos.filter((x) => x.estado !== 'espera').length;
  const prox = s.passos.find((x, k) => k > s.atual && x.estado === 'espera') || s.passos.find((x, k) => k !== s.atual && x.estado === 'espera');
  tela.className = 'fazer';
  tela.innerHTML = `<section class="foco"><header><button class="bt liso" data-a="sair">${I('seta')}Sair</button><span>${esc(h.nome)}${s.curta ? ', versão curta' : ''}</span></header>
    <div class="meio"><p class="qual">Passo ${ok + 1} de ${s.passos.length}</p><h1 id="agora">${esc(p.nome)}</h1>
      ${h.cron ? `<p class="conta" id="conta" role="timer" aria-live="off"></p><p class="explica" id="sobre">${!s.desde ? 'Em pausa' : t ? `Costuma levar ${dur(t.seg)}` : 'Primeira vez, vamos aprender o tempo'}</p>` : ''}
      <div id="lembrete"></div></div>
    ${fita(s.passos.map((x, k) => ({ seg: h.cron ? tipos[x.id]?.seg : 60, c: x.estado === 'pulado' ? 'pul' : k === s.atual ? 'atu' : '', pc: x.estado === 'espera' ? 0 : 100 })))}
    <p class="depois"><span>${prox ? `Depois: ${esc(prox.nome)}` : 'É o último passo'}</span><span id="fim"></span></p>
    <button class="feito" data-a="feito" aria-label="Feito: ${esc(p.nome)}">${I('ok')}${prox ? 'Feito' : 'Feito, terminar'}</button>
    <div class="lado"><button class="bt" data-a="desfazer" ${s.trilha.length ? '' : 'disabled'}>Voltar</button>${h.cron ? `<button class="bt" data-a="pausar">${s.desde ? 'Pausar' : 'Retomar'}</button>` : ''}<button class="bt" data-a="pular">Pular</button></div>
    ${'wakeLock' in navigator ? `<label class="chave acesa"><span>Manter a tela acesa</span><input type="checkbox" role="switch" data-m="acesa" ${acordada ? 'checked' : ''}><i></i></label>` : ''}</section>
    <section class="fila" aria-label="Todos os passos"><h2>Sequência</h2><p class="dica">Toque em um passo para fazer fora da ordem.</p><ol>${s.passos.map((x, k) => `<li class="e-${x.estado} ${k === s.atual ? 'atual' : ''}">${x.estado === 'espera' && k !== s.atual
    ? `<button data-a="ir" data-k="${k}" aria-label="Fazer agora: ${esc(x.nome)}"><span>${esc(x.nome)}</span><em>${x.seg > 0 ? `parou em ${relogio(x.seg)}` : h.cron && tipos[x.id] ? dur(tipos[x.id].seg) : ''}</em></button>`
    : `<div><span>${esc(x.nome)}</span><em>${x.estado === 'pulado' ? 'pulado' : k === s.atual ? 'agora' : h.cron ? `${x.aprox ? 'cerca de ' : ''}${dur(x.seg)}` : 'feito'}</em></div>`}</li>`).join('')}</ol></section>
    ${h.cron ? `<aside class="teste"><span>Só no teste: adiantar o relógio</span>${[[1, '1 min'], [10, '10 min'], [60, '1 h'], [240, 'Sumir por 4 h']].map(([m, t2]) => `<button data-a="adiantar" data-m="${m}">${t2}</button>`).join('')}</aside>` : ''}`;
  tique();
}
function tique() {
  const s = E.sessao;
  if (s && L.abandonada(s, agora())) return fecharSozinha();
  if (vista.t !== 'fazer' || !s) return;
  const h = hab(s.rid); if (!h.cron) return;
  const tipos = L.tiposDe(h, E.hist), p = s.passos[s.atual], d = L.decorrido(s, agora()), t = tipos[p.id];
  $('#conta').textContent = relogio(d);
  $('#conta').classList.toggle('longo', d >= 3600);
  $('.fita .atu b').style.width = `${Math.min(100, d / (t?.seg || 1800) * 100)}%`;
  const falta = s.passos.reduce((a, x, k) => x.estado !== 'espera' || a == null ? a : !tipos[x.id] ? null : a + Math.max(0, tipos[x.id].seg - (k === s.atual ? d : x.seg)), 0);
  $('#fim').textContent = falta == null ? '' : `Termina perto das ${hora(agora() + falta * 1000)}`;
  const q = $('#lembrete'), quer = L.esqueceu(s, tipos, agora());
  if (quer && !q.innerHTML) q.innerHTML = `<div class="nota" role="alert"><p><b>Ainda está em ${esc(p.nome)}?</b> ${t ? `Costuma levar ${dur(t.seg)}.` : 'Já faz um tempo.'}</p>
    <div class="acoes"><button class="bt" data-a="ainda">Ainda estou</button><button class="bt" data-a="feito">Já passei deste</button><button class="bt" data-a="tudo-feito">Já terminei tudo</button></div></div>`;
  if (!quer && q.innerHTML) q.innerHTML = '';
}
function guardarSessao() {
  const s = E.sessao, h = hab(s.rid);
  if (h.cron) L.separarJuntos(s, L.tiposDe(h, E.hist));
  const r = L.registro(s, novoId(), h.cron);
  E.hist.push(r); E.sessao = null; soltarTela(); return r;
}
function fecharSozinha() {
  const h = hab(E.sessao.rid);
  L.fecharComSempre(E.sessao, L.tiposDe(h, E.hist), agora());
  E.fechada = guardarSessao().id; vista = { t: 'lista' }; salvar(); pintar(true);
}
function depoisDoPasso() {
  if (E.sessao.fim) { const r = guardarSessao(); vista = { t: 'registro', id: r.id, novo: true }; }
  salvar(); pintar();
  if (vista.t === 'fazer') $('.feito').focus({ preventScroll: true }); else tela.focus();
}

/* ---------- registro e ajuste ---------- */
function pintarRegistro() {
  const r = E.hist.find((x) => x.id === vista.id), h = hab(r.rid), tipos = L.tiposDe(h, E.hist.filter((x) => x !== r)), aj = vista.ajustar, ap = L.aproximado(r);
  const usual = L.somaTipica(h, E.hist.filter((x) => x !== r), r.curta), dif = usual ? Math.round((L.total(r) - usual) / 60) : 0;
  const relam = L.relampago(r, usual), falta = r.passos.some((p) => p.estado === 'feito' && p.seg == null);
  tela.className = 'registro';
  tela.innerHTML = `<section><p class="data">${vista.novo ? `Terminou às ${hora(r.fim)}` : new Date(`${r.dia}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <h1>${esc(h.nome)}${vista.novo ? ' feita' : ''}</h1>
    ${r.cron ? `<p class="grande">${!L.total(r) ? 'Sem tempo' : `${ap ? '<small>cerca de</small> ' : ''}${dur(L.total(r))}`}</p>
      <p class="explica">${falta ? 'Faltou o tempo de alguns passos. Informe se lembrar.' : ap ? 'Tem tempo aproximado, por isso fica fora das médias.' : relam ? 'Foi rápido demais, parece ter sido marcada depois. Fica fora das médias até você ajustar.' : usual && !r.passos.some((p) => p.estado === 'pulado') ? (Math.abs(dif) < 1 ? 'O mesmo tempo de sempre.' : `${Math.abs(dif)} min ${dif < 0 ? 'a menos' : 'a mais'} que o de sempre.`) : ''}${r.pausa >= 60 ? ` Mais ${dur(r.pausa)} em pausa.` : ''}</p>
      ${fita(r.passos.map((p) => ({ seg: p.estado === 'pulado' ? 45 : p.seg, c: p.estado === 'pulado' ? 'pul' : p.aprox ? 'apx' : '' })))}` : ''}
    <ol class="tempos">${r.passos.map((p, k) => { const fora = p.estado === 'pulado', antes = vista.antes?.[k];
    return `<li><div class="qual-passo"><span>${esc(p.nome)}</span>${p.aprox && p.medido ? `<small>O relógio marcou ${dur(p.medido)}, bem acima do normal.</small>` : p.junto ? '<small>Marcado junto com outro, tempo dividido.</small>' : p.aprox && p.seg != null ? `<small>${r.depois ? 'estimado' : 'tempo de sempre'}</small>` : ''}</div>
      ${!r.cron ? `<em>${fora ? 'pulado' : 'feito'}</em>` : aj ? (fora ? `<button class="bt" data-a="fiz" data-k="${k}">Eu fiz</button>`
      : `<div class="passo-min"><button class="so-icone" data-a="menos" data-k="${k}" aria-label="Menos 1 minuto em ${esc(p.nome)}" ${p.seg == null || p.seg <= 60 ? 'disabled' : ''}>${I('menos')}</button><label><input inputmode="numeric" id="t${k}" data-m="tempo" data-k="${k}" value="${p.seg == null ? '' : Math.max(1, Math.round(p.seg / 60))}" aria-label="Minutos em ${esc(p.nome)}"><span>min</span></label><button class="so-icone" data-a="mais" data-k="${k}" aria-label="Mais 1 minuto em ${esc(p.nome)}">${I('mais')}</button></div>`)
      : `<em>${fora ? 'pulado' : `${p.aprox && p.seg != null ? 'cerca de ' : ''}${dur(p.seg)}`}</em>`}
      ${aj && !fora && (p.medido && p.aprox || !p.aprox && tipos[p.id] && Math.abs(p.seg - tipos[p.id].seg) > Math.max(120, tipos[p.id].seg / 2)) ? `<div class="atalho">${p.medido && p.aprox ? `<button data-a="usar-medido" data-k="${k}">Usar ${dur(p.medido)}</button>` : `<button data-a="usar-sempre" data-k="${k}">Não sei, usar o de sempre (${dur(tipos[p.id].seg)})</button>`}</div>` : ''}</li>`; }).join('')}</ol>
    <div class="acoes fim-tela">${aj ? `<button class="bt cheio" data-a="salvar-ajuste">Salvar tempos</button><button class="bt" data-a="cancelar-ajuste">Cancelar</button>` : `<button class="bt cheio" data-a="pronto">Pronto</button>${r.cron ? '<button class="bt" data-a="ajustar">Ajustar tempos</button>' : ''}<button class="bt liso" data-a="apagar">Apagar registro</button>`}</div></section>`;
}
const passoAberto = (k) => E.hist.find((x) => x.id === vista.id).passos[k];
const porTempo = (k, min) => { const p = passoAberto(k); p.seg = Math.min(720, Math.max(1, min)) * 60; delete p.aprox; delete p.medido; delete p.junto; };

/* ---------- janela ---------- */
function abrirJanela(html, classe = '') { janela.className = classe; janela.innerHTML = html; if (!janela.open) janela.showModal(); }
function jaFiz(h) {
  const c = Boolean(curta[h.id]), soma = L.somaTipica(h, E.hist, c);
  abrirJanela(`<form class="cx" data-f="ja-fiz" data-id="${h.id}"><header><h2 id="janela-t">Quanto tempo levou?</h2><button type="button" class="so-icone" data-a="fechar" aria-label="Fechar">${I('x')}</button></header>
    <p class="explica">Uma ideia já basta. Ela conta como feita hoje e não muda suas médias.</p>
    ${h.cron ? `<div class="opcoes"><label><input type="radio" name="q" value="sempre" checked><span>${soma ? `O tempo de sempre<small>${dur(soma)}</small>` : 'Não sei agora'}</span></label>
      <label><input type="radio" name="q" value="min"><span>Outro tempo</span><span class="campo-min"><input inputmode="numeric" id="jf-min" aria-label="Minutos" value="" placeholder="40"> min</span></label></div><p class="erro" id="jf-erro" role="alert"></p>` : ''}
    <footer><button type="button" class="bt" data-a="fechar">Cancelar</button><button class="bt cheio">Marcar como feita</button></footer></form>`, 'pequena');
}

/* ---------- criar e editar ---------- */
function abrirForm(h) {
  form = h ? JSON.parse(JSON.stringify({ ...h, passos: h.passos || [] })) : { nome: '', dias: [0, 1, 2, 3, 4, 5, 6], rotina: false, cron: true, ate: '', passos: [] };
  form.mais = Boolean(h?.rotina); pintarForm();
  $('#f-nome').focus();
}
function pintarForm() {
  const f = form, ed = Boolean(f.id), y = $('.corpo', janela)?.scrollTop || 0;
  abrirJanela(`<form class="cx" data-f="habito" novalidate><header><h2 id="janela-t">${ed ? 'Editar' : f.rotina ? 'Nova rotina' : 'Novo hábito'}</h2><button type="button" class="so-icone" data-a="fechar" aria-label="Fechar">${I('x')}</button></header>
  <div class="corpo"><label class="campo"><span>Nome</span><input id="f-nome" data-m="nome" maxlength="60" value="${esc(f.nome)}" placeholder="${f.rotina ? 'Manhã' : 'Ler 10 páginas'}" autocomplete="off"></label><p class="erro" id="e-nome" role="alert"></p>
  ${f.rotina ? `<div class="bloco"><h3>Passos, na ordem em que você faz</h3>
    <ol class="editar">${f.passos.map((p, k) => `<li data-k="${k}"><button type="button" class="pega" data-pega="${k}" id="pg${k}" aria-label="Mover ${esc(p.nome)}, posição ${k + 1} de ${f.passos.length}. Use as setas para cima e para baixo.">${I('pega')}</button>
      <input data-m="p-nome" data-k="${k}" id="pn${k}" value="${esc(p.nome)}" maxlength="60" aria-label="Nome do passo ${k + 1}">
      ${f.cron ? `<span class="campo-min"><input data-m="p-min" data-k="${k}" id="pm${k}" inputmode="numeric" value="${p.previsto ?? ''}" placeholder="–" aria-label="Minutos previstos em ${esc(p.nome)}, opcional"> min</span>` : ''}
      <button type="button" class="so-icone" data-a="tirar" data-k="${k}" aria-label="Tirar ${esc(p.nome)}">${I('x')}</button>
      <label class="falta"><input type="checkbox" data-m="p-op" data-k="${k}" ${p.opcional ? 'checked' : ''}><span>Pode faltar</span></label></li>`).join('')}</ol>
    <div class="soma"><input id="f-passo" placeholder="${f.passos.length ? 'Próximo passo' : 'Levantar, lavar o rosto, escovar os dentes'}" aria-label="Adicionar passo" maxlength="300" autocomplete="off"><button type="button" class="bt" data-a="add">Adicionar</button></div>
    <p class="dica">Dá para escrever vários de uma vez, separados por vírgula.${f.cron ? ' Os minutos são opcionais, o app aprende com o uso.' : ''}</p><p class="erro" id="e-passos" role="alert"></p></div>` : ''}
  <div class="bloco"><h3>Dias</h3><div class="dias">${DIAS.map((d, k) => `<button type="button" data-a="dia" data-k="${k}" aria-pressed="${f.dias.includes(k)}">${d}</button>`).join('')}</div></div>
  <div class="bloco especiais"><button type="button" class="abre" data-a="mais-op" aria-expanded="${f.mais}"><span>Funções especiais</span><small>${f.rotina ? 'Rotina' : 'opcional'}</small>${I('baixo')}</button>
    ${f.mais ? `<label class="chave"><span>Rotina<small>Vários passos seguidos, com o tempo de cada um. Na lista, conta como um hábito só.</small></span><input type="checkbox" role="switch" data-m="rotina" ${f.rotina ? 'checked' : ''}><i></i></label>
    ${f.rotina ? `<label class="chave"><span>Cronometrar<small>Desligado, você só marca a sequência.</small></span><input type="checkbox" role="switch" data-m="cron" ${f.cron ? 'checked' : ''}><i></i></label>
      ${f.cron ? `<label class="chave"><span>Terminar até<small>Opcional. O app diz a hora de começar.</small></span><input type="time" data-m="ate" value="${f.ate}"></label>` : ''}` : ''}` : ''}</div></div>
  <footer><button type="button" class="bt" data-a="fechar">Cancelar</button><button class="bt cheio">${ed ? 'Salvar' : f.rotina ? 'Criar rotina' : 'Criar hábito'}</button></footer></form>`, 'lateral');
  $('.corpo', janela).scrollTop = y;
}
function addPassos() {
  const t0 = $('#f-passo').value, partes = t0.split(/[,;]/).map((t) => t.trim()).filter(Boolean);
  /* "arrumar o cabelo e tomar café": numa lista com vírgulas, o "e" antes de outro verbo também separa. */
  if (partes.length > 1) partes.push(...partes.pop().split(/ e (?=\S+[aeio]r(?:\s|$))/i).map((t) => t.replace(/^e /i, '')));
  partes.forEach((t) => form.passos.push({ id: novoId(), nome: t[0].toUpperCase() + t.slice(1, 60), previsto: null, opcional: false }));
  pintarForm(); $('#f-passo').focus(); const b = $('.corpo', janela), i = $('.soma', janela).getBoundingClientRect(); if (i.bottom > b.getBoundingClientRect().bottom) b.scrollTop += i.bottom - b.getBoundingClientRect().bottom + 60;
}
function salvarForm() {
  if (form.rotina && $('#f-passo').value.trim()) addPassos();
  const f = form; f.nome = f.nome.trim();
  $('#e-nome').textContent = f.nome ? '' : 'Dê um nome.';
  if (!f.nome) return $('#f-nome').focus();
  if (f.rotina) { f.passos = f.passos.filter((p) => p.nome.trim()); if (f.passos.length < 2) { $('#e-passos').textContent = 'Uma rotina precisa de pelo menos 2 passos.'; return $('#f-passo').focus(); } }
  if (!f.dias.length) return avisar('Escolha pelo menos um dia.');
  delete f.mais;
  if (f.id) Object.assign(hab(f.id), f); else { f.id = novoId(); E.habitos.push(f); }
  if (f.rotina) sel = f.id;
  salvar(); janela.close(); vista = { t: f.rotina ? 'detalhe' : 'lista' }; pintar(true); avisar(`${f.nome} foi ${form.rotina ? 'salva' : 'salvo'}.`);
}
const mover = (de, para) => { if (para < 0 || para >= form.passos.length) return false; form.passos.splice(para, 0, form.passos.splice(de, 1)[0]); return true; };

/* ---------- tela acesa ---------- */
async function acender(liga) {
  if (!liga) return soltarTela();
  try { acordada = await navigator.wakeLock.request('screen'); acordada.addEventListener('release', () => { acordada = null; }); }
  catch { acordada = null; pintar(); avisar('O navegador não deixou manter a tela acesa.'); }
}
function soltarTela() { acordada?.release(); acordada = null; }

/* ---------- ações ---------- */
const A = {
  tema() { const h = document.documentElement; h.dataset.tema = h.dataset.tema === 'escuro' ? 'claro' : 'escuro'; localStorage.setItem(`${CHAVE}-tema`, h.dataset.tema); },
  recomecar() { E = dadosDeTeste(Date.now()); sel = 'manha'; curta = {}; vista = { t: 'lista' }; pintar(true); avisar('Teste recomeçado.'); },
  marcar(d) { const h = hab(d.id); h.feito = !h.feito; pintar(); $(`[data-a=marcar][data-id="${d.id}"]`).focus(); },
  abrir(d) { sel = d.id; vista = { t: 'detalhe' }; pintar(true); },
  lista() { vista = { t: 'lista' }; pintar(true); },
  versao(d) { curta[d.id] = d.v === '1'; pintar(); $(`[data-a=versao][data-v="${d.v}"]`).focus(); },
  iniciar(d) {
    if (E.sessao && E.sessao.rid !== d.id) return avisar(`Termine antes a rotina ${hab(E.sessao.rid).nome}, que está em andamento.`);
    E.sessao = L.iniciar(hab(d.id), agora(), curta[d.id]); sel = d.id; vista = { t: 'fazer' }; pintar(true); $('.feito').focus({ preventScroll: true });
  },
  continuar() { vista = { t: 'fazer' }; pintar(true); $('.feito').focus({ preventScroll: true }); },
  sair() { vista = { t: 'lista' }; pintar(true); avisar('A rotina segue contando. Volte quando quiser.'); },
  feito() { const h = hab(E.sessao.rid); L.feito(E.sessao, L.tiposDe(h, E.hist), agora(), h.cron); depoisDoPasso(); },
  pular() { L.pular(E.sessao, agora()); depoisDoPasso(); },
  desfazer() { L.voltar(E.sessao, agora()); pintar(); $('.feito').focus({ preventScroll: true }); },
  pausar() { L.pausar(E.sessao, agora()); pintar(); $('[data-a=pausar]').focus(); },
  ir(d) { L.irPara(E.sessao, +d.k, agora()); pintar(true); $('.feito').focus({ preventScroll: true }); },
  ainda() { L.aindaEstou(E.sessao, agora()); $('#lembrete').innerHTML = ''; $('.feito').focus({ preventScroll: true }); },
  'tudo-feito'() { L.fecharComSempre(E.sessao, L.tiposDe(hab(E.sessao.rid), E.hist), agora()); depoisDoPasso(); },
  adiantar(d) { E.desvio += d.m * 60e3; tique(); },
  corrigir() { const id = E.fechada; E.fechada = null; vista = { t: 'registro', id }; A.ajustar(); },
  'nao-terminei'() { E.hist = E.hist.filter((r) => r.id !== E.fechada); E.fechada = null; pintar(); avisar('Ficou como não feita.'); },
  'tudo-bem'() { E.fechada = null; pintar(); },
  'ver-registro'(d) { vista = { t: 'registro', id: d.id }; pintar(true); },
  pronto() { vista = { t: 'detalhe' }; sel = E.hist.find((x) => x.id === vista.id)?.rid || sel; pintar(true); },
  ajustar() { vista.ajustar = true; vista.antes = JSON.parse(JSON.stringify(E.hist.find((x) => x.id === vista.id).passos)); pintar(); },
  'salvar-ajuste'() { vista.ajustar = false; delete vista.antes; pintar(); avisar('Tempos salvos.'); },
  'cancelar-ajuste'() { E.hist.find((x) => x.id === vista.id).passos = vista.antes; vista.ajustar = false; delete vista.antes; pintar(); },
  menos(d) { porTempo(d.k, Math.round(passoAberto(d.k).seg / 60) - 1); refoco(d, 'menos'); },
  mais(d) { porTempo(d.k, Math.round((passoAberto(d.k).seg || 0) / 60) + 1); refoco(d, 'mais'); },
  fiz(d) { const r = E.hist.find((x) => x.id === vista.id); L.usarSempre(passoAberto(d.k), L.tiposDe(hab(r.rid), E.hist)); pintar(); $(`#t${d.k}`)?.focus(); },
  'usar-medido'(d) { const p = passoAberto(d.k); p.seg = p.medido; delete p.medido; delete p.aprox; pintar(); $(`#t${d.k}`).focus(); },
  'usar-sempre'(d) { const r = E.hist.find((x) => x.id === vista.id); L.usarSempre(passoAberto(d.k), L.tiposDe(hab(r.rid), E.hist.filter((x) => x !== r))); pintar(); $(`#t${d.k}`).focus(); },
  apagar() {
    const r = E.hist.find((x) => x.id === vista.id), i = E.hist.indexOf(r); sel = r.rid; E.hist.splice(i, 1); vista = { t: 'detalhe' }; pintar(true);
    avisar('Registro apagado.'); const b = document.createElement('button'); b.textContent = 'Desfazer'; b.onclick = () => { E.hist.splice(i, 0, r); pintar(); avisar('Registro de volta.'); };
    requestAnimationFrame(() => requestAnimationFrame(() => $('#aviso').append(b)));
  },
  'ja-fiz'(d) { jaFiz(hab(d.id)); },
  fechar() { janela.close(); },
  novo() { abrirForm(); }, editar(d) { if (E.sessao?.rid === d.id) return avisar('Termine a rotina antes de editar.'); abrirForm(hab(d.id)); },
  'mais-op'() { form.mais = !form.mais; pintarForm(); $('.abre').focus(); },
  dia(d) { const k = +d.k; form.dias = form.dias.includes(k) ? form.dias.filter((x) => x !== k) : [...form.dias, k].sort(); pintarForm(); $(`[data-a=dia][data-k="${k}"]`).focus(); },
  add() { addPassos(); },
  tirar(d) { form.passos.splice(+d.k, 1); pintarForm(); ($(`#pn${Math.min(+d.k, form.passos.length - 1)}`) || $('#f-passo')).focus(); }
};
function refoco(d, a) { pintar(); const b = $(`[data-a=${a}][data-k="${d.k}"]`); (b.disabled ? $(`#t${d.k}`) : b).focus(); }

document.addEventListener('click', (e) => {
  if (e.target === janela) return janela.close();
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  A[b.dataset.a]?.(b.dataset); salvar();
});
document.addEventListener('input', (e) => {
  const d = e.target.dataset, v = e.target.value;
  if (d.m === 'nome') { form.nome = v; if (v.trim()) $('#e-nome').textContent = ''; }
  if (d.m === 'p-nome') form.passos[d.k].nome = v;
  if (d.m === 'p-min') { const n = parseInt(v, 10); form.passos[d.k].previsto = n > 0 ? Math.min(n, 720) : null; }
  if (d.m === 'ate') form.ate = v;
  if (e.target.id === 'jf-min') $('[name=q][value=min]').checked = true;
});
document.addEventListener('change', (e) => {
  const d = e.target.dataset, on = e.target.checked;
  if (d.m === 'p-op') form.passos[d.k].opcional = on;
  if (d.m === 'rotina' || d.m === 'cron') { form[d.m] = on; pintarForm(); $(`[data-m=${d.m}]`).focus(); if (d.m === 'rotina' && on) { $('.corpo', janela).scrollTop = 0; $('#f-passo').focus(); } }
  if (d.m === 'acesa') acender(on);
  if (d.m === 'tempo') { const n = parseInt(e.target.value, 10); if (n > 0) porTempo(d.k, n); setTimeout(() => { const at = document.activeElement?.id; pintar(); if (at) document.getElementById(at)?.focus(); salvar(); }, 0); }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.f === 'habito') return salvarForm();
  const h = hab(e.target.dataset.id), q = new FormData(e.target).get('q'), n = parseInt($('#jf-min')?.value, 10);
  if (q === 'min' && !(n > 0 && n <= 720)) { $('#jf-erro').textContent = 'Escreva os minutos, de 1 a 720.'; return $('#jf-min').focus(); }
  const r = L.jaFiz(h, E.hist, agora(), novoId(), q === 'min' ? n * 60 : null, curta[h.id]); r.cron = h.cron;
  E.hist.push(r); salvar(); janela.close(); pintar(); avisar(`${h.nome} feita hoje.`);
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'f-passo' && e.key === 'Enter') { e.preventDefault(); if (e.target.value.trim()) addPassos(); }
  const g = e.target.dataset?.pega;
  if (g != null && ['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); const p = +g + (e.key === 'ArrowUp' ? -1 : 1); if (mover(+g, p)) { pintarForm(); $(`#pg${p}`).focus(); } }
});

/* Arrastar passos: o item segue o dedo e a lista abre espaço. */
let arr = null;
janela.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('[data-pega]'); if (!g) return;
  e.preventDefault(); g.setPointerCapture(e.pointerId);
  const li = g.closest('li'), lis = [...li.parentNode.children], r = li.getBoundingClientRect();
  arr = { li, lis, de: +g.dataset.pega, para: +g.dataset.pega, y: e.clientY, alt: r.height, meios: lis.map((x) => { const q = x.getBoundingClientRect(); return q.top + q.height / 2; }), rol: $('.corpo', janela).scrollTop };
  li.classList.add('indo');
});
janela.addEventListener('pointermove', (e) => {
  if (!arr) return;
  const c = $('.corpo', janela), q = c.getBoundingClientRect();
  if (e.clientY > q.bottom - 40) c.scrollTop += 8; if (e.clientY < q.top + 40) c.scrollTop -= 8;
  const dy = e.clientY - arr.y + c.scrollTop - arr.rol, meio = arr.meios[arr.de] + dy;
  arr.li.style.transform = `translateY(${dy}px)`;
  arr.para = arr.meios.filter((m, k) => k !== arr.de && m < meio).length;
  arr.lis.forEach((x, k) => { if (k !== arr.de) x.style.transform = k > arr.de && k <= arr.para ? `translateY(${-arr.alt}px)` : k < arr.de && k >= arr.para ? `translateY(${arr.alt}px)` : ''; });
});
const soltar = () => { if (!arr) return; const { de, para } = arr; arr = null; mover(de, para); pintarForm(); $(`#pg${para}`).focus({ preventScroll: true }); };
janela.addEventListener('pointerup', soltar); janela.addEventListener('pointercancel', soltar);

function pintar(topoDaPagina) {
  ({ lista: pintarLista, detalhe: pintarLista, fazer: pintarFazer, registro: pintarRegistro })[vista.t]();
  if (vista.t !== 'fazer') tela.insertAdjacentHTML('beforeend', '<aside class="teste"><span>Só no teste</span><button data-a="recomecar">Recomeçar do zero</button></aside>');
  if (topoDaPagina) scrollTo(0, 0);
}
document.documentElement.dataset.tema = localStorage.getItem(`${CHAVE}-tema`) || 'escuro';
pintarTopo(); pintar(); setInterval(tique, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tique(); });
