import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Gauge,
  Plus,
  Sparkles,
  X
} from 'lucide-react';

const PATTERNS = [
  {
    id: 'drawer-right',
    num: 1,
    name: 'Gaveta Lateral Direita',
    tag: 'Slide-over',
    desc: 'Desliza da borda direita mantendo sua lista de hábitos visível à esquerda.'
  },
  {
    id: 'bottom-sheet',
    num: 2,
    name: 'Folha Inferior (Bottom Sheet)',
    tag: 'Estilo iOS',
    desc: 'Sobe da base da tela com alça superior; muito natural no desktop e perfeito no celular.'
  },
  {
    id: 'inline-top',
    num: 3,
    name: 'Expansão Inline na Lista',
    tag: 'Estilo Todoist',
    desc: 'Abre direto dentro do card da lista, empurrando os hábitos para baixo — zero overlay.'
  },
  {
    id: 'split-view',
    num: 4,
    name: 'Painel Dividido (Split View)',
    tag: '2 colunas',
    desc: 'Divide a área em lista na esquerda e criador fixo na direita sem escurecer nada.'
  },
  {
    id: 'command-bar',
    num: 5,
    name: 'Barra de Comando Rápido',
    tag: 'Estilo Spotlight',
    desc: 'Barra minimalista no topo para digitar rápido e escolher tipo/frequência com 1 clique.'
  },
  {
    id: 'top-curtain',
    num: 6,
    name: 'Cortina Superior',
    tag: 'Drop-down',
    desc: 'Desce suavemente do topo da tela como uma bandeja suspensa elegante.'
  },
  {
    id: 'inline-wizard',
    num: 7,
    name: 'Wizard Passo a Passo',
    tag: '3 etapas',
    desc: 'Fluxo guiado embutido na tela (1. Nome → 2. Tipo → 3. Quando), super leve visualmente.'
  },
  {
    id: 'anchored-popover',
    num: 8,
    name: 'Popover Ancorado no Botão',
    tag: 'Contextual',
    desc: 'Abre conectado logo abaixo do botão "+ Novo hábito", sem cobrir a tela inteira.'
  },
  {
    id: 'corner-composer',
    num: 9,
    name: 'Mini Compositor no Canto',
    tag: 'Estilo Gmail',
    desc: 'Card flutuante no canto inferior direito; você continua vendo e clicando no resto da tela.'
  },
  {
    id: 'dedicated-page',
    num: 10,
    name: 'Subpágina Dedicada',
    tag: 'Foco total',
    desc: 'Troca para uma tela limpa com botão "← Voltar para Hábitos", sem fundo borrado.'
  }
];

const SAMPLE_HABITS = [
  { id: 's1', title: 'Beber 2L de água', meta: 'Todo dia · 4 de 8 copos', done: false },
  { id: 's2', title: 'Meditar 10 min', meta: 'Todo dia · Concluído', done: true },
  { id: 's3', title: 'Estudar inglês', meta: 'Seg, Qua, Sex · 30 min', done: false }
];

