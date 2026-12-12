import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Flame, Droplets, ArrowRight } from 'lucide-react';

const PALETTES = [
  {
    id: 'lavanda-oficial',
    name: 'Lavanda Oficial (Referência Atual)',
    tag: 'Produção',
    light: {
      bg: '#EEEBFA',
      bgArt:
        'radial-gradient(420px 260px at 10% 0%, #D9CFFF 0%, transparent 65%), radial-gradient(380px 240px at 95% 5%, #D3E3FF 0%, transparent 60%)',
      card: 'rgba(255, 255, 255, 0.76)',
      cardBorder: 'rgba(62, 50, 130, 0.14)',
      primary: '#7C5CFF',
      secondary: '#4F8BFF',
      grad: 'linear-gradient(90deg, #8B6CFF, #5B8CFF)',
      ink: '#1B1836',
      ink2: '#474466',
      inputBg: 'rgba(255, 255, 255, 0.9)'
    },
    dark: {
      bg: '#0C1020',
      bgArt:
        'radial-gradient(420px 260px at 10% 0%, rgba(124,92,255,0.22) 0%, transparent 65%), radial-gradient(380px 240px at 95% 5%, rgba(79,139,255,0.18) 0%, transparent 60%)',
      card: 'rgba(33, 29, 59, 0.78)',
      cardBorder: 'rgba(196, 181, 253, 0.18)',
      primary: '#A78BFA',
      secondary: '#60A5FA',
      grad: 'linear-gradient(90deg, #8B6CFF, #5B8CFF)',
      ink: '#F1F0FA',
      ink2: '#B8B5CE',
      inputBg: 'rgba(21, 19, 43, 0.85)'
    }
  },
  {
    id: 'aurora-indigo',
    name: 'Aurora Índigo & Ciano',
    tag: 'Experimento',
    light: {
      bg: '#EEF4FF',
      bgArt:
        'radial-gradient(420px 260px at 10% 0%, #C7D2FE 0%, transparent 65%), radial-gradient(380px 240px at 95% 5%, #BAE6FD 0%, transparent 60%)',
      card: 'rgba(255, 255, 255, 0.8)',
      cardBorder: 'rgba(37, 99, 235, 0.15)',
      primary: '#4F46E5',
      secondary: '#0891B2',
      grad: 'linear-gradient(90deg, #4F46E5, #06B6D4)',
      ink: '#0F172A',
      ink2: '#475569',
      inputBg: 'rgba(255, 255, 255, 0.92)'
    },
    dark: {
      bg: '#070E1C',
      bgArt:
        'radial-gradient(420px 260px at 10% 0%, rgba(79,70,229,0.24) 0%, transparent 65%), radial-gradient(380px 240px at 95% 5%, rgba(6,182,212,0.2) 0%, transparent 60%)',
      card: 'rgba(15, 23, 42, 0.82)',
      cardBorder: 'rgba(148, 163, 184, 0.2)',
      primary: '#818CF8',
      secondary: '#22D3EE',
      grad: 'linear-gradient(90deg, #6366F1, #06B6D4)',
      ink: '#F8FAFC',
      ink2: '#94A3B8',
      inputBg: 'rgba(15, 23, 42, 0.92)'
    }
  },
  {
    id: 'ametista-solar',
    name: 'Ametista & Rosa Suave',
    tag: 'Experimento',
    light: {
      bg: '#F7EEFA',
      bgArt:
        'radial-gradient(420px 260px at 10% 0%, #E9D5FF 0%, transparent 65%), radial-gradient(380px 240px at 95% 5%, #FBCFE8 0%, transparent 60%)',
      card: 'rgba(255, 255, 255, 0.78)',
      cardBorder: 'rgba(147, 51, 234, 0.15)',
      primary: '#9333EA',
      secondary: '#DB2777',
      grad: 'linear-gradient(90deg, #9333EA, #EC4899)',
      ink: '#241236',
      ink2: '#5B456E',
      inputBg: 'rgba(255, 255, 255, 0.92)'
    },
    dark: {
      bg: '#12091C',
      bgArt:
        'radial-gradient(420px 260px at 10% 0%, rgba(147,51,234,0.24) 0%, transparent 65%), radial-gradient(380px 240px at 95% 5%, rgba(236,72,153,0.18) 0%, transparent 60%)',
      card: 'rgba(34, 18, 52, 0.82)',
      cardBorder: 'rgba(216, 180, 254, 0.2)',
      primary: '#C084FC',
      secondary: '#F472B6',
      grad: 'linear-gradient(90deg, #A855F7, #EC4899)',
      ink: '#FAF5FF',
      ink2: '#C4B5CE',
      inputBg: 'rgba(26, 12, 40, 0.9)'
    }
  }
];

