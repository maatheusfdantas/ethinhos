import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Monitor,
  Moon,
  Search,
  Smartphone,
  Sun,
  MessageSquareText
} from 'lucide-react';
import {
  LABEX_CATEGORIES,
  LABEX_EXPERIMENTS,
  LABEX_STATUSES,
  loadLabexReviews,
  saveLabexReview
} from './labexCatalog';
import { PaletteLab } from './experiments/PaletteLab';
import { CursorEffectsLab } from './experiments/CursorEffectsLab';
import { IconsLab } from './experiments/IconsLab';
import { TypographyLab } from './experiments/TypographyLab';
import { QuickShortcutsLab } from './experiments/QuickShortcutsLab';
import { SidebarCurvedLab } from './experiments/SidebarCurvedLab';
import { CreateHabitFlowsLab } from './experiments/CreateHabitFlowsLab';
import { MotionLibraryLab } from './experiments/MotionLibraryLab';
import { ToggleSwitchesLab } from './experiments/ToggleSwitchesLab';

const EXPERIMENT_RENDERERS = {
  'toggle-switches-20': ToggleSwitchesLab,
  'biblioteca-animacoes-200': MotionLibraryLab,
  'criar-habito-10-formas': CreateHabitFlowsLab,
  'barra-lateral-curva': SidebarCurvedLab,
  'atalhos-icone-completo': QuickShortcutsLab,
  'paleta-sistema': PaletteLab,
  'cursor-interacoes': CursorEffectsLab,
  'biblioteca-icones': IconsLab,
  'tipografia-fontes': TypographyLab
};