function MiniHabitForm({ isLight, compact = false, wizard = false, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [tipo, setTipo] = useState('done');
  const [quando, setQuando] = useState('Todo dia');
  const [step, setStep] = useState(1);

  const ink = isLight ? '#1B1836' : '#F1F0FA';
  const ink2 = isLight ? '#57537A' : '#B8B5CE';
  const line = isLight ? 'rgba(62,50,130,0.14)' : 'rgba(196,181,253,0.16)';
  const chipBg = isLight ? 'rgba(124,92,255,0.08)' : 'rgba(255,255,255,0.06)';

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(title.trim() || 'Ler 20 páginas', tipo, quando);
    setTitle('');
    setStep(1);
  };

  if (wizard) {
    return (
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#7C5CFF', textTransform: 'uppercase' }}>
            Passo {step} de 3
          </span>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 0, color: ink2, cursor: 'pointer' }}>
            <X size={15} />
          </button>
        </div>
        <div style={{ height: '4px', borderRadius: '999px', background: line, overflow: 'hidden' }}>
          <div style={{ width: `${(step / 3) * 100}%`, height: '100%', background: 'linear-gradient(90deg,#8B6CFF,#5B8CFF)', transition: 'width 200ms ease' }} />
        </div>

        {step === 1 && (
          <input
            type="text"
            placeholder="Ler 20 páginas"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: '12px',
              border: `1px solid ${line}`, background: isLight ? '#FFFFFF' : 'rgba(15,15,28,0.8)',
              color: ink, fontSize: '14px', fontWeight: 600, outline: 'none'
            }}
          />
        )}

        {step === 2 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {[
              { id: 'done', label: 'Marcar', Icon: CheckCircle2, c: '#16A34A' },
              { id: 'counter', label: 'Contador', Icon: Plus, c: '#2563EB' },
              { id: 'value', label: 'Valor', Icon: Gauge, c: '#7C3AED' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTipo(t.id)}
                style={{
                  padding: '10px 8px', borderRadius: '12px', cursor: 'pointer',
                  border: tipo === t.id ? `1.5px solid ${t.c}` : `1px solid ${line}`,
                  background: tipo === t.id ? `${t.c}18` : chipBg,
                  color: ink, fontSize: '12px', fontWeight: 700,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px'
                }}
              >
                <t.Icon size={16} style={{ color: t.c }} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {['Todo dia', 'Dias da semana', '3x por semana', 'Mensal'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuando(q)}
                style={{
                  padding: '6px 11px', borderRadius: '999px', border: 'none', cursor: 'pointer',
                  background: quando === q ? 'linear-gradient(90deg,#8B6CFF,#5B8CFF)' : chipBg,
                  color: quando === q ? '#FFFFFF' : ink2, fontSize: '11px', fontWeight: 600
                }}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
          {step > 1 ? (
            <button type="button" onClick={() => setStep(step - 1)} style={{ padding: '7px 12px', borderRadius: '10px', border: `1px solid ${line}`, background: 'transparent', color: ink2, fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
              Voltar
            </button>
          ) : <span />}
          {step < 3 ? (
            <button type="button" onClick={() => setStep(step + 1)} style={{ padding: '7px 14px', borderRadius: '999px', border: 'none', background: 'linear-gradient(90deg,#8B6CFF,#5B8CFF)', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
              Continuar
            </button>
          ) : (
            <button type="submit" style={{ padding: '7px 14px', borderRadius: '999px', border: 'none', background: 'linear-gradient(90deg,#8B6CFF,#5B8CFF)', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
              Criar hábito
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: compact ? '8px' : '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ width: '24px', height: '24px', borderRadius: '8px', background: '#16A34A', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={14} />
          </span>
          <strong style={{ fontSize: '13px', color: ink }}>Novo hábito</strong>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar" style={{ background: 'none', border: 0, color: ink2, cursor: 'pointer' }}>
          <X size={15} />
        </button>
      </div>

      <input
        type="text"
        placeholder="Ler 20 páginas"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{
          width: '100%', boxSizing: 'border-box', padding: compact ? '8px 10px' : '10px 12px',
          borderRadius: '10px', border: `1px solid ${line}`,
          background: isLight ? '#FFFFFF' : 'rgba(15,15,28,0.85)',
          color: ink, fontSize: compact ? '13px' : '14px', fontWeight: 600, outline: 'none'
        }}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {[
          { id: 'done', label: 'Marcar', c: '#16A34A' },
          { id: 'counter', label: '+/- Contador', c: '#2563EB' },
          { id: 'value', label: 'Valor', c: '#7C3AED' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTipo(t.id)}
            style={{
              padding: '5px 10px', borderRadius: '999px', cursor: 'pointer',
              border: tipo === t.id ? `1px solid ${t.c}` : `1px solid ${line}`,
              background: tipo === t.id ? `${t.c}20` : chipBg,
              color: tipo === t.id ? t.c : ink2, fontSize: '11px', fontWeight: 700
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
        {['Todo dia', 'Dias da semana', '3x semana'].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setQuando(q)}
            style={{
              padding: '4px 9px', borderRadius: '999px', border: 'none', cursor: 'pointer',
              background: quando === q ? 'linear-gradient(90deg,#8B6CFF,#5B8CFF)' : chipBg,
              color: quando === q ? '#FFFFFF' : ink2, fontSize: '11px', fontWeight: 600
            }}
          >
            {q}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '2px' }}>
        <button type="button" onClick={onClose} style={{ padding: '6px 11px', borderRadius: '999px', border: `1px solid ${line}`, background: 'transparent', color: ink2, fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
          Cancelar
        </button>
        <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 13px', borderRadius: '999px', border: 'none', background: 'linear-gradient(90deg,#8B6CFF,#5B8CFF)', color: '#FFFFFF', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
          <Check size={12} />
          <span>Criar hábito</span>
        </button>
      </div>
    </form>
  );
}

export function CreateHabitFlowsLab({ themeMode = 'light', viewportMode = 'desktop' }) {
  const [patternId, setPatternId] = useState(PATTERNS[0].id);
  const [isOpen, setIsOpen] = useState(true);
  const [habits, setHabits] = useState(SAMPLE_HABITS);

  const isLight = themeMode === 'light';
  const activePattern = PATTERNS.find((p) => p.id === patternId) || PATTERNS[0];

  const surfaceBg = isLight ? '#EEEBFA' : '#0C1020';
  const cardBg = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(25,22,46,0.94)';
  const panelBg = isLight ? '#FFFFFF' : '#181530';
  const ink = isLight ? '#1B1836' : '#F1F0FA';
  const ink2 = isLight ? '#57537A' : '#B8B5CE';
  const line = isLight ? 'rgba(62,50,130,0.12)' : 'rgba(196,181,253,0.16)';

  const handleSelectPattern = (id) => {
    setPatternId(id);
    setIsOpen(true);
  };

  const handleSave = (title, tipo, quando) => {
    setHabits((prev) => [{ id: `h_${Date.now()}`, title, meta: `${quando} · ${tipo}`, done: false }, ...prev]);
    setIsOpen(false);
  };

  const renderHabitList = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {habits.map((h) => (
        <div
          key={h.id}
          style={{
            display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
            borderRadius: '12px', background: isLight ? 'rgba(255,255,255,0.75)' : 'rgba(33,29,59,0.65)',
            border: `1px solid ${line}`
          }}
        >
          <span
            style={{
              width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              background: h.done ? 'linear-gradient(90deg,#8B6CFF,#5B8CFF)' : 'transparent',
              border: h.done ? 'none' : `2px solid ${line}`, color: '#FFFFFF'
            }}
          >
            {h.done && <Check size={12} />}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: ink, textDecoration: h.done ? 'line-through' : 'none', opacity: h.done ? 0.65 : 1 }}>
              {h.title}
            </div>
            <div style={{ fontSize: '11px', color: ink2 }}>{h.meta}</div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Seletor das 10 formas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '7px' }}>
        {PATTERNS.map((p) => {
          const active = p.id === patternId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPattern(p.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px',
                borderRadius: '12px', textAlign: 'left', cursor: 'pointer',
                border: active ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.09)',
                backgroundColor: active ? 'rgba(139,92,246,0.22)' : 'rgba(255,255,255,0.03)',
                color: active ? '#FFFFFF' : '#D1D5DB'
              }}
            >
              <span
                style={{
                  width: '22px', height: '22px', borderRadius: '7px', flexShrink: 0,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: active ? '#8B5CF6' : 'rgba(255,255,255,0.08)',
                  color: '#FFFFFF', fontSize: '11px', fontWeight: 800
                }}
              >
                {p.num}
              </span>
              <span style={{ fontSize: '11.5px', fontWeight: active ? 700 : 500, lineHeight: 1.2 }}>
                {p.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Descrição da forma selecionada */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ fontSize: '12px', color: '#C4B5FD' }}>
          <strong>#{activePattern.num} {activePattern.name} ({activePattern.tag}):</strong> {activePattern.desc}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          style={{
            padding: '6px 12px', borderRadius: '999px', border: '1px solid rgba(167,139,250,0.4)',
            backgroundColor: 'rgba(139,92,246,0.16)', color: '#E9D5FF', fontSize: '11px', fontWeight: 700, cursor: 'pointer'
          }}
        >
          {isOpen ? 'Fechar prévia' : 'Testar abertura (+ Novo hábito)'}
        </button>
      </div>

      {/* Palco simulando a tela de Hábitos */}
      <div
        data-testid="labex-create-flows-stage"
        style={{
          position: 'relative',
          minHeight: '390px',
          borderRadius: '20px',
          overflow: 'hidden',
          backgroundColor: surfaceBg,
          border: `1px solid ${line}`,
          padding: viewportMode === 'mobile' ? '14px' : '20px',
          color: ink
        }}
      >
        {/* 10. Subpágina Dedicada */}
        {patternId === 'dedicated-page' && isOpen ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '6px',
                background: 'none', border: 0, color: '#7C5CFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer', padding: 0
              }}
            >
              <ArrowLeft size={14} />
              <span>Voltar para Hábitos</span>
            </button>
            <div style={{ background: panelBg, borderRadius: '18px', padding: '18px', border: `1px solid ${line}` }}>
              <MiniHabitForm isLight={isLight} onClose={() => setIsOpen(false)} onSave={handleSave} />
            </div>
          </div>
        ) : (
          <>
            {/* Cabeçalho da tela de Hábitos */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', position: 'relative' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>Hábitos e rotinas</h4>
                <div style={{ fontSize: '11px', color: ink2 }}>{habits.length} hábitos cadastrados</div>
              </div>

              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setIsOpen((v) => !v)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
                    borderRadius: '999px', border: 'none', background: 'linear-gradient(90deg,#8B6CFF,#5B8CFF)',
                    color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
                    boxShadow: '0 6px 16px rgba(108,92,255,0.35)'
                  }}
                >
                  <Plus size={14} />
                  <span>Novo hábito</span>
                </button>

                {/* 8. Popover Ancorado no Botão */}
                {patternId === 'anchored-popover' && isOpen && (
                  <div
                    style={{
                      position: 'absolute', top: 'calc(100% + 10px)', right: 0, zIndex: 10,
                      width: viewportMode === 'mobile' ? '280px' : '310px',
                      background: panelBg, borderRadius: '16px', padding: '14px',
                      border: `1px solid ${line}`, boxShadow: '0 18px 42px rgba(20,12,60,0.28)'
                    }}
                  >
                    <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
                  </div>
                )}
              </div>
            </div>

            {/* 5. Barra de Comando Rápido */}
            {patternId === 'command-bar' && isOpen && (
              <div
                style={{
                  marginBottom: '14px', padding: '12px 14px', borderRadius: '16px',
                  background: panelBg, border: '1.5px solid #8B5CF6',
                  boxShadow: '0 14px 34px rgba(124,92,255,0.22)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', fontSize: '11px', fontWeight: 700, color: '#7C5CFF' }}>
                  <Sparkles size={13} />
                  <span>Comando rápido · pressione Enter para criar</span>
                </div>
                <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            )}

            {/* 3. Expansão Inline na Lista */}
            {patternId === 'inline-top' && isOpen && (
              <div
                style={{
                  marginBottom: '12px', padding: '14px', borderRadius: '16px',
                  background: panelBg, border: `1px solid ${line}`
                }}
              >
                <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            )}

            {/* 7. Wizard Passo a Passo embutido */}
            {patternId === 'inline-wizard' && isOpen ? (
              <div style={{ padding: '16px', borderRadius: '16px', background: panelBg, border: `1px solid ${line}` }}>
                <MiniHabitForm isLight={isLight} wizard onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            ) : patternId === 'split-view' && isOpen ? (
              /* 4. Painel Dividido 50/50 */
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: viewportMode === 'mobile' ? '1fr' : '1fr 1fr',
                  gap: '14px',
                  alignItems: 'start'
                }}
              >
                {renderHabitList()}
                <div style={{ padding: '14px', borderRadius: '16px', background: panelBg, border: `1px solid ${line}` }}>
                  <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
                </div>
              </div>
            ) : (
              renderHabitList()
            )}

            {/* 1. Gaveta Lateral Direita */}
            {patternId === 'drawer-right' && isOpen && (
              <div
                style={{
                  position: 'absolute', top: 0, right: 0, bottom: 0, zIndex: 10,
                  width: viewportMode === 'mobile' ? '88%' : '320px',
                  background: panelBg, borderLeft: `1px solid ${line}`,
                  boxShadow: '-16px 0 40px rgba(15,10,45,0.26)', padding: '18px',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
                }}
              >
                <MiniHabitForm isLight={isLight} onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            )}

            {/* 2. Folha Inferior (Bottom Sheet) */}
            {patternId === 'bottom-sheet' && isOpen && (
              <div
                style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10,
                  background: panelBg, borderTop: `1px solid ${line}`,
                  borderRadius: '22px 22px 0 0',
                  boxShadow: '0 -16px 40px rgba(15,10,45,0.26)', padding: '12px 18px 18px'
                }}
              >
                <div style={{ width: '40px', height: '4px', borderRadius: '999px', background: line, margin: '0 auto 12px' }} />
                <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            )}

            {/* 6. Cortina Superior */}
            {patternId === 'top-curtain' && isOpen && (
              <div
                style={{
                  position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
                  background: panelBg, borderBottom: `1px solid ${line}`,
                  borderRadius: '0 0 22px 22px',
                  boxShadow: '0 16px 40px rgba(15,10,45,0.26)', padding: '16px 18px'
                }}
              >
                <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            )}

            {/* 9. Mini Compositor no Canto Inferior Direito */}
            {patternId === 'corner-composer' && isOpen && (
              <div
                style={{
                  position: 'absolute', right: '14px', bottom: '14px', zIndex: 10,
                  width: viewportMode === 'mobile' ? 'calc(100% - 28px)' : '300px',
                  background: cardBg, backdropFilter: 'blur(18px)',
                  borderRadius: '18px', border: '1px solid rgba(124,92,255,0.35)',
                  boxShadow: '0 18px 44px rgba(15,10,45,0.32)', padding: '14px'
                }}
              >
                <MiniHabitForm isLight={isLight} compact onClose={() => setIsOpen(false)} onSave={handleSave} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
