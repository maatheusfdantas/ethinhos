import React from 'react';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import { GlassSelect } from '@/components/liquid-glass/glass-select';

/**
 * Peças de vidro do Ethos (Liquid Glass UI), no padrão aprovado na janela de Ajuda em 21/12/2026.
 * Não editam o kit (src/components/liquid-glass): só fixam o material, as cores e os nomes em português.
 */

/**
 * Botão principal: vidro tingido com o roxo do botão (contraste 7,8:1). Aceita tudo o que um <button> aceita.
 * Mantém a classe da tela (rx-btn, ou rf-btn no Foco, em `base`) para herdar a altura, o espaçamento e a ordem que cada tela já define para o botão principal.
 */
export function BotaoVidro({ children, className = '', pequeno = false, icone, base = 'rx-btn', onClick, ...rest }) {
  // O botão do kit fica "pendente" (recusa cliques) enquanto a Promise devolvida pelo onClick não termina.
  // Os botões do Ethos não tinham essa trava, e várias ações são async: o retorno é descartado para manter o comportamento.
  const aoClicar = onClick ? (e) => { onClick(e); } : undefined;
  return (
    <GlassButton
      material="tinted"
      size={pequeno ? 'sm' : 'md'}
      className={`${base} ${pequeno ? 'tiny ' : ''}rx-vidro-btn bg-[var(--v6-tint-btn)] text-white ${className}`}
      iconPosition="start"
      icon={icone}
      onClick={aoClicar}
      {...rest}
    >
      {children}
    </GlassButton>
  );
}

/**
 * Abas (escolha de uma entre poucas opções). Cada opção vira role="radio" (é o que o kit faz).
 * opcoes: [{ valor, rotulo, icone?, rotuloAcessivel? }]
 */
export function AbasVidro({ opcoes, valor, aoMudar, rotulo, className = '', larga = false }) {
  return (
    <GlassTabs
      aria-label={rotulo}
      className={`rx-vidro-abas ${larga ? 'larga' : ''} ${className}`}
      value={valor}
      onValueChange={aoMudar}
      options={opcoes.map((o) => ({ value: o.valor, label: o.rotulo, icon: o.icone, 'aria-label': o.rotuloAcessivel }))}
    />
  );
}

/** Seletor com a largura do campo. opcoes: [{ valor, rotulo }] ou lista de textos. */
export function SelectVidro({ rotulo, valor, aoMudar, opcoes, className = '' }) {
  const lista = opcoes.map((o) => (typeof o === 'string' ? { value: o, label: o } : { value: o.valor, label: o.rotulo }));
  return (
    <GlassSelect
      label={rotulo}
      className={`rx-vidro-select ${className}`}
      value={valor}
      onValueChange={(v) => v != null && aoMudar(v)}
      options={lista}
    />
  );
}
