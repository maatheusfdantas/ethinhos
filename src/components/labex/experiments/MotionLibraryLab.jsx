import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
  Dumbbell,
  Flame,
  FlaskConical,
  Heart,
  Lock,
  Moon,
  Music,
  Play,
  Pause,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Target,
  Trophy,
  Users,
  Zap
} from 'lucide-react';
import './motion-library.css';
import {
  MOTION_CATEGORIES,
  MOTION_LIBRARY,
  loadMotionFavorites,
  toggleMotionFavorite
} from './motionCatalog';

const ICON_MAP = {
  Activity,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
  Dumbbell,
  Flame,
  FlaskConical,
  Heart,
  Lock,
  Moon,
  Music,
  RefreshCw,
  Rocket,
  Send,
  Settings,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Trophy,
  Users,
  Zap
};

const BG_GRADIENTS = {
  aurora: 'linear-gradient(125deg, #7C5CFF, #4F8BFF, #EC4899, #7C5CFF)',
  sunset: 'linear-gradient(125deg, #F59E0B, #EC4899, #7C3AED, #F59E0B)',
  ocean: 'linear-gradient(125deg, #0EA5E9, #2563EB, #14B8A6, #0EA5E9)',
  forest: 'linear-gradient(125deg, #16A34A, #10B981, #0D9488, #16A34A)'
};

