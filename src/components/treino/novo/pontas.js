/** Aquecimento e final da ficha em forma fácil de editar, ida e volta. Funções puras. */
import { CATALOGO } from './dados/catalogo.js';
import { MUSCULOS } from './dados/musculos-catalogo.js';
import { casa as noCorpo, porMusculo } from './exercicios.js';

const musEx = (id) => MUSCULOS[id].split('|').map((l) => (l ? l.split(',') : [])), ESTICA = CATALOGO.filter((c) => c.padrao === 'alonga' || c.id === 'triceps_stretch');
const pontos = (c, mu) => musEx(c.id).reduce((t, l, j) => t + l.reduce((a, m) => a + (mu[m] || 0), 0) / (j ? 4 : l.length || 1), 0), combina = (nome, mu) => pontos(ESTICA.find((c) => c.nome === nome), mu) > 0;
/** Alongamentos para o que o treino trabalhou. Cada escolha tira peso do músculo já alongado, para não repetir a mesma região. */
function estica(mu, n) {
  const m = { ...mu }, l = [...ESTICA], r = [];
  while (r.length < n && l.length) { const x = l.reduce((a, b) => (pontos(b, m) > pontos(a, m) ? b : a)); l.splice(l.indexOf(x), 1); r.push(x.nome); for (const y of musEx(x.id)[0]) m[y] = (m[y] || 0) / 4; } return r;
}

/** [nome no treino, nome curto no editor]. */
export const AQUECE = [['Bicicleta leve', 'Bicicleta'], ['Esteira leve', 'Esteira'], ['Marcha no lugar', 'Marcha no lugar']];
export const CAMINHA = [['Caminhada na esteira', 'Esteira'], ['Bicicleta ergométrica', 'Bicicleta'], ['Caminhada firme', 'Caminhada na rua']];
export const ALONGA = CATALOGO.filter((c) => c.padrao === 'alonga' || c.id === 'triceps_stretch').map((c) => ({ nome: c.nome, mus: MUSCULOS[c.id].split('|')[0].split(',') })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
const conhecido = new Set(ALONGA.map((x) => x.nome));

/** Ficha -> { aq, fim, al, resp }. Entende também as fichas guardadas antes de o final ter tipo. */
export function ler(f) {
  const r = { aq: null, fim: null, al: [], resp: 0 }, [a] = f.antes || [];
  if (a) { const [nome, leve] = a[0].split(' e uma série'); r.aq = { nome, min: a[1], leve: Boolean(leve) }; }
  for (const [txt, min, o] of f.depois || []) {
    const l = o?.l || txt.split(', ').filter((n) => conhecido.has(n));
    if (o?.t === 'alonga' || o?.t === 'calma' || l.length || txt === 'Alongar e respirar') { r.al.push(...l.filter((n) => !r.al.includes(n))); r.resp += Math.max(0, min - l.length); } else r.fim = { nome: txt, min };
  } return r;
}
/** { aq, fim, al, resp } -> o que a ficha guarda. Cada alongamento dura um minuto. */
export function guarda({ aq, fim, al, resp }) {
  const solta = al.length || resp ? [[al.length && resp ? 'Alongar e respirar' : al.length ? 'Alongar' : 'Respirar', al.length + resp, { t: resp ? 'calma' : 'alonga', l: al }]] : [];
  return { antes: aq ? [[aq.leve ? `${aq.nome} e uma série ${aq.nome === 'Marcha no lugar' ? 'leve' : 'sem peso'}` : aq.nome, aq.min, { t: 'geral' }]] : [], depois: [...(fim ? [[fim.nome, fim.min, { t: 'final' }]] : []), ...solta] };
}
const casa = (itens) => itens.every((x) => noCorpo(x.id));
export const aquecePadrao = (itens) => ({ nome: casa(itens) ? 'Marcha no lugar' : 'Bicicleta leve', min: 5, leve: true });
export const caminhaPadrao = (itens) => ({ nome: casa(itens) ? 'Caminhada firme' : 'Caminhada na esteira', min: 5 });
/** Alongamentos para o que a ficha trabalha agora. Só entra o que combina; se nada combina, um alongamento do corpo todo. */
export function sugere(itens, n = 3) { const m = porMusculo(itens), l = estica(m, n).filter((x) => combina(x, m)); return l.length ? l : ['Alongamento completo de mobilidade']; }
/** Minutos fora das séries. */
export const minPontas = (f) => [...(f.antes || []), ...(f.depois || [])].reduce((t, x) => t + x[1], 0);
