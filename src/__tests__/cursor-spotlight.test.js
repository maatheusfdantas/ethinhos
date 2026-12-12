import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initCursorSpotlight } from '../utils/cursorSpotlight';

describe('initCursorSpotlight', () => {
  let rafSpy;
  let card;

  beforeEach(() => {
    rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    card = document.createElement('div');
    card.className = 'pn-card';
    card.getBoundingClientRect = () => ({
      left: 100,
      top: 50,
      width: 200,
      height: 120,
      right: 300,
      bottom: 170,
      x: 100,
      y: 50,
      toJSON: () => ({})
    });
    document.body.appendChild(card);
  });

  afterEach(() => {
    rafSpy.mockRestore();
    card?.remove();
    vi.restoreAllMocks();
  });

  it('atualiza --mx e --my no card quando o mouse se move sobre ele e limpa ao destruir', () => {
    const cleanup = initCursorSpotlight(document);

    const moveEvent = new Event('pointermove', { bubbles: true });
    Object.defineProperty(moveEvent, 'clientX', { value: 145 });
    Object.defineProperty(moveEvent, 'clientY', { value: 90 });
    Object.defineProperty(moveEvent, 'pointerType', { value: 'mouse' });

    card.dispatchEvent(moveEvent);

    expect(card.style.getPropertyValue('--mx')).toBe('45px');
    expect(card.style.getPropertyValue('--my')).toBe('40px');

    cleanup();

    const moveAfter = new Event('pointermove', { bubbles: true });
    Object.defineProperty(moveAfter, 'clientX', { value: 210 });
    Object.defineProperty(moveAfter, 'clientY', { value: 110 });
    Object.defineProperty(moveAfter, 'pointerType', { value: 'mouse' });
    card.dispatchEvent(moveAfter);

    expect(card.style.getPropertyValue('--mx')).toBe('45px');
    expect(card.style.getPropertyValue('--my')).toBe('40px');
  });

  it('ignora eventos de toque (touch) para não ativar efeito no celular', () => {
    const cleanup = initCursorSpotlight(document);

    const touchEvent = new Event('pointermove', { bubbles: true });
    Object.defineProperty(touchEvent, 'clientX', { value: 130 });
    Object.defineProperty(touchEvent, 'clientY', { value: 70 });
    Object.defineProperty(touchEvent, 'pointerType', { value: 'touch' });

    card.dispatchEvent(touchEvent);

    expect(card.style.getPropertyValue('--mx')).toBe('');
    expect(card.style.getPropertyValue('--my')).toBe('');

    cleanup();
  });

  it('não registra listener quando prefers-reduced-motion está ativo', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });

    const cleanup = initCursorSpotlight(document);
    const moveEvent = new Event('pointermove', { bubbles: true });
    Object.defineProperty(moveEvent, 'clientX', { value: 150 });
    Object.defineProperty(moveEvent, 'clientY', { value: 80 });
    Object.defineProperty(moveEvent, 'pointerType', { value: 'mouse' });
    card.dispatchEvent(moveEvent);

    expect(card.style.getPropertyValue('--mx')).toBe('');
    cleanup();
    window.matchMedia = originalMatchMedia;
  });
});
