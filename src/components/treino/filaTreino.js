/**
 * Treino que não perde série: cada ação vale primeiro neste aparelho e depois vai para o servidor.
 *
 * - Guarda o estado final de cada série (feita com valores, ou desfeita), não a lista de cliques. Reenviar não duplica.
 * - Uma fila por conta, no localStorage. Trocar de conta interrompe o envio e nunca mistura filas.
 * - Falha de rede, 401, 429 e 5xx tentam de novo; outros 4xx param e mostram o motivo, sem apagar nada.
 * - Se o servidor já tem outra sessão aberta, a fila para e a pessoa escolhe. Séries nunca vão para o id errado.
 */
import { newSessionId, treinoApi } from './treinoApi';

const CHAVE = 'ethos_treino_fila_';
const vazio = () => ({ atual: null, fechadas: [], descartes: [] });
const chaveSerie = (s) => JSON.stringify([s.exerciseKey, Number(s.setNo)]);
const dorme = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const passageiro = (e) => !e?.status || e.status === 401 || e.status === 408 || e.status === 429 || e.status >= 500;

let conta = null; // sem conta, vale só na memória
let geracao = 0; // muda ao trocar de conta: respostas antigas são ignoradas
let mudancas = 0; // muda a cada ação local: uma leitura do servidor mais velha que ela não vale
let dados = vazio();
let gravou = true;
let falhou = false;
let aviso = null; // { n, texto }
let enviados = 0; // sessões encerradas que chegaram ao servidor: a tela relê o histórico
let rodando = null;
let deNovo = false;
let relogio = null;
let espera = 5000;
const ouvintes = new Set();

const tempoDe = (e, agora = Date.now()) => (e.s.pausedAt || e.fim ? e.rel.ms : e.rel.ms + Math.max(0, agora - e.rel.at));
const vista = (e) => ({ ...e.s, sets: [...(e.s.sets || [])], elapsedMs: tempoDe(e) });
const temSujo = (e) => Boolean(e && (!e.criada || Object.keys(e.sujas).length || e.pausaSuja || e.fim));
const haPendencia = () => Boolean(dados.descartes.length || dados.fechadas.length || temSujo(dados.atual));

const tirar = () => {
  const parado = [dados.atual, ...dados.fechadas].find((e) => e?.erro);
  return {
    atual: dados.atual ? vista(dados.atual) : null,
    conflito: dados.atual?.conflito || null,
    fechadas: dados.fechadas.map(vista),
    pendente: haPendencia(),
    // "guardado" só depois de uma tentativa que falhou: no uso normal o envio é rápido e não merece aviso
    guardado: falhou && haPendencia(),
    gravou,
    erro: parado?.erro || '',
    aviso,
    enviados
  };
};
let foto = tirar();
const emite = () => { foto = tirar(); ouvintes.forEach((f) => f()); };
export const assinar = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const situacao = () => foto;
export const marca = () => mudancas;

function grava() {
  if (!conta) return;
  try {
    if (!dados.atual && !haPendencia()) localStorage.removeItem(CHAVE + conta);
    else localStorage.setItem(CHAVE + conta, JSON.stringify(dados));
    gravou = true;
  } catch {
    gravou = false; // sem espaço ou navegação privada: vale só enquanto a página estiver aberta
  }
}
function le() {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE + conta));
    if (d && Array.isArray(d.fechadas) && Array.isArray(d.descartes)) return { atual: d.atual || null, fechadas: d.fechadas, descartes: d.descartes };
  } catch { /* guardado ilegível: começa vazio */ }
  return vazio();
}
const mudou = () => { mudancas += 1; grava(); emite(); };
const avisar = (texto) => { aviso = { n: (aviso?.n || 0) + 1, texto }; };

const adota = (s, criada = true) => ({
  s: { ...s, sets: s.sets || [] }, rel: { ms: Number(s.elapsedMs) || 0, at: Date.now() }, criada, sujas: {}, pausaSuja: false, fim: null, erro: '', conflito: null
});

/** Junta o que veio do servidor com o que ainda não foi enviado daqui. */
function mescla(e, s) {
  if (!s || s.id !== e.s.id) return;
  const mantidas = e.s.sets.filter((x) => e.sujas[chaveSerie(x)]);
  e.s = { ...e.s, ...s, sets: [...(s.sets || []).filter((x) => !e.sujas[chaveSerie(x)]), ...mantidas], ...(e.pausaSuja || e.fim ? { pausedAt: e.s.pausedAt } : {}), ...(e.fim ? { status: e.s.status, endedAt: e.s.endedAt } : {}) };
  if (!e.pausaSuja && !e.fim) e.rel = { ms: Number(s.elapsedMs) || 0, at: Date.now() };
}

