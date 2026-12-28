/**
 * Rotinas deste aparelho: a que está em andamento, os registros de cada dia e o que falta enviar.
 * Vale primeiro aqui e depois vai para o servidor, então funciona sem internet e continua depois de fechar o app.
 * Uma caixa por conta. Registro é um por hábito e por dia: reenviar substitui, nunca duplica.
 */
import { useSyncExternalStore } from 'react';
import { dia } from '../../../domain/rotina';
import { apiFetch } from '../../../utils/api';

const CHAVE = 'ethos_rotinas_';
const vazio = () => ({ sessao: null, registros: {}, sujos: {}, dias: {}, marcas: {}, fechada: null });
const chaveDe = (r) => `${r.rid}|${r.dia}`;
const ouvintes = new Set();
let conta = null;
let geracao = 0;
let dados = vazio();
let enviando = null;
let foto;

const tirar = () => ({ sessao: dados.sessao, registros: Object.values(dados.registros).sort((a, b) => (a.dia < b.dia ? -1 : 1)), fechada: dados.registros[dados.fechada] || null, pendente: Object.keys(dados.sujos).length + Object.keys(dados.dias).length + Object.keys(dados.marcas).length > 0, marcas: dados.marcas });
foto = tirar();
const emite = () => { foto = tirar(); ouvintes.forEach((f) => f()); };
const assinar = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const useRotinas = () => useSyncExternalStore(assinar, () => foto, () => foto);
export const rotinasAgora = () => foto;

function grava() {
  if (!conta) return;
  try { localStorage.setItem(CHAVE + conta, JSON.stringify(dados)); } catch { /* sem espaço: vale enquanto a página estiver aberta */ }
}
function le() {
  try { const d = JSON.parse(localStorage.getItem(CHAVE + conta)); if (d?.registros) return { ...vazio(), ...d }; } catch { /* ilegível: começa vazio */ }
  return vazio();
}
const mudou = () => { grava(); emite(); };

/** A sessão é trocada por uma cópia: quem mexe nela recebe um rascunho próprio. */
export function mexer(fn) {
  const s = structuredClone(dados.sessao);
  fn(s);
  dados = { ...dados, sessao: s };
  mudou();
  return s;
}
export function definirSessao(s) { dados = { ...dados, sessao: s }; mudou(); }
export function definirFechada(r) { dados = { ...dados, fechada: r ? chaveDe(r) : null }; mudou(); }
export function guardar(r) {
  const k = chaveDe(r);
  dados = { ...dados, registros: { ...dados.registros, [k]: r }, sujos: { ...dados.sujos, [k]: Math.random() } };
  mudou();
  enviar();
}
export function apagar(r) {
  const k = chaveDe(r);
  const registros = { ...dados.registros };
  delete registros[k];
  dados = { ...dados, registros, sujos: { ...dados.sujos, [k]: Math.random() }, fechada: dados.fechada === k ? null : dados.fechada };
  mudou();
  enviar();
}
/** Rotina que começou ontem e terminou hoje: o registro do dia dela (Progresso e sequência) também muda. */
export function marcarDia(h, data, feito) {
  dados = { ...dados, dias: { ...dados.dias, [`${h.id}|${data}`]: { id: h.id, t: h.title, c: h.category || '', f: feito, v: Math.random() } } };
  mudou();
  enviar();
}
/** O "feito" de hoje na lista de hábitos também espera a internet voltar. */
export function marcarHoje(id, patch) {
  dados = { ...dados, marcas: { ...dados.marcas, [id]: { ...patch, dia: dia(Date.now()), v: Math.random() } } };
  mudou();
  enviar();
}

async function pedir(quem, url, opcoes = {}) {
  const r = await apiFetch(url, { ...opcoes, headers: { 'X-Ethos-Conta': quem } });
  if (!r?.ok) throw Object.assign(new Error('falhou'), { status: r?.status });
  return r.json();
}
/** Pedido que o servidor recusou de vez não volta para a fila; rede, login vencido e servidor fora do ar, sim. */
const passageiro = (e) => !e?.status || e.status === 401 || e.status === 408 || e.status === 429 || e.status >= 500;

