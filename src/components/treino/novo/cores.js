import { porMusculo } from './exercicios.js';

/** Nome, tom mais escuro (o do vidro) e tom principal. */
export const CORES = { laranja: ['Laranja', '#1A0C12', '#F15A3A'], verde: ['Verde', '#061F18', '#29A87A'], azul: ['Azul', '#071A3D', '#16A6B6'], roxo: ['Roxo', '#130B2E', '#6B4EF6'], rosa: ['Rosa', '#270D20', '#D95B96'], dourado: ['Dourado', '#211608', '#D99A28'] };
export const DO_ESPORTE = { forca: 'laranja' };
/** Multicolor: a cor vem do que o treino trabalha, então duas fichas de pernas têm sempre a mesma. */
export const DO_TIPO = { pernas: ['Pernas', 'roxo'], empurra: ['Peito e ombros', 'laranja'], puxa: ['Costas e bíceps', 'dourado'], resto: ['Abdômen e corpo todo', 'rosa'] };
const GRUPO = { quadriceps: 'pernas', gluteos: 'pernas', posteriores: 'pernas', panturrilhas: 'pernas', adutores: 'pernas', abdutores: 'pernas', tibial: 'pernas', peitoral: 'empurra', deltoide_anterior: 'empurra', deltoide_lateral: 'empurra', triceps: 'empurra', dorsal: 'puxa', dorso_medio: 'puxa', trapezio: 'puxa', deltoide_posterior: 'puxa', biceps: 'puxa', antebraco: 'puxa', lombar: 'puxa' };
export function tipoDe(f) {
  const g = {}; let tudo = 0;
  for (const [m, n] of Object.entries(porMusculo(f.semanas[0].itens))) { const k = GRUPO[m] || 'resto'; g[k] = (g[k] || 0) + n; tudo += n; }
  const [k, n] = Object.entries(g).sort((a, b) => b[1] - a[1])[0] || ['resto', 0];
  return n > tudo / 2 ? k : 'resto';
}
export const corDoTipo = (f) => DO_TIPO[tipoDe(f)][1];
