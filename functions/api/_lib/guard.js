/**
 * Camada de autorização obrigatória (JWT + Anti-IDOR + RBAC).
 * Extraído de functions/api/[[path]].js sem mudança de comportamento (Fase 1).
 */

import { recordAuditLogEdge } from './audit.js';
import { authenticateRequestEdge } from './auth.js';
import { jsonResponse } from './http.js';

// Conta desativada perde o acesso na hora, e não só quando o token de 1 hora vence. A resposta do banco
// vale 30 segundos na memória para não somar uma consulta a cada pedido.
const STATUS_TTL_MS = 30 * 1000;
const accountStatus = new WeakMap();

/** Chamado quando o admin muda a situação de uma conta, para valer já no próximo pedido. */
export function forgetAccountStatus(db, userId) {
  accountStatus.get(db)?.delete(userId);
}

/** Guarda a situação de uma conta que alguma rota já leu do banco. */
export function rememberAccountStatus(db, userId, off) {
  let byUser = accountStatus.get(db);
  if (!byUser) accountStatus.set(db, (byUser = new Map()));
  if (byUser.size > 2000) byUser.clear();
  byUser.set(userId, { off, until: Date.now() + STATUS_TTL_MS });
}

export const deactivatedResponse = (ctx) =>
  jsonResponse({ error: 'Sessão encerrada. Esta conta está desativada.' }, 401, ctx.correlationId, ctx.request);

async function isDeactivated({ storage, pathname, method }, userId) {
  if (storage.mode !== 'd1') return storage.store.users.get(userId)?.is_active === 0;
  const known = accountStatus.get(storage.db)?.get(userId);
  if (known && known.until > Date.now()) return known.off;
  // A abertura do app já lê a linha da conta e confere ali mesmo, sem uma ida a mais ao banco.
  if (method === 'GET' && pathname === `/api/user/${userId}/data`) return false;
  try {
    const row = await storage.db.prepare('SELECT is_active FROM users WHERE id = ?').bind(userId).first();
    const off = row?.is_active === 0;
    rememberAccountStatus(storage.db, userId, off);
    return off;
  } catch (_e) {
    return false; // Falha do banco aqui não derruba quem está ativo; a própria rota responde pelo erro.
  }
}

/**
 * Devolve uma Response de erro (401/403) se a requisição não for autorizada, ou null.
 * Também devolve as claims do JWT em ctx.authClaims para as rotas seguintes.
 */
export async function authorizeRequest(ctx) {
  const { request, env, correlationId, clientIp, userAgent, pathname, storage } = ctx;

  const authClaims = await authenticateRequestEdge(request, env);
  ctx.authClaims = authClaims;

  // 401 faz o app tentar renovar a sessão; a renovação também recusa e a pessoa volta ao login.
  if (authClaims && (await isDeactivated(ctx, authClaims.sub))) {
    return deactivatedResponse(ctx);
  }

  // Proteção de qualquer rota `/api/user/:id/*` ou `/api/analytics/:id` (Anti-IDOR)
  const protectedUserRouteMatch =
    pathname.match(/^\/api\/user\/([^/]+)(?:\/.*)?$/) ||
    pathname.match(/^\/api\/analytics\/([^/]+)$/);

  if (protectedUserRouteMatch) {
    const targetUserId = protectedUserRouteMatch[1];

    // JWT assinado é obrigatório. O cabeçalho X-Ethos-User-Id NÃO autoriza nada:
    // qualquer cliente pode enviá-lo com o id de outra pessoa.
    if (!authClaims) {
      return jsonResponse(
        { error: 'Não autorizado: Token JWT ausente, inválido ou expirado.' },
        401,
        correlationId,
        request
      );
    }
    // Ninguém lê ou altera dados de outra conta por estas rotas, nem o admin (decisão de 14/11/2026).
    // O admin administra contas por /api/admin/*; atendimento que precise ver dados usa o acesso
    // consentido e temporário liberado pelo próprio cliente (/api/support-access).
    if (authClaims && authClaims.sub !== targetUserId) {
      await recordAuditLogEdge(storage, {
        eventType: 'IDOR_ATTEMPT_BLOCKED',
        userId: authClaims.sub,
        ipAddress: clientIp,
        userAgent,
        metadata: { attemptedTargetUserId: targetUserId, path: pathname },
        correlationId
      });
      return jsonResponse(
        { error: 'Acesso negado (Anti-IDOR): você só tem permissão para acessar seus próprios dados.' },
        403,
        correlationId,
        request
      );
    }
  }

  // Proteção de qualquer rota `/api/admin/*` ou `/api/system/reset` (RBAC Admin)
  if (pathname.startsWith('/api/admin') || pathname === '/api/system/reset') {
    if (!authClaims) {
      return jsonResponse(
        { error: 'Não autorizado: Token JWT de Administrador obrigatório.' },
        401,
        correlationId,
        request
      );
    }
    if (authClaims.role !== 'admin') {
      await recordAuditLogEdge(storage, {
        eventType: 'ADMIN_ACCESS_DENIED',
        userId: authClaims.sub,
        ipAddress: clientIp,
        userAgent,
        metadata: { path: pathname },
        correlationId
      });
      return jsonResponse(
        { error: 'Acesso proibido: privilégios de Administrador necessários.' },
        403,
        correlationId,
        request
      );
    }
  }

  return null;
}

