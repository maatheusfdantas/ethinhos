import React from 'react';
import { CalendarDays, CheckCircle2, ChevronDown, ChevronRight, Droplets, Dumbbell, Pencil, Plus } from 'lucide-react';
import { getHabitIcon } from '../../utils/habitIcons';
import { IconeRelevo, coresDoHabito } from '../rx/IconeRelevo';
import { GlassButton } from '@/components/liquid-glass';
import '../../styles/essencial.css';

/*
 * Modo Essencial (Fase 3, aprovado e ligado em 20/12/2026): a primeira dobra do Painel para quem quer resolver o dia
 * em 60 segundos. Decisões do usuário em 20/12/2026: hábitos primeiro, depois água, uma linha da
 * agenda e a semana em 7 marcas; anéis e Vitalidade vão para "Mais do seu dia"; céu em faixa fina.
 * Nada é apagado: o resto do Painel continua inteiro dentro de "Mais do seu dia".
 */

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const pad = (n) => String(n).padStart(2, '0');
const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Semana de segunda a domingo, a partir do histórico diário de hábitos ({ id: [datas] }).
 * Hoje usa o que já foi marcado; dias futuros ficam neutros (nunca contam como falha).
 */
export function semanaEssencial(historico, totalHabitos, hoje, feitosHoje) {
  const segunda = new Date(hoje);
  segunda.setHours(12, 0, 0, 0);
  segunda.setDate(segunda.getDate() - ((segunda.getDay() + 6) % 7));
  const isoHoje = isoDe(hoje);
  const listas = Object.values(historico || {}).filter(Array.isArray);
  const total = Math.max(0, totalHabitos || 0);
  return LETRAS.map((letra, i) => {
    const d = new Date(segunda);
    d.setDate(segunda.getDate() + i);
    const iso = isoDe(d);
    const ehHoje = iso === isoHoje;
    const futuro = !ehHoje && iso > isoHoje;
    const feitos = ehHoje ? feitosHoje : listas.filter((l) => l.includes(iso)).length;
    const fracao = futuro || total === 0 ? 0 : Math.min(1, feitos / total);
    const estado = futuro ? 'futuro' : fracao >= 1 ? 'cheio' : fracao > 0 ? 'parcial' : 'vazio';
    return { letra, dia: DIAS[i], iso, hoje: ehHoje, futuro, feitos: futuro ? 0 : Math.min(feitos, total), fracao, estado };
  });
}