function agenda() {
  clearTimeout(relogio);
  if (!haPendencia()) return;
  relogio = setTimeout(() => { enviar(); }, espera);
  espera = Math.min(espera * 2, 60000);
}

const TROCOU = new Error('conta trocada');

async function passo() {
  const g = geracao;
  const quem = conta;
  const pede = async (fn) => {
    if (g !== geracao) throw TROCOU;
    try {
      const r = await fn(quem);
      if (g !== geracao) throw TROCOU;
      return r;
    } catch (e) {
      throw g !== geracao ? TROCOU : e;
    }
  };

  const mandaSujas = async (e) => {
    let ultima = null;
    for (;;) {
      const k = Object.keys(e.sujas)[0];
      if (!k) break;
      const [exerciseKey, setNo] = JSON.parse(k);
      const versao = e.sujas[k];
      const x = e.s.sets.find((y) => chaveSerie(y) === k);
      ultima = await pede((c) => (x ? treinoApi.serie(e.s.id, { ...x, conta: c || undefined }) : treinoApi.desfazer(e.s.id, { exerciseKey, setNo, em: new Date().toISOString(), conta: c || undefined })));
      if (e.sujas[k] === versao) delete e.sujas[k];
      grava();
    }
    return ultima;
  };

  while (dados.descartes.length) {
    const id = dados.descartes[0];
    try {
      await pede((c) => treinoApi.descartar(id, { conta: c }));
    } catch (e) {
      if (e === TROCOU || (e.status !== 404 && e.status !== 409)) throw e; // 404: já não existe; 409: já encerrada
    }
    dados.descartes = dados.descartes.filter((x) => x !== id);
    grava();
  }

  for (const e of [...dados.fechadas]) {
    if (e.erro) continue;
    try {
      if (e.criada) {
        await mandaSujas(e);
        await pede((c) => treinoApi.finalizar(e.s.id, { ...e.fim, conta: c || undefined }));
      } else {
        await pede((c) => treinoApi.completa({ id: e.s.id, name: e.s.name, workoutRef: e.s.workoutRef, assignmentId: e.s.assignmentId, content: e.s.content, startedAt: e.s.startedAt, sets: e.s.sets, ...e.fim, conta: c || undefined }));
      }
      dados.fechadas = dados.fechadas.filter((x) => x.s.id !== e.s.id);
      enviados += 1;
      grava();
    } catch (err) {
      if (err === TROCOU || passageiro(err)) throw err;
      e.erro = err.message;
      grava();
    }
  }

  const e = dados.atual;
  if (!e || e.erro || e.conflito || !temSujo(e)) return;
  try {
    let r = null;
    if (!e.criada) {
      r = await pede((c) => treinoApi.iniciar({ id: e.s.id, name: e.s.name, workoutRef: e.s.workoutRef, assignmentId: e.s.assignmentId, content: e.s.content, startedAt: e.s.startedAt, conta: c || undefined }));
      if (dados.atual !== e) { deNovo = true; return; } // encerrada ou descartada enquanto o pedido estava no ar
      if (r?.session && r.session.id !== e.s.id) {
        e.conflito = r.session;
        grava();
        return;
      }
      e.criada = true;
      for (const x of e.s.sets) e.sujas[chaveSerie(x)] = e.sujas[chaveSerie(x)] || 1;
      if (e.s.pausedAt || e.s.pausouAlguma) e.pausaSuja = true;
      grava();
    }
    r = (await mandaSujas(e)) || r;
    if (e.pausaSuja && dados.atual === e) {
      const em = e.s.pausedAt;
      e.pausaSuja = false;
      try {
        r = await pede((c) => treinoApi.pausa(e.s.id, Boolean(em), { em: em || new Date().toISOString(), elapsedMs: tempoDe(e), conta: c || undefined }));
      } catch (err) {
        e.pausaSuja = true;
        throw err;
      }
    }
    if (dados.atual !== e || Object.keys(e.sujas).length || e.pausaSuja) { deNovo = true; return; }
    if (r?.session?.status && r.session.status !== 'em_andamento') {
      dados.atual = null;
      enviados += 1;
      avisar('Este treino já tinha sido encerrado em outro aparelho. As séries daqui foram guardadas nele.');
    } else mescla(e, r?.session);
    grava();
  } catch (err) {
    if (err === TROCOU || passageiro(err)) throw err;
    e.erro = err.status === 404 ? 'Este treino foi reiniciado em outro aparelho.' : err.message;
    grava();
  }
}

