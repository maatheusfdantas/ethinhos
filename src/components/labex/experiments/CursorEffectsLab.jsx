import React, { useState } from 'react';
import { MousePointer2, Sparkles, Timer, CheckSquare, Dumbbell, ArrowUpRight } from 'lucide-react';

const EFFECTS = [
  {
    id: 'spotlight',
    label: 'Spotlight Radial',
    desc: 'Brilho suave acompanha a posição exata do cursor dentro do card ou botão.'
  },
  {
    id: 'border-glow',
    label: 'Borda Luminosa',
    desc: 'Realça a borda e cria uma aura discreta na cor do módulo ao passar o mouse.'
  },
  {
    id: 'magnetic-lift',
    label: 'Elevação Magnética',
    desc: 'Eleva o elemento em 4px com sombra expandida e resposta tátil.'
  },
  {
    id: 'none',
    label: 'Sem efeito (Referência)',
    desc: 'Comportamento estático para comparação direta.'
  }
];

const INTENSITIES = [
  { id: 'subtle', label: 'Sutil', alpha: 0.16, lift: -2, blur: 14 },
  { id: 'balanced', label: 'Equilibrado', alpha: 0.28, lift: -4, blur: 22 },
  { id: 'strong', label: 'Intenso', alpha: 0.42, lift: -6, blur: 32 }
];

function InteractiveCard({ title, subtitle, metric, icon: Icon, accent, effect, intensity, isLight }) {
  const [hovered, setHovered] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top)
    });
  };

  const liftY = hovered && effect === 'magnetic-lift' ? intensity.lift : 0;
  const borderColor =
    hovered && (effect === 'border-glow' || effect === 'spotlight')
      ? accent
      : isLight
        ? 'rgba(62,50,130,0.14)'
        : 'rgba(196,181,253,0.16)';

  const boxShadow =
    hovered && effect === 'border-glow'
      ? `0 0 ${intensity.blur}px ${accent}55`
      : hovered && effect === 'magnetic-lift'
        ? `0 14px ${intensity.blur + 8}px rgba(15, 10, 45, ${isLight ? 0.16 : 0.55})`
        : 'none';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handleMove}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '16px',
        padding: '16px',
        backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(33,29,59,0.78)',
        border: `1px solid ${borderColor}`,
        transform: `translateY(${liftY}px)`,
        boxShadow,
        transition: 'transform 0.2s cubic-bezier(0.16,1,0.3,1), border-color 0.2s ease, box-shadow 0.2s ease',
        cursor: 'pointer'
      }}
    >
      {effect === 'spotlight' && hovered && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(220px circle at ${pos.x}px ${pos.y}px, ${accent}${Math.round(
              intensity.alpha * 255
            )
              .toString(16)
              .padStart(2, '0')}, transparent 68%)`
          }}
        />
      )}

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `${accent}22`,
              color: accent
            }}
          >
            <Icon size={16} />
          </span>
          <ArrowUpRight size={15} style={{ color: isLight ? '#67648A' : '#9A96B5' }} />
        </div>
        <div style={{ fontSize: '14px', fontWeight: 700, color: isLight ? '#1B1836' : '#F1F0FA' }}>{title}</div>
        <div style={{ fontSize: '12px', color: isLight ? '#474466' : '#B8B5CE', marginTop: '2px' }}>{subtitle}</div>
        <div style={{ fontSize: '20px', fontWeight: 800, color: accent, marginTop: '12px' }}>{metric}</div>
      </div>
    </div>
  );
}

export function CursorEffectsLab({ themeMode = 'dark', viewportMode = 'desktop' }) {
  const [effect, setEffect] = useState('spotlight');
  const [intensityId, setIntensityId] = useState('balanced');
  const [btnHovered, setBtnHovered] = useState(false);

  const isLight = themeMode === 'light';
  const intensity = INTENSITIES.find((i) => i.id === intensityId) || INTENSITIES[1];
  const activeEffectInfo = EFFECTS.find((e) => e.id === effect) || EFFECTS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Controles de efeito e intensidade */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {EFFECTS.map((ef) => {
            const active = ef.id === effect;
            return (
              <button
                key={ef.id}
                type="button"
                onClick={() => setEffect(ef.id)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '999px',
                  border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.1)',
                  backgroundColor: active ? 'rgba(139,92,246,0.22)' : 'rgba(255,255,255,0.04)',
                  color: active ? '#FFFFFF' : '#D1D5DB',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                {ef.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>Intensidade:</span>
          {INTENSITIES.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setIntensityId(it.id)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: it.id === intensityId ? '#8B5CF6' : 'rgba(255,255,255,0.06)',
                color: it.id === intensityId ? '#FFFFFF' : '#9CA3AF',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          fontSize: '12px',
          color: '#C4B5FD',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}
      >
        <MousePointer2 size={14} />
        <span>
          <strong>{activeEffectInfo.label}:</strong> {activeEffectInfo.desc}
        </span>
      </div>

      {/* Palco interativo */}
      <div
        style={{
          backgroundColor: isLight ? '#EEEBFA' : '#0C1020',
          borderRadius: '18px',
          padding: viewportMode === 'mobile' ? '16px' : '22px',
          border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.14)'
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: viewportMode === 'mobile' ? '1fr' : 'repeat(3, minmax(0, 1fr))',
            gap: '12px',
            marginBottom: '18px'
          }}
        >
          <InteractiveCard
            title="Hábitos Diários"
            subtitle="Passe o mouse neste card"
            metric="83%"
            icon={CheckSquare}
            accent="#16A34A"
            effect={effect}
            intensity={intensity}
            isLight={isLight}
          />
          <InteractiveCard
            title="Sessão de Foco"
            subtitle="Passe o mouse neste card"
            metric="25:00"
            icon={Timer}
            accent="#7C3AED"
            effect={effect}
            intensity={intensity}
            isLight={isLight}
          />
          <InteractiveCard
            title="Treino Ativo"
            subtitle="Passe o mouse neste card"
            metric="4 / 5"
            icon={Dumbbell}
            accent="#EA580C"
            effect={effect}
            intensity={intensity}
            isLight={isLight}
          />
        </div>

        {/* Botões interativos */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onMouseEnter={() => setBtnHovered(true)}
            onMouseLeave={() => setBtnHovered(false)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '10px 18px',
              borderRadius: '999px',
              border: 'none',
              background: 'linear-gradient(90deg, #8B6CFF, #5B8CFF)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              transform: btnHovered && effect !== 'none' ? `translateY(${intensity.lift / 2}px) scale(1.02)` : 'none',
              boxShadow:
                btnHovered && effect !== 'none'
                  ? `0 10px ${intensity.blur}px rgba(124, 92, 255, ${intensity.alpha + 0.25})`
                  : '0 4px 12px rgba(124, 92, 255, 0.25)',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <Sparkles size={14} />
            <span>Botão Principal (passe o mouse)</span>
          </button>

          <span style={{ fontSize: '11px', color: isLight ? '#67648A' : '#9A96B5' }}>
            Teste nos dois temas (Claro/Escuro) usando o seletor no topo do laboratório.
          </span>
        </div>
      </div>
    </div>
  );
}
