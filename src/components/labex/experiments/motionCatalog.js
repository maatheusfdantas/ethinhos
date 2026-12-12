/**
 * Catálogo da Biblioteca de Animações do Labex — 216 animações reais em 8 categorias.
 * Cada entrada tem id único, nome, categoria, tipo visual e parâmetros CSS reais.
 */

export const MOTION_FAVORITES_KEY = 'ethos_labex_motion_favs_v1';

export const MOTION_CATEGORIES = [
  { id: 'all', label: 'Todas' },
  { id: 'elements', label: 'Elementos & Entradas' },
  { id: 'text', label: 'Textos & Tipografia' },
  { id: 'transitions', label: 'Transições' },
  { id: 'loaders', label: 'Carregamento' },
  { id: 'icons', label: 'Ícones Animados' },
  { id: 'buttons', label: 'Botões & Hover' },
  { id: 'backgrounds', label: 'Fundos & Luzes' },
  { id: 'gamification', label: 'Gamificação' }
];

const mk = (category, visual, list) =>
  list.map(([id, name, anim, dur = '1.8s', accent = '#8B5CF6', extra = {}]) => ({
    id,
    name,
    category,
    visual,
    anim,
    dur,
    accent,
    extra
  }));

export const MOTION_LIBRARY = [
  // 1. ELEMENTOS & ENTRADAS (30)
  ...mk('elements', 'box', [
    ['el-fade-up', 'Fade Up Suave', 'mlxFadeUp', '1.9s', '#8B5CF6'],
    ['el-fade-down', 'Fade Down', 'mlxFadeDown', '1.9s', '#6366F1'],
    ['el-fade-left', 'Fade da Direita', 'mlxFadeLeft', '1.9s', '#4F8BFF'],
    ['el-fade-right', 'Fade da Esquerda', 'mlxFadeRight', '1.9s', '#0EA5E9'],
    ['el-scale-pop', 'Scale Pop', 'mlxScalePop', '1.7s', '#10B981'],
    ['el-elastic-bounce', 'Elastic Bounce', 'mlxElasticBounce', '1.5s', '#F59E0B'],
    ['el-spring-drop', 'Queda com Mola', 'mlxSpringDrop', '1.8s', '#EC4899'],
    ['el-flip-x', 'Flip 3D Horizontal', 'mlxFlipX', '2.2s', '#8B5CF6'],
    ['el-flip-y', 'Flip 3D Vertical', 'mlxFlipY', '2.2s', '#6366F1'],
    ['el-rotate-in', 'Entrada Rotacionada', 'mlxRotateIn', '1.9s', '#06B6D4'],
    ['el-swing', 'Balanço Suave', 'mlxSwing', '1.8s', '#16A34A'],
    ['el-blur-in', 'Foco de Desfoque', 'mlxBlurIn', '2.0s', '#A855F7'],
    ['el-clip-left', 'Cortina Esquerda', 'mlxClipLeft', '2.1s', '#3B82F6'],
    ['el-clip-up', 'Cortina de Baixo', 'mlxClipUp', '2.1s', '#7C3AED'],
    ['el-zoom-punch', 'Zoom Punch', 'mlxZoomPunch', '1.4s', '#EF4444'],
    ['el-tilt-rise', 'Subida Inclinada', 'mlxTiltRise', '1.9s', '#F97316'],
    ['el-float', 'Flutuação Contínua', 'mlxFloat', '2.4s', '#60A5FA'],
    ['el-breathe', 'Respiração Calma', 'mlxBreathe', '2.6s', '#A78BFA'],
    ['el-levitate', 'Levitação com Sombra', 'mlxLevitate', '2.5s', '#7C5CFF'],
    ['el-pendulum', 'Pêndulo', 'mlxPendulum', '2.2s', '#14B8A6'],
    ['el-wobble', 'Oscilação Wobble', 'mlxWobble', '1.5s', '#EAB308'],
    ['el-jelly', 'Gelatina (Jelly)', 'mlxJelly', '1.4s', '#EC4899'],
    ['el-shake-x', 'Tremor Horizontal', 'mlxShakeX', '1.1s', '#F43F5E'],
    ['el-shake-y', 'Tremor Vertical', 'mlxShakeY', '1.1s', '#FB7185'],
    ['el-heartbeat', 'Batimento Cardíaco', 'mlxHeartbeat', '1.5s', '#E11D48'],
    ['el-pulse-ring', 'Anel Pulsante', 'mlxPulseRing', '1.8s', '#8B5CF6'],
    ['el-morph-blob', 'Forma Orgânica', 'mlxMorphBlob', '3.0s', '#06B6D4'],
    ['el-skew-slide', 'Deslize Inclinado', 'mlxSkewSlide', '1.8s', '#4F46E5'],
    ['el-spin-slow', 'Giro Suave', 'mlxSpin', '3.6s', '#9333EA'],
    ['el-spin-rev', 'Giro Reverso', 'mlxSpinReverse', '3.6s', '#2563EB']
  ]),

  // 2. TEXTOS & TIPOGRAFIA (28)
  ...mk('text', 'text', [
    ['tx-gradient-flow', 'Degradê Fluido', 'mlxTextGradient', '2.8s', '#8B5CF6', { gradient: true }],
    ['tx-shimmer', 'Brilho Shimmer', 'mlxTextGradient', '2.0s', '#60A5FA', { shimmer: true }],
    ['tx-typewriter', 'Máquina de Escrever', 'mlxTypewriter', '2.8s', '#A78BFA', { type: true }],
    ['tx-letter-spread', 'Espaçamento Vivo', 'mlxLetterSpread', '2.4s', '#34D399'],
    ['tx-blur-focus', 'Desfoque para Nitidez', 'mlxBlurIn', '2.2s', '#818CF8'],
    ['tx-fade-up', 'Subida Editorial', 'mlxFadeUp', '1.9s', '#7C5CFF'],
    ['tx-fade-down', 'Descida Editorial', 'mlxFadeDown', '1.9s', '#4F8BFF'],
    ['tx-glitch', 'Glitch Digital', 'mlxGlitch', '1.4s', '#EC4899'],
    ['tx-neon-flicker', 'Neon Intermitente', 'mlxNeonFlicker', '2.4s', '#A855F7'],
    ['tx-clip-reveal', 'Revelação em Máscara', 'mlxClipLeft', '2.2s', '#0EA5E9'],
    ['tx-clip-rise', 'Revelação Vertical', 'mlxClipUp', '2.0s', '#10B981'],
    ['tx-underline-draw', 'Sublinhado Desenhado', 'mlxUnderlineDraw', '2.2s', '#7C5CFF', { underline: true }],
    ['tx-marquee', 'Letreiro Deslizante', 'mlxMarquee', '3.2s', '#F59E0B'],
    ['tx-float', 'Texto Flutuante', 'mlxFloat', '2.4s', '#60A5FA'],
    ['tx-breathe', 'Pulso Tipográfico', 'mlxBreathe', '2.4s', '#C084FC'],
    ['tx-elastic', 'Esticada Elástica', 'mlxElasticBounce', '1.8s', '#F97316'],
    ['tx-flip-x', 'Virada Horizontal', 'mlxFlipX', '2.2s', '#6366F1'],
    ['tx-flip-y', 'Virada Vertical', 'mlxFlipY', '2.2s', '#06B6D4'],
    ['tx-skew', 'Entrada Cinética', 'mlxSkewSlide', '1.8s', '#EC4899'],
    ['tx-scale-pop', 'Impacto Pop', 'mlxScalePop', '1.7s', '#16A34A'],
    ['tx-swing', 'Balanço Leve', 'mlxSwing', '2.0s', '#D97706'],
    ['tx-wobble', 'Alerta Wobble', 'mlxWobble', '1.6s', '#EF4444'],
    ['tx-jelly', 'Título Gelatina', 'mlxJelly', '1.6s', '#8B5CF6'],
    ['tx-heartbeat', 'Destaque Pulsante', 'mlxHeartbeat', '1.7s', '#E11D48'],
    ['tx-zoom-punch', 'Punch Rápido', 'mlxZoomPunch', '1.5s', '#2563EB'],
    ['tx-spring-drop', 'Queda com Rebote', 'mlxSpringDrop', '1.9s', '#14B8A6'],
    ['tx-tilt-rise', 'Inclinação Suave', 'mlxTiltRise', '2.0s', '#9333EA'],
    ['tx-fade-left', 'Deslize Lateral', 'mlxFadeLeft', '1.9s', '#0284C7']
  ]),

  // 3. TRANSIÇÕES (28)
  ...mk('transitions', 'transition', [
    ['tr-slide-left', 'Deslizar p/ Esquerda', 'mlxFadeLeft', '1.8s', '#7C5CFF'],
    ['tr-slide-right', 'Deslizar p/ Direita', 'mlxFadeRight', '1.8s', '#4F8BFF'],
    ['tr-slide-up', 'Subir Folha', 'mlxFadeUp', '1.8s', '#10B981'],
    ['tr-slide-down', 'Descer Cortina', 'mlxFadeDown', '1.8s', '#6366F1'],
    ['tr-crossfade-blur', 'Crossfade com Blur', 'mlxBlurIn', '2.1s', '#A855F7'],
    ['tr-curtain-h', 'Cortina Horizontal', 'mlxClipLeft', '2.0s', '#0EA5E9'],
    ['tr-curtain-v', 'Cortina Vertical', 'mlxClipUp', '2.0s', '#EC4899'],
    ['tr-zoom-in', 'Zoom de Entrada', 'mlxScalePop', '1.8s', '#16A34A'],
    ['tr-zoom-punch', 'Zoom Profundo', 'mlxZoomPunch', '1.6s', '#F97316'],
    ['tr-flip-page-x', 'Virar Página X', 'mlxFlipX', '2.3s', '#8B5CF6'],
    ['tr-flip-page-y', 'Virar Página Y', 'mlxFlipY', '2.3s', '#2563EB'],
    ['tr-spring-sheet', 'Folha com Mola', 'mlxSpringDrop', '1.9s', '#14B8A6'],
    ['tr-tilt-card', 'Troca Inclinada', 'mlxTiltRise', '1.9s', '#D97706'],
    ['tr-skew-wipe', 'Wipe Diagonal', 'mlxSkewSlide', '1.8s', '#E11D48'],
    ['tr-morph-surface', 'Morph de Superfície', 'mlxMorphBlob', '2.8s', '#06B6D4'],
    ['tr-rotate-swap', 'Troca Giratória', 'mlxRotateIn', '2.0s', '#9333EA'],
    ['tr-elastic-swap', 'Troca Elástica', 'mlxElasticBounce', '1.7s', '#F59E0B'],
    ['tr-drawer-right', 'Gaveta Direita', 'mlxFadeLeft', '1.5s', '#7C3AED'],
    ['tr-drawer-left', 'Gaveta Esquerda', 'mlxFadeRight', '1.5s', '#3B82F6'],
    ['tr-popover-drop', 'Popover Ancorado', 'mlxFadeDown', '1.4s', '#8B5CF6'],
    ['tr-bottom-rise', 'Bottom Sheet Rise', 'mlxFadeUp', '1.5s', '#10B981'],
    ['tr-jelly-modal', 'Modal Elástico', 'mlxJelly', '1.6s', '#EC4899'],
    ['tr-levitate-open', 'Abertura Flutuante', 'mlxLevitate', '2.4s', '#60A5FA'],
    ['tr-breathe-fade', 'Respiração de Tela', 'mlxBreathe', '2.4s', '#A78BFA'],
    ['tr-pulse-focus', 'Foco com Halo', 'mlxPulseRing', '1.9s', '#6366F1'],
    ['tr-swing-panel', 'Painel Pêndulo', 'mlxSwing', '2.0s', '#0D9488'],
    ['tr-wobble-alert', 'Entrada de Alerta', 'mlxWobble', '1.6s', '#EF4444'],
    ['tr-tab-glide', 'Deslize de Aba', 'mlxMarquee', '2.6s', '#4F46E5']
  ]),

  // 4. CARREGAMENTO & LOADERS (28)
  ...mk('loaders', 'loader', [
    ['ld-ring', 'Anel Clássico', 'mlxSpin', '0.9s', '#8B5CF6', { kind: 'ring' }],
    ['ld-dual-ring', 'Anel Duplo', 'mlxSpin', '1.1s', '#4F8BFF', { kind: 'dual' }],
    ['ld-dots-bounce', 'Três Bolinhas', 'mlxDotBounce', '1.2s', '#10B981', { kind: 'dots' }],
    ['ld-wave-bars', 'Barras em Onda', 'mlxBarWave', '1.0s', '#7C5CFF', { kind: 'bars' }],
    ['ld-skeleton', 'Skeleton Shimmer', 'mlxShimmer', '1.6s', '#94A3B8', { kind: 'skeleton' }],
    ['ld-indet-bar', 'Barra Indeterminada', 'mlxProgressIndet', '1.4s', '#6366F1', { kind: 'bar' }],
    ['ld-pulse-halo', 'Pulso Concêntrico', 'mlxPulseRing', '1.5s', '#EC4899', { kind: 'pulse' }],
    ['ld-radar', 'Varredura Radar', 'mlxRadar', '1.6s', '#06B6D4', { kind: 'radar' }],
    ['ld-liquid', 'Preenchimento Líquido', 'mlxLiquidFill', '2.2s', '#0EA5E9', { kind: 'liquid' }],
    ['ld-cube-spin', 'Cubo Giratório', 'mlxSpin', '1.6s', '#F59E0B', { kind: 'cube' }],
    ['ld-cube-flip', 'Flip 3D Loader', 'mlxFlipY', '1.4s', '#A855F7', { kind: 'cube' }],
    ['ld-morph-blob', 'Blob Fluido', 'mlxMorphBlob', '2.0s', '#14B8A6', { kind: 'blob' }],
    ['ld-orbit', 'Órbita Planetária', 'mlxSpin', '1.4s', '#60A5FA', { kind: 'orbit' }],
    ['ld-orbit-rev', 'Órbita Reversa', 'mlxSpinReverse', '1.5s', '#C084FC', { kind: 'orbit' }],
    ['ld-eq-5', 'Equalizador 5 Barras', 'mlxBarWave', '0.85s', '#EC4899', { kind: 'eq' }],
    ['ld-typing', 'Digitando...', 'mlxDotBounce', '1.0s', '#8B5CF6', { kind: 'dots' }],
    ['ld-breathe-dot', 'Ponto Respirando', 'mlxBreathe', '1.6s', '#34D399', { kind: 'pulse' }],
    ['ld-heartbeat', 'Monitor Cardíaco', 'mlxHeartbeat', '1.3s', '#E11D48', { kind: 'pulse' }],
    ['ld-gyro', 'Giroscópio', 'mlxFlipX', '1.5s', '#4F46E5', { kind: 'ring' }],
    ['ld-hourglass', 'Ampulheta', 'mlxRotateIn', '1.6s', '#D97706', { kind: 'cube' }],
    ['ld-ring-fast', 'Turbo Spinner', 'mlxSpin', '0.55s', '#2563EB', { kind: 'ring' }],
    ['ld-ring-slow', 'Spinner Zen', 'mlxSpin', '2.2s', '#A78BFA', { kind: 'dual' }],
    ['ld-bar-fast', 'Barra Rápida', 'mlxProgressIndet', '0.9s', '#16A34A', { kind: 'bar' }],
    ['ld-skel-card', 'Card Skeleton', 'mlxShimmer', '1.8s', '#64748B', { kind: 'skeleton' }],
    ['ld-jelly-dot', 'Bola Elástica', 'mlxJelly', '1.2s', '#F97316', { kind: 'blob' }],
    ['ld-pendulum', 'Pêndulo Loader', 'mlxPendulum', '1.4s', '#0284C7', { kind: 'cube' }],
    ['ld-radar-violet', 'Radar Roxo', 'mlxRadar', '2.0s', '#7C3AED', { kind: 'radar' }],
    ['ld-liquid-green', 'Tanque Verde', 'mlxLiquidFill', '2.4s', '#16A34A', { kind: 'liquid' }]
  ]),

  // 5. ÍCONES ANIMADOS (28)
  ...mk('icons', 'icon', [
    ['ic-bell-ring', 'Sino Tocando', 'mlxBellRing', '1.4s', '#F59E0B', { icon: 'Bell' }],
    ['ic-heart-beat', 'Coração Pulsando', 'mlxHeartbeat', '1.3s', '#E11D48', { icon: 'Heart' }],
    ['ic-flame-flicker', 'Chama Viva', 'mlxElasticBounce', '1.3s', '#EA580C', { icon: 'Flame' }],
    ['ic-water-drip', 'Gota Caindo', 'mlxDrip', '1.6s', '#0EA5E9', { icon: 'Droplets' }],
    ['ic-sun-spin', 'Sol Girando', 'mlxSpin', '5.0s', '#EAB308', { icon: 'Sun' }],
    ['ic-moon-rock', 'Lua Balançando', 'mlxSwing', '2.6s', '#6366F1', { icon: 'Moon' }],
    ['ic-star-twinkle', 'Estrela Cintilante', 'mlxTwinkle', '1.6s', '#FBBF24', { icon: 'Sparkles' }],
    ['ic-check-pop', 'Check Pop', 'mlxScalePop', '1.6s', '#16A34A', { icon: 'CheckCircle2' }],
    ['ic-rocket-launch', 'Foguete Decolando', 'mlxRocketLaunch', '1.8s', '#8B5CF6', { icon: 'Rocket' }],
    ['ic-bolt-flash', 'Raio Rápido', 'mlxZoomPunch', '1.2s', '#FACC15', { icon: 'Zap' }],
    ['ic-trophy-shine', 'Troféu Brilhando', 'mlxLevitate', '2.2s', '#D97706', { icon: 'Trophy' }],
    ['ic-gear-rotate', 'Engrenagem', 'mlxSpin', '3.2s', '#64748B', { icon: 'Settings' }],
    ['ic-refresh-spin', 'Sincronizar', 'mlxSpin', '1.4s', '#2563EB', { icon: 'RefreshCw' }],
    ['ic-lock-shake', 'Cadeado Bloqueado', 'mlxShakeX', '1.2s', '#EF4444', { icon: 'Lock' }],
    ['ic-send-fly', 'Enviar Voando', 'mlxRocketLaunch', '1.7s', '#4F8BFF', { icon: 'Send' }],
    ['ic-target-pulse', 'Alvo Pulsante', 'mlxPulseRing', '1.7s', '#7C3AED', { icon: 'Target' }],
    ['ic-shield-gleam', 'Escudo Firme', 'mlxBreathe', '2.2s', '#0D9488', { icon: 'Shield' }],
    ['ic-clock-tick', 'Relógio Tic-Tac', 'mlxWobble', '1.6s', '#7C5CFF', { icon: 'Clock' }],
    ['ic-music-bounce', 'Música Pulando', 'mlxFloat', '1.5s', '#EC4899', { icon: 'Music' }],
    ['ic-sprout-sway', 'Planta Balançando', 'mlxPendulum', '2.4s', '#16A34A', { icon: 'Sprout' }],
    ['ic-dumbbell-pump', 'Treino Pump', 'mlxShakeY', '1.2s', '#EA580C', { icon: 'Dumbbell' }],
    ['ic-compass-spin', 'Bússola', 'mlxSwing', '2.2s', '#0284C7', { icon: 'Compass' }],
    ['ic-award-flip', 'Medalha 3D', 'mlxCoinFlip', '2.4s', '#F59E0B', { icon: 'Award' }],
    ['ic-calendar-pop', 'Agenda Pop', 'mlxSpringDrop', '1.8s', '#2563EB', { icon: 'Calendar' }],
    ['ic-flask-bubble', 'Labex Frasco', 'mlxJelly', '1.7s', '#A855F7', { icon: 'FlaskConical' }],
    ['ic-book-flip', 'Livro Abrindo', 'mlxFlipY', '2.2s', '#D97706', { icon: 'BookOpen' }],
    ['ic-users-wave', 'Comunidade', 'mlxBreathe', '2.0s', '#0EA5E9', { icon: 'Users' }],
    ['ic-activity-live', 'Pulso de Dados', 'mlxHeartbeat', '1.5s', '#4F46E5', { icon: 'Activity' }]
  ]),

  // 6. BOTÕES & MICRO-INTERAÇÕES (26)
  ...mk('buttons', 'button', [
    ['bt-sheen', 'Brilho Passante (Sheen)', 'mlxSheen', '2.2s', '#8B5CF6', { sheen: true }],
    ['bt-magnetic-lift', 'Elevação Magnética', 'mlxLevitate', '2.0s', '#7C5CFF'],
    ['bt-pulse-cta', 'CTA Pulsante', 'mlxPulseRing', '1.8s', '#4F8BFF'],
    ['bt-jelly-press', 'Toque Gelatina', 'mlxJelly', '1.5s', '#EC4899'],
    ['bt-elastic-pill', 'Pílula Elástica', 'mlxElasticBounce', '1.6s', '#10B981'],
    ['bt-zoom-pop', 'Zoom de Destaque', 'mlxZoomPunch', '1.5s', '#6366F1'],
    ['bt-breathe-glow', 'Brilho Respirando', 'mlxBreathe', '2.3s', '#A855F7'],
    ['bt-float-fab', 'FAB Flutuante', 'mlxFloat', '2.2s', '#7C3AED'],
    ['bt-gradient-flow', 'Degradê Vivo', 'mlxTextGradient', '2.6s', '#8B5CF6', { gradFlow: true }],
    ['bt-shake-error', 'Erro Shake', 'mlxShakeX', '1.1s', '#EF4444'],
    ['bt-wobble-nudge', 'Chamada Wobble', 'mlxWobble', '1.6s', '#F59E0B'],
    ['bt-heartbeat', 'Ação Urgente', 'mlxHeartbeat', '1.5s', '#E11D48'],
    ['bt-swing-tag', 'Botão Pendular', 'mlxSwing', '2.0s', '#0EA5E9'],
    ['bt-scale-in', 'Aparição Pop', 'mlxScalePop', '1.8s', '#16A34A'],
    ['bt-tilt-3d', 'Inclinação 3D', 'mlxTiltRise', '1.9s', '#4F46E5'],
    ['bt-flip-confirm', 'Confirmação Flip', 'mlxFlipX', '2.2s', '#14B8A6'],
    ['bt-spring-cta', 'Botão com Mola', 'mlxSpringDrop', '1.9s', '#F97316'],
    ['bt-skew-sport', 'Botão Esportivo', 'mlxSkewSlide', '1.8s', '#EA580C'],
    ['bt-sheen-gold', 'Sheen Dourado', 'mlxSheen', '2.0s', '#D97706', { sheen: true }],
    ['bt-sheen-emerald', 'Sheen Esmeralda', 'mlxSheen', '2.0s', '#10B981', { sheen: true }],
    ['bt-sheen-pink', 'Sheen Rosa', 'mlxSheen', '2.0s', '#EC4899', { sheen: true }],
    ['bt-ring-cyan', 'Aura Ciano', 'mlxPulseRing', '1.6s', '#06B6D4'],
    ['bt-ring-green', 'Aura Verde', 'mlxPulseRing', '1.6s', '#16A34A'],
    ['bt-blur-reveal', 'Botão Nítido', 'mlxBlurIn', '2.0s', '#818CF8'],
    ['bt-clip-fill', 'Preenchimento Wipe', 'mlxClipLeft', '2.0s', '#2563EB'],
    ['bt-morph-pill', 'Pílula Orgânica', 'mlxMorphBlob', '2.8s', '#9333EA']
  ]),

  // 7. FUNDOS, LUZES & PARTÍCULAS (24)
  ...mk('backgrounds', 'bg', [
    ['bg-aurora-violet', 'Aurora Roxo + Azul', 'mlxAurora', '4.0s', '#7C5CFF', { bgType: 'aurora' }],
    ['bg-aurora-sunset', 'Aurora Pôr do Sol', 'mlxAurora', '4.2s', '#EC4899', { bgType: 'sunset' }],
    ['bg-aurora-ocean', 'Aurora Oceano', 'mlxAurora', '4.4s', '#0EA5E9', { bgType: 'ocean' }],
    ['bg-aurora-forest', 'Aurora Floresta', 'mlxAurora', '4.4s', '#16A34A', { bgType: 'forest' }],
    ['bg-scanline', 'Feixe Scanline', 'mlxScanline', '2.2s', '#60A5FA', { bgType: 'scan' }],
    ['bg-scanline-violet', 'Scanner Lavanda', 'mlxScanline', '2.0s', '#A78BFA', { bgType: 'scan' }],
    ['bg-spotlight-breathe', 'Spotlight Respirando', 'mlxBreathe', '2.8s', '#8B5CF6', { bgType: 'orb' }],
    ['bg-orb-float', 'Orbe Flutuante', 'mlxFloat', '2.6s', '#4F8BFF', { bgType: 'orb' }],
    ['bg-orb-morph', 'Nebulosa Orgânica', 'mlxMorphBlob', '3.4s', '#C084FC', { bgType: 'orb' }],
    ['bg-shimmer-glass', 'Vidro com Shimmer', 'mlxShimmer', '2.4s', '#E9D5FF', { bgType: 'shimmer' }],
    ['bg-radar-halo', 'Halo Giratório', 'mlxRadar', '3.2s', '#7C5CFF', { bgType: 'conic' }],
    ['bg-prism-spin', 'Prisma Girando', 'mlxSpin', '5.0s', '#EC4899', { bgType: 'conic' }],
    ['bg-pulse-mesh', 'Malha Pulsante', 'mlxPulseRing', '2.2s', '#6366F1', { bgType: 'orb' }],
    ['bg-dust-drift', 'Poeira Estelar', 'mlxFloat', '2.8s', '#A78BFA', { bgType: 'stars' }],
    ['bg-fireflies', 'Vagalumes', 'mlxTwinkle', '2.0s', '#FBBF24', { bgType: 'stars' }],
    ['bg-beam-sweep', 'Feixe Diagonal', 'mlxSheen', '2.6s', '#60A5FA', { bgType: 'beam' }],
    ['bg-beam-pink', 'Feixe Neon Rosa', 'mlxSheen', '2.4s', '#EC4899', { bgType: 'beam' }],
    ['bg-liquid-wave', 'Onda Líquida', 'mlxLiquidFill', '3.0s', '#06B6D4', { bgType: 'liquid' }],
    ['bg-liquid-violet', 'Onda Violeta', 'mlxLiquidFill', '3.0s', '#7C3AED', { bgType: 'liquid' }],
    ['bg-horizon-glow', 'Brilho Horizonte', 'mlxBreathe', '3.0s', '#F59E0B', { bgType: 'sunset' }],
    ['bg-cyber-grid', 'Grade Pulsante', 'mlxBlurIn', '2.6s', '#38BDF8', { bgType: 'scan' }],
    ['bg-nebula-rev', 'Nebulosa Reversa', 'mlxSpinReverse', '5.4s', '#8B5CF6', { bgType: 'conic' }],
    ['bg-glint-gold', 'Cintilação Dourada', 'mlxTwinkle', '1.8s', '#F59E0B', { bgType: 'stars' }],
    ['bg-fog-ambient', 'Névoa Ambiente', 'mlxAurora', '5.0s', '#6366F1', { bgType: 'ocean' }]
  ]),

  // 8. GAMIFICAÇÃO & FEEDBACK (24)
  ...mk('gamification', 'badge', [
    ['gm-xp-float', '+50 XP Subindo', 'mlxXpFloat', '1.8s', '#10B981', { label: '+50 XP' }],
    ['gm-level-up', 'Level Up Burst', 'mlxScalePop', '1.7s', '#F59E0B', { label: 'LVL UP' }],
    ['gm-streak-fire', 'Sequência em Chamas', 'mlxElasticBounce', '1.4s', '#EA580C', { label: '14 DIAS' }],
    ['gm-coin-flip', 'Moeda 3D', 'mlxCoinFlip', '2.0s', '#EAB308', { label: '+100' }],
    ['gm-badge-unlock', 'Badge Desbloqueada', 'mlxSpringDrop', '1.9s', '#8B5CF6', { label: 'BADGE' }],
    ['gm-trophy-levitate', 'Troféu Flutuando', 'mlxLevitate', '2.2s', '#D97706', { label: 'TOP 1' }],
    ['gm-combo-punch', 'Combo x5', 'mlxZoomPunch', '1.3s', '#EC4899', { label: '5x COMBO' }],
    ['gm-success-pop', 'Sucesso Confirmado', 'mlxHeartbeat', '1.5s', '#16A34A', { label: 'FEITO!' }],
    ['gm-error-shake', 'Erro de Validação', 'mlxShakeX', '1.1s', '#EF4444', { label: 'OPS!' }],
    ['gm-warn-wobble', 'Aviso de Atenção', 'mlxWobble', '1.5s', '#F59E0B', { label: 'ATENÇÃO' }],
    ['gm-halo-milestone', 'Marco Alcançado', 'mlxPulseRing', '1.8s', '#7C5CFF', { label: '100%' }],
    ['gm-crown-swing', 'Coroa Líder', 'mlxSwing', '2.0s', '#FBBF24', { label: 'PRO' }],
    ['gm-jelly-reward', 'Recompensa Jelly', 'mlxJelly', '1.5s', '#A855F7', { label: 'PRÊMIO' }],
    ['gm-shield-save', 'Escudo de Ofensiva', 'mlxBreathe', '2.0s', '#0EA5E9', { label: 'SALVO' }],
    ['gm-star-twinkle', 'Estrela Dourada', 'mlxTwinkle', '1.6s', '#FACC15', { label: '★ 5.0' }],
    ['gm-toast-in', 'Toast Notificação', 'mlxFadeLeft', '1.8s', '#4F8BFF', { label: 'SALVO ✓' }],
    ['gm-goal-flash', 'Meta Batida', 'mlxNeonFlicker', '2.0s', '#34D399', { label: 'META!' }],
    ['gm-rank-flip', 'Subiu de Ranking', 'mlxFlipY', '2.2s', '#6366F1', { label: '#3 RANK' }],
    ['gm-xp-focus', '+25 min Foco', 'mlxXpFloat', '1.9s', '#7C3AED', { label: '+25m' }],
    ['gm-xp-water', '+250ml Água', 'mlxDrip', '1.6s', '#0EA5E9', { label: '+250ml' }],
    ['gm-cheer-float', 'Comemoração', 'mlxFloat', '1.8s', '#EC4899', { label: 'PARABÉNS' }],
    ['gm-unlock-snap', 'Recurso Liberado', 'mlxRotateIn', '1.8s', '#14B8A6', { label: 'ATIVO' }],
    ['gm-glitch-bonus', 'Bônus Secreto', 'mlxGlitch', '1.5s', '#9333EA', { label: 'BÔNUS' }],
    ['gm-victory-sheen', 'Vitória Brilhante', 'mlxSheen', '2.0s', '#F59E0B', { label: 'VITÓRIA', sheen: true }]
  ])
];

export function loadMotionFavorites() {
  try {
    const raw = window.localStorage.getItem(MOTION_FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleMotionFavorite(id) {
  const prev = loadMotionFavorites();
  const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
  try {
    window.localStorage.setItem(MOTION_FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // ignora erro de quota
  }
  return next;
}