// Litros sem zeros sobrando: 0 L, 0,25 L, 0,5 L, 2,5 L.
export function litrosTexto(copos, ml) {
  const l = Math.max(0, (copos || 0) * (ml || 0)) / 1000;
  return l.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function rotuloDia(d, total) {
  if (d.futuro) return `${d.dia}: ainda não chegou`;
  if (d.hoje) return `hoje, ${d.dia}: ${d.feitos} de ${total} ${total === 1 ? 'hábito' : 'hábitos'} até agora`;
  return `${d.dia}: ${d.feitos} de ${total} ${total === 1 ? 'hábito' : 'hábitos'}`;
}

export function EssencialHoje({
  data,
  saudacao,
  resumo,
  feitos,
  total,
  habitos,
  totalHabitos,
  catOf,
  onToggle,
  agua,
  onAgua,
  onEditarAgua,
  proximo,
  semana,
  maisAberto,
  onMais,
  onSwitchTab,
  onOpenAdd
}) {
  const cheios = semana.filter((d) => d.estado === 'cheio').length;
  const aguaPct = Math.min(100, Math.round((agua.copos / Math.max(1, agua.meta)) * 100));

  return (
    <>
      {/* Faixa fina de céu: data, saudação e uma linha de resumo */}
      <header className="ess-topo">
        <div className="v6-date v6-in">{data}</div>
        <h1 className="ess-h v6-in" style={{ '--d': '60ms' }}>{saudacao}</h1>
        <p className="ess-lede v6-in" style={{ '--d': '120ms' }}>
          {total > 0 && <b>{feitos} de {total} {total === 1 ? 'hábito' : 'hábitos'}</b>}{total > 0 ? ' feitos. ' : ''}{resumo}
        </p>
      </header>

      <div className="ess-grid">
        {/* 1. HÁBITOS DE HOJE: caixa de 48 px, nome escrito por inteiro */}
        <article className="v6-glass v6-card v6-lit v6-in ess-hab" style={{ '--d': '160ms' }} data-testid="ess-habitos" aria-labelledby="ess-hab-t">
          <div className="v6-c-h">
            <h2 className="v6-c-t" id="ess-hab-t">Hábitos de hoje</h2>
            {total > 0 && <span className="v6-sub num">{feitos} de {total}</span>}
          </div>
          {total > 0 ? (
            <div className="v6-list">
              {habitos.map((h) => {
                const HIcon = getHabitIcon(h.iconName || h.icon_name || 'CheckCircle2');
                const cat = catOf?.(h);
                return (
                  <div key={h.id} className={`v6-row ess-row${h.completed ? ' done' : ''}`}>
                    <IconeRelevo icon={HIcon} {...coresDoHabito(h)} tamanho={38} />
                    <div className="v6-row-tx">
                      <div className="v6-r-t">{h.title}</div>
                      <div className="v6-r-s">{h.completed ? 'Feito hoje' : cat?.name || h.category || 'Hábito'}{h.target > 1 ? ` · ${h.current || 0} de ${h.target}` : ''}</div>
                    </div>
                    <button
                      type="button"
                      className="v6-check ess-check"
                      aria-pressed={Boolean(h.completed)}
                      aria-label={`${h.completed ? 'Desmarcar' : 'Concluir'} ${h.title}`}
                      onClick={() => onToggle(h.id)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8" /></svg>
                    </button>
                  </div>
                );
              })}
              <div className="v6-list-f">
                {totalHabitos > habitos.length && (
                  <button type="button" className="v6-link" onClick={() => onSwitchTab?.('habits')}>Ver todos os {totalHabitos}<ChevronRight size={13} aria-hidden="true" /></button>
                )}
                <button type="button" className="v6-link" onClick={() => onOpenAdd?.('habit')}><Plus size={14} aria-hidden="true" />Criar hábito</button>
              </div>
            </div>
          ) : (
            <div className="v6-empty">
              <span className="v6-tile lg" style={{ '--c': 'var(--v6-c-habitos)' }}><CheckCircle2 size={22} aria-hidden="true" /></span>
              <div>
                <b>Criar o primeiro hábito</b>
                <small>Comece por algo pequeno, como beber um copo de água ao acordar.</small>
              </div>
              <GlassButton material="tinted" className="bg-[var(--v6-tint-btn)] text-white" iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onOpenAdd?.('habit')}>Criar hábito</GlassButton>
            </div>
          )}
        </article>

          {/* 2. ÁGUA: barra reta e dois toques */}
          <article className="v6-glass v6-card v6-lit v6-in ess-agua" style={{ '--d': '220ms' }} data-testid="ess-agua" aria-labelledby="ess-agua-t">
            <div className="v6-c-h">
              <h2 className="v6-c-t" id="ess-agua-t"><Droplets size={18} aria-hidden="true" />Água</h2>
              <span className="v6-end">
                <button type="button" className="v6-ib" aria-label="Editar meta de água" title="Editar meta de água" onClick={onEditarAgua}><Pencil size={14} /></button>
              </span>
            </div>
            <div className="ess-agua-v num"><b>{litrosTexto(agua.copos, agua.ml)}</b> de {litrosTexto(agua.meta, agua.ml)}{'\u00A0'}L</div>
            <div className="ess-bar" role="progressbar" aria-label="Água de hoje" aria-valuemin={0} aria-valuemax={agua.meta} aria-valuenow={agua.copos} aria-valuetext={`${agua.copos} de ${agua.meta} copos`}>
              <i style={{ width: `${aguaPct}%` }} />
            </div>
            <div className="ess-agua-acts">
              <GlassButton material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)] flex-1" data-testid="ess-agua-1" aria-label={`Registrar ${agua.ml} ml, 1 copo`} iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onAgua(1)}>{agua.ml}{'\u00A0'}ml</GlassButton>
              <GlassButton material="tinted" className="bg-[var(--v6-fill-2)] text-[var(--v6-label)] flex-1" data-testid="ess-agua-2" aria-label={`Registrar ${agua.ml * 2} ml, 2 copos`} iconPosition="start" icon={<Plus aria-hidden="true" />} onClick={() => onAgua(2)}>{agua.ml * 2}{'\u00A0'}ml</GlassButton>
            </div>
          </article>

          {/* 3. AGENDA EM UMA LINHA (encolhe quando o dia está livre) */}
          {proximo ? (
            <button type="button" className="v6-glass v6-lit v6-in ess-agenda" style={{ '--d': '260ms' }} data-testid="ess-agenda" onClick={() => onSwitchTab?.(proximo.treino ? 'workouts' : 'calendar')}>
              <span className="v6-tile" style={{ '--c': proximo.treino ? 'var(--v6-c-treino)' : 'var(--v6-c-agenda)' }}>
                {proximo.treino ? <Dumbbell size={17} aria-hidden="true" /> : <CalendarDays size={17} aria-hidden="true" />}
              </span>
              <span className="ess-ag-tx">
                <span className="ess-ag-t">{proximo.titulo}</span>
                <span className="ess-ag-s num">{[proximo.hora, proximo.quando].filter(Boolean).join(' · ')}</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <p className="v6-glass v6-lit v6-in ess-agenda livre" style={{ '--d': '260ms' }} data-testid="ess-agenda">
              <span className="v6-tile" style={{ '--c': 'var(--v6-c-agenda)' }}><CalendarDays size={17} aria-hidden="true" /></span>
              <span className="ess-ag-tx"><span className="ess-ag-t">Agenda livre hoje</span></span>
              <button type="button" className="v6-link" onClick={() => onOpenAdd?.('event')}><Plus size={14} aria-hidden="true" />Evento</button>
            </p>
          )}

          {/* 4. SEMANA EM 7 MARCAS RETAS */}
          <article className="v6-glass v6-card v6-lit v6-in ess-semana" style={{ '--d': '300ms' }} data-testid="ess-semana" aria-labelledby="ess-sem-t">
            <div className="v6-c-h">
              <h2 className="v6-c-t" id="ess-sem-t">Sua semana</h2>
              <span className="v6-sub">hábitos</span>
            </div>
            <ol className="ess-marcas">
              {semana.map((d) => (
                <li key={d.iso} className={`ess-m ${d.estado}${d.hoje ? ' hoje' : ''}`} aria-label={rotuloDia(d, total)}>
                  <span className="ess-m-b" aria-hidden="true"><i style={{ height: `${Math.round(d.fracao * 100)}%` }} /></span>
                  <span className="ess-m-l" aria-hidden="true">{d.letra}</span>
                </li>
              ))}
            </ol>
            <p className="ess-sem-f">
              {cheios > 0
                ? <><b>{cheios}</b> {cheios === 1 ? 'dia completo' : 'dias completos'} nesta semana</>
                : 'Cada dia completo enche uma marca.'}
            </p>
          </article>
      </div>

      {/* Tudo o que não está acima continua aqui, sem apagar nada */}
      <button type="button" className="ess-mais v6-glass v6-lit v6-in" style={{ '--d': '340ms' }} aria-expanded={maisAberto} aria-controls="ess-mais-conteudo" onClick={onMais} data-testid="ess-mais">
        <span>
          <b>Mais do seu dia</b>
          <small>Anéis, linha do dia, sono, treino e foco</small>
        </span>
        <ChevronDown size={18} aria-hidden="true" className="ess-mais-ic" />
      </button>
    </>
  );
}
