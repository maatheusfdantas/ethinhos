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
  Layers,
  Moon,
  Music,
  Search,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Trophy,
  Users
} from 'lucide-react';

const ICON_ITEMS = [
  { name: 'CheckCircle2', module: 'Hábitos', icon: CheckCircle2 },
  { name: 'Calendar', module: 'Agenda', icon: Calendar },
  { name: 'Dumbbell', module: 'Treino', icon: Dumbbell },
  { name: 'Clock', module: 'Foco', icon: Clock },
  { name: 'Sprout', module: 'Cultivo', icon: Sprout },
  { name: 'Flame', module: 'Sequência', icon: Flame },
  { name: 'Droplets', module: 'Hidratação', icon: Droplets },
  { name: 'Moon', module: 'Sono', icon: Moon },
  { name: 'Sun', module: 'Tema', icon: Sun },
  { name: 'Heart', module: 'Saúde', icon: Heart },
  { name: 'BookOpen', module: 'Notas', icon: BookOpen },
  { name: 'Activity', module: 'Análise', icon: Activity },
  { name: 'Users', module: 'Comunidade', icon: Users },
  { name: 'Trophy', module: 'Conquistas', icon: Trophy },
  { name: 'Award', module: 'Badges', icon: Award },
  { name: 'Target', module: 'Metas', icon: Target },
  { name: 'Bell', module: 'Notificações', icon: Bell },
  { name: 'Music', module: 'Spotify', icon: Music },
  { name: 'Shield', module: 'Segurança', icon: Shield },
  { name: 'Sparkles', module: 'Destaque', icon: Sparkles },
  { name: 'Layers', module: 'Espaços', icon: Layers },
  { name: 'Compass', module: 'Explorar', icon: Compass },
  { name: 'FlaskConical', module: 'Labex', icon: FlaskConical }
];

const MODULE_ACCENTS = [
  { id: 'foco', label: 'Foco', color: '#7C3AED' },
  { id: 'habitos', label: 'Hábitos', color: '#16A34A' },
  { id: 'agenda', label: 'Agenda', color: '#2563EB' },
  { id: 'treino', label: 'Treino', color: '#EA580C' },
  { id: 'alim', label: 'Alimentação', color: '#DB2777' },
  { id: 'notas', label: 'Notas', color: '#D97706' },
  { id: 'agua', label: 'Água', color: '#0EA5E9' }
];

export function IconsLab({ themeMode = 'dark', viewportMode = 'desktop' }) {
  const [query, setQuery] = useState('');
  const [size, setSize] = useState(22);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [accent, setAccent] = useState(MODULE_ACCENTS[0].color);
  const [selectedName, setSelectedName] = useState('Sprout');

  const isLight = themeMode === 'light';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ICON_ITEMS;
    return ICON_ITEMS.filter(
      (item) => item.name.toLowerCase().includes(q) || item.module.toLowerCase().includes(q)
    );
  }, [query]);

  const selectedIcon = ICON_ITEMS.find((i) => i.name === selectedName) || ICON_ITEMS[0];
  const SelectedComp = selectedIcon.icon;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Controles */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '10px',
            padding: '7px 10px',
            flex: '1 1 180px'
          }}
        >
          <Search size={14} style={{ color: '#9CA3AF' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ícone ou módulo..."
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#FFFFFF',
              fontSize: '12px',
              width: '100%'
            }}
          />
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>Tamanho:</span>
          {[16, 20, 22, 28].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              style={{
                padding: '5px 8px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: size === s ? '#8B5CF6' : 'rgba(255,255,255,0.06)',
                color: size === s ? '#FFFFFF' : '#9CA3AF',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {s}px
            </button>
          ))}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>Traço:</span>
          {[1.5, 2, 2.5].map((sw) => (
            <button
              key={sw}
              type="button"
              onClick={() => setStrokeWidth(sw)}
              style={{
                padding: '5px 8px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: strokeWidth === sw ? '#8B5CF6' : 'rgba(255,255,255,0.06)',
                color: strokeWidth === sw ? '#FFFFFF' : '#9CA3AF',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {sw}
            </button>
          ))}
        </div>
      </div>

      {/* Cores de módulo */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
        <span style={{ fontSize: '11px', color: '#9CA3AF', marginRight: '4px' }}>Cor do módulo:</span>
        {MODULE_ACCENTS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setAccent(m.color)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 10px',
              borderRadius: '999px',
              border: accent === m.color ? `1px solid ${m.color}` : '1px solid rgba(255,255,255,0.08)',
              backgroundColor: accent === m.color ? `${m.color}24` : 'rgba(255,255,255,0.03)',
              color: '#E5E7EB',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: m.color }} />
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {/* Palco de visualização */}
      <div
        style={{
          backgroundColor: isLight ? '#EEEBFA' : '#0C1020',
          borderRadius: '18px',
          padding: viewportMode === 'mobile' ? '14px' : '20px',
          border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.14)'
        }}
      >
        {/* Destaque do ícone selecionado */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            padding: '12px 14px',
            borderRadius: '14px',
            backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(33,29,59,0.78)',
            border: isLight ? '1px solid rgba(62,50,130,0.12)' : '1px solid rgba(196,181,253,0.16)',
            marginBottom: '14px'
          }}
        >
          <span
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `${accent}22`,
              color: accent
            }}
          >
            <SelectedComp size={Math.max(size, 24)} strokeWidth={strokeWidth} />
          </span>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: isLight ? '#1B1836' : '#F1F0FA' }}>
              {selectedIcon.name}
            </div>
            <div style={{ fontSize: '12px', color: isLight ? '#474466' : '#B8B5CE' }}>
              Módulo sugerido: <strong>{selectedIcon.module}</strong> · Lucide SVG ({size}px, traço {strokeWidth})
            </div>
          </div>
        </div>

        {/* Grade de ícones */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              viewportMode === 'mobile' ? 'repeat(3, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(104px, 1fr))',
            gap: '8px'
          }}
        >
          {filtered.map((item) => {
            const Icon = item.icon;
            const active = item.name === selectedName;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => setSelectedName(item.name)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '12px 8px',
                  borderRadius: '12px',
                  backgroundColor: active
                    ? `${accent}22`
                    : isLight
                      ? 'rgba(255,255,255,0.74)'
                      : 'rgba(33,29,59,0.6)',
                  border: active
                    ? `1px solid ${accent}`
                    : isLight
                      ? '1px solid rgba(62,50,130,0.1)'
                      : '1px solid rgba(196,181,253,0.12)',
                  color: isLight ? '#1B1836' : '#F1F0FA',
                  cursor: 'pointer'
                }}
              >
                <Icon size={size} strokeWidth={strokeWidth} style={{ color: accent }} />
                <span style={{ fontSize: '11px', fontWeight: 600 }}>{item.module}</span>
                <span style={{ fontSize: '9px', color: isLight ? '#67648A' : '#9A96B5', fontFamily: 'monospace' }}>
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
