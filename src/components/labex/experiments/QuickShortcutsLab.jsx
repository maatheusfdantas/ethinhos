import React, { useState } from 'react';
import { Droplets, Timer, CheckCircle2, CalendarPlus, Moon } from 'lucide-react';

const VARIANTS = [
  {
    id: 'full-tile',
    label: 'Card = Ícone Completo',
    desc: 'O card inteiro vira o bloco colorido do módulo com ícone grande centralizado, nome curto e badge no canto.'
  },
  {
    id: 'app-icon',
    label: 'Estilo App (Ícone + Rótulo fora)',
    desc: 'Ícone colorido completo estilo aplicativo com badge discreto e nome curto centralizado embaixo.'
  },
  {
    id: 'dock-icons',
    label: 'Barra Compacta (Só Ícone + Tooltip)',
    desc: 'Atalhos ultra-compactos lado a lado; passar o mouse revela o nome e o status em tooltip.'
  }
];

export function QuickShortcutsLab({ themeMode = 'light', viewportMode = 'desktop' }) {
  const [variant, setVariant] = useState('full-tile');
  const [water, setWater] = useState(0);
  const [hoveredId, setHoveredId] = useState(null);
  const [lastAction, setLastAction] = useState('');

  const isLight = themeMode === 'light';

  const shortcuts = [
    {
      id: 'agua',
      label: 'Beber água',
      short: 'Água',
      sub: `${water} de 10 copos`,
      badge: `${water}/10`,
      Icon: Droplets,
      color: '#0EA5E9',
      grad: 'linear-gradient(145deg, #38BDF8 0%, #0284C7 100%)',
      onClick: () => {
        const next = water + 1;
        setWater(next);
        setLastAction(`+1 copo registrado (${next} de 10)`);
      }
    },
    {
      id: 'foco',
      label: 'Começar foco',
      short: 'Foco',
      sub: 'Sessão de 25 min',
      badge: '25m',
      Icon: Timer,
      color: '#7C3AED',
      grad: 'linear-gradient(145deg, #A78BFA 0%, #7C3AED 100%)',
      onClick: () => setLastAction('Atalho acionado: abrir Foco (25 min)')
    },
    {
      id: 'habito',
      label: 'Novo hábito',
      short: 'Hábito',
      sub: 'Leva poucos segundos',
      badge: '+',
      Icon: CheckCircle2,
      color: '#16A34A',
      grad: 'linear-gradient(145deg, #4ADE80 0%, #16A34A 100%)',
      onClick: () => setLastAction('Atalho acionado: criar Novo hábito')
    },
    {
      id: 'evento',
      label: 'Novo evento',
      short: 'Evento',
      sub: 'Na sua agenda',
      badge: '+',
      Icon: CalendarPlus,
      color: '#2563EB',
      grad: 'linear-gradient(145deg, #60A5FA 0%, #2563EB 100%)',
      onClick: () => setLastAction('Atalho acionado: criar Novo evento')
    },
    {
      id: 'sono',
      label: 'Registrar sono',
      short: 'Sono',
      sub: 'Ainda não registrado',
      badge: '—',
      Icon: Moon,
      color: '#6366F1',
      grad: 'linear-gradient(145deg, #818CF8 0%, #4F46E5 100%)',
      onClick: () => setLastAction('Atalho acionado: registrar Sono')
    }
  ];

  const activeVariant = VARIANTS.find((v) => v.id === variant) || VARIANTS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Seletor de variações */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {VARIANTS.map((v) => {
          const active = v.id === variant;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariant(v.id)}
              style={{
                padding: '8px 13px',
                borderRadius: '999px',
                border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.1)',
                backgroundColor: active ? 'rgba(139,92,246,0.22)' : 'rgba(255,255,255,0.04)',
                color: active ? '#FFFFFF' : '#D1D5DB',
                fontSize: '12px',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer'
              }}
            >
              {v.label}
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: '12px', color: '#C4B5FD' }}>
        <strong>{activeVariant.label}:</strong> {activeVariant.desc}
      </div>

      {/* Palco isolado no visual do Painel */}
      <div
        data-testid="labex-shortcuts-stage"
        style={{
          backgroundColor: isLight ? '#EEEBFA' : '#0C1020',
          backgroundImage: isLight
            ? 'radial-gradient(460px 260px at 8% -10%, #D9CFFF 0%, transparent 62%), radial-gradient(400px 260px at 96% 5%, #D3E3FF 0%, transparent 58%)'
            : 'radial-gradient(460px 260px at 8% -10%, rgba(124,92,255,0.2) 0%, transparent 62%), radial-gradient(400px 260px at 96% 5%, rgba(79,139,255,0.16) 0%, transparent 58%)',
          borderRadius: '20px',
          padding: viewportMode === 'mobile' ? '16px' : '24px',
          border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.14)'
        }}
      >
        <div
          style={{
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: isLight ? '#67648A' : '#9A96B5',
            marginBottom: '14px'
          }}
        >
          Atalhos rápidos do Painel — clique para testar
        </div>

        {/* Variação 1: Card = Ícone Completo */}
        {variant === 'full-tile' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: viewportMode === 'mobile' ? 'repeat(3, minmax(0, 1fr))' : 'repeat(5, minmax(0, 1fr))',
              gap: '12px'
            }}
          >
            {shortcuts.map((item) => {
              const Icon = item.Icon;
              const isHov = hoveredId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  title={`${item.label} — ${item.sub}`}
                  style={{
                    position: 'relative',
                    aspectRatio: '1 / 1',
                    borderRadius: '22px',
                    border: '1px solid rgba(255,255,255,0.28)',
                    background: item.grad,
                    color: '#FFFFFF',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '12px',
                    cursor: 'pointer',
                    transform: isHov ? 'translateY(-3px) scale(1.02)' : 'none',
                    boxShadow: isHov
                      ? `0 14px 28px ${item.color}55, inset 0 1px 0 rgba(255,255,255,0.45)`
                      : `0 8px 18px ${item.color}38, inset 0 1px 0 rgba(255,255,255,0.35)`,
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 7px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(0,0,0,0.22)',
                      color: '#FFFFFF',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {item.badge}
                  </span>
                  <Icon
                    strokeWidth={1.85}
                    style={{
                      width: '38%',
                      height: '38%',
                      minWidth: '30px',
                      maxWidth: '54px'
                    }}
                  />
                  <span style={{ fontSize: '12px', fontWeight: 700, textAlign: 'center', lineHeight: 1.15 }}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Variação 2: Estilo App (Ícone + Rótulo fora) */}
        {variant === 'app-icon' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: viewportMode === 'mobile' ? 'repeat(3, minmax(0, 1fr))' : 'repeat(5, minmax(0, 1fr))',
              gap: '14px'
            }}
          >
            {shortcuts.map((item) => {
              const Icon = item.Icon;
              const isHov = hoveredId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  title={`${item.label} — ${item.sub}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'transparent',
                    border: 'none',
                    padding: '4px',
                    cursor: 'pointer'
                  }}
                >
                  <span
                    style={{
                      position: 'relative',
                      width: viewportMode === 'mobile' ? '64px' : '74px',
                      height: viewportMode === 'mobile' ? '64px' : '74px',
                      borderRadius: '22px',
                      background: item.grad,
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: isHov ? 'translateY(-3px) scale(1.04)' : 'none',
                      boxShadow: isHov
                        ? `0 14px 26px ${item.color}55, inset 0 1px 0 rgba(255,255,255,0.48)`
                        : `0 8px 16px ${item.color}36, inset 0 1px 0 rgba(255,255,255,0.38)`,
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                  >
                    <Icon size={30} strokeWidth={1.9} />
                    <span
                      style={{
                        position: 'absolute',
                        top: '-5px',
                        right: '-5px',
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: '999px',
                        backgroundColor: isLight ? '#1B1836' : '#F1F0FA',
                        color: isLight ? '#FFFFFF' : '#0C1020',
                        boxShadow: '0 3px 8px rgba(0,0,0,0.22)',
                        fontVariantNumeric: 'tabular-nums'
                      }}
                    >
                      {item.badge}
                    </span>
                  </span>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: isLight ? '#1B1836' : '#F1F0FA',
                      textAlign: 'center'
                    }}
                  >
                    {item.short}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Variação 3: Barra Compacta (Só Ícone + Tooltip) */}
        {variant === 'dock-icons' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                display: 'inline-flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: '24px',
                backgroundColor: isLight ? 'rgba(255,255,255,0.72)' : 'rgba(33,29,59,0.76)',
                border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.16)',
                backdropFilter: 'blur(18px)'
              }}
            >
              {shortcuts.map((item) => {
                const Icon = item.Icon;
                const isHov = hoveredId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    onClick={item.onClick}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{
                      position: 'relative',
                      width: '56px',
                      height: '56px',
                      borderRadius: '18px',
                      border: 'none',
                      background: item.grad,
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transform: isHov ? 'translateY(-4px) scale(1.06)' : 'none',
                      boxShadow: isHov
                        ? `0 12px 24px ${item.color}55, inset 0 1px 0 rgba(255,255,255,0.5)`
                        : `0 6px 14px ${item.color}36, inset 0 1px 0 rgba(255,255,255,0.35)`,
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                  >
                    <Icon size={26} strokeWidth={2} />
                  </button>
                );
              })}
            </div>

            <div
              style={{
                minHeight: '22px',
                fontSize: '12px',
                fontWeight: 600,
                color: isLight ? '#474466' : '#C4B5FD'
              }}
            >
              {hoveredId
                ? (() => {
                    const h = shortcuts.find((s) => s.id === hoveredId);
                    return h ? `${h.label} · ${h.sub}` : '';
                  })()
                : 'Passe o mouse sobre um ícone para ver o atalho'}
            </div>
          </div>
        )}

        {/* Feedback do clique */}
        {lastAction && (
          <div
            style={{
              marginTop: '14px',
              padding: '8px 12px',
              borderRadius: '10px',
              backgroundColor: isLight ? 'rgba(124,92,255,0.12)' : 'rgba(139,92,246,0.2)',
              color: isLight ? '#4C1D95' : '#E9D5FF',
              fontSize: '12px',
              fontWeight: 600
            }}
          >
            {lastAction}
          </div>
        )}
      </div>
    </div>
  );
}
