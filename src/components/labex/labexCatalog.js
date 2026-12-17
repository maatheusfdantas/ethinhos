export const LABEX_STORAGE_KEY = 'ethos_labex_reviews_v1';

export const LABEX_CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'paleta', label: 'Paletas' },
  { id: 'cursor', label: 'Cursor & Hover' },
  { id: 'icones', label: 'Ícones' },
  { id: 'fontes', label: 'Fontes' },
  { id: 'cultivo', label: 'Cultivo & Foco' },
  { id: 'componentes', label: 'Componentes' }
];

export const LABEX_STATUSES = {
  analise: {
    id: 'analise',
    label: 'Em análise',
    color: '#A78BFA',
    bg: 'rgba(139, 92, 246, 0.16)',
    border: 'rgba(167, 139, 250, 0.35)'
  },
  aprovado: {
    id: 'aprovado',
    label: 'Aprovado',
    color: '#34D399',
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(52, 211, 153, 0.35)'
  },
  ajustar: {
    id: 'ajustar',
    label: 'Ajustar',
    color: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.16)',
    border: 'rgba(251, 191, 36, 0.35)'
  },
  arquivado: {
    id: 'arquivado',
    label: 'Arquivado',
    color: '#9CA3AF',
    bg: 'rgba(156, 163, 175, 0.14)',
    border: 'rgba(156, 163, 175, 0.28)'
  }
};

/**
 * Catálogo central do Labex.
 * Cada novo experimento de UX/UI solicitado vira uma entrada aqui,
 * isolada do restante do sistema até aprovação explícita.
 */
export const LABEX_EXPERIMENTS = [
  {
    id: 'toggle-switches-20',
    requestLabel: 'Toggle switches solicitados',
    title: '20 Toggle Switches Interativos',
    category: 'componentes',
    summary:
      'Avalie 20 estilos de toggle switches clicáveis (Day & Night, Stretchy Knob, Neumorphic, Liquid Blob, 3D Rocker, Neon Glow, Theme Reveal, Flip Card e mais).',
    swatches: ['#7C5CFF', '#4F8BFF', '#10B981', '#F59E0B', '#22D3EE'],
    createdAt: '2026-12-17'
  },
  {
    id: 'biblioteca-animacoes-200',
    requestLabel: 'Biblioteca de animações',
    title: 'Biblioteca de Motion — 216 Animações Interativas',
    category: 'componentes',
    summary:
      '216 animações reais em 8 categorias: elementos, textos, transições, loaders, ícones animados, botões, fundos/luzes e gamificação.',
    swatches: ['#8B5CF6', '#4F8BFF', '#10B981', '#F59E0B', '#EC4899'],
    createdAt: '2026-12-12'
  },
  {
    id: 'criar-habito-10-formas',
    requestLabel: 'Abertura de Novo Hábito',
    title: '10 Formas de Abrir "Novo Hábito" (Sem Pop-up Central)',
    category: 'componentes',
    summary:
      'Teste 10 padrões interativos (gaveta lateral, bottom sheet, inline, split view, command bar, cortina, wizard, popover, mini compositor e subpágina).',
    swatches: ['#16A34A', '#7C5CFF', '#4F8BFF', '#F7F5FE'],
    createdAt: '2026-12-12'
  },
  {
    id: 'barra-lateral-curva',
    requestLabel: 'Barra lateral solicitada',
    title: 'Barra Lateral com Recorte Curvo (Roxo + Azul)',
    category: 'componentes',
    summary:
      'Protótipo da barra recolhida em pílula e expandida com recorte curvo fundido ao conteúdo, na tonalidade roxo + azul do Ethos.',
    swatches: ['#7C5CFF', '#4F8BFF', '#2E2178', '#F7F5FE'],
    createdAt: '2026-12-12'
  },
  {
    id: 'atalhos-icone-completo',
    requestLabel: 'Atalhos rápidos solicitados',
    title: 'Cards de Ação Rápida como Ícone Completo',
    category: 'componentes',
    summary:
      'Compare 3 variações dos 5 atalhos do Painel (Água, Foco, Hábito, Evento e Sono) transformados em ícones completos clicáveis.',
    swatches: ['#0EA5E9', '#7C3AED', '#16A34A', '#2563EB', '#6366F1'],
    createdAt: '2026-12-12'
  },
  {
    id: 'paleta-sistema',
    requestLabel: 'Palheta solicitada',
    title: 'Paletas de Cores & Superfícies',
    category: 'paleta',
    summary:
      'Visualize fundo, cartões de vidro, botões principais, badges e contraste antes de aprovar uma nova paleta.',
    swatches: ['#EEEBFA', '#7C5CFF', '#4F8BFF', '#0C1020'],
    createdAt: '2026-12-12'
  },
  {
    id: 'cursor-interacoes',
    requestLabel: 'Efeito de cursor solicitado',
    title: 'Micro-interações de Mouse em Cards e Botões',
    category: 'cursor',
    summary:
      'Passe o mouse para testar brilho radial que segue o cursor, borda luminosa e elevação magnética.',
    swatches: ['#60A5FA', '#8B5CF6', '#34D399', '#16161A'],
    createdAt: '2026-12-12'
  },
  {
    id: 'biblioteca-icones',
    requestLabel: 'Biblioteca de ícones',
    title: 'Catálogo de Ícones por Módulo',
    category: 'icones',
    summary:
      'Explore os ícones vetoriais do sistema, ajuste tamanho e espessura do traço e teste nas cores de cada módulo.',
    swatches: ['#16A34A', '#2563EB', '#EA580C', '#7C3AED'],
    createdAt: '2026-12-12'
  },
  {
    id: 'tipografia-fontes',
    requestLabel: 'Análise de fontes',
    title: 'Tipografia, Pesos e Hierarquia',
    category: 'fontes',
    summary:
      'Compare Inter, Bricolage Grotesque e fontes do sistema com texto editável ao vivo em títulos, números e corpo.',
    swatches: ['#F59E0B', '#EC4899', '#8B5CF6', '#1B1836'],
    createdAt: '2026-12-12'
  }
];

export function loadLabexReviews() {
  try {
    const raw = window.localStorage.getItem(LABEX_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLabexReview(experimentId, patch) {
  const current = loadLabexReviews();
  const prev = current[experimentId] || { status: 'analise', note: '' };
  const next = {
    ...current,
    [experimentId]: {
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString()
    }
  };
  try {
    window.localStorage.setItem(LABEX_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignora falhas de quota/modo privado
  }
  return next;
}
