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

/** Abas que o admin pode esconder, para todos ou para uma pessoa. */
export const ABAS_DO_APP = [
  ['habits', 'Hábitos'], ['calendar', 'Agenda'], ['workouts', 'Treino'], ['focus', 'Foco'], ['bad_habits', 'Maus hábitos'],
  ['notes', 'Notas'], ['telemetry', 'Progresso'], ['social', 'Comunidade'], ['espacos', 'Espaços']
];

/** Eventos do registro que indicam risco. O resto é ação de admin (ADMIN_*, PRO_*) ou vida normal da conta. */
export const EVENTOS_DE_SEGURANCA = ['LOGIN_FAILED', 'BRUTE_FORCE_LOCKED', 'IDOR_ATTEMPT_BLOCKED', 'ADMIN_ACCESS_DENIED', 'INVITE_FAILED', 'CODE_FAILED', 'OAUTH_FAILED', 'ACCOUNT_DELETE_REFUSED'];

const MODELOS = { personal: 'Personal', nutricionista: 'Nutricionista', clinica: 'Organização Clínica' };
const LOGIN_COM = { google: 'com o Google', microsoft: 'com a Microsoft' };

const FRASES = {
  LOGIN_SUCCESS: ({ m }) => `entrou no app${LOGIN_COM[m.via] ? ` ${LOGIN_COM[m.via]}` : ''}`,
  LOGIN_FAILED: () => 'teve uma tentativa de login recusada',
  BRUTE_FORCE_LOCKED: () => 'teve o login bloqueado por excesso de tentativas',
  IDOR_ATTEMPT_BLOCKED: () => 'tentou abrir dados de outra conta e foi impedido',
  ADMIN_ACCESS_DENIED: () => 'tentou abrir o portal admin sem permissão',
  INVITE_FAILED: () => 'usou um código de convite inválido',
  CODE_FAILED: () => 'digitou um código errado',
  OAUTH_FAILED: () => 'não conseguiu entrar pelo Google ou pela Microsoft',
  OAUTH_LINKED: ({ m }) => `ligou a conta ${LOGIN_COM[m.provider] || 'a outro login'}`,
  OAUTH_SIGNUP: ({ m }) => `criou a conta ${LOGIN_COM[m.provider] || ''}`.trim(),
  USER_REGISTERED_PENDING_VERIFICATION: () => 'criou a conta e ainda precisa validar',
  EMAIL_VERIFIED_SUCCESS: () => 'validou a conta',
  ACCOUNT_EXPORTED: () => 'baixou uma cópia dos próprios dados',
  ACCOUNT_DELETE_REFUSED: () => 'tentou excluir a conta com a senha errada',
  ACCOUNT_DELETED: () => 'excluiu a própria conta',
  WAITLIST_SIGNUP: () => 'entrou na lista de espera',
  SPOTIFY_CONNECTED: () => 'ligou o Spotify',
  SPOTIFY_DISCONNECTED: () => 'desligou o Spotify',
  SPACE_JOINED: () => 'entrou em um espaço profissional',
  SPACE_LINK_ENDED: () => 'encerrou um vínculo com um espaço',
  SPACE_INVITE_CREATED: () => 'criou um convite do espaço',
  SPACE_INVITE_REVOKED: () => 'cancelou um convite do espaço',
  SPACE_ASSIGNED: () => 'enviou conteúdo do espaço para alguém',
  MEAL_PLAN_PUBLISHED: () => 'publicou um plano alimentar',
  MEAL_PLAN_ENDED: () => 'encerrou um plano alimentar',
  SUPPORT_ACCESS_GRANTED: () => 'liberou dados para o suporte',
  SUPPORT_ACCESS_REVOKED: () => 'encerrou o acesso do suporte aos dados',
  SUPPORT_DATA_VIEWED: () => 'teve os dados liberados vistos pelo suporte',
  ADMIN_GENERATED_48H_VALIDATION_TOKEN: ({ alvo }) => `gerou um código de 48h para ${alvo}`,
  ADMIN_MANUAL_ACCOUNT_VERIFIED: ({ alvo }) => `validou a conta de ${alvo}`,
  ADMIN_ACCOUNT_ACTIVATED: ({ alvo }) => `reativou a conta de ${alvo}`,
  ADMIN_ACCOUNT_DEACTIVATED: ({ alvo }) => `desativou a conta de ${alvo}`,
  ADMIN_ROLE_UPDATED: ({ alvo, m }) => (m.role === 'admin' ? `tornou ${alvo} admin` : `tirou ${alvo} dos admins`),
  ADMIN_PERMISSIONS_UPDATED: ({ alvo }) => `mudou as abas de ${alvo}`,
  ADMIN_MANUAL_PASSWORD_RESET: ({ alvo }) => `trocou a senha de ${alvo}`,
  ADMIN_USER_ERASURE_LGPD: () => 'excluiu uma conta',
  ADMIN_SYSTEM_MODULES_UPDATED: () => 'mudou as abas do app para todos',
  ADMIN_TICKET_REPLIED: ({ alvo }) => `respondeu um chamado de ${alvo}`,
  ADMIN_TICKET_STATUS: ({ alvo, m }) => `${m.status === 'resolvido' ? 'resolveu' : 'reabriu'} um chamado de ${alvo}`,
  ADMIN_WAITLIST_REMOVED: () => 'removeu um contato da lista de espera',
  PRO_ACTIVATED: ({ m }) => `ativou @${m.target} como ${MODELOS[m.model] || 'profissional'}`,
  PRO_SUSPENDED: ({ m }) => `suspendeu @${m.target} como profissional`,
  PRO_REACTIVATED: ({ m }) => `reativou @${m.target} como profissional`,
  PRO_MODEL_CHANGED: ({ m }) => `trocou o tipo de @${m.target} para ${MODELOS[m.para] || 'outro'}`
};

const lerDetalhes = (texto) => {
  try { return JSON.parse(texto || '{}') || {}; } catch { return {}; }
};

/** Transforma um registro do servidor em { quem, oque }. Evento desconhecido aparece com o nome técnico, nunca some. */
export function fraseDoRegistro(log) {
  const m = lerDetalhes(log.target);
  // Em falha de login não existe conta confirmada: o servidor guarda o que foi digitado.
  const quem = log.actor_name || (log.actor && log.actor !== 'Sistema' ? (log.event_type === 'LOGIN_FAILED' || log.event_type === 'BRUTE_FORCE_LOCKED' ? log.actor : 'Conta excluída') : 'Alguém');
  const alvo = log.target_name || 'uma conta excluída';
  const frase = FRASES[log.event_type];
  return { quem, oque: frase ? frase({ m, alvo }) : `registrou ${log.event_type || 'um evento'}` };
}
