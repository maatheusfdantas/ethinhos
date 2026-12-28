import React, { useEffect, useState } from 'react';
import { Backpack, Bath, BedDouble, BookOpen, Brush, BrushCleaning, Check, Coffee, Dog, Droplets, Dumbbell, GlassWater, HandHeart, Headphones, Home, KeyRound, Laptop, ListChecks, Moon, NotebookPen, PersonStanding, Pill, Scissors, Shirt, ShowerHead, Smartphone, Sparkles, Sprout, Sunrise, Toothbrush, Utensils } from 'lucide-react';
import { IconeRelevo } from '../../rx/IconeRelevo';

/** Ícone de cada passo, pelo nome que a pessoa escreveu. A primeira regra que bate vale. */
const ICONES = [
  [/dente|escova(r|cao)? os? dent|fio dental|bochecho/, Toothbrush], [/banho|ducha|chuveiro/, ShowerHead], [/rosto|lavar|mao|maos|skincare|pele|hidrat|protetor/, Droplets],
  [/cabelo|barba|pentea|unha/, Scissors], [/maqui/, Brush], [/arrumar a cama|cama|dormir|deitar|soneca/, BedDouble], [/levant|acord|despert/, Sunrise],
  [/cafe/, Coffee], [/almoc|jant|comer|lanche|cozinh|marmita|refeic/, Utensils], [/agua|beber/, GlassWater], [/remedio|vitamina|suplement|creatina/, Pill],
  [/roupa|vestir|uniforme|trocar/, Shirt], [/mochila|bolsa|mala|lancheira|material/, Backpack], [/celular|telefone|tela/, Smartphone], [/ler|leitura|livro|estud/, BookOpen],
  [/diario|escrever|planej|anot|agenda/, NotebookPen], [/medit|respir|orar|oracao|reza|grat/, HandHeart], [/along|postura|mobilidade/, PersonStanding], [/trein|academia|exerc|corr|caminh/, Dumbbell],
  [/cachorro|gato|pet|passear/, Dog], [/planta|regar/, Sprout], [/limp|varrer|louca|lixo|organiz/, BrushCleaning], [/chave|sair|porta/, KeyRound], [/music|podcast/, Headphones],
  [/trabalh|email|computador/, Laptop], [/relax|banheira/, Bath], [/casa/, Home], [/noite|luz/, Moon], [/perfume|creme/, Sparkles]
];
export function iconeDoPasso(nome) {
  const n = String(nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ICONES.find(([re]) => re.test(n))?.[1] || ListChecks;
}

export const IconePasso = ({ nome, cor, corSimbolo, tamanho = 34, feito = false, apagado = false }) => (
  <span className={`rt-ic${apagado ? ' apagado' : ''}`}>
    <IconeRelevo icon={iconeDoPasso(nome)} cor={cor} corSimbolo={corSimbolo} tamanho={tamanho} />
    {feito && <span className="rt-ic-ok" aria-hidden="true"><Check size={11} strokeWidth={3.4} /></span>}
  </span>
);

/** Hora que anda sozinha. */
export function useRelogio(ms = 500) {
  const [t, set] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]);
  return t;
}

/** Tela acesa: só quando a pessoa pede, porque gasta bateria. */
export function useTelaAcesa(ligada) {
  useEffect(() => {
    if (!ligada) return undefined;
    let trava = null;
    let vivo = true;
    const pede = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((x) => { if (vivo) trava = x; else x.release(); }).catch(() => {}); };
    pede();
    document.addEventListener('visibilitychange', pede);
    return () => { vivo = false; document.removeEventListener('visibilitychange', pede); trava?.release().catch(() => {}); };
  }, [ligada]);
}
