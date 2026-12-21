import '@testing-library/jest-dom/vitest';

// Polyfill ResizeObserver para Recharts em ambiente JSDOM
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof window !== 'undefined' && !window.ResizeObserver) {
  window.ResizeObserver = ResizeObserverMock;
}


// O jsdom não implementa getAnimations, que as listas de vidro (UI SDK) usam para abrir e fechar (21/12/2026).
if (typeof Element !== 'undefined' && !Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];