async function passo(quem, g) {
  const tirarDe = (campo, k, versao) => {
    if (g !== geracao) return;
    const atual = dados[campo][k];
    if ((atual?.v ?? atual) !== versao) return; // mudou de novo durante o envio
    const resto = { ...dados[campo] };
    delete resto[k];
    dados = { ...dados, [campo]: resto };
    mudou();
  };
  for (const [k, versao] of Object.entries(dados.sujos)) {
    const [rid, data] = k.split('|');
    const r = dados.registros[k];
    try {
      await pedir(quem, `/api/rotinas/${encodeURIComponent(rid)}/${data}`, r ? { method: 'PUT', body: JSON.stringify(r) } : { method: 'DELETE' });
    } catch (e) { if (passageiro(e)) throw e; }
    if (g !== geracao) return;
    tirarDe('sujos', k, versao);
  }
  for (const [k, { v, dia: d, ...patch }] of Object.entries(dados.marcas)) {
    try {
      if (d === dia(Date.now())) await pedir(quem, `/api/user/${quem}/habit/${encodeURIComponent(k)}`, { method: 'PUT', body: JSON.stringify(patch) });
    } catch (e) { if (passageiro(e)) throw e; }
    if (g !== geracao) return;
    tirarDe('marcas', k, v);
  }
  const limite = dia(Date.now() - 2 * 864e5);
  for (const [k, m] of Object.entries(dados.dias)) {
    const data = k.split('|')[1];
    try {
      if (data >= limite) { // o servidor só aceita dias próximos
        const d = (await pedir(quem, `/api/dias?de=${data}&ate=${data}`)).days?.[0];
        if (g !== geracao) return;
        if (d) {
          const { date: _d, habitsTotal: _t, habitsDone: _f, habits, tipo, ...resto } = d;
          const tem = habits.some((x) => x.id === m.id);
          const novos = tem ? habits.map((x) => (x.id === m.id ? { ...x, f: m.f } : x)) : [...habits, { id: m.id, t: m.t, c: m.c, f: m.f }];
          await pedir(quem, `/api/dias/${data}`, { method: 'PUT', body: JSON.stringify({ ...resto, tipo, habits: novos }) });
        }
      }
    } catch (e) { if (passageiro(e)) throw e; }
    if (g !== geracao) return;
    tirarDe('dias', k, m.v);
  }
}

/** Manda o que falta, uma vez por vez; nunca lança erro. */
export function enviar() {
  if (!conta || enviando || !foto.pendente) return enviando || Promise.resolve();
  const g = geracao;
  enviando = passo(conta, g).then(() => true, () => false).then((deu) => {
    enviando = null;
    if (g !== geracao || (deu && foto.pendente)) return enviar();
    return undefined;
  });
  return enviando;
}

/** Junta o que veio do servidor; o que ainda não foi enviado daqui vale mais. */
export async function buscar() {
  if (!conta) return;
  const g = geracao;
  await enviar();
  try {
    const { registros } = await pedir(conta, '/api/rotinas');
    if (g !== geracao || !Array.isArray(registros)) return;
    const novos = {};
    for (const r of registros) if (r?.rid && r.dia && Array.isArray(r.passos)) novos[chaveDe(r)] = r;
    for (const k of Object.keys(dados.sujos)) { if (dados.registros[k]) novos[k] = dados.registros[k]; else delete novos[k]; }
    dados = { ...dados, registros: novos };
    mudou();
  } catch { /* sem conexão ou sem a tabela: fica o que está no aparelho */ }
}

/** Liga à conta que entrou. Ao sair, o que já foi enviado não fica no aparelho. */
export function usarContaNaRotina(id) {
  const nova = id || null;
  if (nova === conta) return;
  if (conta && !foto.pendente && !dados.sessao) { try { localStorage.removeItem(CHAVE + conta); } catch { /* nada a limpar */ } }
  geracao += 1;
  conta = nova;
  dados = conta ? le() : vazio();
  emite();
  buscar();
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { enviar(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') enviar(); });
  setInterval(() => { enviar(); }, 60000);
  window.addEventListener('storage', (ev) => { if (conta && ev.key === CHAVE + conta) { dados = le(); emite(); } });
}
