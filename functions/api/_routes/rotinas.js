/**
 * Registros das rotinas (função especial dos hábitos, 28/12/2026): um por hábito e por dia.
 * Tudo usa só a identidade do token. A tabela vem da migração 0020; sem ela, as rotas respondem 503
 * e o aparelho guarda os registros até ela existir.
 *
 *   GET    /api/rotinas                    registros dos últimos 180 dias
 *   PUT    /api/rotinas/:habito/:data      grava ou regrava o registro do dia (enviar de novo não duplica)
 *   DELETE /api/rotinas/:habito/:data      apaga o registro do dia
 */
import { jsonResponse } from '../_lib/http.js';

const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DIA = 86400000;
const isMissingTable = (e) => /no such table/i.test(String(e?.message || e));
const diaMs = (d) => (DATE_RE.test(d) ? Date.parse(`${d}T00:00:00Z`) : NaN);
const seg = (v, max) => { const n = Number(v); return v !== null && v !== undefined && Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n)) : null; };

/** Registro limpo, ou null se não presta. */
export function registroDe(b) {
  const passos = (Array.isArray(b?.passos) ? b.passos : []).slice(0, 30).filter((p) => p?.id && p.nome).map((p) => ({
    id: String(p.id).slice(0, 40),
    nome: String(p.nome).trim().slice(0, 60),
    estado: p.estado === 'pulado' ? 'pulado' : 'feito',
    seg: seg(p.seg, 86400),
    ...(p.aprox ? { aprox: true } : {}),
    ...(p.junto ? { junto: true } : {}),
    ...(seg(p.medido, 86400) ? { medido: seg(p.medido, 86400) } : {})
  }));
  if (!passos.length) return null;
  return { inicio: seg(b.inicio, 8.64e15), fim: seg(b.fim, 8.64e15), curta: Boolean(b.curta), cron: b.cron !== false, depois: Boolean(b.depois), pausa: seg(b.pausa, 86400) || 0, passos };
}

export async function handleRotinasRoutes(ctx) {
  const { request, correlationId, pathname, method, storage, authClaims, rawBody } = ctx;
  if (pathname !== '/api/rotinas' && !pathname.startsWith('/api/rotinas/')) return null;
  const reply = (data, status = 200) => jsonResponse(data, status, correlationId, request);
  if (!authClaims) return reply({ error: 'Entre na sua conta.' }, 401);
  if (storage.mode !== 'd1') return reply({ error: 'Indisponível no momento.' }, 503);
  const db = storage.db;
  const userId = authClaims.sub;
  const hoje = Date.parse(new Date().toISOString().slice(0, 10));

  try {
    if (pathname === '/api/rotinas') {
      if (method !== 'GET') return reply({ error: 'Método não permitido.' }, 405);
      const de = new Date(hoje - 180 * DIA).toISOString().slice(0, 10);
      const rows = (await db.prepare('SELECT habit_id, date, detail_json FROM habit_routine_log WHERE user_id = ? AND date >= ? ORDER BY date DESC LIMIT 2000').bind(userId, de).all()).results || [];
      return reply({ registros: rows.reverse().map((r) => { let d = {}; try { d = JSON.parse(r.detail_json); } catch { /* ilegível: vai sem passos */ } return { ...d, passos: d.passos || [], rid: r.habit_id, dia: r.date }; }) });
    }

    const [, , , habito, data, sobra] = pathname.split('/');
    if (sobra !== undefined || !ID_RE.test(habito || '') || Number.isNaN(diaMs(data || ''))) return reply({ error: 'Registro inválido.' }, 400);
    // A fila do aparelho diz de quem é o registro: trocar de conta no meio do envio não grava na conta errada
    const conta = request.headers.get('X-Ethos-Conta');
    if (conta && conta !== userId) return reply({ error: 'Este registro é de outra conta.' }, 401);

    if (method === 'DELETE') {
      await db.prepare('DELETE FROM habit_routine_log WHERE user_id = ? AND habit_id = ? AND date = ?').bind(userId, habito, data).run();
      return reply({ ok: true });
    }
    if (method === 'PUT') {
      if (diaMs(data) > hoje + DIA || diaMs(data) < hoje - 180 * DIA) return reply({ error: 'Data fora do período aceito.' }, 400);
      const r = registroDe(rawBody);
      if (!r) return reply({ error: 'O registro precisa ter passos.' }, 400);
      await db.prepare(
        `INSERT INTO habit_routine_log (user_id, habit_id, date, detail_json, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, habit_id, date) DO UPDATE SET detail_json = excluded.detail_json, updated_at = excluded.updated_at`
      ).bind(userId, habito, data, JSON.stringify(r), new Date().toISOString()).run();
      return reply({ ok: true });
    }
    return reply({ error: 'Método não permitido.' }, 405);
  } catch (e) {
    if (isMissingTable(e)) return reply({ error: 'Os registros de rotina ainda não estão disponíveis.' }, 503);
    throw e;
  }
}
