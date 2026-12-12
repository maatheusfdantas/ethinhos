/**
 * Micro-interação global de Spotlight Radial nos cards do Ethos.
 * Atualiza apenas --mx e --my no card sob o cursor via requestAnimationFrame,
 * sem causar re-renders do React e respeitando prefers-reduced-motion.
 */

export const SPOTLIGHT_CARD_SELECTOR = [
  '.rx-glass-card',
  '.pn-card',
  '.pn-stat',
  '.rf-card',
  '.rf-cat-card',
  '.rf-cultivo-topcard',
  '.tr-card',
  '.tr-ex-card',
  '.tr-libcard',
  '.tr-muscle-card',
  '.ag-card',
  '.an-card',
  '.bl-card',
  '.cm-card',
  '.cr-card',
  '.es-card',
  '.ps-card',
  '.sp-card',
  '.tc-card'
].join(', ');

export function initCursorSpotlight(rootDoc = typeof document !== 'undefined' ? document : null) {
  if (!rootDoc || typeof window === 'undefined') return () => {};

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return () => {};

  let rafId = 0;
  let pendingCard = null;
  let pendingX = 0;
  let pendingY = 0;

  const flush = () => {
    rafId = 0;
    if (!pendingCard) return;
    pendingCard.style.setProperty('--mx', `${pendingX}px`);
    pendingCard.style.setProperty('--my', `${pendingY}px`);
    pendingCard = null;
  };

  const onPointerMove = (event) => {
    if (event.pointerType === 'touch') return;
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const card = target.closest(SPOTLIGHT_CARD_SELECTOR);
    if (!card) return;

    const rect = card.getBoundingClientRect();
    pendingCard = card;
    pendingX = Math.round(event.clientX - rect.left);
    pendingY = Math.round(event.clientY - rect.top);

    if (!rafId) {
      rafId = window.requestAnimationFrame(flush);
    }
  };

  rootDoc.addEventListener('pointermove', onPointerMove, { passive: true });

  return () => {
    rootDoc.removeEventListener('pointermove', onPointerMove);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}
