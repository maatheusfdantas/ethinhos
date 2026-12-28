/**
 * Portal admin (RBAC).
 * Extraído de functions/api/[[path]].js sem mudança de comportamento (Fase 1).
 */

import { generateCode6 } from '../_lib/codes.js';
import { eraseUserData } from '../_lib/erase.js';
import { recordAuditLogEdge } from '../_lib/audit.js';
import { hashPasswordEdge } from '../_lib/auth.js';
import { ALL_PERMS } from '../_lib/constants.js';
import { edgeFallbackMemory } from '../_lib/db.js';
import { formatTokenDisplayEdge, sendVerificationEmailEdge, sha256Hex } from '../_lib/email.js';
import { jsonResponse } from '../_lib/http.js';
import { passwordProblem } from '../../../src/domain/credentials.js';
import { EVENTOS_DE_SEGURANCA, normalizeTicketStatus, SUBSCRIPTION_TIERS } from '../../../src/domain/adminPortal.js';
import { forgetAccountStatus } from '../_lib/guard.js';

/** Devolve a Response da rota correspondente, ou null se nenhuma rota deste domínio casar. */
export async function handleAdminRoutes(ctx) {
  const { request, env, correlationId, clientIp, userAgent, url, pathname, method, body, storage, authClaims } = ctx;

  // --------------------------------------------------------------------------
  // PORTAL ADMIN PROTEGIDO POR RBAC (`/api/admin/*`)
  // --------------------------------------------------------------------------
  if (pathname === '/api/admin/users' && method === 'GET') {
    if (storage.mode === 'd1') {
      const [res, logins] = await Promise.all([
        storage.db.prepare(`SELECT id, username, email, name, avatar, role, is_active, subscription_tier, is_public, permissions, streak_days, points, email_verified, validation_token_preview, validation_token_expires_at, created_at FROM users ORDER BY created_at DESC`).all(),
        storage.db.prepare(`SELECT user_id, MAX(created_at) AS at FROM auth_audit_logs WHERE event_type = 'LOGIN_SUCCESS' GROUP BY user_id`).all().catch(() => null)
      ]);
      const lastLogin = new Map((logins?.results || []).map((l) => [l.user_id, l.at]));
      const users = (res.results || []).map((u) => ({
        ...u,
        last_login_at: lastLogin.get(u.id) || null,
        is_active: u.is_active === 1,
        is_public: u.is_public === 1,
        email_verified: u.email_verified === 1 || u.role === 'admin',
        permissions: JSON.parse(u.permissions || ALL_PERMS)
      }));
      return jsonResponse({ users }, 200, correlationId, request);
    }
    const users = Array.from(storage.store.users.values()).map((u) => ({
      ...u,
      is_active: u.is_active === 1,
      is_public: u.is_public === 1,
      email_verified: u.email_verified === 1 || u.role === 'admin',
      permissions: JSON.parse(u.permissions || ALL_PERMS)
    }));
    return jsonResponse({ users }, 200, correlationId, request);
  }

  // Gerar Token de Validação válido por 48h pelo Administrador + enviar por e-mail
  const adminGenToken48hMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/generate-token-48h$/);
  if (adminGenToken48hMatch && method === 'POST') {
    const targetId = adminGenToken48hMatch[1];
    let user = null;
    if (storage.mode === 'd1') {
      user = await storage.db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
    } else {
      user = storage.store.users.get(targetId);
    }

    if (!user) {
      return jsonResponse({ error: 'Usuário não encontrado.' }, 404, correlationId, request);
    }

    const rawToken = generateCode6();
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const nowIso = new Date().toISOString();

    if (storage.mode === 'd1') {
      await storage.db.prepare(
        'INSERT INTO auth_tokens (id, user_id, token_hash, type, expires_at, used, created_at) VALUES (?, ?, ?, \'email_verification\', ?, 0, ?)'
      ).bind(`tok_48h_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`, user.id, tokenHash, expiresAt, nowIso).run();

      try {
        await storage.db.prepare(
          'UPDATE users SET validation_token_preview = ?, validation_token_expires_at = ?, email_verified = 0 WHERE id = ?'
        ).bind(rawToken, expiresAt, user.id).run();
      } catch (_e) {}
    }

    const emailResult = await sendVerificationEmailEdge(env, {
      email: user.email,
      name: user.name,
      token: rawToken,
      expiresInMinutes: 2880
    });

    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_GENERATED_48H_VALIDATION_TOKEN',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId: user.id, email: user.email, expiresAt },
      correlationId
    });

    return jsonResponse({
      success: true,
      token: rawToken,
      formattedToken: formatTokenDisplayEdge(rawToken),
      expiresAt,
      expiresInHours: 48,
      emailSent: Boolean(emailResult?.success && !emailResult.simulated),
      sandboxRedirected: Boolean(emailResult?.sandboxRedirected),
      deliveredTo: emailResult?.targetEmail || user.email,
      message: `Código de 48h gerado para ${user.email}.`
    }, 200, correlationId, request);
  }

  // Validar conta manualmente pelo Administrador
  const adminVerifyAccMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/verify-account$/);
  if (adminVerifyAccMatch && method === 'POST') {
    const targetId = adminVerifyAccMatch[1];
    if (storage.mode === 'd1') {
      try {
        await storage.db.prepare('UPDATE users SET email_verified = 1, validation_token_preview = NULL, validation_token_expires_at = NULL WHERE id = ?').bind(targetId).run();
      } catch (_e) {
        await storage.db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(targetId).run();
      }
      try {
        await storage.db.prepare('UPDATE auth_tokens SET used = 1 WHERE user_id = ? AND type = \'email_verification\'').bind(targetId).run();
      } catch (_e) {}
    }
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_MANUAL_ACCOUNT_VERIFIED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId },
      correlationId
    });
    return jsonResponse({ success: true, email_verified: true }, 200, correlationId, request);
  }

  const adminToggleMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/toggle-active$/);
  if (adminToggleMatch && method === 'POST') {
    const targetId = adminToggleMatch[1];
    // O estado desejado é obrigatório: sem ele, reativar uma conta gravava "desativada" e respondia sucesso.
    if (typeof body.is_active !== 'boolean') {
      return jsonResponse({ error: 'Informe se a conta deve ficar ativa ou desativada.' }, 400, correlationId, request);
    }
    if (!body.is_active && targetId === authClaims?.sub) {
      return jsonResponse({ error: 'Você não pode desativar a própria conta.' }, 400, correlationId, request);
    }
    if (storage.mode === 'd1') {
      const res = await storage.db.prepare(`UPDATE users SET is_active = ? WHERE id = ?`).bind(body.is_active ? 1 : 0, targetId).run();
      if (res?.meta?.changes === 0) {
        return jsonResponse({ error: 'Usuário não encontrado.' }, 404, correlationId, request);
      }
      forgetAccountStatus(storage.db, targetId);
    }
    await recordAuditLogEdge(storage, {
      eventType: body.is_active ? 'ADMIN_ACCOUNT_ACTIVATED' : 'ADMIN_ACCOUNT_DEACTIVATED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId },
      correlationId
    });
    return jsonResponse({ success: true, is_active: body.is_active }, 200, correlationId, request);
  }

  const adminSubMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/subscription$/);
  if (adminSubMatch && method === 'POST') {
    const targetId = adminSubMatch[1];
    if (!SUBSCRIPTION_TIERS.includes(body.subscription_tier)) {
      return jsonResponse({ error: 'Plano inválido.' }, 400, correlationId, request);
    }
    if (storage.mode === 'd1') {
      await storage.db.prepare(`UPDATE users SET subscription_tier = ? WHERE id = ?`).bind(body.subscription_tier, targetId).run();
    }
    return jsonResponse({ success: true, subscription_tier: body.subscription_tier }, 200, correlationId, request);
  }

  const adminPermMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/permissions$/);
  if (adminPermMatch && method === 'POST') {
    const targetId = adminPermMatch[1];
    if (storage.mode === 'd1') {
      await storage.db.prepare(`UPDATE users SET permissions = ? WHERE id = ?`).bind(JSON.stringify(body.permissions), targetId).run();
    }
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_PERMISSIONS_UPDATED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId },
      correlationId
    });
    return jsonResponse({ success: true, permissions: body.permissions }, 200, correlationId, request);
  }

  const adminRoleMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/role$/);
  if (adminRoleMatch && method === 'POST') {
    const targetId = adminRoleMatch[1];
    const nextRole = ['user', 'moderator', 'admin'].includes(body.role) ? body.role : 'user';
    if (nextRole !== 'admin' && targetId === authClaims?.sub) {
      return jsonResponse({ error: 'Você não pode tirar o próprio acesso de admin.' }, 400, correlationId, request);
    }
    if (storage.mode === 'd1') {
      await storage.db.prepare(`UPDATE users SET role = ? WHERE id = ?`).bind(nextRole, targetId).run();
      forgetAccountStatus(storage.db, targetId);
    }
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_ROLE_UPDATED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId, role: nextRole },
      correlationId
    });
    return jsonResponse({ success: true, role: nextRole }, 200, correlationId, request);
  }

  const adminResetPwdMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)\/reset-password$/);
  if (adminResetPwdMatch && method === 'POST') {
    const targetId = adminResetPwdMatch[1];
    const newPassword = String(body.newPassword || '');
    if (passwordProblem(newPassword)) {
      return jsonResponse({ error: passwordProblem(newPassword) }, 400, correlationId, request);
    }
    const hashed = await hashPasswordEdge(newPassword);
    if (storage.mode === 'd1') {
      await storage.db.prepare(`UPDATE users SET password = ? WHERE id = ?`).bind(hashed, targetId).run();
    }
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_MANUAL_PASSWORD_RESET',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId },
      correlationId
    });
    return jsonResponse({ success: true, message: 'Senha redefinida manualmente pelo Administrador.' }, 200, correlationId, request);
  }

  const adminDeleteUserMatch = pathname.match(/^\/api\/admin\/user\/([^/]+)$/);
  if (adminDeleteUserMatch && method === 'DELETE') {
    const targetId = adminDeleteUserMatch[1];
    if (targetId === authClaims?.sub) {
      return jsonResponse({ error: 'Você não pode excluir a própria conta por aqui.' }, 400, correlationId, request);
    }
    if (targetId === 'usr_admin') {
      return jsonResponse({ error: 'A conta administrativa principal não pode ser excluída.' }, 403, correlationId, request);
    }
    if (storage.mode === 'd1') {
      // Mesma lista da autoexclusão (auditoria S14): sem sobras de Google, Spotify, chamados e amizades.
      await eraseUserData(storage.db, targetId, { midia: env?.MIDIA });
    } else {
      storage.store.users.delete(targetId);
    }
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_USER_ERASURE_LGPD',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { targetId },
      correlationId
    });
    return jsonResponse({ success: true }, 200, correlationId, request);
  }

  // Admin: Listar e gerenciar Lista de Espera (Waitlist)
  if (pathname === '/api/admin/waitlist' && method === 'GET') {
    if (storage.mode === 'd1') {
      try {
        await storage.db
          .prepare(`CREATE TABLE IF NOT EXISTS waitlist (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, interest TEXT DEFAULT 'Acesso Antecipado Ethos', source TEXT DEFAULT 'https://ethos-landing-7j3.pages.dev', status TEXT DEFAULT 'pendente', created_at TEXT NOT NULL)`)
          .run();
        const res = await storage.db.prepare(`SELECT * FROM waitlist ORDER BY created_at DESC`).all();
        return jsonResponse({ waitlist: res.results || [] }, 200, correlationId, request);
      } catch (_e) {}
    }
    return jsonResponse({ waitlist: edgeFallbackMemory.waitlist }, 200, correlationId, request);
  }

  const adminDeleteWaitlistMatch = pathname.match(/^\/api\/admin\/waitlist\/([^/]+)$/);
  if (adminDeleteWaitlistMatch && method === 'DELETE') {
    const wlId = adminDeleteWaitlistMatch[1];
    if (storage.mode === 'd1') {
      try {
        await storage.db.prepare(`DELETE FROM waitlist WHERE id = ?`).bind(wlId).run();
      } catch (_e) {}
    }
    edgeFallbackMemory.waitlist = edgeFallbackMemory.waitlist.filter((w) => w.id !== wlId);
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_WAITLIST_REMOVED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { waitlistId: wlId },
      correlationId
    });
    return jsonResponse({ success: true }, 200, correlationId, request);
  }

  // Admin: Listar e responder Tickets de Suporte
  if (pathname === '/api/admin/tickets' && method === 'GET') {
    if (storage.mode === 'd1') {
      try {
        await storage.db
          .prepare(`CREATE TABLE IF NOT EXISTS support_tickets (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, user_name TEXT NOT NULL, user_email TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Dúvida / Uso do Sistema', priority TEXT NOT NULL DEFAULT 'Média', subject TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'aberto', admin_reply TEXT DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`)
          .run();
        const res = await storage.db.prepare(`SELECT * FROM support_tickets ORDER BY created_at DESC`).all();
        return jsonResponse({ tickets: res.results || [] }, 200, correlationId, request);
      } catch (_e) {}
    }
    return jsonResponse({ tickets: edgeFallbackMemory.supportTickets }, 200, correlationId, request);
  }

  const adminUpdateTicketMatch = pathname.match(/^\/api\/admin\/tickets\/([^/]+)$/);
  if (adminUpdateTicketMatch && method === 'PUT') {
    const ticketId = adminUpdateTicketMatch[1];
    const nowIso = new Date().toISOString();
    const status = body.status === undefined ? null : normalizeTicketStatus(body.status);
    if (body.status !== undefined && !status) {
      return jsonResponse({ error: 'Situação do chamado inválida.' }, 400, correlationId, request);
    }
    // `adminReply` é o nome que versões antigas da tela (ainda abertas em alguma aba) enviam.
    const sent = body.admin_reply ?? body.adminReply;
    const reply = sent === undefined || sent === null ? null : String(sent).trim();
    if (reply === '' || (!status && reply === null)) {
      return jsonResponse({ error: 'Escreva uma resposta ou escolha a situação do chamado.' }, 400, correlationId, request);
    }
    let ticketOwner = null;
    if (storage.mode === 'd1') {
      let res;
      try {
        ticketOwner = (await storage.db.prepare('SELECT user_id FROM support_tickets WHERE id = ?').bind(ticketId).first())?.user_id || null;
        res = await storage.db
          .prepare(`UPDATE support_tickets SET status = COALESCE(?, status), admin_reply = COALESCE(?, admin_reply), updated_at = ? WHERE id = ?`)
          .bind(status, reply, nowIso, ticketId)
          .run();
      } catch (_e) {
        // Nunca dizer que a resposta foi enviada se ela não foi gravada.
        return jsonResponse({ error: 'Não foi possível salvar o chamado. Tente de novo.' }, 500, correlationId, request);
      }
      if (res?.meta?.changes === 0) {
        return jsonResponse({ error: 'Chamado não encontrado.' }, 404, correlationId, request);
      }
    }
    edgeFallbackMemory.supportTickets = edgeFallbackMemory.supportTickets.map((t) =>
      t.id === ticketId ? { ...t, status: status || t.status, admin_reply: reply ?? t.admin_reply, updated_at: nowIso } : t
    );
    await recordAuditLogEdge(storage, {
      eventType: reply === null ? 'ADMIN_TICKET_STATUS' : 'ADMIN_TICKET_REPLIED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: { ticketId, targetId: ticketOwner, status },
      correlationId
    });
    return jsonResponse({ success: true }, 200, correlationId, request);
  }

  // Admin: Visibilidade global de abas/módulos do sistema
  if (pathname === '/api/admin/system/modules' && method === 'GET') {
    const base = JSON.parse(ALL_PERMS);
    let modules = { ...base, ...(edgeFallbackMemory.systemModules || {}) };
    if (storage.mode === 'd1') {
      try {
        await storage.db
          .prepare(`CREATE TABLE IF NOT EXISTS system_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`)
          .run();
        const row = await storage.db.prepare(`SELECT value FROM system_settings WHERE key = 'system_modules'`).first();
        if (row?.value) {
          modules = { ...base, ...JSON.parse(row.value) };
        }
      } catch (_e) {}
    }
    return jsonResponse({ modules }, 200, correlationId, request);
  }

  if (pathname === '/api/admin/system/modules' && (method === 'PUT' || method === 'POST')) {
    const base = JSON.parse(ALL_PERMS);
    const nextModules = { ...base, ...(body.modules || {}) };
    const nowIso = new Date().toISOString();
    edgeFallbackMemory.systemModules = nextModules;
    if (storage.mode === 'd1') {
      try {
        await storage.db
          .prepare(`CREATE TABLE IF NOT EXISTS system_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`)
          .run();
        await storage.db
          .prepare(`INSERT INTO system_settings (key, value, updated_at) VALUES ('system_modules', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
          .bind(JSON.stringify(nextModules), nowIso)
          .run();
      } catch (_e) {}
    }
    await recordAuditLogEdge(storage, {
      eventType: 'ADMIN_SYSTEM_MODULES_UPDATED',
      userId: authClaims?.sub || 'usr_admin',
      ipAddress: clientIp,
      userAgent,
      metadata: nextModules,
      correlationId
    });
    return jsonResponse({ success: true, modules: nextModules }, 200, correlationId, request);
  }

  // Admin: Logs de Auditoria, E-mail e Sistema
  if (pathname === '/api/admin/logs' && method === 'GET') {
    let auditLogs = [];
    if (storage.mode === 'd1') {
      try {
        // O filtro é feito aqui, e não na tela: senão os logins do dia empurram para fora o que importa.
        const risk = `event_type IN (${EVENTOS_DE_SEGURANCA.map((e) => `'${e}'`).join(', ')})`;
        const byAdmin = `(event_type LIKE 'ADMIN\\_%' ESCAPE '\\' OR event_type LIKE 'PRO\\_%' ESCAPE '\\' OR event_type = 'SUPPORT_DATA_VIEWED')`;
        const where = { seguranca: `WHERE ${risk}`, admin: `WHERE ${byAdmin} AND NOT ${risk}`, conta: `WHERE NOT ${byAdmin} AND NOT ${risk}` }[url.searchParams.get('tipo')] || '';
        const res = await storage.db.prepare(
          `SELECT a.*, u.name AS actor_name, t.name AS target_name
           FROM (SELECT * FROM auth_audit_logs ${where} ORDER BY created_at DESC LIMIT 100) a
           LEFT JOIN users u ON u.id = a.user_id
           LEFT JOIN users t ON t.id = CASE WHEN json_valid(a.metadata) THEN json_extract(a.metadata, '$.targetId') END
           ORDER BY a.created_at DESC`
        ).all();
        auditLogs = (res.results || []).map((r) => ({
          id: r.id,
          event_type: r.event_type,
          actor: r.user_id || 'Sistema',
          actor_name: r.actor_name || null,
          target_name: r.target_name || null,
          target: r.metadata || '',
          ip: r.ip_address || '0.0.0.0',
          created_at: r.created_at
        }));
      } catch (_e) {}
    }
    return jsonResponse({ auditLogs }, 200, correlationId, request);
  }

  return null;
}