/** Manda o que falta. Uma chamada por vez; nunca lança erro. */
export function enviar() {
  if (rodando) { deNovo = true; return rodando; }
  if (!haPendencia()) return Promise.resolve();
  clearTimeout(relogio);
  const g = geracao;
  rodando = (async () => {
    try {
      do { deNovo = false; await passo(); } while (deNovo && haPendencia());
      if (g === geracao) { falhou = false; espera = 5000; }
    } catch (e) {
      if (e !== TROCOU && g === geracao) { falhou = true; agenda(); }
    } finally {
      rodando = null;
      emite();
      if (g !== geracao) enviar();
    }
  })();
  return rodando;
}

/** Espera o envio um pouco, só para o toque duplo não virar duas séries. A tela não depende dele. */
async function comEnvio(ms = 800) {
  await Promise.race([enviar(), dorme(ms)]);
  if (foto.pendente) await dorme(350);
}

/** Liga a fila à conta que entrou. Sem conta, para tudo. */
export function usarConta(id) {
  const nova = id || null;
  if (nova === conta) {
    // Dados do navegador limpos com tudo já enviado: o servidor diz se há treino aberto
    if (conta && gravou && dados.atual && !haPendencia() && !le().atual) { dados = vazio(); mudancas += 1; emite(); }
    return;
  }
  if (conta) {
    clearTimeout(relogio);
    if (!haPendencia()) { try { localStorage.removeItem(CHAVE + conta); } catch { /* nada a limpar */ } }
  }
  geracao += 1; mudancas += 1;
  conta = nova; falhou = false; gravou = true; aviso = null; espera = 5000;
  dados = conta ? le() : vazio();
  for (const e of [dados.atual, ...dados.fechadas]) if (e) e.erro = '';
  emite();
  enviar();
}

if (typeof window !== 'undefined') {
  const acorda = () => { espera = 5000; enviar(); };
  window.addEventListener('online', acorda);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') acorda(); });
  // Outra aba do mesmo navegador mudou a fila: segue o que ela gravou
  window.addEventListener('storage', (ev) => {
    if (!conta || ev.key !== CHAVE + conta) return;
    dados = le(); mudancas += 1; emite();
  });
}

function daqui(session) {
  if (dados.atual?.s.id === session?.id) return dados.atual;
  dados.atual = adota(session);
  return dados.atual;
}
function recusa(texto) { const e = new Error(texto); e.local = true; throw e; }
const dentro = (v, max) => v === null || v === undefined || (Number.isFinite(v) && v >= 0 && v <= max);
export const planejadas = (content) => (Array.isArray(content?.exercises) ? content.exercises : []).reduce((a, e) => a + Math.max(0, Math.min(30, Number(e?.sets) || 0)), 0);

export async function iniciar({ name, workoutRef = null, assignmentId = null, content }) {
  if (dados.atual) return { session: vista(dados.atual), resumed: true, message: 'Você já tem um treino em andamento.' };
  if (haPendencia()) await Promise.race([enviar(), dorme(4000)]);
  const s = { id: newSessionId(), name, workoutRef, assignmentId, content, plannedSets: planejadas(content), status: 'em_andamento', startedAt: new Date().toISOString(), endedAt: null, pausedAt: null, pausedMs: 0, elapsedMs: 0, sets: [] };
  // O que ainda não subiu vem antes: sem isso o servidor devolveria a sessão antiga
  const semRede = haPendencia() || (typeof navigator !== 'undefined' && navigator.onLine === false);
  const g = geracao;
  if (!semRede) {
    try {
      const r = await treinoApi.iniciar({ id: s.id, name, workoutRef, assignmentId, content: assignmentId ? undefined : content, startedAt: s.startedAt, conta: conta || undefined }, 8000);
      if (g !== geracao) recusa('A conta mudou. Comece o treino de novo.');
      if (dados.atual) return { session: vista(dados.atual), resumed: true };
      dados.atual = adota(r.session);
      mudou();
      return { ...r, session: vista(dados.atual) };
    } catch (e) {
      if (e.local || e.code === 'treino_indisponivel' || !passageiro(e) || g !== geracao) throw e;
    }
  }
  if (!Array.isArray(content?.exercises) || !content.exercises.length) recusa('Sem conexão. Abra esta ficha uma vez com internet para poder começar.');
  dados.atual = adota(s, false);
  falhou = true;
  mudou();
  agenda();
  return { session: vista(dados.atual) };
}

