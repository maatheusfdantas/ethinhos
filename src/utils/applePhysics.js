/**
 * Apple Fluid Interfaces Physics (WWDC 2018 — Designing Fluid Interfaces)
 * Traduzido para a web: projeção de momentum, rubber-banding em bordas e presets de mola.
 */

/**
 * Projeta o ponto de repouso a partir da velocidade de soltura (px/s),
 * usando decaimento exponencial (Apple UIScrollView / Fluid Interfaces).
 * @param {number} initialVelocity Velocidade em px/s
 * @param {number} decelerationRate 0.998 (scroll natural) ou 0.992 (gavetas/sheets mais ágeis)
 * @returns {number} Deslocamento projetado em pixels
 */
export function projectMomentum(initialVelocity, decelerationRate = 0.992) {
  if (!Number.isFinite(initialVelocity) || initialVelocity === 0) return 0;
  const d = Math.min(0.9995, Math.max(0.9, decelerationRate));
  return (initialVelocity / 1000) * (d / (1 - d));
}

/**
 * Resistência progressiva nas bordas (rubber-banding): quanto mais passa do limite,
 * menos o elemento acompanha o dedo/cursor, evitando "parede dura".
 * @param {number} overshoot Distância além do limite (px)
 * @param {number} dimension Dimensão de referência (ex.: largura da gaveta)
 * @param {number} constant Constante de elasticidade Apple padrão (0.55)
 * @returns {number} Deslocamento amortecido (px)
 */
export function rubberband(overshoot, dimension, constant = 0.55) {
  if (!Number.isFinite(overshoot) || overshoot === 0) return 0;
  const dim = Math.max(1, Math.abs(dimension || 300));
  return (overshoot * dim * constant) / (dim + constant * Math.abs(overshoot));
}

/**
 * Calcula velocidade horizontal/vertical (px/s) a partir de um histórico recente de amostras { pos, t }.
 * @param {Array<{pos: number, t: number}>} samples
 * @returns {number} Velocidade em px/s
 */
export function computeReleaseVelocity(samples) {
  if (!Array.isArray(samples) || samples.length < 2) return 0;
  const latest = samples[samples.length - 1];
  // Procura amostra de ~40-100ms atrás para suavizar ruído de 1 frame
  let base = samples[0];
  for (let i = samples.length - 2; i >= 0; i--) {
    base = samples[i];
    if (latest.t - base.t >= 40) break;
  }
  const dt = (latest.t - base.t) / 1000;
  if (dt <= 0.001) return 0;
  return (latest.pos - base.pos) / dt;
}

/**
 * Presets de mola calibrados no padrão Apple (damping + response via Framer Motion).
 * - default/popover/drawer: criticamente amortecidos (bounce: 0) — elegantes e sem distração.
 * - momentum: leve overshoot (bounce: 0.18) apenas quando o gesto trouxe velocidade real.
 */
export const APPLE_SPRINGS = {
  // Crítico (damping 1.0, response 0.34s) — padrão para painéis e popovers
  ui: { type: 'spring', bounce: 0, duration: 0.34 },
  // Gavetas laterais / sheets (damping 1.0, response 0.36s)
  drawer: { type: 'spring', bounce: 0, duration: 0.36 },
  // Soltura com momentum (damping ~0.82, response 0.34s)
  momentum: { type: 'spring', bounce: 0.18, duration: 0.34 },
  // Transição estática suave para prefers-reduced-motion
  reduced: { duration: 0.16, ease: 'easeOut' }
};
