import React, { useState } from 'react';
import {
  LayoutGrid,
  CheckCircle2,
  Calendar,
  Dumbbell,
  Timer,
  StickyNote,
  TrendingUp,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { BrandMark } from '../../Nav';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Painel', Icon: LayoutGrid, color: '#7C5CFF' },
  { id: 'habits', label: 'Hábitos', Icon: CheckCircle2, color: '#16A34A' },
  { id: 'calendar', label: 'Agenda', Icon: Calendar, color: '#2563EB' },
  { id: 'workouts', label: 'Treino', Icon: Dumbbell, color: '#EA580C' },
  { id: 'focus', label: 'Foco', Icon: Timer, color: '#7C3AED' },
  { id: 'notes', label: 'Notas', Icon: StickyNote, color: '#D97706' },
  { id: 'telemetry', label: 'Análise', Icon: TrendingUp, color: '#4F46E5' }
];

const STAR_SPECKS = [
  { top: '12%', left: '22%', size: 2, opacity: 0.45 },
  { top: '18%', left: '74%', size: 2.5, opacity: 0.35 },
  { top: '28%', left: '62%', size: 1.8, opacity: 0.4 },
  { top: '42%', left: '18%', size: 2, opacity: 0.3 },
  { top: '55%', left: '78%', size: 2.2, opacity: 0.35 },
  { top: '68%', left: '34%', size: 1.8, opacity: 0.25 }
];

function CurvedNotch({ position, sheetBg }) {
  const isTop = position === 'top';
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        right: 0,
        [isTop ? 'top' : 'bottom']: '-18px',
        width: '18px',
        height: '18px',
        pointerEvents: 'none',
        background: `radial-gradient(circle at 0 ${isTop ? '0' : '100%'}, transparent 18px, ${sheetBg} 18.5px)`
      }}
    />
  );
}

