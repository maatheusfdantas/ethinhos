import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { abrirNoTopo } from '../utils/rolagem';

it('desliga a volta automática da rolagem e não quebra onde ela não existe', () => {
  const h = { scrollRestoration: 'auto' };
  abrirNoTopo(h);
  expect(h.scrollRestoration).toBe('manual');
  const antigo = {};
  abrirNoTopo(antigo);
  expect(antigo).toEqual({});
});

it('é chamada na abertura do app, antes de a tela ser montada', () => {
  const main = readFileSync('src/main.jsx', 'utf8');
  expect(main.indexOf('abrirNoTopo()')).toBeGreaterThan(-1);
  expect(main.indexOf('abrirNoTopo()')).toBeLessThan(main.indexOf('createRoot('));
});