function MotionPreview({ item, isLight }) {
  const animStyle = {
    animationName: item.anim,
    '--mlx-dur': item.dur
  };

  if (item.visual === 'box') {
    return (
      <div
        className="mlx-anim"
        style={{
          ...animStyle,
          width: '46px',
          height: '46px',
          borderRadius: '14px',
          background: `linear-gradient(145deg, ${item.accent}cc, ${item.accent})`,
          boxShadow: `0 8px 18px ${item.accent}44`,
          border: '1px solid rgba(255,255,255,0.35)'
        }}
      />
    );
  }

  if (item.visual === 'text') {
    const isGrad = item.extra?.gradient || item.extra?.shimmer;
    const isType = item.extra?.type;
    const isUnderline = item.extra?.underline;
    return (
      <div style={{ overflow: 'hidden', maxWidth: '100%', textAlign: 'center' }}>
        <span
          className="mlx-anim"
          style={{
            ...animStyle,
            display: 'inline-block',
            fontSize: '15px',
            fontWeight: 800,
            whiteSpace: 'nowrap',
            overflow: isType ? 'hidden' : 'visible',
            borderRight: isType ? `2px solid ${item.accent}` : 'none',
            backgroundImage: isGrad
              ? `linear-gradient(90deg, ${item.accent}, #60A5FA, #EC4899, ${item.accent})`
              : isUnderline
                ? `linear-gradient(${item.accent}, ${item.accent})`
                : 'none',
            backgroundSize: isGrad ? '220% auto' : isUnderline ? '0% 2px' : undefined,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: isUnderline ? '0 100%' : undefined,
            WebkitBackgroundClip: isGrad ? 'text' : undefined,
            color: isGrad ? 'transparent' : isLight ? '#1B1836' : '#F1F0FA',
            paddingBottom: isUnderline ? '2px' : 0
          }}
        >
          Ethos Motion
        </span>
      </div>
    );
  }

  if (item.visual === 'transition') {
    return (
      <div
        style={{
          width: '96px',
          height: '54px',
          borderRadius: '12px',
          backgroundColor: isLight ? 'rgba(62,50,130,0.08)' : 'rgba(255,255,255,0.06)',
          border: isLight ? '1px dashed rgba(62,50,130,0.2)' : '1px dashed rgba(255,255,255,0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: '6px'
        }}
      >
        <div
          className="mlx-anim"
          style={{
            ...animStyle,
            width: '100%',
            height: '100%',
            borderRadius: '8px',
            background: `linear-gradient(135deg, ${item.accent}, #4F8BFF)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            fontSize: '10px',
            fontWeight: 800
          }}
        >
          TELA
        </div>
      </div>
    );
  }

  if (item.visual === 'loader') {
    const kind = item.extra?.kind || 'ring';
    if (kind === 'ring' || kind === 'dual') {
      return (
        <div
          className="mlx-anim"
          style={{
            ...animStyle,
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            border: `3px solid ${item.accent}33`,
            borderTopColor: item.accent,
            borderBottomColor: kind === 'dual' ? '#60A5FA' : `${item.accent}33`
          }}
        />
      );
    }
    if (kind === 'dots') {
      return (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {[0, 0.16, 0.32].map((d, i) => (
            <span
              key={i}
              className="mlx-anim"
              style={{
                ...animStyle,
                animationDelay: `${d}s`,
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: item.accent
              }}
            />
          ))}
        </div>
      );
    }
    if (kind === 'bars' || kind === 'eq') {
      const n = kind === 'eq' ? 5 : 4;
      return (
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center', height: '28px' }}>
          {Array.from({ length: n }).map((_, i) => (
            <span
              key={i}
              className="mlx-anim"
              style={{
                ...animStyle,
                animationDelay: `${i * 0.12}s`,
                width: '5px',
                height: '24px',
                borderRadius: '999px',
                backgroundColor: item.accent
              }}
            />
          ))}
        </div>
      );
    }
    if (kind === 'skeleton') {
      return (
        <div
          className="mlx-anim"
          style={{
            ...animStyle,
            width: '96px',
            height: '22px',
            borderRadius: '8px',
            backgroundImage: `linear-gradient(90deg, ${item.accent}22 25%, ${item.accent}66 50%, ${item.accent}22 75%)`,
            backgroundSize: '200% 100%'
          }}
        />
      );
    }
    if (kind === 'bar') {
      return (
        <div style={{ width: '96px', height: '8px', borderRadius: '999px', background: `${item.accent}28`, overflow: 'hidden' }}>
          <div
            className="mlx-anim"
            style={{
              ...animStyle,
              width: '42%',
              height: '100%',
              borderRadius: '999px',
              background: `linear-gradient(90deg, ${item.accent}, #60A5FA)`
            }}
          />
        </div>
      );
    }
    if (kind === 'radar') {
      return (
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            border: `2px solid ${item.accent}44`,
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div
            className="mlx-anim"
            style={{
              ...animStyle,
              position: 'absolute',
              inset: 0,
              background: `conic-gradient(from 0deg, ${item.accent}, transparent 120deg)`
            }}
          />
        </div>
      );
    }
    if (kind === 'liquid') {
      return (
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            border: `2px solid ${item.accent}`,
            overflow: 'hidden',
            position: 'relative'
          }}
        >
          <div
            className="mlx-anim"
            style={{
              ...animStyle,
              position: 'absolute',
              inset: 0,
              backgroundColor: item.accent
            }}
          />
        </div>
      );
    }
    if (kind === 'orbit') {
      return (
        <div
          className="mlx-anim"
          style={{
            ...animStyle,
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            border: `1.5px dashed ${item.accent}66`,
            position: 'relative'
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              left: '50%',
              marginLeft: '-4px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: item.accent
            }}
          />
        </div>
      );
    }
    return (
      <div
        className="mlx-anim"
        style={{
          ...animStyle,
          width: '28px',
          height: '28px',
          borderRadius: kind === 'cube' ? '7px' : '50%',
          backgroundColor: item.accent
        }}
      />
    );
  }

  if (item.visual === 'icon') {
    const Icon = ICON_MAP[item.extra?.icon] || Sparkles;
    return (
      <span
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '14px',
          backgroundColor: `${item.accent}22`,
          color: item.accent,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Icon size={22} className="mlx-anim" style={animStyle} />
      </span>
    );
  }

  if (item.visual === 'button') {
    const isSheen = item.extra?.sheen;
    const isGradFlow = item.extra?.gradFlow;
    return (
      <div
        className={isSheen ? '' : 'mlx-anim'}
        style={{
          ...(isSheen ? {} : animStyle),
          position: 'relative',
          overflow: 'hidden',
          padding: '8px 16px',
          borderRadius: '999px',
          background: isGradFlow
            ? `linear-gradient(90deg, ${item.accent}, #4F8BFF, #EC4899, ${item.accent})`
            : `linear-gradient(90deg, ${item.accent}, #5B8CFF)`,
          backgroundSize: isGradFlow ? '220% 100%' : undefined,
          color: '#FFFFFF',
          fontSize: '11px',
          fontWeight: 700,
          boxShadow: `0 6px 16px ${item.accent}40`
        }}
      >
        {isSheen && (
          <span
            className="mlx-anim"
            style={{
              ...animStyle,
              position: 'absolute',
              inset: 0,
              width: '40%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)'
            }}
          />
        )}
        <span style={{ position: 'relative' }}>Ação</span>
      </div>
    );
  }

  if (item.visual === 'bg') {
    const bgType = item.extra?.bgType || 'aurora';
    if (BG_GRADIENTS[bgType]) {
      return (
        <div
          className="mlx-anim"
          style={{
            ...animStyle,
            width: '104px',
            height: '52px',
            borderRadius: '12px',
            backgroundImage: BG_GRADIENTS[bgType],
            backgroundSize: '220% 220%'
          }}
        />
      );
    }
    if (bgType === 'scan' || bgType === 'beam') {
      return (
        <div
          style={{
            width: '104px',
            height: '52px',
            borderRadius: '12px',
            background: '#0F1024',
            position: 'relative',
            overflow: 'hidden',
            border: `1px solid ${item.accent}44`
          }}
        >
          <span
            className="mlx-anim"
            style={{
              ...animStyle,
              position: 'absolute',
              inset: 0,
              height: bgType === 'scan' ? '14px' : '100%',
              width: bgType === 'beam' ? '34px' : '100%',
              background: `linear-gradient(${bgType === 'scan' ? '180deg' : '90deg'}, transparent, ${item.accent}, transparent)`
            }}
          />
        </div>
      );
    }
    if (bgType === 'conic') {
      return (
        <div
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            overflow: 'hidden',
            position: 'relative'
          }}
        >
          <div
            className="mlx-anim"
            style={{
              ...animStyle,
              position: 'absolute',
              inset: 0,
              background: `conic-gradient(${item.accent}, #4F8BFF, #EC4899, ${item.accent})`
            }}
          />
        </div>
      );
    }
    return (
      <div
        className="mlx-anim"
        style={{
          ...animStyle,
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${item.accent}, transparent 70%)`
        }}
      />
    );
  }

  // badge / gamification
  const isSheen = item.extra?.sheen;
  return (
    <div
      className={isSheen ? '' : 'mlx-anim'}
      style={{
        ...(isSheen ? {} : animStyle),
        position: 'relative',
        overflow: 'hidden',
        padding: '7px 13px',
        borderRadius: '999px',
        backgroundColor: `${item.accent}24`,
        border: `1.5px solid ${item.accent}`,
        color: item.accent,
        fontSize: '11px',
        fontWeight: 800,
        letterSpacing: '0.04em'
      }}
    >
      {isSheen && (
        <span
          className="mlx-anim"
          style={{
            ...animStyle,
            position: 'absolute',
            inset: 0,
            width: '45%',
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)'
          }}
        />
      )}
      <span style={{ position: 'relative' }}>{item.extra?.label || 'XP'}</span>
    </div>
  );
}

export function MotionLibraryLab({ themeMode = 'dark', viewportMode = 'desktop' }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [speed, setSpeed] = useState(1);
  const [hoverOnly, setHoverOnly] = useState(false);
  const [paused, setPaused] = useState(false);
  const [favorites, setFavorites] = useState(() => loadMotionFavorites());
  const [visibleLimit, setVisibleLimit] = useState(36);

  const isLight = themeMode === 'light';

  const counts = useMemo(() => {
    const map = { all: MOTION_LIBRARY.length, favs: favorites.length };
    for (const item of MOTION_LIBRARY) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [favorites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOTION_LIBRARY.filter((item) => {
      if (category === 'favs' && !favorites.includes(item.id)) return false;
      if (category !== 'all' && category !== 'favs' && item.category !== category) return false;
      if (q) {
        const hay = `${item.name} ${item.id} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, query, favorites]);

  const shown = filtered.slice(0, visibleLimit);

  const handleToggleFav = (id) => {
    setFavorites(toggleMotionFavorite(id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Barra de busca + controles de reprodução */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '10px', padding: '7px 10px', flex: '1 1 220px'
          }}
        >
          <Search size={14} style={{ color: '#9CA3AF' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setVisibleLimit(36); }}
            placeholder={`Buscar entre ${MOTION_LIBRARY.length} animações (ex.: sino, loader, texto, xp)...`}
            style={{ background: 'transparent', border: 'none', outline: 'none', color: '#FFFFFF', fontSize: '12px', width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>Velocidade:</span>
          {[0.5, 1, 1.5, 2].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              style={{
                padding: '5px 8px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                backgroundColor: speed === sp ? '#8B5CF6' : 'rgba(255,255,255,0.06)',
                color: speed === sp ? '#FFFFFF' : '#9CA3AF', fontSize: '11px', fontWeight: 700
              }}
            >
              {sp}x
            </button>
          ))}

          <button
            type="button"
            onClick={() => setHoverOnly((v) => !v)}
            style={{
              padding: '5px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.12)',
              backgroundColor: hoverOnly ? 'rgba(139,92,246,0.22)' : 'rgba(255,255,255,0.04)',
              color: hoverOnly ? '#E9D5FF' : '#D1D5DB', fontSize: '11px', fontWeight: 600, cursor: 'pointer'
            }}
          >
            {hoverOnly ? 'Modo: Só no hover' : 'Modo: Loop contínuo'}
          </button>

          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              padding: '5px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.12)',
              backgroundColor: paused ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
              color: paused ? '#FBBF24' : '#D1D5DB', fontSize: '11px', fontWeight: 600, cursor: 'pointer'
            }}
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
            <span>{paused ? 'Retomar' : 'Pausar'}</span>
          </button>
        </div>
      </div>

      {/* Categorias com contador real */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {MOTION_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => { setCategory(cat.id); setVisibleLimit(cat.id === 'all' ? 36 : 100); }}
              style={{
                padding: '6px 11px', borderRadius: '999px', cursor: 'pointer',
                border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.08)',
                backgroundColor: active ? '#8B5CF6' : 'rgba(255,255,255,0.04)',
                color: active ? '#FFFFFF' : '#D1D5DB', fontSize: '11.5px', fontWeight: active ? 700 : 500
              }}
            >
              {cat.label} ({counts[cat.id] || 0})
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => { setCategory('favs'); setVisibleLimit(250); }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            padding: '6px 11px', borderRadius: '999px', cursor: 'pointer',
            border: category === 'favs' ? '1px solid #F59E0B' : '1px solid rgba(255,255,255,0.08)',
            backgroundColor: category === 'favs' ? 'rgba(245,158,11,0.22)' : 'rgba(255,255,255,0.04)',
            color: category === 'favs' ? '#FBBF24' : '#D1D5DB', fontSize: '11.5px', fontWeight: 700
          }}
        >
          <Star size={12} />
          <span>Favoritas ({counts.favs})</span>
        </button>
      </div>

      {/* Grade de Animações */}
      <div
        data-testid="labex-motion-library-stage"
        className={`mlx-stage${hoverOnly ? ' mlx-hover-only' : ''}`}
        style={{
          '--mlx-speed': speed,
          '--mlx-play': paused ? 'paused' : 'running',
          backgroundColor: isLight ? '#EEEBFA' : '#0C1020',
          borderRadius: '18px',
          padding: viewportMode === 'mobile' ? '12px' : '18px',
          border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.14)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', fontSize: '11.5px', color: isLight ? '#57537A' : '#9A96B5' }}>
          <span>Exibindo <strong>{shown.length}</strong> de <strong>{filtered.length}</strong> animações (total na biblioteca: <strong>{MOTION_LIBRARY.length}</strong>)</span>
          <span>Clique na estrela para favoritar</span>
        </div>

        {shown.length === 0 ? (
          <div style={{ padding: '28px', textAlign: 'center', fontSize: '13px', color: isLight ? '#57537A' : '#9A96B5' }}>
            Nenhuma animação encontrada para esse filtro.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                viewportMode === 'mobile' ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(156px, 1fr))',
              gap: '10px'
            }}
          >
            {shown.map((item) => {
              const isFav = favorites.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="mlx-card"
                  style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    borderRadius: '14px',
                    padding: '12px 10px 10px',
                    backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(25,22,46,0.78)',
                    border: isFav
                      ? '1px solid #F59E0B'
                      : isLight
                        ? '1px solid rgba(62,50,130,0.1)'
                        : '1px solid rgba(196,181,253,0.12)'
                  }}
                >
                  <button
                    type="button"
                    aria-label={isFav ? `Remover ${item.name} dos favoritos` : `Favoritar ${item.name}`}
                    onClick={() => handleToggleFav(item.id)}
                    style={{
                      position: 'absolute', top: '8px', right: '8px',
                      background: 'none', border: 0, cursor: 'pointer', padding: '2px',
                      color: isFav ? '#F59E0B' : isLight ? '#9CA3AF' : '#6B7280'
                    }}
                  >
                    <Star size={13} fill={isFav ? '#F59E0B' : 'none'} />
                  </button>

                  <div
                    style={{
                      height: '74px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden'
                    }}
                  >
                    <MotionPreview item={item} isLight={isLight} />
                  </div>

                  <div style={{ marginTop: '6px', textAlign: 'center' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: isLight ? '#1B1836' : '#F1F0FA', lineHeight: 1.2 }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '9.5px', color: isLight ? '#67648A' : '#9A96B5', fontFamily: 'monospace', marginTop: '2px' }}>
                      {item.id}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {shown.length < filtered.length && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '16px' }}>
            <button
              type="button"
              onClick={() => setVisibleLimit((v) => v + 48)}
              style={{
                padding: '8px 16px', borderRadius: '999px', border: 'none',
                background: 'linear-gradient(90deg, #8B6CFF, #5B8CFF)', color: '#FFFFFF',
                fontSize: '12px', fontWeight: 700, cursor: 'pointer'
              }}
            >
              Carregar mais (+48)
            </button>
            <button
              type="button"
              onClick={() => setVisibleLimit(filtered.length)}
              style={{
                padding: '8px 16px', borderRadius: '999px',
                border: isLight ? '1px solid rgba(62,50,130,0.2)' : '1px solid rgba(255,255,255,0.16)',
                background: 'transparent', color: isLight ? '#1B1836' : '#E5E7EB',
                fontSize: '12px', fontWeight: 600, cursor: 'pointer'
              }}
            >
              Mostrar todas ({filtered.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