export async function serie(session, body) {
  if (!body.exerciseKey || !(body.setNo >= 1 && body.setNo <= 30)) recusa('Cada exercício aceita até 30 séries.');
  if (!dentro(body.weightKg, 1000) || !dentro(body.reps, 1000) || !dentro(body.seconds, 36000)) recusa('Confira os valores: até 1.000 kg, 1.000 repetições e 10 horas.');
  const e = daqui(session);
  const x = { ...body, doneAt: new Date().toISOString() };
  const k = chaveSerie(x);
  e.s.sets = [...e.s.sets.filter((y) => chaveSerie(y) !== k), x];
  e.sujas[k] = x.doneAt + Math.random();
  mudou();
  const saida = { session: vista(e) };
  await comEnvio();
  return saida;
}

export async function desfazer(session, { exerciseKey, setNo }) {
  const e = daqui(session);
  const k = chaveSerie({ exerciseKey, setNo });
  e.s.sets = e.s.sets.filter((y) => chaveSerie(y) !== k);
  if (e.criada || rodando) e.sujas[k] = `x${Math.random()}`;
  else delete e.sujas[k];
  mudou();
  await comEnvio();
  return { session: vista(e) };
}

export async function pausa(session, pausado) {
  const e = daqui(session);
  e.rel = { ms: tempoDe(e), at: Date.now() };
  e.s = { ...e.s, pausedAt: pausado ? new Date().toISOString() : null, pausouAlguma: true };
  e.pausaSuja = true;
  mudou();
  await comEnvio();
  return { session: vista(e) };
}

/** `extra`: tempos de cada série, como foi, aquecimento e final (tela nova). Vai junto com o fim do treino. */
function encerra(e, endedAt = new Date().toISOString(), elapsedMs = null, extra = null) {
  const ms = Math.max(0, elapsedMs ?? tempoDe(e, Date.parse(endedAt)));
  const n = e.s.sets.length;
  e.fim = { endedAt, elapsedMs: ms, ...(extra ? { extra } : {}) };
  e.rel = { ms, at: Date.now() };
  e.s = { ...e.s, endedAt, pausedAt: null, status: e.s.plannedSets > 0 && n >= e.s.plannedSets ? 'concluida' : 'incompleta', doneSets: n, ...(extra ? { extra } : {}) };
  e.conflito = null; e.erro = '';
  if (dados.atual === e) dados.atual = null;
  dados.fechadas = [...dados.fechadas, e];
  return vista(e);
}

export async function finalizar(session, { endedAt, elapsedMs, extra } = {}) {
  const s = encerra(daqui(session), endedAt, elapsedMs, extra);
  mudou();
  await comEnvio(1500);
  return { session: s };
}

export async function descartar(session) {
  dados.descartes = [...new Set([...dados.descartes, session.id])];
  if (dados.atual?.s.id === session.id) dados.atual = null;
  mudou();
  await comEnvio(1500);
}

/** Sessão aberta segundo o servidor. Só vale se nada mudou aqui desde o pedido (`desde` = marca()). */
export function conferir(ses, desde) {
  if (desde !== mudancas) return;
  const a = dados.atual;
  if (!a) {
    if (!ses || dados.descartes.includes(ses.id) || dados.fechadas.some((e) => e.s.id === ses.id)) return;
    dados.atual = adota(ses);
  } else if (temSujo(a) || rodando) return;
  else if (ses?.id === a.s.id) mescla(a, ses);
  else dados.atual = ses ? adota(ses) : null;
  grava();
  emite();
}

/** Dois treinos abertos: 'este' encerra o do servidor com o que tem; 'outro' encerra o daqui e segue no do servidor. */
export async function escolher(qual) {
  const e = dados.atual;
  const outro = e?.conflito;
  if (!outro) return null;
  if (qual === 'este') {
    const n = outro.sets?.length || 0;
    if (n) await treinoApi.finalizar(outro.id, { conta: conta || undefined });
    else await treinoApi.descartar(outro.id, { conta: conta || undefined });
    e.conflito = null;
    if (n) enviados += 1;
    mudou();
    await comEnvio(1500);
    return n ? outro : null;
  }
  let fechada = null;
  if (e.s.sets.length) fechada = encerra(e, e.s.sets.map((x) => x.doneAt).sort().at(-1));
  dados.atual = adota(outro);
  mudou();
  await comEnvio(1500);
  return fechada;
}

export function tentarDeNovo() {
  for (const e of [dados.atual, ...dados.fechadas]) if (e) e.erro = '';
  mudou();
  return enviar();
}
