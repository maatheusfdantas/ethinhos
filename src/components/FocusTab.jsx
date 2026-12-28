import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { BotaoVidro } from './rx/Vidro';
import { X, Download, Lock, ShieldAlert, Trophy, Clock, MessageSquarePlus, Droplets, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { NOTE_MAX, loadNotes, persistNotes } from '../utils/postits';
import '../styles/foco.css';
import '../styles/estilo-foco.css';
import {
  LEVELS, FOCO, CYCLE, LONG_AFTER, THEMES, BADGES, MISSIONS,
  loadState, saveState, levelIndex, missionsFor, recordSession, addNote, recordPause,
  markMission, hideMission, setGoal, toggleRest, report, localDate
} from './rx/focoStore';
import {
  criarSessao, restanteMs, progresso, minutosFeitos, pausaUsadaMs, pausar, retomar, pausada,
  carregarSessao, salvarSessao
} from './foco/planta/sessaoFoco';
import { ESPECIES, especiePorId, especiesPorTema, estagioPara, ESPECIE_PADRAO, TEMAS_CULTIVO } from './foco/planta/especies';
import {
  avaliarDesafiosCultivo, desafioDaEspecie, desafiosRecemDesbloqueados, especieDesbloqueada, tempoMinimoDaEspecie
} from './foco/planta/desbloqueiosCultivo';
import { urlDoAsset } from './foco/planta/assets';
import { Planta } from './foco/planta/Planta';

const INTENSITY = [
  { id: 'sprint', name: 'Sprint', mins: 10 },
  { id: 'leve', name: 'Leve', mins: 15 },
  { id: 'normal', name: 'Normal', mins: 25 },
  { id: 'profunda', name: 'Profunda', mins: 50 }
];
const BREAK_ACTS = [
  { id: 'longe', name: 'Longe da tela', d: 'Olhe pela janela ou caminhe um pouco' },
  { id: 'agua', name: 'Beber água', d: 'Um copo inteiro' },
  { id: 'alongar', name: 'Alongar', d: 'Pescoço, ombros e costas' },
  { id: 'respirar', name: 'Respirar', d: 'Quatro respirações lentas' }
];
// Regra existente mantida: até 2 min de pausa acumulada sem alerta no certificado.
const MAX_PAUSE_SECONDS = 120;
const R = 126; const C = 2 * Math.PI * R;
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`);
const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let toastSeq = 0;

const STARS = Array.from({ length: 120 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453; const b = Math.sin(i * 78.233) * 12345.678;
  return { x: (a - Math.floor(a)) * 100, y: (b - Math.floor(b)) * 100, o: 0.25 + ((i * 37) % 60) / 100, s: i % 9 === 0 ? 3 : 2 };
});

function Emblem({ glyph, on, uid }) {
  const ink = on ? '#0C1020' : '#9A96B5';
  const g = {
    spark: <path d="M29 18 L32 29 L43 32 L32 35 L29 46 L26 35 L15 32 L26 29 Z" />,
    cycle: <>{[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return <circle key={i} cx={29 + Math.cos(a) * 10} cy={32 + Math.sin(a) * 10} r="3.2" />; })}</>,
    const: <><polyline points="17,40 24,26 34,33 42,22" fill="none" strokeWidth="2" /><circle cx="17" cy="40" r="2.6" /><circle cx="24" cy="26" r="2.6" /><circle cx="34" cy="33" r="2.6" /><circle cx="42" cy="22" r="2.6" /></>,
    return: <><path d="M38 24 A11 11 0 1 0 40 36" fill="none" strokeWidth="2.4" /><path d="M34 19 L40 24 L33 27 Z" /></>,
    journal: <><rect x="19" y="20" width="20" height="24" rx="3" fill="none" strokeWidth="2" /><line x1="23" y1="27" x2="35" y2="27" strokeWidth="2" /><line x1="23" y1="32" x2="35" y2="32" strokeWidth="2" /><line x1="23" y1="37" x2="30" y2="37" strokeWidth="2" /></>,
    moon: <path d="M35 20 A12 12 0 1 0 40 40 A9.5 9.5 0 1 1 35 20 Z" />
  }[glyph];
  return (
    <svg viewBox="0 0 58 64" aria-hidden="true">
      <defs><linearGradient id={`rfb-${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#60A5FA" /></linearGradient></defs>
      <polygon points="29,3 54,17 54,47 29,61 4,47 4,17" fill={on ? `url(#rfb-${uid})` : 'none'} stroke={on ? 'none' : 'rgba(196,181,253,.3)'} strokeWidth="1.5" strokeDasharray={on ? undefined : '4 4'} />
      <g fill={ink} stroke={ink}>{g}</g>
    </svg>
  );
}

/** Título das notas guardadas pela captura rápida do Foco. */
export const TITULO_CAPTURA = 'Capturado durante o foco';

/**
 * Fase 4 (20/12/2026): "estacionamento de pensamentos". Com a sessão rodando, a tecla N (ou o botão)
 * abre uma linha; Enter guarda o texto em Notas e o cronômetro segue sem pausa.
 */
export function CapturaDoFoco({ user, setUser, assunto }) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState('');
  const [guardadas, setGuardadas] = useState(0);
  const [aviso, setAviso] = useState('');
  const campo = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      setAberta(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (aberta) campo.current?.focus();
  }, [aberta]);

  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(''), 2500);
    return () => clearTimeout(t);
  }, [aviso]);

  const guardar = (e) => {
    e.preventDefault();
    const conteudo = texto.trim().slice(0, NOTE_MAX);
    if (!conteudo) { setAberta(false); return; }
    const nota = {
      id: `pi_${Date.now()}`,
      title: TITULO_CAPTURA,
      content: assunto ? `${conteudo}\n(Foco: ${assunto})`.slice(0, NOTE_MAX) : conteudo,
      colorId: 'yellow',
      pinned: false,
      createdAt: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    };
    persistNotes(user, setUser, [nota, ...loadNotes(user)]);
    setTexto('');
    setAberta(false);
    setGuardadas((n) => n + 1);
    setAviso('Guardado em Notas. Volte ao foco.');
  };

  return (
    <div className="rf-captura" data-testid="rf-captura">
      {aberta ? (
        <form onSubmit={guardar} className="rf-captura-form">
          <input
            ref={campo}
            value={texto}
            maxLength={NOTE_MAX}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') { setTexto(''); setAberta(false); } }}
            placeholder="Anote e volte ao foco"
            aria-label="Pensamento para guardar em Notas"
          />
          <BotaoVidro type="submit" base="rf-btn">Guardar</BotaoVidro>
        </form>
      ) : (
        <button type="button" className="rf-btn ghost rf-captura-btn" onClick={() => setAberta(true)} title="Atalho: tecla N">
          <MessageSquarePlus size={16} aria-hidden="true" />Capturar pensamento <kbd aria-hidden="true">N</kbd>
        </button>
      )}
      <p className="rf-captura-status" role="status">
        {aviso || (guardadas > 0 ? `${guardadas} ${guardadas === 1 ? 'pensamento guardado' : 'pensamentos guardados'} nesta sessão, em Notas.` : '')}
      </p>
    </div>
  );
}