export function LabexTab() {
  const [reviews, setReviews] = useState(() => loadLabexReviews());
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [activeExperimentId, setActiveExperimentId] = useState(null);
  const [themeMode, setThemeMode] = useState('light');
  const [viewportMode, setViewportMode] = useState('desktop');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const getReview = (id) => reviews[id] || { status: 'analise', note: '' };

  const counts = useMemo(() => {
    const summary = { total: LABEX_EXPERIMENTS.length, analise: 0, aprovado: 0, ajustar: 0, arquivado: 0 };
    for (const exp of LABEX_EXPERIMENTS) {
      const st = (reviews[exp.id] && reviews[exp.id].status) || 'analise';
      if (summary[st] !== undefined) summary[st] += 1;
    }
    return summary;
  }, [reviews]);

  const filteredExperiments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LABEX_EXPERIMENTS.filter((exp) => {
      const rev = reviews[exp.id] || { status: 'analise', note: '' };
      if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
      if (selectedStatus !== 'all' && rev.status !== selectedStatus) return false;
      if (q) {
        const hay = `${exp.requestLabel} ${exp.title} ${exp.summary} ${rev.note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, selectedCategory, selectedStatus, search]);

  const handleUpdateReview = (experimentId, patch) => {
    const next = saveLabexReview(experimentId, patch);
    setReviews(next);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const activeExperiment = LABEX_EXPERIMENTS.find((e) => e.id === activeExperimentId) || null;

  // ============================================================================
  // VISUALIZAÇÃO EXPANDIDA DO EXPERIMENTO
  // ============================================================================
  if (activeExperiment) {
    const ActiveRenderer = EXPERIMENT_RENDERERS[activeExperiment.id];
    const review = getReview(activeExperiment.id);
    const statusMeta = LABEX_STATUSES[review.status] || LABEX_STATUSES.analise;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Barra superior de retorno + controles de prévia */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '16px 20px',
            borderRadius: '18px',
            backgroundColor: 'rgba(22, 22, 26, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveExperimentId(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.12)',
                backgroundColor: 'rgba(255,255,255,0.05)',
                color: '#E5E7EB',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={14} />
              <span>Voltar aos experimentos</span>
            </button>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#C4B5FD'
                  }}
                >
                  {activeExperiment.requestLabel}
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: statusMeta.bg,
                    border: `1px solid ${statusMeta.border}`,
                    color: statusMeta.color
                  }}
                >
                  {statusMeta.label}
                </span>
              </div>
              <h2 style={{ margin: '2px 0 0', fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>
                {activeExperiment.title}
              </h2>
            </div>
          </div>

          {/* Controles de Tema (Claro / Escuro) e Viewport (Desktop / Mobile) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <div
              role="group"
              aria-label="Tema da prévia"
              style={{
                display: 'inline-flex',
                padding: '3px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)'
              }}
            >
              {[
                { id: 'light', label: 'Claro', icon: Sun },
                { id: 'dark', label: 'Escuro', icon: Moon }
              ].map((t) => {
                const Icon = t.icon;
                const active = themeMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeMode(t.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 11px',
                      borderRadius: '999px',
                      border: 'none',
                      backgroundColor: active ? '#8B5CF6' : 'transparent',
                      color: active ? '#FFFFFF' : '#9CA3AF',
                      fontSize: '12px',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer'
                    }}
                  >
                    <Icon size={13} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Tamanho da tela na prévia"
              style={{
                display: 'inline-flex',
                padding: '3px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)'
              }}
            >
              {[
                { id: 'desktop', label: 'Desktop', icon: Monitor },
                { id: 'mobile', label: 'Mobile', icon: Smartphone }
              ].map((vp) => {
                const Icon = vp.icon;
                const active = viewportMode === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewportMode(vp.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 11px',
                      borderRadius: '999px',
                      border: 'none',
                      backgroundColor: active ? '#8B5CF6' : 'transparent',
                      color: active ? '#FFFFFF' : '#9CA3AF',
                      fontSize: '12px',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer'
                    }}
                  >
                    <Icon size={13} />
                    <span>{vp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Palco Isolado do Experimento */}
        <div
          style={{
            padding: '20px',
            borderRadius: '20px',
            backgroundColor: 'rgba(22, 22, 26, 0.78)',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <div
            data-testid="labex-viewport-frame"
            data-viewport={viewportMode}
            data-theme-preview={themeMode}
            style={{
              maxWidth: viewportMode === 'mobile' ? '390px' : '100%',
              margin: '0 auto',
              transition: 'max-width 0.25s ease'
            }}
          >
            {ActiveRenderer ? (
              <ActiveRenderer themeMode={themeMode} viewportMode={viewportMode} />
            ) : (
              <p style={{ color: '#9CA3AF', fontSize: '13px' }}>
                Experimento ainda sem renderizador vinculado.
              </p>
            )}
          </div>
        </div>

        {/* Painel de Decisão & Anotações */}
        <div
          style={{
            padding: '20px',
            borderRadius: '18px',
            backgroundColor: 'rgba(22, 22, 26, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>
                Decisão & Anotações de Revisão
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#9CA3AF' }}>
                Apenas depois da sua aprovação o experimento é integrado no restante do Ethos.
              </p>
            </div>
            {savedFeedback && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#34D399'
                }}
              >
                <CheckCircle2 size={14} />
                Salvo localmente
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {Object.values(LABEX_STATUSES).map((st) => {
              const active = review.status === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleUpdateReview(activeExperiment.id, { status: st.id })}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: active ? `1px solid ${st.color}` : '1px solid rgba(255,255,255,0.1)',
                    backgroundColor: active ? st.bg : 'rgba(255,255,255,0.03)',
                    color: active ? st.color : '#D1D5DB',
                    fontSize: '12px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          <textarea
            rows={3}
            value={review.note || ''}
            onChange={(e) => handleUpdateReview(activeExperiment.id, { note: e.target.value })}
            placeholder="Anote aqui o que aprovou ou o que deseja ajustar antes de levar para o sistema..."
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '12px 14px',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.12)',
              backgroundColor: 'rgba(255,255,255,0.04)',
              color: '#FFFFFF',
              fontSize: '13px',
              outline: 'none',
              resize: 'vertical'
            }}
          />
        </div>
      </div>
    );
  }

  // ============================================================================
  // GRADE PRINCIPAL DO LABEX
  // ============================================================================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Cabeçalho do Labex */}
      <div
        style={{
          padding: '22px 24px',
          borderRadius: '20px',
          background:
            'linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(22, 22, 26, 0.9) 55%, rgba(91, 140, 255, 0.12) 100%)',
          border: '1px solid rgba(167, 139, 250, 0.22)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #8B5CF6, #5B8CFF)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 8px 24px rgba(139, 92, 246, 0.35)'
            }}
          >
            <FlaskConical size={22} />
          </div>
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: '#C4B5FD'
              }}
            >
              Laboratório de Experimentos UX/UI
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>
              Labex
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#D1D5DB', maxWidth: '560px' }}>
              Teste paletas, efeitos de cursor, ícones, fontes e novos elementos visualmente aqui antes de aprovar a aplicação no sistema inteiro.
            </p>
          </div>
        </div>

        {/* Mini contadores */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {[
            { label: 'Experimentos', value: counts.total, color: '#FFFFFF' },
            { label: 'Em análise', value: counts.analise, color: '#A78BFA' },
            { label: 'Aprovados', value: counts.aprovado, color: '#34D399' },
            { label: 'Ajustar', value: counts.ajustar, color: '#FBBF24' }
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: '10px 14px',
                borderRadius: '12px',
                backgroundColor: 'rgba(15, 15, 20, 0.72)',
                border: '1px solid rgba(255,255,255,0.08)',
                minWidth: '88px',
                textAlign: 'center'
              }}
            >
              <div style={{ fontSize: '18px', fontWeight: 800, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 600 }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Filtros por categoria, status e busca */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {LABEX_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '999px',
                  border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.08)',
                  backgroundColor: active ? '#8B5CF6' : 'rgba(22,22,26,0.8)',
                  color: active ? '#FFFFFF' : '#9CA3AF',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <select
            aria-label="Filtrar por status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.1)',
              backgroundColor: 'rgba(22,22,26,0.9)',
              color: '#E5E7EB',
              fontSize: '12px',
              outline: 'none'
            }}
          >
            <option value="all">Todos os status</option>
            {Object.values(LABEX_STATUSES).map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.1)',
              backgroundColor: 'rgba(22,22,26,0.9)'
            }}
          >
            <Search size={14} style={{ color: '#9CA3AF' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar experimento..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#FFFFFF',
                fontSize: '12px',
                width: '160px'
              }}
            />
          </div>
        </div>
      </div>

      {/* Grade de Cards de Experimentos */}
      {filteredExperiments.length === 0 ? (
        <div
          style={{
            padding: '36px 20px',
            borderRadius: '18px',
            backgroundColor: 'rgba(22,22,26,0.75)',
            border: '1px dashed rgba(255,255,255,0.14)',
            textAlign: 'center',
            color: '#9CA3AF',
            fontSize: '13px'
          }}
        >
          Nenhum experimento encontrado para esse filtro.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: '16px'
          }}
        >
          {filteredExperiments.map((exp) => {
            const rev = getReview(exp.id);
            const statusMeta = LABEX_STATUSES[rev.status] || LABEX_STATUSES.analise;
            return (
              <article
                key={exp.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                  padding: '18px',
                  borderRadius: '18px',
                  backgroundColor: 'rgba(22, 22, 26, 0.85)',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Rótulo da solicitação no topo + Status */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: '#C4B5FD'
                      }}
                    >
                      {exp.requestLabel}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: statusMeta.bg,
                        border: `1px solid ${statusMeta.border}`,
                        color: statusMeta.color
                      }}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Faixa visual de swatches */}
                  <div style={{ display: 'flex', gap: '6px', height: '8px' }}>
                    {exp.swatches.map((color, idx) => (
                      <span
                        key={idx}
                        style={{
                          flex: 1,
                          borderRadius: '999px',
                          backgroundColor: color,
                          border: '1px solid rgba(255,255,255,0.12)'
                        }}
                      />
                    ))}
                  </div>

                  <h3 style={{ margin: '2px 0 0', fontSize: '16px', fontWeight: 800, color: '#FFFFFF' }}>
                    {exp.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.5, color: '#9CA3AF' }}>
                    {exp.summary}
                  </p>

                  {rev.note && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px',
                        padding: '8px 10px',
                        borderRadius: '10px',
                        backgroundColor: 'rgba(139,92,246,0.1)',
                        border: '1px solid rgba(167,139,250,0.2)',
                        fontSize: '11px',
                        color: '#E9D5FF'
                      }}
                    >
                      <MessageSquareText size={13} style={{ flexShrink: 0, marginTop: '1px' }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{rev.note}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveExperimentId(exp.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(90deg, #8B6CFF, #5B8CFF)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <span>Abrir no laboratório</span>
                  <ArrowRight size={14} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LabexTab;
