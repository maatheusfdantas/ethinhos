/**
 * Regras do Portal admin compartilhadas entre a tela e o servidor.
 */

/** Situações de um chamado como ficam no banco (as mesmas que o app do cliente lê). */
export const TICKET_STATUS = ['aberto', 'em_andamento', 'resolvido'];

/** O portal já gravou situações em inglês; elas continuam valendo na leitura. */
const TICKET_ALIASES = { open: 'aberto', in_progress: 'em_andamento', resolved: 'resolvido' };

/** Situação em português, ou null se não for uma situação conhecida. */
export function normalizeTicketStatus(status) {
  const s = TICKET_ALIASES[status] || status;
  return TICKET_STATUS.includes(s) ? s : null;
}

export const isTicketResolved = (ticket) => normalizeTicketStatus(ticket?.status) === 'resolvido';

/** O servidor manda true/false; dados antigos podem trazer 1/0. Sem o campo, a conta vale como ativa. */
export const isAccountActive = (user) => user?.is_active !== false && user?.is_active !== 0;

export const SUBSCRIPTION_TIERS = ['Gratuito', 'Pro', 'Enterprise'];