export function PaletteLab({ themeMode = 'dark', viewportMode = 'desktop' }) {
  const [selectedId, setSelectedId] = useState(PALETTES[0].id);
  const palette = PALETTES.find((p) => p.id === selectedId) || PALETTES[0];
  const tokens = themeMode === 'light' ? palette.light : palette.dark;

  const swatches = [
    { label: 'Fundo', value: tokens.bg },
    { label: 'Primária', value: tokens.primary },
    { label: 'Secundária', value: tokens.secondary },
    { label: 'Texto principal', value: tokens.ink },
    { label: 'Texto apoio', value: tokens.ink2 }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Seletor de paletas */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {PALETTES.map((p) => {
          const active = p.id === selectedId;
          const previewTokens = themeMode === 'light' ? p.light : p.dark;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                borderRadius: '12px',
                border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.1)',
                backgroundColor: active ? 'rgba(139,92,246,0.18)' : 'rgba(255,255,255,0.04)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer'
              }}
            >
              <span
                style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  background: previewTokens.grad,
                  border: '1px solid rgba(255,255,255,0.3)'
                }}
              />
              <span>{p.name}</span>
              <span
                style={{
                  fontSize: '10px',
                  padding: '2px 6px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: '#D1D5DB'
                }}
              >
                {p.tag}
              </span>
            </button>
          );
        })}
      </div>

      {/* Swatches */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '8px'
        }}
      >
        {swatches.map((sw) => (
          <div
            key={sw.label}
            style={{
              backgroundColor: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '10px',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                backgroundColor: sw.value,
                border: '1px solid rgba(255,255,255,0.2)',
                flexShrink: 0
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '11px', color: '#D1D5DB', fontWeight: 600 }}>{sw.label}</div>
              <div style={{ fontSize: '10px', color: '#9CA3AF', fontFamily: 'monospace' }}>{sw.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Palco isolado simulando a interface com a paleta selecionada */}
      <div
        data-testid="labex-palette-stage"
        style={{
          backgroundColor: tokens.bg,
          backgroundImage: tokens.bgArt,
          borderRadius: '18px',
          padding: viewportMode === 'mobile' ? '16px' : '24px',
          border: `1px solid ${tokens.cardBorder}`,
          color: tokens.ink,
          transition: 'all 0.25s ease'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '18px'
          }}
        >
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: tokens.primary
              }}
            >
              Prévia da superfície ({themeMode === 'light' ? 'Claro' : 'Escuro'})
            </div>
            <h4 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: 800, color: tokens.ink }}>
              Bom dia, Matheus
            </h4>
          </div>

          <button
            type="button"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 16px',
              borderRadius: '999px',
              border: 'none',
              background: tokens.grad,
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 8px 20px rgba(108, 92, 255, 0.35)'
            }}
          >
            <Sparkles size={14} />
            <span>Nova ação</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: viewportMode === 'mobile' ? '1fr' : 'repeat(3, minmax(0, 1fr))',
            gap: '12px'
          }}
        >
          {[
            { icon: CheckCircle2, label: 'Hábitos hoje', value: '5 / 6', progress: 83, accent: tokens.primary },
            { icon: Flame, label: 'Foco profundo', value: '50 min', progress: 65, accent: tokens.secondary },
            { icon: Droplets, label: 'Hidratação', value: '2.0 L', progress: 80, accent: tokens.primary }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{
                  backgroundColor: tokens.card,
                  backdropFilter: 'blur(16px)',
                  border: `1px solid ${tokens.cardBorder}`,
                  borderRadius: '14px',
                  padding: '14px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: `${item.accent}22`,
                      color: item.accent
                    }}
                  >
                    <Icon size={15} />
                  </span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: tokens.ink2 }}>{item.label}</span>
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: tokens.ink, marginBottom: '8px' }}>
                  {item.value}
                </div>
                <div
                  style={{
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: `${item.accent}24`,
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${item.progress}%`,
                      height: '100%',
                      borderRadius: '999px',
                      background: tokens.grad
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
