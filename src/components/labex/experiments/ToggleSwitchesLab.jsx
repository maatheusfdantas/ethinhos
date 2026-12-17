import React, { useMemo, useState } from 'react';
import {
  Check,
  Lightbulb,
  Lock,
  Moon,
  Plane,
  Power,
  RotateCw,
  Search,
  Star,
  Sun,
  ToggleLeft,
  ToggleRight,
  Unlock,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import './toggle-switches.css';

const FAV_STORAGE_KEY = 'ethos_labex_toggles_fav_v1';

const TOGGLE_ITEMS = [
  { id: 1, key: 'day-night', name: 'Day & Night', hint: 'Tema claro / escuro', onLabel: 'Noite', offLabel: 'Dia' },
  { id: 2, key: 'stretchy-knob', name: 'Stretchy Knob', hint: 'Elástico ao deslizar', onLabel: 'Ligado', offLabel: 'Desligado' },
  { id: 3, key: 'neumorphic', name: 'Neumorphic', hint: 'Soft UI com LED', onLabel: 'Ativo', offLabel: 'Inativo' },
  { id: 4, key: 'on-off', name: 'ON/OFF label', hint: 'Leitura direta', onLabel: 'ON', offLabel: 'OFF' },
  { id: 5, key: 'check-cross', name: 'Check & Cross', hint: 'Confirmação rápida', onLabel: 'Sim', offLabel: 'Não' },
  { id: 6, key: 'liquid-blob', name: 'Liquid Blob', hint: 'Efeito viscoso orgânico', onLabel: 'Ligado', offLabel: 'Desligado' },
  { id: 7, key: '3d-rocker', name: '3D Rocker', hint: 'Gangorra física 3D', onLabel: 'I (ON)', offLabel: 'O (OFF)' },
  { id: 8, key: 'light-bulb', name: 'Light Bulb', hint: 'Foco / modo luz', onLabel: 'Acesa', offLabel: 'Apagada' },
  { id: 9, key: 'lock-switch', name: 'Lock Switch', hint: 'Privacidade / trava', onLabel: 'Trancado', offLabel: 'Aberto' },
  { id: 10, key: 'mute-switch', name: 'Mute Switch', hint: 'Som e notificações', onLabel: 'Com som', offLabel: 'Mudo' },
  { id: 11, key: 'emoji-mood', name: 'Emoji Mood', hint: 'Humor e gamificação', onLabel: 'Animado', offLabel: 'Calmo' },
  { id: 12, key: 'neon-glow', name: 'Neon Glow', hint: 'Destaque noturno', onLabel: 'Neon ON', offLabel: 'Apagado' },
  { id: 13, key: 'brutalist-block', name: 'Brutalist Block', hint: 'Contraste forte', onLabel: 'Ativo', offLabel: 'Inativo' },
  { id: 14, key: 'billing-switch', name: 'Billing Switch', hint: 'Planos / períodos', onLabel: 'Anual', offLabel: 'Mensal' },
  { id: 15, key: 'bouncy-ball', name: 'Bouncy Ball', hint: 'Salto com física', onLabel: 'Ligado', offLabel: 'Desligado' },
  { id: 16, key: 'airplane-mode', name: 'Airplane Mode', hint: 'Modo foco / offline', onLabel: 'Em voo', offLabel: 'Normal' },
  { id: 17, key: 'power-ring', name: 'Power Ring', hint: 'Botão de energia', onLabel: 'Ligado', offLabel: 'Standby' },
  { id: 18, key: 'dot-expand', name: 'Dot Expand', hint: 'Preenchimento radial', onLabel: 'Expandido', offLabel: 'Ponto' },
  { id: 19, key: 'theme-reveal', name: 'Theme Reveal', hint: 'Onda de tema', onLabel: 'Escuro', offLabel: 'Claro' },
  { id: 20, key: 'flip-card', name: 'Flip Card Switch', hint: 'Giro 3D frente/verso', onLabel: 'ON', offLabel: 'OFF' }
];

function loadFavs() {
  try {
    const raw = window.localStorage.getItem(FAV_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ToggleSwitchesLab({ themeMode = 'light' }) {
  const [states, setStates] = useState(() =>
    TOGGLE_ITEMS.reduce((acc, item, idx) => {
      acc[item.key] = idx % 3 === 0;
      return acc;
    }, {})
  );
  const [animDir, setAnimDir] = useState({});
  const [favs, setFavs] = useState(loadFavs);
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [query, setQuery] = useState('');

  const toggleOne = (key) => {
    setStates((prev) => {
      const nextVal = !prev[key];
      setAnimDir((d) => ({ ...d, [key]: nextVal ? 'anim-on' : 'anim-off' }));
      return { ...prev, [key]: nextVal };
    });
  };

  const setAll = (val) => {
    setStates(
      TOGGLE_ITEMS.reduce((acc, item) => {
        acc[item.key] = val;
        return acc;
      }, {})
    );
    setAnimDir(
      TOGGLE_ITEMS.reduce((acc, item) => {
        acc[item.key] = val ? 'anim-on' : 'anim-off';
        return acc;
      }, {})
    );
  };

  const invertAll = () => {
    setStates((prev) => {
      const next = {};
      const dirs = {};
      for (const item of TOGGLE_ITEMS) {
        next[item.key] = !prev[item.key];
        dirs[item.key] = next[item.key] ? 'anim-on' : 'anim-off';
      }
      setAnimDir(dirs);
      return next;
    });
  };

  const toggleFav = (key) => {
    setFavs((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        window.localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora falhas de storage
      }
      return next;
    });
  };

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOGGLE_ITEMS.filter((item) => {
      if (onlyFavs && !favs.includes(item.key)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        String(item.id).padStart(2, '0').includes(q)
      );
    });
  }, [onlyFavs, favs, query]);

  const activeCount = useMemo(
    () => TOGGLE_ITEMS.filter((i) => states[i.key]).length,
    [states]
  );

  const renderSwitch = (item) => {
    const on = Boolean(states[item.key]);
    const dir = animDir[item.key] || '';
    const common = {
      type: 'button',
      role: 'switch',
      'aria-checked': on,
      'aria-label': item.name,
      onClick: () => toggleOne(item.key)
    };

    switch (item.key) {
      case 'day-night':
        return (
          <button {...common} className={`tsl-sw tsl-daynight ${on ? 'on' : ''}`}>
            <span className="dn-stars" aria-hidden="true">
              <span className="dn-star" style={{ width: 3, height: 3, top: 2, left: 4 }} />
              <span className="dn-star" style={{ width: 2, height: 2, top: 12, left: 12 }} />
              <span className="dn-star" style={{ width: 2.5, height: 2.5, top: 5, left: 18 }} />
            </span>
            <span className="dn-cloud" aria-hidden="true" />
            <span className="dn-knob" aria-hidden="true">
              <span className="dn-crater" style={{ width: 6, height: 6, top: 7, left: 8 }} />
              <span className="dn-crater" style={{ width: 4, height: 4, top: 16, left: 16 }} />
            </span>
          </button>
        );

      case 'stretchy-knob':
        return (
          <button {...common} className={`tsl-sw tsl-stretchy ${on ? 'on' : ''} ${dir}`}>
            <span className="st-knob" aria-hidden="true" />
          </button>
        );

      case 'neumorphic':
        return (
          <button {...common} className={`tsl-sw tsl-neuro ${on ? 'on' : ''}`}>
            <span className="nm-knob" aria-hidden="true">
              <span className="nm-led" />
            </span>
          </button>
        );

      case 'on-off':
        return (
          <button {...common} className={`tsl-sw tsl-onoff ${on ? 'on' : ''}`}>
            <span className="oo-txt oo-on">ON</span>
            <span className="oo-txt oo-off">OFF</span>
            <span className="oo-knob" aria-hidden="true" />
          </button>
        );

      case 'check-cross':
        return (
          <button {...common} className={`tsl-sw tsl-checkcross ${on ? 'on' : ''}`}>
            <span className="cc-knob" aria-hidden="true">
              {on ? <Check size={17} strokeWidth={3} /> : <X size={17} strokeWidth={3} />}
            </span>
          </button>
        );

      case 'liquid-blob':
        return (
          <button {...common} className={`tsl-sw tsl-liquid ${on ? 'on' : ''}`}>
            <span className="lq-layer" aria-hidden="true">
              <span className="lq-trail" />
              <span className="lq-dot" />
            </span>
          </button>
        );

      case '3d-rocker':
        return (
          <div className="tsl-rocker-wrap">
            <button {...common} className={`tsl-sw tsl-rocker ${on ? 'on' : ''}`}>
              <span className="rk-plate" aria-hidden="true">
                <span>O</span>
                <span>I</span>
              </span>
            </button>
          </div>
        );

      case 'light-bulb':
        return (
          <button {...common} className={`tsl-sw tsl-bulb ${on ? 'on' : ''}`}>
            <span className="lb-knob" aria-hidden="true">
              <Lightbulb size={17} strokeWidth={2.2} />
            </span>
          </button>
        );

      case 'lock-switch':
        return (
          <button {...common} className={`tsl-sw tsl-lock ${on ? 'on' : ''}`}>
            <span className="lk-knob" aria-hidden="true">
              {on ? <Lock size={16} strokeWidth={2.3} /> : <Unlock size={16} strokeWidth={2.3} />}
            </span>
          </button>
        );

      case 'mute-switch':
        return (
          <button {...common} className={`tsl-sw tsl-mute ${on ? 'on' : ''}`}>
            <span className="mt-knob" aria-hidden="true">
              {on ? <Volume2 size={16} strokeWidth={2.2} /> : <VolumeX size={16} strokeWidth={2.2} />}
            </span>
          </button>
        );

      case 'emoji-mood':
        return (
          <button {...common} className={`tsl-sw tsl-emoji ${on ? 'on' : ''}`}>
            <span className="em-knob" aria-hidden="true">
              {on ? '😄' : '😴'}
            </span>
          </button>
        );

      case 'neon-glow':
        return (
          <button {...common} className={`tsl-sw tsl-neon ${on ? 'on' : ''}`}>
            <span className="nn-knob" aria-hidden="true" />
          </button>
        );

      case 'brutalist-block':
        return (
          <button {...common} className={`tsl-sw tsl-brutal ${on ? 'on' : ''}`}>
            <span className="br-knob" aria-hidden="true" />
          </button>
        );

      case 'billing-switch':
        return (
          <button {...common} className={`tsl-sw tsl-billing ${on ? 'on' : ''}`}>
            <span className="bl-pill" aria-hidden="true" />
            <span className="bl-opt m">Mensal</span>
            <span className="bl-opt y">Anual -20%</span>
          </button>
        );

      case 'bouncy-ball':
        return (
          <button {...common} className={`tsl-sw tsl-bouncy ${on ? 'on' : ''} ${dir}`}>
            <span className="bb-ball" aria-hidden="true" />
          </button>
        );

      case 'airplane-mode':
        return (
          <button {...common} className={`tsl-sw tsl-plane ${on ? 'on' : ''}`}>
            <span className="pl-trail" aria-hidden="true" />
            <span className="pl-knob" aria-hidden="true">
              <Plane size={16} strokeWidth={2.2} />
            </span>
          </button>
        );

      case 'power-ring':
        return (
          <button {...common} className={`tsl-sw tsl-power ${on ? 'on' : ''}`}>
            <Power size={22} strokeWidth={2.4} />
          </button>
        );

      case 'dot-expand':
        return (
          <button {...common} className={`tsl-sw tsl-dotexp ${on ? 'on' : ''}`}>
            <span className="de-fill" aria-hidden="true" />
            <span className="de-knob" aria-hidden="true" />
          </button>
        );

      case 'theme-reveal':
        return (
          <div className={`tsl-reveal-stage ${on ? 'on' : ''}`}>
            <span className="tsl-reveal-wave" aria-hidden="true" />
            <button {...common} className={`tsl-sw tsl-reveal ${on ? 'on' : ''}`}>
              {on ? <Moon size={15} /> : <Sun size={15} />}
              <span>{on ? 'Escuro' : 'Claro'}</span>
            </button>
          </div>
        );

      case 'flip-card':
        return (
          <div className="tsl-flip-wrap">
            <button {...common} className={`tsl-sw tsl-flip ${on ? 'on' : ''}`}>
              <span className="fl-face fl-front">OFF</span>
              <span className="fl-face fl-back">
                <Check size={14} strokeWidth={3} />
                ON
              </span>
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`tsl-wrap ${themeMode === 'dark' ? 'tsl-dark' : ''}`}>
      {/* Filtro SVG oculto para o efeito Liquid Blob (#6) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="tsl-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>

      {/* Barra de controles */}
      <div className="tsl-toolbar">
        <div className="tsl-search-wrap">
          <Search size={15} className="tsl-search-icon" />
          <input
            type="text"
            className="tsl-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar entre os 20 toggles..."
            aria-label="Buscar toggle switch"
          />
        </div>

        <div className="tsl-actions">
          <button type="button" className="tsl-btn" onClick={() => setAll(true)}>
            <ToggleRight size={15} />
            Ligar todos
          </button>
          <button type="button" className="tsl-btn" onClick={() => setAll(false)}>
            <ToggleLeft size={15} />
            Desligar todos
          </button>
          <button type="button" className="tsl-btn" onClick={invertAll}>
            <RotateCw size={14} />
            Inverter
          </button>
          <button
            type="button"
            className={`tsl-btn ${onlyFavs ? 'active' : ''}`}
            onClick={() => setOnlyFavs((v) => !v)}
          >
            <Star size={14} fill={onlyFavs ? 'currentColor' : 'none'} />
            Favoritos ({favs.length})
          </button>
          <span style={{ fontSize: '12px', opacity: 0.7, fontWeight: 600 }}>
            {activeCount}/20 ativos
          </span>
        </div>
      </div>

      {/* Grade dos 20 switches */}
      <div className="tsl-grid">
        {visibleItems.map((item) => {
          const on = Boolean(states[item.key]);
          const isFav = favs.includes(item.key);
          const stageExtra =
            item.key === 'neumorphic'
              ? 'tsl-neuro-stage'
              : item.key === 'neon-glow'
                ? 'tsl-neon-stage'
                : '';

          return (
            <div key={item.key} className="tsl-card">
              <div className="tsl-card-head">
                <div className="tsl-title-group">
                  <span className="tsl-num">{String(item.id).padStart(2, '0')}</span>
                  <span className="tsl-name" title={item.name}>{item.name}</span>
                </div>
                <button
                  type="button"
                  className={`tsl-fav ${isFav ? 'on' : ''}`}
                  onClick={() => toggleFav(item.key)}
                  aria-label={isFav ? `Remover ${item.name} dos favoritos` : `Favoritar ${item.name}`}
                  title={isFav ? 'Remover dos favoritos' : 'Favoritar'}
                >
                  <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className={`tsl-stage ${stageExtra}`}>
                {renderSwitch(item)}
              </div>

              <div className="tsl-card-foot">
                <span>{item.hint}</span>
                <span className={`tsl-state-pill ${on ? 'on' : ''}`}>
                  {on ? item.onLabel : item.offLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {visibleItems.length === 0 && (
        <div style={{ textAlign: 'center', padding: '28px', opacity: 0.65, fontSize: '13.5px' }}>
          Nenhum toggle encontrado com esse filtro.
        </div>
      )}
    </div>
  );
}
