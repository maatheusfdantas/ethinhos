import React, { useState } from 'react';

const FONT_OPTIONS = [
  {
    id: 'inter',
    label: 'Inter (Oficial)',
    family: "'Inter', 'Segoe UI', system-ui, sans-serif",
    note: 'Fonte aprovada na proposta 12 — alta legibilidade em métricas e interface.'
  },
  {
    id: 'bricolage',
    label: 'Bricolage Grotesque',
    family: "'Bricolage Grotesque', 'Inter', sans-serif",
    note: 'Presente em public/fonts — traço mais expressivo para títulos e display.'
  },
  {
    id: 'system',
    label: 'System UI (Nativa)',
    family: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    note: 'Fonte nativa do sistema operacional (SF Pro no macOS), zero download.'
  }
];

export function TypographyLab({ themeMode = 'dark', viewportMode = 'desktop' }) {
  const [fontId, setFontId] = useState('inter');
  const [sampleText, setSampleText] = useState('Consistência diária constrói resultados extraordinários.');

  const isLight = themeMode === 'light';
  const font = FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Seletor de fontes */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {FONT_OPTIONS.map((f) => {
          const active = f.id === fontId;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFontId(f.id)}
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.1)',
                backgroundColor: active ? 'rgba(139,92,246,0.2)' : 'rgba(255,255,255,0.04)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer'
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Texto editável */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label style={{ fontSize: '11px', color: '#9CA3AF' }} htmlFor="labex-typography-sample">
          Texto de teste ao vivo:
        </label>
        <input
          id="labex-typography-sample"
          type="text"
          value={sampleText}
          onChange={(e) => setSampleText(e.target.value)}
          style={{
            padding: '9px 12px',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.12)',
            backgroundColor: 'rgba(255,255,255,0.05)',
            color: '#FFFFFF',
            fontSize: '13px',
            outline: 'none'
          }}
        />
      </div>

      <div style={{ fontSize: '12px', color: '#C4B5FD' }}>{font.note}</div>

      {/* Palco tipográfico */}
      <div
        style={{
          backgroundColor: isLight ? '#EEEBFA' : '#0C1020',
          borderRadius: '18px',
          padding: viewportMode === 'mobile' ? '16px' : '24px',
          border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.14)',
          fontFamily: font.family,
          color: isLight ? '#1B1836' : '#F1F0FA',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <div>
          <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: isLight ? '#67648A' : '#9A96B5' }}>
            Display / Hero · 28px · Bold (800)
          </div>
          <div style={{ fontSize: viewportMode === 'mobile' ? '22px' : '28px', fontWeight: 800, lineHeight: 1.2, marginTop: '4px' }}>
            {sampleText || 'Ethos'}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: isLight ? '#67648A' : '#9A96B5' }}>
            Título de Card · 16px · SemiBold (600)
          </div>
          <div style={{ fontSize: '16px', fontWeight: 600, marginTop: '4px' }}>
            {sampleText || 'Resumo da semana'}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: isLight ? '#67648A' : '#9A96B5' }}>
            Corpo · 14px · Regular (400)
          </div>
          <p style={{ fontSize: '14px', fontWeight: 400, lineHeight: 1.6, margin: '4px 0 0', color: isLight ? '#474466' : '#B8B5CE' }}>
            {sampleText} Acompanhe hábitos, sessões de foco e métricas de saúde em uma interface limpa e consistente.
          </p>
        </div>

        {/* Números tabulares */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: viewportMode === 'mobile' ? '1fr' : 'repeat(3, minmax(0, 1fr))',
            gap: '10px',
            paddingTop: '10px',
            borderTop: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.14)'
          }}
        >
          {[
            { label: 'Timer Pomodoro', val: '24:59' },
            { label: 'Vitalidade Média', val: '87.4%' },
            { label: 'Pontuação Semanal', val: '1.420 pts' }
          ].map((metric) => (
            <div
              key={metric.label}
              style={{
                backgroundColor: isLight ? 'rgba(255,255,255,0.75)' : 'rgba(33,29,59,0.7)',
                borderRadius: '12px',
                padding: '12px'
              }}
            >
              <div style={{ fontSize: '11px', color: isLight ? '#67648A' : '#9A96B5' }}>{metric.label}</div>
              <div style={{ fontSize: '22px', fontWeight: 800, fontVariantNumeric: 'tabular-nums', marginTop: '2px' }}>
                {metric.val}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