export function FocusTab({
  user,
  tags = [],
  syncedFocusRequest,
  onLogSubclassEffort,
  onFocusComplete,
  setUser,
  onAgua,
  mlCopo = 250
}) {
  const userId = user?.id || 'anon';
  // Sessão em andamento guardada no navegador: volta igual depois de trocar de tela ou recarregar.
  const [restaurada] = useState(() => carregarSessao(userId));
  const sessRef = useRef(restaurada);
  const meta0 = restaurada?.tipo === 'focus' ? restaurada.meta : null;

  /* ---------- Categoria e subclasse (comportamento existente) ---------- */
  const [selectedCategoryId, setSelectedCategoryId] = useState(() => {
    if (meta0?.categoryId) return meta0.categoryId;
    if (syncedFocusRequest?.category) {
      const match = tags.find((t) => t.name.toLowerCase() === syncedFocusRequest.category.toLowerCase() || t.id === syncedFocusRequest.category);
      if (match) return match.id;
    }
    const studyCat = tags.find((t) => t.has_subclasses || t.name.toLowerCase().includes('facul') || t.name.toLowerCase().includes('estudo'));
    return studyCat?.id || tags[0]?.id || 'tag_facul';
  });
  const [selectedSubclassName, setSelectedSubclassName] = useState(() => meta0?.subclass ?? (syncedFocusRequest?.subclass || ''));
  const currentCategory = tags.find((t) => t.id === selectedCategoryId || t.name === selectedCategoryId) || tags[0] || {
    id: 'tag_default', name: 'Estudos', color: '#818cf8', icon: 'BookOpen', has_subclasses: false, subclasses: []
  };
  const subclasses = Array.isArray(currentCategory.subclasses) ? currentCategory.subclasses : [];
  useEffect(() => {
    if (sessRef.current?.tipo === 'focus') return; // não troca a categoria de uma sessão em andamento
    if (syncedFocusRequest?.category) {
      const match = tags.find((t) => t.name.toLowerCase() === syncedFocusRequest.category.toLowerCase() || t.id === syncedFocusRequest.category);
      if (match) {
        setSelectedCategoryId(match.id);
        if (syncedFocusRequest.subclass) setSelectedSubclassName(syncedFocusRequest.subclass);
      }
    }
  }, [syncedFocusRequest, tags]);
  const subject = selectedSubclassName ? `${currentCategory.name} • ${selectedSubclassName}` : currentCategory.name;

  /* ---------- Configuração da sessão ---------- */
  const [mins, setMins] = useState(() => meta0?.mins || 25);
  const [intensity, setIntensity] = useState(() => meta0?.intensity || 'normal');

  /* ---------- Gamificação (só no navegador, por usuário) ---------- */
  const [g, setG] = useState(() => loadState(userId));
  const loadedFor = useRef(userId);
  useEffect(() => { if (loadedFor.current !== userId) { loadedFor.current = userId; setG(loadState(userId)); } }, [userId]);
  useEffect(() => { saveState(userId, g); }, [userId, g]);
  const reduce = g.reduce || prefersReduced();
  const simple = g.simple;

  /* ---------- Avisos ---------- */
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((events) => {
    if (simple || !events.length) return;
    const lines = events.map((e) => ({
      foco: `+${e.n} de Foco · ${e.why}`,
      theme: `Tema ${e.name} liberado para o anel. Use se quiser.`,
      badge: `Novo emblema: ${e.name}`,
      met: 'Meta mínima de hoje cumprida. Mais uma estrela na constelação.',
      level: `Você chegou ao nível ${e.name}. O céu ficou um pouco mais denso.`,
      cycle: `Ciclo de ${CYCLE} sessões fechado. As cinco luas acenderam.`,
      cultivo_unlock: `Desafio "${e.name}" concluído! +${e.qtd} novos cultivos desbloqueados.`
    }[e.type])).filter(Boolean);
    const badge = events.find((e) => e.type === 'badge');
    const id = `t${++toastSeq}`;
    setToasts((t) => [...t.slice(-1), { id, lines, glyph: badge ? BADGES.find((b) => b.id === badge.id).glyph : null }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5200);
  }, [simple]);
  const apply = useCallback((r) => { setG(r.state); notify(r.events); return r; }, [notify]);

  /* ---------- Cronômetro ---------- */
  // idle | focus | paused | done | break
  const [phase, setPhase] = useState(() => (!restaurada ? 'idle' : restaurada.tipo === 'break' ? 'break' : pausada(restaurada) ? 'paused' : 'focus'));
  // Fonte de verdade do tempo: horários da sessão (ver foco/planta/sessaoFoco.js). "agora" só faz a tela andar.
  const [sess, setSess] = useState(restaurada);
  const [agora, setAgora] = useState(() => Date.now());
  const gravar = (nova, guardar = true) => {
    sessRef.current = nova; setSess(nova);
    salvarSessao(userId, guardar ? nova : null);
  };
  // Outra conta no mesmo navegador: carrega a sessão dela (cada conta tem a sua).
  const sessaoDe = useRef(userId);
  useEffect(() => {
    if (sessaoDe.current === userId) return;
    sessaoDe.current = userId;
    const outra = carregarSessao(userId); sessRef.current = outra; setSess(outra);
    setPhase(!outra ? 'idle' : outra.tipo === 'break' ? 'break' : pausada(outra) ? 'paused' : 'focus');
  }, [userId]);
  const total = sess ? sess.duracaoMs / 1000 : mins * 60;
  const left = sess ? restanteMs(sess, agora) / 1000 : mins * 60;
  // Pendências (20/12/2026, caderno): na pausa, contador crescente e calmo em vez de contagem regressiva.
  // A regra do certificado (até 2 min de pausa) continua igual; só deixou de ser um relógio de ameaça.
  const pausaTotal = sess ? pausaUsadaMs(sess, agora) / 1000 : 0;
  const [aguaFoco, setAguaFoco] = useState(false);
  const resetFlagKey = `ethos_foco_total_reset_${userId}`;
  const [focoTotalResetMsg, setFocoTotalResetMsg] = useState(() => {
    try {
      if (localStorage.getItem(resetFlagKey)) {
        localStorage.removeItem(resetFlagKey);
        return 'Modo Foco Total interrompido! Você trocou de aba e a sessão foi resetada.';
      }
    } catch { /* sem armazenamento */ }
    return '';
  });
  const [murcha, setMurcha] = useState(() => Boolean(focoTotalResetMsg));
  const [bloqueioAviso, setBloqueioAviso] = useState('');
  const [breakInfo, setBreakInfo] = useState(() => ({ long: restaurada?.tipo === 'break' ? !!restaurada.meta?.long : false, act: '' }));
  const [last, setLast] = useState(null);
  const [note, setNote] = useState('');
  const [stopAsk, setStopAsk] = useState(null);
  const [showCert, setShowCert] = useState(false);
  const [showCatalogo, setShowCatalogo] = useState(false);
  const [catTema, setCatTema] = useState('plantas');
  const [periodoCultivo, setPeriodoCultivo] = useState('semana'); // 'semana' | 'mes'
  const [catBusca, setCatBusca] = useState('');
  const [glow, setGlow] = useState(0);


  /* ---------- Poeira: início, conclusão e fim do ciclo ---------- */
  const [todosDesafios, setTodosDesafios] = useState(false);
  const cardRef = useRef(null); const orbitRef = useRef(null); const canvasRef = useRef(null);
  const parts = useRef([]); const raf = useRef(0);
  const burst = useCallback((kind) => {
    if (reduce || simple || !canvasRef.current || !cardRef.current || !orbitRef.current) return;
    const cv = canvasRef.current; const ctx = cv.getContext('2d'); if (!ctx) return;
    const box = cardRef.current.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = box.width * dpr; cv.height = box.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const o = orbitRef.current.getBoundingClientRect();
    const cx = o.left - box.left + o.width / 2; const cy = o.top - box.top + o.height / 2;
    const n = { start: 18, done: 34, cycle: 70 }[kind]; const spd = { start: 0.5, done: 0.9, cycle: 1.4 }[kind];
    const cols = ['#C4B5FD', '#A78BFA', '#60A5FA', '#FFFFFF'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2; const r = o.width * (0.3 + Math.random() * 0.1); const v = (0.3 + Math.random()) * spd;
      parts.current.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.15, life: 0, max: 90 + Math.random() * 80, s: 0.8 + Math.random() * 1.8, c: cols[i % 4] });
    }
    const step = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      parts.current = parts.current.filter((p) => p.life < p.max);
      parts.current.forEach((p) => {
        p.life++; p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy *= 0.985;
        ctx.globalAlpha = Math.sin((Math.PI * p.life) / p.max) * 0.9; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      raf.current = parts.current.length ? requestAnimationFrame(step) : 0;
    };
    if (!raf.current) raf.current = requestAnimationFrame(step);
  }, [reduce, simple]);
  useEffect(() => {
    if ((reduce || simple) && canvasRef.current) {
      parts.current = []; cancelAnimationFrame(raf.current); raf.current = 0;
      const ctx = canvasRef.current.getContext('2d'); ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, [reduce, simple]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* ---------- Planta, Desbloqueios e Tempo Mínimo ---------- */
  const desafiosCultivo = useMemo(() => avaliarDesafiosCultivo(g, ESPECIES), [g]);
  const totalDesbloqueados = useMemo(
    () => ESPECIES.filter((e) => especieDesbloqueada(e, desafiosCultivo)).length,
    [desafiosCultivo]
  );
  const especieBruta = especiePorId(g.especie || ESPECIE_PADRAO);
  const especie = especieDesbloqueada(especieBruta, desafiosCultivo) ? especieBruta : especiePorId(ESPECIE_PADRAO);
  const plantaOn = !!g.planta && !simple;
  const tempoMinimoAtual = plantaOn ? tempoMinimoDaEspecie(especie) : 0;
  const abaixoDoMinimo = tempoMinimoAtual > 0 && mins < tempoMinimoAtual;
  const focoTotalAtivo = Boolean(sess?.meta?.focoTotal);
  const plantaDe = (s, n) => ({ especie: especie.id, estagio: estagioPara(especie, progresso(s, n)).stageId });

  /* ---------- Conclusão: regras existentes (horas na subclasse, onFocusComplete) + camada nova ---------- */
  const finishFocus = (n = Date.now()) => {
    const atual = sessRef.current;
    const categoryName = currentCategory?.name || 'Estudos';
    const subclassName = selectedSubclassName || null;
    if (subclassName && onLogSubclassEffort) {
      onLogSubclassEffort(currentCategory.id || currentCategory.name, subclassName, Number((mins / 60).toFixed(2)));
    }
    const emFocoTotal = Boolean(atual?.meta?.focoTotal);
    const sessionInfo = {
      subject, category: categoryName, subclass: subclassName, durationMins: mins,
      date: new Date().toLocaleDateString('pt-BR'), userName: user?.name || 'Você',
      fraudProtected: atual ? pausaUsadaMs(atual, n) < MAX_PAUSE_SECONDS * 1000 : true,
      focoTotal: emFocoTotal
    };
    onFocusComplete?.(sessionInfo);
    const plant = atual ? plantaDe(atual, n) : null;
    const r = recordSession(g, { subject, mins, plant, focoTotal: emFocoTotal });
    const novosDesafios = desafiosRecemDesbloqueados(g, r.state, ESPECIES);
    const eventosComDesbloqueio = [
      ...r.events,
      ...novosDesafios.map((d) => ({ type: 'cultivo_unlock', name: d.titulo, qtd: d.qtdCultivos }))
    ];
    apply({ ...r, events: eventosComDesbloqueio });
    setLast({ ...sessionInfo, id: r.state.sessions[0].id, full: true, plant });
    if (atual) gravar(pausar(atual, n), false); // congela em 00:00; não fica guardada
    setAgora(n); setNote(''); setAguaFoco(false); setPhase('done'); setGlow((x) => x + 1);
    burst(r.cycleClosed ? 'cycle' : 'done');
  };
  const finishBreak = (early) => {
    const act = breakInfo.act || (early ? '' : 'tempo');
    apply(recordPause(g, { action: act, long: breakInfo.long }));
    gravar(null); setPhase('idle');
  };
  const finishRef = useRef(finishFocus);
  const finishBreakRef = useRef(finishBreak);
  useEffect(() => { finishRef.current = finishFocus; finishBreakRef.current = finishBreak; });

  const resetarPorFocoTotal = useCallback(() => {
    gravar(null);
    setG((st) => ({ ...st, interrupted: true }));
    setMurcha(true);
    setStopAsk(null);
    setPhase('idle');
    setFocoTotalResetMsg('Modo Foco Total interrompido! Você trocou de aba e a sessão foi resetada.');
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Se o Modo Foco Total estiver ativo e o usuário trocar de aba interna (desmontar FocusTab), reseta a sessão.
  useEffect(() => () => {
    const atual = sessRef.current;
    if (atual?.tipo === 'focus' && atual?.meta?.focoTotal && !pausada(atual)) {
      salvarSessao(userId, null);
      try { localStorage.setItem(resetFlagKey, '1'); } catch { /* sem armazenamento */ }
    }
  }, [userId, resetFlagKey]);

  // O relógio só atualiza a tela; o tempo vem dos horários. No Modo Foco Total, trocar de aba reseta a sessão.
  useEffect(() => {
    if (phase !== 'focus' && phase !== 'break' && phase !== 'paused') return undefined;
    let fechou = false;
    const tick = () => {
      if (fechou) return;
      const n = Date.now(); const atual = sessRef.current;
      if (phase === 'focus' && atual?.meta?.focoTotal && (document.hidden || document.visibilityState === 'hidden')) {
        fechou = true;
        resetarPorFocoTotal();
        return;
      }
      setAgora(n);
      if (phase === 'paused' || !atual || restanteMs(atual, n) > 0) return;
      fechou = true;
      if (phase === 'focus') finishRef.current(n); else finishBreakRef.current(false);
    };
    tick();
    const t = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => { fechou = true; clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [phase, resetarPorFocoTotal]);

  const start = () => {
    if (abaixoDoMinimo) return;
    const n = Date.now();
    setFocoTotalResetMsg('');
    setBloqueioAviso('');
    gravar(criarSessao({
      minutos: mins,
      agora: n,
      meta: {
        mins,
        categoryId: currentCategory.id || currentCategory.name,
        subclass: selectedSubclassName,
        intensity,
        focoTotal: Boolean(g.focoTotal)
      }
    }));
    setAgora(n); setMurcha(false); setPhase('focus'); burst('start');
    // J04: no celular o botão fica no fim de um formulário longo que encolhe ao começar; sem isto
    // a tela parava abaixo do cronômetro e ele "sumia". Rola até ele só se não estiver à vista.
    requestAnimationFrame(() => {
      const el = orbitRef.current;
      if (!el || typeof el.getBoundingClientRect !== 'function') return;
      const r = el.getBoundingClientRect();
      const visivel = r.top >= 0 && r.bottom <= (window.innerHeight || document.documentElement.clientHeight);
      if (!visivel && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    });
  };
  const pause = () => { gravar(pausar(sess, Date.now())); setPhase('paused'); };
  const resume = () => { gravar(retomar(sessRef.current, Date.now())); setPhase('focus'); };
  const askStop = () => {
    const was = phase; const n = Date.now();
    gravar(pausar(sess, n)); setAgora(n); setPhase('paused');
    setStopAsk({ was, done: minutosFeitos(sess, n) });
  };
  const stopKeep = () => {
    const done = stopAsk.done; setStopAsk(null);
    const atual = sessRef.current; const plant = atual ? plantaDe(atual, atual.pausadoEm ?? Date.now()) : null;
    const r = apply(recordSession(g, { subject, mins: done, full: false, plant }));
    setLast({ subject, durationMins: done, id: r.state.sessions[0].id, full: false, plant });
    if (atual) gravar(atual, false); // fica congelada onde parou (a planta também)
    setNote(''); setAguaFoco(false); setPhase('done');
  };
  const stopDrop = () => {
    const atual = sessRef.current;
    // Descartar faz a planta murchar, se ela já tinha passado da semente. Nenhum ponto é tirado.
    const cresceu = atual && estagioPara(especie, progresso(atual, atual.pausadoEm ?? Date.now())) !== especie.estagios[0];
    setStopAsk(null); setG((st) => ({ ...st, interrupted: true }));
    gravar(null); setMurcha(!!cresceu); setPhase('idle');
  };
  const stopBack = () => { const was = stopAsk.was; setStopAsk(null); if (was === 'focus') resume(); };
  const startBreak = (long) => {
    const m = long ? 20 : 5; const n = Date.now(); setBreakInfo({ long, act: '' });
    gravar(criarSessao({ minutos: m, tipo: 'break', agora: n, meta: { long } })); setAgora(n); setPhase('break');
  };
  const skipBreak = () => { gravar(null); setPhase('idle'); };

  /* ---------- Certificado (existente, no visual novo) ---------- */
  const certRef = useRef(null);
  useEffect(() => {
    if (!showCert || !last || !certRef.current) return;
    const cv = certRef.current; const ctx = cv.getContext('2d'); if (!ctx) return;
    const w = cv.width; const h = cv.height; const font = '"Bricolage Grotesque", sans-serif';
    const bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#0C1020'); bg.addColorStop(0.5, '#211D3B'); bg.addColorStop(1, '#15132B');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(167,139,250,.5)'; ctx.lineWidth = 2; ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#C4B5FD'; ctx.font = `bold 22px ${font}`; ctx.fillText('Certificado de foco Ethos', w / 2, 70);
    const grad = ctx.createLinearGradient(w / 2 - 60, 0, w / 2 + 60, 0); grad.addColorStop(0, '#A78BFA'); grad.addColorStop(1, '#60A5FA');
    ctx.strokeStyle = grad; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(w / 2, 175, 60, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#F1F0FA'; ctx.font = `bold 44px ${font}`; ctx.fillText(String(last.durationMins), w / 2, 188);
    ctx.fillStyle = '#B8B5CE'; ctx.font = `13px ${font}`; ctx.fillText('minutos de foco', w / 2, 210);
    ctx.fillStyle = '#F1F0FA'; ctx.font = `bold 18px ${font}`; ctx.fillText(last.subject, w / 2, 280);
    ctx.fillStyle = '#C4B5FD'; ctx.font = `600 15px ${font}`; ctx.fillText(`Conquistado por ${last.userName}`, w / 2, 315);
    ctx.fillStyle = '#9A96B5'; ctx.font = `13px ${font}`; ctx.fillText(`Concluído em ${last.date}`, w / 2, 342);
    ctx.fillStyle = last.fraudProtected ? '#A78BFA' : '#F5B971'; ctx.font = `600 12px ${font}`;
    ctx.fillText(last.fraudProtected ? 'Pausas dentro do limite de 2 minutos' : 'Pausas acima do limite de 2 minutos', w / 2, 376);
  }, [showCert, last]);
  const downloadCert = () => {
    if (!certRef.current) return;
    const a = document.createElement('a'); a.download = `ethos-foco-${last.durationMins}min-${Date.now()}.png`;
    a.href = certRef.current.toDataURL('image/png'); a.click();
  };

  /* ---------- Derivados ---------- */
  const today = localDate();
  const li = levelIndex(g); const next = LEVELS[li + 1];
  const theme = THEMES.find((t) => t.id === g.theme) || THEMES[0];
  const rep = useMemo(() => report(g), [g]);
  const week = rep.week; const todayN = (g.days[today]?.n) || 0;
  const missions = missionsFor(g, today);
  const shownTotal = phase === 'idle' ? mins * 60 : total;
  const shownLeft = phase === 'idle' ? mins * 60 : left;
  const pct = shownTotal ? 1 - shownLeft / shownTotal : 0;
  const moonsOn = phase === 'done' && last?.full && g.cycle === 0 ? CYCLE : g.cycle;
  const running = phase === 'focus' || phase === 'paused';
  // 20/12/2026: no celular, ao começar o foco, rola só o necessário para Pausar e Parar não ficarem atrás do dock
  // (112 px = altura do dock com folga). Não rola se os botões fossem parar sob o topo.
  const btnsRef = useRef(null);
  const fasePrev = useRef(phase);
  useEffect(() => {
    const antes = fasePrev.current;
    fasePrev.current = phase;
    if (phase !== 'focus' || antes === 'focus' || antes === 'paused') return;
    if (typeof window === 'undefined' || !window.matchMedia?.('(max-width: 900px)').matches) return;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Espera o formulário encolher (ver J04 em start) e só então mede quanto falta para sair de trás do dock.
    const t = setTimeout(() => {
      const el = btnsRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const falta = r.bottom - ((window.innerHeight || 0) - 112);
      if (falta > 0 && r.top - falta > 70) window.scrollBy({ top: falta, behavior: suave ? 'smooth' : 'auto' });
    }, 500);
    return () => clearTimeout(t);
  }, [phase]);
  const planetA = -Math.PI / 2 + pct * 2 * Math.PI;
  // Na pausa entre sessões, mostra a planta da última sessão; parada, sem balanço.
  const estagio = phase === 'break'
    ? (especie.estagios.find((e) => e.stageId === last?.plant?.estagio) || especie.estagios[0])
    : estagioPara(especie, pct, phase === 'idle' && murcha ? 'murcha' : 'ativa');
  const balanco = phase === 'focus' ? 'on' : phase === 'paused' ? 'pause' : 'off';
  const longNext = g.blocks >= LONG_AFTER;
  const lastNote = last ? g.sessions.find((x) => x.id === last.id)?.note : '';
  const phaseLabel = { idle: 'Pronto para começar', focus: 'Focando', paused: 'Pausado', done: last?.full ? 'Concluída' : 'Registrado', break: breakInfo.long ? 'Pausa longa' : 'Pausa' }[phase];
  const set = (patch) => setG((s) => ({ ...s, ...patch }));
  const pickIntensity = (it) => {
    setIntensity(it.id);
    setMins(it.mins);
  };
  // Os mais perto de concluir primeiro; os já concluídos vão para o fim da lista.
  const desafiosEmOrdem = [...desafiosCultivo].sort((a, b) => Number(a.concluido) - Number(b.concluido) || b.progressoPct - a.progressoPct);
  const desafiosFeitos = desafiosCultivo.filter((d) => d.concluido).length;
  const pts = [[24, 58], [64, 26], [106, 50], [148, 18], [190, 46], [232, 24], [274, 54]];
  const maxMin = Math.max(60, ...week.map((d) => d.min));
  const plural = (n, a, b) => (n === 1 ? a : b);

  // Evolução das plantinhas e elementos cultivados nas sessões reais (Semana: 7 dias | Mês: 30 dias)
  const evolucaoCultivos = useMemo(() => {
    const diasJanela = periodoCultivo === 'mes' ? 30 : 7;
    const [y, m, d] = today.split('-').map(Number);
    const inicioIso = localDate(new Date(y, m - 1, d - (diasJanela - 1)));
    const sessoesPeriodo = (g.sessions || []).filter((s) => s.date >= inicioIso && s.date <= today);

    const itens = sessoesPeriodo.map((s) => {
      const sp = especiePorId(s.plant?.especie || especie.id);
      const stId = s.plant?.estagio || (s.full ? 'florida' : 'muda');
      const stObj = sp.estagios.find((e) => e.stageId === stId) || sp.estagios[sp.estagios.length - 1];
      const dataFormatada = s.date === today
        ? 'Hoje'
        : s.date.split('-').reverse().slice(0, 2).join('/');
      return {
        id: s.id,
        date: s.date,
        dataFormatada,
        at: s.at || '--:--',
        subject: s.subject || 'Foco',
        mins: s.mins || 0,
        full: Boolean(s.full),
        especie: sp,
        estagio: stObj
      };
    });

    const concluidos = itens.filter((it) => it.full).length;
    const emEvolucao = itens.filter((it) => !it.full).length;
    const tempoTotalMin = itens.reduce((acc, it) => acc + it.mins, 0);
    const variedades = new Set(itens.map((it) => it.especie.id)).size;

    return {
      diasJanela,
      itens,
      concluidos,
      emEvolucao,
      tempoTotalMin,
      variedades
    };
  }, [g.sessions, periodoCultivo, today, especie.id]);

  return (
    <div className="rf" data-level={simple ? 0 : li} data-reduce={reduce ? 'true' : 'false'} data-phase={phase}>
      <div className="rf-head">
        <div>
          <h2>Foco</h2>
          <p>{simple ? 'Cronômetro de foco, sem extras.' : `Nível ${LEVELS[li].name} · ${g.foco} de Foco · hoje ${todayN} de ${g.minGoal} ${plural(g.minGoal, 'sessão', 'sessões')}`}</p>
        </div>
      </div>

      <div className={`rf-grid${simple ? ' one' : ''}`}>
        <>
          <section className="rf-card rf-session" ref={cardRef} aria-label="Sessão de foco">
            <canvas className="rf-burst" ref={canvasRef} aria-hidden="true" />
            {plantaOn && phase === 'idle' && (
              <div className="rf-cultivo-top-wrap" data-testid="rf-cultivo-selector">
                <button
                  type="button"
                  className="rf-cultivo-topcard"
                  data-testid="rf-open-catalogo"
                  aria-expanded={showCatalogo}
                  onClick={() => {
                    if (!showCatalogo) {
                      setCatTema(especie.tema || 'plantas');
                      setCatBusca('');
                    }
                    setShowCatalogo((v) => !v);
                  }}
                >
                  <div className="rf-cultivo-prev">
                    <div className="rf-cultivo-thumb" aria-hidden="true">
                      <img className="sp" src={urlDoAsset(especie.id, especie.estagios[especie.estagios.length - 1].assetKey) || ''} alt="" />
                      <img className="ch" src={urlDoAsset(especie.id, especie.chao) || ''} alt="" />
                    </div>
                    <div className="rf-cultivo-meta">
                      <span className="eyebrow">
                        {(TEMAS_CULTIVO.find((t) => t.id === (especie.tema || 'plantas'))?.nome || 'Plantas')}
                      </span>
                      <b>{especie.nome}</b>
                      {especie.subtitulo && <small>{especie.subtitulo}</small>}
                    </div>
                  </div>
                  <div className="rf-cultivo-right">
                    {tempoMinimoAtual > 0 && (
                      <span className="rf-min-pill" data-testid="rf-cultivo-tempo-min">
                        <Clock size={12} /> Mín. {tempoMinimoAtual} min
                      </span>
                    )}
                    <span className="rf-pal-pill" data-testid="rf-desbloqueados-count">
                      <Trophy size={12} /> {totalDesbloqueados}/{ESPECIES.length} liberados
                    </span>
                    {especie.paleta && (
                      <span className="rf-pal-pill">
                        <i style={{ background: especie.paleta.c1 }} />
                        <i style={{ background: especie.paleta.c2 }} />
                        <i style={{ background: especie.paleta.c3 }} />
                        <span>{especie.paleta.nome}</span>
                      </span>
                    )}
                    <span className="rf-cultivo-cta">
                      {showCatalogo ? <>Recolher opções<ChevronUp size={15} aria-hidden="true" /></> : <>Trocar cultivo<ChevronDown size={15} aria-hidden="true" /></>}
                    </span>
                  </div>
                </button>

                {showCatalogo && (
                  <div className="rf-cultivo-drawer" role="region" aria-label="Opções de cultivo do Foco" data-testid="rf-catalogo-modal">
                    {/* Prévia dos 5 estágios do item selecionado */}
                    <div className="rf-cat-stages" aria-label={`Progressão de ${especie.nome}`}>
                      {especie.estagios.map((st) => (
                        <div key={st.stageId} className="rf-cat-stage">
                          <img src={urlDoAsset(especie.id, st.assetKey) || ''} alt="" />
                          <b>{st.nome}</b>
                          <span>{Math.round(st.minProgress * 100)}%</span>
                        </div>
                      ))}
                    </div>

                    {bloqueioAviso && (
                      <div className="rf-lock-banner" role="status" data-testid="rf-bloqueio-aviso">
                        <Lock size={14} />
                        <span>{bloqueioAviso}</span>
                      </div>
                    )}

                    {/* Filtros dos 9 Temas e Busca */}
                    <div className="rf-cat-filtros">
                      <div className="rf-chips">
                        {TEMAS_CULTIVO.map((t) => (
                          <button
                            type="button"
                            key={t.id}
                            className="rf-chip"
                            aria-pressed={catTema === t.id}
                            data-testid={`rf-cat-tab-${t.id}`}
                            onClick={() => setCatTema(t.id)}
                          >
                            <i style={{ background: catTema === t.id ? (especie.paleta?.c1 || '#A78BFA') : '#64748B' }} />
                            {t.nome} ({especiesPorTema(t.id).length})
                          </button>
                        ))}
                        <button
                          type="button"
                          className="rf-chip"
                          aria-pressed={catTema === 'todos'}
                          data-testid="rf-cat-tab-todos"
                          onClick={() => setCatTema('todos')}
                        >
                          Todos ({especiesPorTema('todos').length})
                        </button>
                      </div>
                      <input
                        type="search"
                        className="rf-input"
                        aria-label="Buscar no catálogo de cultivo"
                        placeholder="Buscar nome ou paleta..."
                        value={catBusca}
                        onChange={(e) => setCatBusca(e.target.value)}
                        style={{ maxWidth: 230 }}
                      />
                    </div>

                    {/* Grade visual de cartões */}
                    <div className="rf-cat-grid">
                      {especiesPorTema(catTema)
                        .filter((item) => {
                          const q = catBusca.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            item.nome.toLowerCase().includes(q) ||
                            (item.subtitulo || '').toLowerCase().includes(q) ||
                            (item.paleta?.nome || '').toLowerCase().includes(q)
                          );
                        })
                        .map((item) => {
                          const selecionado = item.id === especie.id;
                          const liberado = especieDesbloqueada(item, desafiosCultivo);
                          const desafioItem = desafioDaEspecie(item);
                          const tempoMinItem = tempoMinimoDaEspecie(item);
                          const finalStage = item.estagios[item.estagios.length - 1];
                          return (
                            <button
                              type="button"
                              key={item.id}
                              className={`rf-cat-card${liberado ? '' : ' locked'}`}
                              aria-pressed={selecionado}
                              aria-disabled={!liberado}
                              data-locked={liberado ? 'false' : 'true'}
                              data-testid={`rf-cat-item-${item.id}`}
                              onClick={() => {
                                if (!liberado) {
                                  setBloqueioAviso(`Bloqueado: conclua "${desafioItem?.titulo}" (${desafioItem?.descricao}) para liberar ${item.nome}.`);
                                  return;
                                }
                                setBloqueioAviso('');
                                set({ especie: item.id });
                                if (tempoMinItem > 0 && mins < tempoMinItem) {
                                  setMins(tempoMinItem);
                                  const match = INTENSITY.find((i) => i.mins === tempoMinItem);
                                  setIntensity(match ? match.id : 'custom');
                                }
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 4 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--rx-ink-2)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  {!liberado ? (
                                    <><Lock size={11} /> Bloqueado</>
                                  ) : Number(item.indiceTema ?? 0) <= 1 ? (
                                    'Padrão'
                                  ) : (
                                    `#${String(item.indiceTema || 1).padStart(2, '0')}`
                                  )}
                                </span>
                                {tempoMinItem > 0 ? (
                                  <span className="rf-cat-min">Mín. {tempoMinItem}m</span>
                                ) : item.paleta && (
                                  <span style={{ display: 'inline-flex', gap: 4 }}>
                                    <i style={{ width: 8, height: 8, borderRadius: '50%', background: item.paleta.c1, display: 'inline-block' }} />
                                    <i style={{ width: 8, height: 8, borderRadius: '50%', background: item.paleta.c2, display: 'inline-block' }} />
                                    <i style={{ width: 8, height: 8, borderRadius: '50%', background: item.paleta.c3, display: 'inline-block' }} />
                                  </span>
                                )}
                              </div>
                              <div className="rf-cat-art" aria-hidden="true">
                                <img className="sp" src={urlDoAsset(item.id, finalStage.assetKey) || ''} alt="" />
                                <img className="ch" src={urlDoAsset(item.id, item.chao) || ''} alt="" />
                              </div>
                              <div>
                                <b style={{ display: 'block', fontSize: 13.5 }}>{item.nome}</b>
                                {!liberado && desafioItem ? (
                                  <small className="rf-cat-req">
                                    Desbloqueia: {desafioItem.resumoRegra}
                                  </small>
                                ) : item.subtitulo && (
                                  <small style={{ display: 'block', fontSize: 11, color: 'var(--rx-ink-2)', marginTop: 2 }}>
                                    {item.subtitulo}
                                  </small>
                                )}
                                {liberado && item.paleta && (
                                  <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: item.paleta.c1, marginTop: 4 }}>
                                    {item.paleta.nome}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                    </div>

                    <div className="rf-btns" style={{ justifyContent: 'flex-end', marginTop: 14 }}>
                      <BotaoVidro type="button" base="rf-btn" onClick={() => setShowCatalogo(false)}>
                        Cultivar {especie.nome}
                      </BotaoVidro>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className={`rf-orbit${phase === 'break' ? ' break' : ''}`} ref={orbitRef}>
              <div className="rf-sky" aria-hidden="true">
                {STARS.map((s, i) => <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: i < [30, 48, 70, 94, 120][simple ? 0 : li] ? s.o : 0 }} />)}
              </div>
              <svg viewBox="0 0 340 340" aria-hidden="true">
                <defs>
                  <linearGradient id="rfRing" x1="0" y1="0" x2="1" y2="1">
                    {(simple ? THEMES[0] : theme).stops.map((c, i, a) => <stop key={c} offset={i / (a.length - 1)} stopColor={c} />)}
                  </linearGradient>
                  <linearGradient id="rfBreak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#60A5FA" /><stop offset="1" stopColor="#C4B5FD" /></linearGradient>
                </defs>
                <circle className="path" cx="170" cy="170" r="158" />
                {!simple && Array.from({ length: CYCLE }, (_, i) => {
                  const a = -Math.PI / 2 + (i * 2 * Math.PI) / CYCLE;
                  return <circle key={i} className={`moon${i < moonsOn ? ' on' : ''}${i === moonsOn && moonsOn < CYCLE ? ' next' : ''}`} r="8" cx={170 + Math.cos(a) * 158} cy={170 + Math.sin(a) * 158} />;
                })}
                <circle className="track" cx="170" cy="170" r={R} />
                <circle key={glow} className={`prog${glow ? ' glow' : ''}`} cx="170" cy="170" r={R} transform="rotate(-90 170 170)"
                  style={{ strokeDasharray: C, strokeDashoffset: C * (1 - pct), stroke: phase === 'break' ? 'url(#rfBreak)' : 'url(#rfRing)' }} />
                <circle className="planet" r="6" cx={170 + Math.cos(planetA) * R} cy={170 + Math.sin(planetA) * R} style={{ opacity: pct > 0 && pct < 1 ? 1 : 0 }} />
              </svg>
              {plantaOn && phase === 'idle' && !murcha && (
                <img className="rf-meta" src={urlDoAsset(especie.id, especie.estagios[especie.estagios.length - 1].assetKey) || ''} alt="" aria-hidden="true" draggable={false} />
              )}
              {plantaOn && <Planta especie={especie} estagio={estagio} balanco={balanco} />}
              <div className={`center${plantaOn ? ' planta' : ''}`}>
                <div className="time" role="timer" aria-label={`Tempo restante ${fmt(shownLeft)}`}>{fmt(shownLeft)}</div>
                <div className="phase" aria-live="polite">{phaseLabel}</div>
                {!simple && <div className="cyc">Ciclo: {moonsOn} de {CYCLE}</div>}
              </div>
            </div>

            <div className="rf-panel">
              {phase === 'idle' && (
                <>
                  <div className="rf-field">
                    <span className="lbl">No que vai focar?</span>
                    <div className="rf-chips">
                      {tags.length === 0 && <button type="button" className="rf-chip" aria-pressed="true"><i style={{ background: '#A78BFA' }} />{currentCategory.name}</button>}
                      {tags.map((cat) => (
                        <button type="button" key={cat.id || cat.name} className="rf-chip" aria-pressed={cat.id === currentCategory.id || cat.name === currentCategory.name}
                          onClick={() => { setSelectedCategoryId(cat.id || cat.name); setSelectedSubclassName(''); }}>
                          <i style={{ background: cat.color || '#A78BFA' }} />{cat.name}
                        </button>
                      ))}
                    </div>
                    {tags.length === 0 && <p className="rf-hint">Crie categorias em “Nova categoria”, no menu, para separar seus focos.</p>}
                    {subclasses.length > 0 && (
                      <div className="rf-chips sub">
                        <button type="button" className="rf-chip" aria-pressed={selectedSubclassName === ''} onClick={() => setSelectedSubclassName('')}>Geral</button>
                        {subclasses.map((sub) => (
                          <button type="button" key={sub.id || sub.name} className="rf-chip" aria-pressed={selectedSubclassName === sub.name} onClick={() => setSelectedSubclassName(sub.name)}>{sub.name}</button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="rf-field">
                    <div className="rf-lbl-row">
                      <span className="lbl">Intensidade</span>
                      <button type="button" className="rf-outro" aria-pressed={intensity === 'custom'} onClick={() => setIntensity('custom')}>
                        Personalizado{intensity === 'custom' ? ` · ${mins} min` : ''}
                      </button>
                    </div>
                    <div className="rf-tempos">
                      {INTENSITY.map((it) => (
                        <button type="button" key={it.id} className="rf-tempo" aria-label={`${it.name} · ${it.mins} min`} aria-pressed={intensity === it.id && mins === it.mins} onClick={() => pickIntensity(it)}>
                          <b>{it.mins}</b><span>{it.name}</span>
                        </button>
                      ))}
                    </div>
                    {intensity === 'custom' && (
                      <div className="rf-custom">
                        <label htmlFor="rfCustomMins" className="lbl" style={{ margin: 0, whiteSpace: 'nowrap' }}>
                          Tempo personalizado:
                        </label>
                        <input
                          id="rfCustomMins"
                          type="number"
                          min="1"
                          max="180"
                          value={mins}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(180, Math.round(Number(e.target.value)) || 1));
                            setMins(val);
                            setIntensity('custom');
                          }}
                        />
                        <span className="rf-hint">minutos, de 1 a 180</span>
                      </div>
                    )}
                  </div>
                  <div className="rf-field">
                    <div className="rf-range-head">
                      <label htmlFor="rfTimerRange" className="lbl" style={{ margin: 0 }}>Temporizador</label>
                      <output htmlFor="rfTimerRange" className="rf-range-val">{mins} min</output>
                    </div>
                    <input
                      id="rfTimerRange"
                      type="range"
                      className="rf-range"
                      min="5"
                      max="120"
                      step="1"
                      aria-label="Temporizador de 5 a 120 minutos"
                      value={mins}
                      style={{ '--cheio': `${((Math.max(5, Math.min(120, mins)) - 5) / 115) * 100}%` }}
                      onChange={(e) => {
                        const v = Math.max(5, Math.min(120, Math.round(Number(e.target.value)) || 25));
                        setMins(v);
                        const match = INTENSITY.find((i) => i.mins === v);
                        setIntensity(match ? match.id : '');
                      }}
                    />
                    <div className="rf-range-marks" aria-hidden="true">
                      {[5, 25, 60, 90, 120].map((v) => <span key={v} style={{ left: `${((v - 5) / 115) * 100}%` }}>{v}</span>)}
                    </div>
                  </div>
                  {focoTotalResetMsg && (
                    <div className="rf-foco-total-alert" role="alert" data-testid="rf-foco-total-reset-banner">
                      <ShieldAlert size={16} />
                      <span>{focoTotalResetMsg}</span>
                    </div>
                  )}

                  {g.focoTotal && (
                    <div className="rf-foco-total-info" data-testid="rf-foco-total-badge">
                      <ShieldAlert size={15} />
                      <span><b>Modo Foco Total ativado:</b> se você trocar de aba durante a sessão, o cronômetro reseta na hora e a planta murcha.</span>
                    </div>
                  )}

                  {abaixoDoMinimo && (
                    <div className="rf-min-warn" role="alert" data-testid="rf-tempo-minimo-aviso">
                      <Clock size={15} />
                      <span>
                        <b>{especie.nome}</b> exige pelo menos <b>{tempoMinimoAtual} min</b> de foco para ser cultivado.
                      </span>
                      <button
                        type="button"
                        className="rf-btn ghost"
                        style={{ padding: '4px 10px', minHeight: 30, fontSize: 12 }}
                        onClick={() => {
                          setMins(tempoMinimoAtual);
                          const match = INTENSITY.find((i) => i.mins === tempoMinimoAtual);
                          setIntensity(match ? match.id : 'custom');
                        }}
                      >
                        Ajustar para {tempoMinimoAtual} min
                      </button>
                    </div>
                  )}

                  <div className="rf-btns rf-ir">
                    <BotaoVidro type="button" base="rf-btn" onClick={start} disabled={abaixoDoMinimo}>
                      Começar sessão
                    </BotaoVidro>
                  </div>
                  {plantaOn && (
                    <p className="rf-hint">{murcha
                      ? 'A planta murchou porque a sessão foi descartada. Na próxima ela recomeça da semente.'
                      : `Uma semente de ${especie.nome} cresce enquanto você foca e floresce se a sessão chegar ao fim.`}</p>
                  )}
                </>
              )}

              {running && (
                <>
                  <div className="rf-now"><b>{subject}</b><span>{`${mins} minutos${intensity && INTENSITY.find((i) => i.id === intensity) ? ' · ' + INTENSITY.find((i) => i.id === intensity).name.toLowerCase() : ''}`}</span></div>
                  {focoTotalAtivo && (
                    <div className="rf-foco-total-info" data-testid="rf-foco-total-running">
                      <ShieldAlert size={15} />
                      <span><b>Modo Foco Total ativo:</b> permaneça nesta aba até o fim ou a sessão será resetada.</span>
                    </div>
                  )}
                  <p className="rf-text">{phase === 'paused' ? <><b>Pausa livre · {fmt(pausaTotal)}</b>. Beba água e volte quando puder.</> : 'Celular longe, uma coisa de cada vez.'}</p>
                  <div className="rf-btns" ref={btnsRef}>
                    {phase === 'paused' ? <BotaoVidro type="button" base="rf-btn" onClick={resume}>Retomar foco</BotaoVidro> : <button type="button" className="rf-btn ghost" onClick={pause}>Pausar</button>}
                    <button type="button" className={phase === 'paused' ? 'rf-btn link' : 'rf-btn ghost'} onClick={askStop}>{phase === 'paused' ? 'Encerrar' : 'Parar sessão'}</button>
                  </div>
                  <p className="rf-hint">{phase === 'paused' ? `Até ${MAX_PAUSE_SECONDS / 60} min de pausa não aparecem no certificado. O tempo focado já está guardado.` : 'Precisou parar? O tempo focado fica no seu histórico.'}</p>
                  <CapturaDoFoco user={user} setUser={setUser} assunto={subject} />
                </>
              )}

              {phase === 'done' && last && (
                <>
                  <div>
                    <h3 className="rf-done-title">{last.full ? `Bloco concluído · ${last.durationMins} min em ${last.subject}` : `Tempo guardado · ${last.durationMins} min em ${last.subject}`}</h3>
                    <p className="rf-text rf-done-status"><Check size={15} aria-hidden="true" />Somado ao seu dia e ao histórico do Foco.{last.full ? (!simple && <span className="rf-reward"> +{FOCO.session} de Foco.</span>) : ' Volte quando der.'}</p>
                  </div>
                  {onAgua && (
                    <button type="button" className="rf-btn ghost rf-agua" disabled={aguaFoco} onClick={() => { onAgua(); setAguaFoco(true); }}>
                      <Droplets size={16} aria-hidden="true" />{aguaFoco ? 'Água registrada' : `Bebi água (+${mlCopo} ml)`}
                    </button>
                  )}
                  {!simple && (
                    <div className="rf-field">
                      <label htmlFor="rfNote" className="lbl">Onde parei? <span className="opt">(opcional)</span></label>
                      <div className="rf-row">
                        <input id="rfNote" className="rf-input" maxLength={120} placeholder="Ex.: questão 14 da lista" value={lastNote || note} onChange={(e) => setNote(e.target.value)} disabled={!!lastNote} />
                        <button type="button" className="rf-btn ghost" disabled={!note.trim() || !!lastNote} onClick={() => apply(addNote(g, last.id, note))}>{lastNote ? 'Salvo' : 'Salvar'}</button>
                      </div>
                    </div>
                  )}
                  <div className="rf-btns">
                    {longNext ? (
                      <><BotaoVidro type="button" base="rf-btn" onClick={() => startBreak(true)}>Pausa longa · 20 min</BotaoVidro><button type="button" className="rf-btn ghost" onClick={() => startBreak(false)}>Pausa curta · 5 min</button></>
                    ) : <BotaoVidro type="button" base="rf-btn" onClick={() => startBreak(false)}>Pausa de 5 min</BotaoVidro>}
                    <button type="button" className="rf-btn ghost" onClick={skipBreak}>Pular pausa</button>
                    {last.full && <button type="button" className="rf-btn link" onClick={() => setShowCert(true)}>Ver certificado</button>}
                  </div>
                  {plantaOn && last.plant && (
                    <p className="rf-hint">{last.full ? `O ${especie.nome} floresceu.` : `A planta ficou no estágio ${(especie.estagios.find((e) => e.stageId === last.plant.estagio)?.nome || 'Semente').toLowerCase()}.`}</p>
                  )}
                  {longNext && <p className="rf-hint">Você fez {g.blocks} blocos seguidos. Uma pausa longa ajuda a manter o ritmo.</p>}
                </>
              )}

              {phase === 'break' && (
                <>
                  <div className="rf-now"><b>{breakInfo.long ? 'Pausa longa' : 'Pausa curta'}</b><span>{breakInfo.long ? 'Levante e mexa o corpo.' : 'Cinco minutos para o corpo, não para o celular.'}</span></div>
                  <div className="rf-acts">
                    {BREAK_ACTS.map((a) => (
                      <button type="button" key={a.id} className="rf-act" aria-pressed={breakInfo.act === a.id}
                        onClick={() => setBreakInfo((b) => ({ ...b, act: b.act === a.id ? '' : a.id }))}><b>{a.name}</b>{a.d}</button>
                    ))}
                  </div>
                  <div className="rf-btns">
                    <BotaoVidro type="button" base="rf-btn" disabled={!breakInfo.act} onClick={() => finishBreak(true)}>Fiz a pausa</BotaoVidro>
                    <button type="button" className="rf-btn ghost" onClick={() => finishBreak(true)}>Encerrar pausa</button>
                  </div>
                </>
              )}
            </div>
          <div className="rf-tools" role="group" aria-label="Ajustes do foco">
            {!simple && <button type="button" className="rf-switch" role="switch" aria-checked={!!g.planta} onClick={() => set({ planta: !g.planta })}><span className="knob" />Planta</button>}
            <button
              type="button"
              className="rf-switch"
              role="switch"
              aria-checked={!!g.focoTotal}
              data-testid="rf-switch-foco-total"
              disabled={running}
              onClick={() => set({ focoTotal: !g.focoTotal })}
            >
              <span className="knob" />Modo Foco Total
            </button>
            <button type="button" className="rf-switch" role="switch" aria-checked={simple} onClick={() => set({ simple: !simple })}><span className="knob" />Modo simples</button>
            <button type="button" className="rf-switch" role="switch" aria-checked={!!g.reduce} onClick={() => set({ reduce: !g.reduce })}><span className="knob" />Reduzir movimento</button>
          </div>
          </section>

          <section className="rf-card rf-semana" aria-labelledby="rfRep">
            <div className="rf-card-head"><div><h3 id="rfRep">Sua semana de foco</h3><p className="rf-sub">Segunda a domingo. Pausas planejadas não contam como falta.</p></div></div>
            <div className="rf-dado">
              <strong>{rep.minutes >= 60 && <>{Math.floor(rep.minutes / 60)}<small>h</small>{' '}</>}{(rep.minutes < 60 || rep.minutes % 60 > 0) && <>{rep.minutes % 60}<small>min</small></>}</strong>
              <ul>
                <li><b>{rep.sessions}</b> {plural(rep.sessions, 'sessão concluída', 'sessões concluídas')}</li>
                {!simple && <li><b>{rep.metDays}</b> {plural(rep.metDays, 'dia', 'dias')} com a meta mínima</li>}
                <li><b>{rep.subjects.length}</b> {plural(rep.subjects.length, 'frente avançada', 'frentes avançadas')}</li>
              </ul>
            </div>
            <div className="rf-report">
              <div>
                <h4>Minutos por dia</h4>
                <div className={`rf-bars${week.some((d) => d.min) ? '' : ' vazia'}`} role="img" aria-label={`Minutos de foco por dia: ${week.map((d) => `${d.name} ${d.st === 'rest' ? 'pausa' : d.min + ' min'}`).join(', ')}`}>
                  {week.map((d) => (
                    <div key={d.iso} className={`bar${d.isToday ? ' today' : ''}${d.min ? '' : ' zero'}`} title={`${d.name}: ${d.st === 'rest' ? 'pausa planejada' : fmtMin(d.min)}`}>
                      <span className="v">{d.st === 'rest' ? 'pausa' : d.min || ''}</span>
                      <i className={d.st === 'rest' ? 'rest' : ''} style={{ height: d.st === 'rest' || !d.min ? 4 : Math.max(8, Math.round((d.min / maxMin) * 168)) }} />
                      <span>{d.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4>O que avançou</h4>
                {rep.subjects.length ? <ul className="rf-list">{rep.subjects.map(([k, v]) => <li key={k}>{k}<span>{fmtMin(v)}</span></li>)}</ul>
                  : <p className="rf-hint">Quando você concluir sessões nesta semana, elas aparecem aqui.</p>}
                {!simple && rep.patterns.length > 0 && (<><h4>Padrões</h4>{rep.patterns.map((p) => <p key={p} className="rf-pattern">{p}</p>)}</>)}
              </div>
              <div>
                <h4>Sessões de hoje</h4>
                {rep.today.length ? (
                  <ul className="rf-log">{rep.today.map((l) => (
                    <li key={l.id}><span>{l.at}</span><b>{l.subject}</b><span>{l.mins} min{l.full ? '' : ' · parcial'}</span>{(l.goal || l.note) && <em>{[l.goal, l.note].filter(Boolean).join(' → ')}</em>}</li>
                  ))}</ul>
                ) : <p className="rf-hint">Nenhuma sessão hoje ainda. Quando concluir, ela aparece aqui.</p>}
              </div>
            </div>
          </section>

        </>

        {!simple && (
          <>
            <section className="rf-card rf-constel" aria-labelledby="rfCon">
              <div className="rf-card-head"><div><h3 id="rfCon">Constância da semana</h3>
                <p className="rf-sub">{rep.metDays} de {week.filter((d) => d.st === 'met' || d.st === 'below' || d.st === 'today').length} {plural(week.filter((d) => d.st === 'met' || d.st === 'below' || d.st === 'today').length, 'dia', 'dias')} até hoje com a meta mínima de {g.minGoal} {plural(g.minGoal, 'sessão', 'sessões')}. Hoje: {todayN} de {g.minGoal}.</p></div></div>
              <svg viewBox="0 0 300 120" role="img" aria-label={`Constância da semana: ${rep.metDays} dias com a meta mínima`}>
                <defs><linearGradient id="rfLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#60A5FA" /></linearGradient></defs>
                {week.slice(0, 6).map((d, i) => {
                  const a = d.st; const b = week[i + 1].st;
                  const ok = (x) => x === 'met' || x === 'rest';
                  return ok(a) && ok(b) && (a === 'met' || b === 'met')
                    ? <line key={d.iso} className="ln" x1={pts[i][0]} y1={pts[i][1]} x2={pts[i + 1][0]} y2={pts[i + 1][1]} /> : null;
                })}
                {week.map((d, i) => {
                  const [x, y] = pts[i];
                  const label = { met: 'meta cumprida', below: 'abaixo da meta', rest: 'pausa planejada', future: 'ainda não chegou', today: 'hoje, em andamento' }[d.st];
                  const toggle = () => setG(toggleRest(g, d.iso));
                  return (
                    <g key={d.iso}>
                      <title>{`${d.name}: ${label}${d.n ? `, ${d.n} sessões` : ''}`}</title>
                      <circle className={d.st === 'today' ? 'star-today' : `star-${d.st}`} cx={x} cy={y} r={d.st === 'below' ? 3.5 : 6} />
                      {d.iso > today && <circle className="hit" cx={x} cy={y} r="16" tabIndex={0} role="button" aria-label={`${d.name}: ${d.st === 'rest' ? 'desfazer pausa planejada' : 'planejar pausa'}`}
                        onClick={toggle} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }} />}
                      <text x={x} y="108" textAnchor="middle" className={d.isToday ? 'today' : ''}>{d.name}</text>
                    </g>
                  );
                })}
              </svg>
              <div className="rf-legend">
                <span><i className="l-met" />Meta mínima</span><span><i className="l-below" />Abaixo da meta</span><span><i className="l-rest" />Pausa planejada</span>
              </div>
              <p className="rf-hint">Toque num dia futuro para planejar uma pausa.</p>
              <div className="rf-goal">
                <span>Minha meta mínima por dia</span>
                <span className="rf-stepper">
                  <button type="button" aria-label="Diminuir meta" onClick={() => apply(setGoal(g, g.minGoal - 1))}>−</button>
                  <b>{g.minGoal}</b>
                  <button type="button" aria-label="Aumentar meta" onClick={() => apply(setGoal(g, g.minGoal + 1))}>+</button>
                </span>
              </div>
            </section>

            <section className="rf-card rf-nivel" aria-label="Cristal de foco e nível">
              <div className="rf-crystal">
                <svg viewBox="0 0 84 100" aria-hidden="true">
                  <defs><linearGradient id="rfCrystal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C4B5FD" /><stop offset=".55" stopColor="#A78BFA" /><stop offset="1" stopColor="#60A5FA" /></linearGradient></defs>
                  <polygon points="42,4 74,30 64,90 20,90 10,30" fill="url(#rfCrystal)" opacity=".92" />
                  <polygon points="42,4 74,30 42,40 10,30" fill="#fff" opacity=".28" />
                  <path d="M42,40 L42,96" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" />
                  <polygon points="42,40 64,90 42,96 20,90" fill="#0C1020" opacity=".12" />
                </svg>
                <div>
                  <div className="n">{g.foco}<small>de Foco</small></div>
                  <p className="rf-sub">Cada sessão concluída carrega o cristal. Foco não expira.</p>
                </div>
              </div>
              <div className="rf-lvl">
                <div className="rf-lvl-row"><b>{LEVELS[li].name}</b><span>{next ? `${next.min - g.metDates.length} ${plural(next.min - g.metDates.length, 'dia constante', 'dias constantes')} até ${next.name}` : 'Nível máximo'}</span></div>
                <div className="rf-ladder" role="img" aria-label={`Nível ${li + 1} de ${LEVELS.length}`}>{LEVELS.map((l, i) => <span key={l.name} className={i === li ? 'aqui' : ''}><i className={i <= li ? 'on' : ''} />{l.name}</span>)}</div>
                <p className="rf-hint">O nível sobe com dias em que você bate sua meta mínima. Ele nunca desce.</p>
              </div>
              <div className="rf-lvl">
                <div className="rf-lvl-row"><b className="small">Tema do anel</b><span>opcional</span></div>
                <div className="rf-themes">
                  {THEMES.map((t) => {
                    const ok = g.foco >= t.need;
                    return (
                      <button type="button" key={t.id} className="rf-theme" aria-pressed={g.theme === t.id} disabled={!ok} onClick={() => set({ theme: t.id })}>
                        <i style={{ background: `linear-gradient(135deg, ${t.stops.join(', ')})` }} />{t.name}{!ok && ` · ${t.need}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {g.missionsHidden ? (
              <section className="rf-card"><div className="rf-lvl-row"><span>Sugestões ocultas.</span><button type="button" className="rf-btn link" onClick={() => set({ missionsHidden: false })}>Mostrar</button></div></section>
            ) : (
              <section className="rf-card" aria-labelledby="rfMis">
                <div className="rf-card-head">
                  <div><h3 id="rfMis">Sugestões de hoje</h3><p className="rf-sub">Opcionais. Nada acontece se você pular.</p></div>
                  <button type="button" className="rf-btn link" onClick={() => set({ missionsHidden: true })}>Ocultar</button>
                </div>
                <ul className="rf-missions">
                  {MISSIONS.filter((m) => !missions.hidden.includes(m.id)).map((m) => {
                    const done = missions.done.includes(m.id);
                    return (
                      <li key={m.id} className={done ? 'done' : ''}>
                        {m.manual && !done
                          ? <button type="button" className="dot" aria-label={`Marcar como feito: ${m.text}`} onClick={() => apply(markMission(g, m.id))} />
                          : <span className="dot" aria-hidden="true" />}
                        <span className="txt">{m.text}<small>{done ? 'Feito' : m.manual ? `Marque quando fizer · +${FOCO.mission} de Foco` : `+${FOCO.mission} de Foco`}</small></span>
                        <button type="button" className="x" aria-label={`Tirar sugestão: ${m.text}`} onClick={() => setG(hideMission(g, m.id))}><X size={16} /></button>
                      </li>
                    );
                  })}
                  {MISSIONS.every((m) => missions.hidden.includes(m.id)) && <li className="rf-hint">Nenhuma sugestão para hoje.</li>}
                </ul>
              </section>
            )}

            <section className="rf-card" aria-labelledby="rfBad">
              <div className="rf-card-head"><div><h3 id="rfBad">Emblemas</h3><p className="rf-sub">Só você vê. Sem ranking.</p></div></div>
              <div className="rf-badges">
                {BADGES.map((b) => (
                  <div key={b.id} className={`badge${g.badges[b.id] ? ' on' : ''}`}>
                    <Emblem glyph={b.glyph} on={!!g.badges[b.id]} uid={b.id} />
                    <b>{b.name}</b>{g.badges[b.id] ? 'Conquistado' : b.how}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

          {/* ACOMPANHAMENTO DE PLANTINHAS E ELEMENTOS PRODUZIDOS (SEMANA / MÊS) */}
          <section className="rf-card" aria-labelledby="rfJardim" data-testid="rf-jardim-evolucao" data-larga>
            <div className="rf-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h3 id="rfJardim">Seus cultivos</h3>
                <p className="rf-sub">
                  Cada sessão deixa um aqui: plantas, mundos, naves e outros elementos.
                </p>
              </div>
              <div className="rf-chips" role="group" aria-label="Período de evolução dos cultivos">
                <button
                  type="button"
                  className="rf-chip"
                  aria-pressed={periodoCultivo === 'semana'}
                  data-testid="rf-jardim-periodo-semana"
                  onClick={() => setPeriodoCultivo('semana')}
                >
                  7 dias
                </button>
                <button
                  type="button"
                  className="rf-chip"
                  aria-pressed={periodoCultivo === 'mes'}
                  data-testid="rf-jardim-periodo-mes"
                  onClick={() => setPeriodoCultivo('mes')}
                >
                  30 dias
                </button>
              </div>
            </div>

            <ul className="rf-fatos">
              <li><b data-testid="rf-jardim-concluidos">{evolucaoCultivos.concluidos}</b> {plural(evolucaoCultivos.concluidos, 'cultivo concluído', 'cultivos concluídos')}</li>
              <li><b data-testid="rf-jardim-tempo">{fmtMin(evolucaoCultivos.tempoTotalMin)}</b> de foco neles</li>
              <li><b>{evolucaoCultivos.emEvolucao}</b> em evolução parcial</li>
              <li><b>{evolucaoCultivos.variedades}</b> {plural(evolucaoCultivos.variedades, 'espécie cultivada', 'espécies cultivadas')}</li>
            </ul>

            {evolucaoCultivos.itens.length === 0 ? (
              <div className="rf-jardim-empty" data-testid="rf-cultivos-vazio">
                <img
                  src={urlDoAsset(especie.id, especie.estagios[especie.estagios.length - 1].assetKey) || ''}
                  alt=""
                  width="54"
                  height="54"
                />
                <div>
                  <b>Nenhum cultivo registrado {periodoCultivo === 'semana' ? 'nos últimos 7 dias' : 'nos últimos 30 dias'}</b>
                  <p className="rf-hint" style={{ margin: '4px 0 0' }}>
                    Conclua uma sessão e {especie.nome} aparece aqui.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="rf-jardim-list" data-testid="rf-cultivos-lista">
                {evolucaoCultivos.itens.slice(0, 24).map((item) => (
                  <li key={item.id} className="rf-jardim-item" data-testid="rf-cultivo-item">
                    <div className="rf-jardim-thumb">
                      <img
                        src={urlDoAsset(item.especie.id, item.estagio.assetKey)}
                        alt={`${item.especie.nome} — ${item.estagio.nome}`}
                        width="48"
                        height="48"
                      />
                    </div>
                    <div className="rf-jardim-info">
                      <div className="rf-jardim-top">
                        <b>{item.especie.nome}</b>
                        <span
                          className="rf-jardim-stage"
                          data-full={item.full ? 'true' : 'false'}
                        >
                          {item.estagio.nome}
                        </span>
                      </div>
                      <span className="rf-jardim-meta">
                        <span>{item.subject} · <b>{item.mins} min</b></span> <span>{item.dataFormatada} às {item.at}</span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* DESAFIOS E DESBLOQUEIOS DE CULTIVO */}
          <section className="rf-card" aria-labelledby="rfDesafios" data-testid="rf-desafios-cultivo" data-larga>
            <div className="rf-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h3 id="rfDesafios">Próximos desafios</h3>
                <p className="rf-sub">
                  Cada desafio cumprido libera novos cultivos.
                </p>
              </div>
              <p className="rf-placar"><b>{desafiosFeitos}</b> de {desafiosCultivo.length} desafios · <b>{totalDesbloqueados}</b> de {ESPECIES.length} cultivos</p>
            </div>
            <ul className="rf-desafios-grid" id="rfDesafiosLista">
              {desafiosEmOrdem.map((d, i) => (
                <li key={d.id} className={`rf-desafio${d.concluido ? ' done' : ''}`} data-testid={`rf-desafio-${d.id}`} hidden={!todosDesafios && i >= 3}>
                  <strong>{d.atual}<small>/{d.meta} {d.tipo === 'sessao_min' || d.tipo === 'minutos_acumulados' ? 'min' : d.tipo === 'dias_distintos' ? 'dias' : 'sessões'}</small></strong>
                  <div className="rf-desafio-bar" aria-hidden="true"><i style={{ width: `${d.progressoPct}%` }} /></div>
                  <b>{d.titulo}</b>
                  <p>{d.descricao}</p>
                  <span className="rf-desafio-reward">{d.concluido ? <><Check size={14} aria-hidden="true" />Liberado</> : `+${d.qtdCultivos} cultivos`}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="rf-btn ghost rf-mais" aria-expanded={todosDesafios} aria-controls="rfDesafiosLista" onClick={() => setTodosDesafios((v) => !v)}>
              {todosDesafios ? <>Mostrar só os próximos<ChevronUp size={16} aria-hidden="true" /></> : <>Ver os {desafiosCultivo.length} desafios<ChevronDown size={16} aria-hidden="true" /></>}
            </button>
          </section>
      </div>

      {stopAsk && (
        <div className="rx-overlay" onClick={stopBack}>
          <div className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="rfStop" onClick={(e) => e.stopPropagation()}>
            <h2 id="rfStop">Encerrar este foco antes do fim?</h2>
            <p>{stopAsk.done > 0 ? `Você já focou ${stopAsk.done} min em ${subject}. Esse tempo continua salvo no seu dia.` : 'Ainda não deu um minuto. Nada é perdido se você parar.'}</p>
            <div className="rf-btns col">
              {/* Pendências (20/12/2026, caderno): continuar fica em destaque; encerrar vem abaixo, neutro */}
              <BotaoVidro type="button" base="rf-btn" autoFocus onClick={stopBack}>Continuar focando</BotaoVidro>
              {stopAsk.done > 0 && <button type="button" className="rf-btn ghost" onClick={stopKeep}>Salvar {stopAsk.done} min e encerrar</button>}
              <button type="button" className={stopAsk.done > 0 ? 'rf-btn link' : 'rf-btn ghost'} onClick={stopDrop}>{stopAsk.done > 0 ? 'Parar sem guardar' : 'Parar'}</button>
              {plantaOn && estagio !== especie.estagios[0] && <p className="rf-hint">Guardar deixa a planta onde chegou. Parar sem guardar faz ela murchar.</p>}
            </div>
          </div>
        </div>
      )}

      {showCert && last && (
        <div className="rx-overlay" onClick={() => setShowCert(false)}>
          <div className="rx-dialog rf-cert" role="dialog" aria-modal="true" aria-labelledby="rfCert" onClick={(e) => e.stopPropagation()}>
            <div className="rf-card-head"><h2 id="rfCert">Certificado da sessão</h2>
              <button type="button" className="x" aria-label="Fechar" onClick={() => setShowCert(false)}><X size={18} /></button></div>
            <canvas ref={certRef} width="500" height="400" />
            <div className="rf-btns"><BotaoVidro type="button" base="rf-btn" onClick={downloadCert}><Download size={16} />Baixar imagem</BotaoVidro></div>
          </div>
        </div>
      )}

      <div className="rf-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="rf-toast">
            {t.glyph && <Emblem glyph={t.glyph} on uid={t.id} />}
            <div>{t.lines.map((l) => <div key={l}>{l}</div>)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