export function SidebarCurvedLab({ themeMode = 'light', viewportMode = 'desktop' }) {
  const [activeId, setActiveId] = useState('workouts');
  const [viewMode, setViewMode] = useState('side-by-side'); // 'side-by-side' | 'interactive'
  const [collapsed, setCollapsed] = useState(false);
  const [iconStyle, setIconStyle] = useState('clean'); // 'clean' | 'module-color'

  const isLight = themeMode === 'light';

  // Tonalidade Ethos (roxo + azul) — sem verde
  const shellBackdrop = isLight
    ? 'linear-gradient(160deg, #312168 0%, #1C1542 48%, #0E0B22 100%)'
    : 'linear-gradient(160deg, #241754 0%, #120D2D 52%, #070514 100%)';

  const railGradient = isLight
    ? 'linear-gradient(180deg, #7C5CFF 0%, #5642CC 28%, #2E2178 62%, #140E33 100%)'
    : 'linear-gradient(180deg, #6D4DF2 0%, #4532A8 28%, #211759 62%, #0D0922 100%)';

  const sheetBg = isLight ? '#F7F5FE' : '#15132B';
  const sheetInk = isLight ? '#1B1836' : '#F1F0FA';
  const sheetInk2 = isLight ? '#57537A' : '#B8B5CE';

  const activeItem = NAV_ITEMS.find((i) => i.id === activeId) || NAV_ITEMS[0];

  const renderCollapsedRail = (interactiveToggle = false) => (
    <div
      style={{
        padding: '6px',
        borderRadius: '999px',
        background: 'rgba(255, 255, 255, 0.08)',
        border: '1px solid rgba(196, 181, 253, 0.28)',
        boxShadow: '0 22px 48px rgba(7, 4, 24, 0.45)',
        alignSelf: 'stretch',
        display: 'flex'
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '62px',
          minHeight: '430px',
          borderRadius: '999px',
          background: railGradient,
          padding: '12px 9px 18px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
          overflow: 'hidden',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.35)'
        }}
      >
        {STAR_SPECKS.map((sp, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: sp.top,
              left: sp.left,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              opacity: sp.opacity,
              pointerEvents: 'none'
            }}
          />
        ))}

        {/* Logo circular de vidro */}
        <button
          type="button"
          onClick={interactiveToggle ? () => setCollapsed(false) : undefined}
          title={interactiveToggle ? 'Expandir barra' : 'Ethos'}
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.42)',
            background: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.42), rgba(124,92,255,0.28))',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            marginBottom: '6px',
            cursor: interactiveToggle ? 'pointer' : 'default',
            boxShadow: '0 6px 16px rgba(15, 8, 48, 0.28)',
            position: 'relative',
            zIndex: 1
          }}
        >
          {interactiveToggle ? <ChevronRight size={18} /> : <BrandMark size={26} />}
        </button>

        {/* Itens circulares */}
        {NAV_ITEMS.map((item) => {
          const Icon = item.Icon;
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              style={{
                position: 'relative',
                zIndex: 1,
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                border: isActive ? 'none' : '1px solid rgba(255,255,255,0.12)',
                backgroundColor: isActive ? sheetBg : 'rgba(255,255,255,0.12)',
                color: isActive
                  ? iconStyle === 'module-color'
                    ? item.color
                    : sheetInk
                  : iconStyle === 'module-color'
                    ? '#FFFFFF'
                    : 'rgba(255,255,255,0.9)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: isActive ? '0 8px 20px rgba(10, 6, 32, 0.35)' : 'none',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
            >
              <Icon size={18} strokeWidth={2} />
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderExpandedShell = (interactiveToggle = false) => (
    <div
      style={{
        flex: 1,
        minWidth: viewportMode === 'mobile' ? '100%' : '320px',
        padding: '6px',
        borderRadius: '34px',
        background: 'rgba(255, 255, 255, 0.08)',
        border: '1px solid rgba(196, 181, 253, 0.28)',
        boxShadow: '0 24px 56px rgba(7, 4, 24, 0.48)'
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '210px minmax(0, 1fr)',
          minHeight: '430px',
          borderRadius: '28px',
          overflow: 'hidden',
          background: railGradient,
          position: 'relative'
        }}
      >
        {/* Partículas sutis no topo da barra */}
        {STAR_SPECKS.map((sp, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: sp.top,
              left: `calc(${sp.left} * 0.45)`,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              opacity: sp.opacity,
              pointerEvents: 'none'
            }}
          />
        ))}

        {/* Coluna da barra lateral expandida */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '14px 0 34px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Topo: Logo + botão recolher */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingRight: '14px',
              marginBottom: '8px'
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.42)',
                  background: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.42), rgba(124,92,255,0.28))',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  boxShadow: '0 6px 14px rgba(15, 8, 48, 0.24)'
                }}
              >
                <BrandMark size={24} />
              </span>
              <span style={{ fontSize: '15px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.02em' }}>
                ethos
              </span>
            </div>

            <button
              type="button"
              onClick={interactiveToggle ? () => setCollapsed(true) : undefined}
              title={interactiveToggle ? 'Recolher barra' : 'Recolher'}
              aria-label="Recolher barra lateral"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.2)',
                backgroundColor: 'rgba(255,255,255,0.16)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: interactiveToggle ? 'pointer' : 'default'
              }}
            >
              <ChevronLeft size={15} />
            </button>
          </div>

          {/* Lista de abas com indicador deslizante vertical */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '46px',
                borderRadius: '999px 0 0 999px',
                backgroundColor: sheetBg,
                transform: `translateY(${NAV_ITEMS.findIndex((i) => i.id === activeId) * 54}px)`,
                transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                pointerEvents: 'none',
                zIndex: 0
              }}
            >
              <CurvedNotch position="top" sheetBg={sheetBg} />
              <CurvedNotch position="bottom" sheetBg={sheetBg} />
            </span>

            {NAV_ITEMS.map((item) => {
              const Icon = item.Icon;
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    height: '46px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '0 14px',
                    marginRight: isActive ? '0px' : '14px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: isActive ? 'transparent' : 'rgba(255, 255, 255, 0.11)',
                    color: isActive ? sheetInk : 'rgba(255, 255, 255, 0.92)',
                    fontSize: '13px',
                    fontWeight: isActive ? 750 : 560,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'color 180ms ease, background-color 180ms ease'
                  }}
                >
                  <span
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '8px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor:
                        iconStyle === 'module-color'
                          ? isActive
                            ? `${item.color}20`
                            : 'rgba(255,255,255,0.16)'
                          : 'transparent',
                      color:
                        iconStyle === 'module-color'
                          ? isActive
                            ? item.color
                            : '#FFFFFF'
                          : isActive
                            ? sheetInk
                            : '#FFFFFF'
                    }}
                  >
                    <Icon size={17} strokeWidth={2} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Folha de conteúdo fundida com a aba ativa */}
        <div
          style={{
            backgroundColor: sheetBg,
            margin: '0',
            borderRadius: '0 28px 28px 0',
            padding: '22px',
            color: sheetInk,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div
              style={{
                fontSize: '10px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#7C5CFF'
              }}
            >
              Aba ativa conectada
            </div>
            <h4 style={{ margin: '4px 0 6px', fontSize: '19px', fontWeight: 800 }}>{activeItem.label}</h4>
            <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.5, color: sheetInk2 }}>
              Clique em qualquer item na barra lateral roxa ao lado para ver o recorte curvo acompanhar a aba selecionada.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '10px',
              marginTop: '18px'
            }}
          >
            {[
              { label: 'Progresso hoje', val: '78%' },
              { label: 'Foco acumulado', val: '50 min' }
            ].map((k) => (
              <div
                key={k.label}
                style={{
                  padding: '12px',
                  borderRadius: '14px',
                  backgroundColor: isLight ? '#FFFFFF' : 'rgba(33, 29, 59, 0.72)',
                  border: isLight ? '1px solid rgba(62,50,130,0.09)' : '1px solid rgba(196,181,253,0.14)'
                }}
              >
                <div style={{ fontSize: '11px', color: sheetInk2 }}>{k.label}</div>
                <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '2px' }}>{k.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Controles de visualização */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {[
            { id: 'side-by-side', label: 'Lado a lado (Recolhida + Expandida)' },
            { id: 'interactive', label: 'Modo Interativo (Abrir/Recolher)' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              style={{
                padding: '7px 12px',
                borderRadius: '999px',
                border: viewMode === m.id ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.1)',
                backgroundColor: viewMode === m.id ? 'rgba(139,92,246,0.22)' : 'rgba(255,255,255,0.04)',
                color: viewMode === m.id ? '#FFFFFF' : '#D1D5DB',
                fontSize: '12px',
                fontWeight: viewMode === m.id ? 700 : 500,
                cursor: 'pointer'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>Ícones:</span>
          {[
            { id: 'clean', label: 'Limpo (Ref.)' },
            { id: 'module-color', label: 'Cor do módulo' }
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setIconStyle(st.id)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: iconStyle === st.id ? '#8B5CF6' : 'rgba(255,255,255,0.06)',
                color: iconStyle === st.id ? '#FFFFFF' : '#9CA3AF',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Palco escuro/roxo destacando a barra */}
      <div
        data-testid="labex-sidebar-curved-stage"
        style={{
          background: shellBackdrop,
          borderRadius: '22px',
          padding: viewportMode === 'mobile' ? '14px' : '24px',
          border: '1px solid rgba(196, 181, 253, 0.2)',
          display: 'flex',
          flexWrap: viewportMode === 'mobile' ? 'wrap' : 'nowrap',
          alignItems: 'stretch',
          justifyContent: 'center',
          gap: '20px'
        }}
      >
        {viewMode === 'side-by-side' ? (
          <>
            {renderCollapsedRail(false)}
            {renderExpandedShell(false)}
          </>
        ) : collapsed ? (
          renderCollapsedRail(true)
        ) : (
          renderExpandedShell(true)
        )}
      </div>
    </div>
  );
}
