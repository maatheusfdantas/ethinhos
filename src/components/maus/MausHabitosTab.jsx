import React, { useEffect, useRef, useState } from 'react';
import { BotaoVidro, SelectVidro } from '../rx/Vidro';
import { Check, HeartHandshake, Pencil, Phone, Plus, Trash2, X } from 'lucide-react';
import { useFecharComEsc } from '../../hooks/useFecharComEsc';
import '../../styles/espacos.css';
import '../../styles/telas.css';
import '../../styles/estilo-maus.css';

/** Sugestões do formulário (as mesmas do módulo antigo; o texto de impacto com percentuais não aparece mais). */
// Sugestões de um toque. Automutilação saiu daqui (J06, 20/12/2026): é tema clínico, não um "mau hábito" a sugerir.
// O rótulo abaixo continua para quem já tem esse registro.
const SUGESTOES = [
  { title: 'Cigarro / Nicotina', category: 'Saúde Física & Pulmonar', cost_per_day: 15, motivational_reason: 'Recuperar o fôlego, a saúde cardiovascular e viver mais com a família.' },
  { title: 'Bebida Alcoólica', category: 'Saúde Mental & Fígado', cost_per_day: 25, motivational_reason: 'Ter clareza mental total, sono reparador e energia constante nos treinos.' },
  { title: 'Doomscrolling / Redes Excessivas', category: 'Foco & Produtividade', cost_per_day: 0, motivational_reason: 'Parar de queimar minha atenção e focar nos meus objetivos reais de vida.' },
  { title: 'Apostas / Jogos de Azar (Bets)', category: 'Finanças & Estabilidade', cost_per_day: 40, motivational_reason: 'Proteger meu patrimônio, minha paz de espírito e o respeito próprio.' },
  { title: 'Açúcar & Junk Food Compulsivo', category: 'Nutrição & Vitalidade', cost_per_day: 20, motivational_reason: 'Evitar picos de insulina, névoa mental e letargia durante a tarde.' }
];
const ROTULO = { 'Cigarro / Nicotina': 'Cigarro ou nicotina', 'Bebida Alcoólica': 'Bebida alcoólica', 'Automutilação & Autocuidado': 'Automutilação', 'Doomscrolling / Redes Excessivas': 'Redes sociais em excesso', 'Apostas / Jogos de Azar (Bets)': 'Apostas', 'Açúcar & Junk Food Compulsivo': 'Açúcar e ultraprocessados' };
const GATILHOS = ['Estresse ou sobrecarga', 'Ansiedade', 'Pressão de amigos ou do ambiente', 'Tédio', 'Frustração ou solidão', 'Cansaço ou pouco sono', 'Outro motivo'];
const MARCOS = [[0, 'Primeiro dia'], [1, '24 horas'], [3, '3 dias'], [7, '1 semana'], [14, '2 semanas'], [30, '1 mês'], [90, '90 dias'], [180, '6 meses'], [365, '1 ano'], [730, '2 anos']];
const ATERRAMENTO = [
  ['5 coisas que você vê', ['Um objeto na sua frente', 'Uma luz ou sombra', 'Um detalhe no chão ou na parede', 'Suas próprias mãos', 'Uma cor diferente ao redor']],
  ['4 coisas que você pode tocar', ['O tecido da sua roupa', 'A superfície onde você está apoiado', 'A temperatura das suas mãos', 'O chão sob seus pés']],
  ['3 sons que você ouve', ['Um som distante', 'Um som perto, no mesmo ambiente', 'Sua própria respiração']],
  ['2 cheiros', ['O cheiro do ambiente', 'O cheiro da sua roupa ou das mãos']],
  ['1 gosto ou sensação', ['Um gole de água, sentindo o corpo']]
];
const TOTAL_ATERRAMENTO = ATERRAMENTO.reduce((s, [, it]) => s + it.length, 0);
const reais = (v) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Tempo desde o início (dias, horas e minutos inteiros). */
export function tempoLimpo(startedAt, agora = Date.now()) {
  const ms = Math.max(0, agora - new Date(startedAt).getTime());
  const totalMin = Math.floor(ms / 60000);
  const totalH = Math.floor(totalMin / 60);
  return { dias: Math.floor(totalH / 24), horas: totalH % 24, minutos: totalMin % 60 };
}
/** Marco atual e o próximo, para a barra de progresso. */
export function marcos(dias) {
  const i = Math.max(0, MARCOS.findIndex(([d], k) => dias >= d && (k === MARCOS.length - 1 || dias < MARCOS[k + 1][0])));
  const [d0, atual] = MARCOS[i];
  const prox = MARCOS[Math.min(i + 1, MARCOS.length - 1)][0];
  return { atual, proximo: prox, falta: Math.max(0, prox - dias), pct: prox > d0 ? Math.round(((dias - d0) / (prox - d0)) * 100) : 100 };
}

const dias1 = (n) => (n === 1 ? '1 dia' : `${n} dias`);
/** Frase do marco com singular/plural certo (J06: "1 dias (faltam 1)"); depois do último marco, sem "faltam 0". */
export function textoMarco(m) {
  if (!m.falta) return `Marco atual: ${m.atual}.`;
  return `Marco atual: ${m.atual}. Próximo: ${dias1(m.proximo)} (${m.falta === 1 ? 'falta' : 'faltam'} ${dias1(m.falta)}).`;
}

/** O caminho inteiro, em trechos entre um marco e o outro: feito, em andamento (com a parte já andada) ou por vir. */
const CURTO = { 1: '24 h', 3: '3 dias', 7: '1 semana', 14: '2 semanas', 30: '1 mês', 90: '90 dias', 180: '6 meses', 365: '1 ano', 730: '2 anos' };
export function trechos(dias) {
  return MARCOS.slice(1).map(([fim], i) => {
    const ini = MARCOS[i][0];
    return { fim, nome: CURTO[fim], pct: Math.round(Math.max(0, Math.min(1, (dias - ini) / (fim - ini))) * 100), atual: dias >= ini && dias < fim };
  });
}
function Caminho({ dias }) {
  return (
    <ol className="mh-caminho" aria-hidden="true">
      {trechos(dias).map((x) => <li key={x.fim} className={x.pct === 100 ? 'feito' : x.atual ? 'atual' : ''}><i><s style={{ width: `${x.pct}%` }} /></i><span>{x.nome}</span></li>)}
    </ol>
  );
}

const formVazio = () => ({ title: '', category: '', reason: '', costValue: '', costPeriod: 'none' });

/**
 * Maus hábitos no visual atual do Ethos (proposta 09, aprovada em 21/11/2026). Mesmas props, dados e ações do
 * BadHabitsTab antigo (que continua no código): contador desde o início, recaída com gatilho e anotação (o recorde
 * fica guardado), economia pelo custo informado, histórico, exclusão e o apoio imediato (CVV 188, respiração,
 * 5-4-3-2-1, onda de 15 minutos e água fria). Sem números inventados: o "ganho de foco" e os percentuais saíram.
 * Agora só grava quando algo muda (antes regravava a cópia local toda vez que a aba abria).
 */
export function MausHabitosTab({ user, showToast }) {
  const storageKey = `ethos_bad_habits_${user?.id || 'default'}`;
  const [lista, setLista] = useState(() => { try { const s = localStorage.getItem(storageKey); return s ? JSON.parse(s) : []; } catch { return []; } });
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 10000); return () => clearInterval(t); }, []);

  const mudou = useRef(false);
  useEffect(() => {
    if (!mudou.current) return;
    try { localStorage.setItem(storageKey, JSON.stringify(lista)); } catch { /* sem armazenamento local */ }
    if (user?.id) fetch(`/api/user/${user.id}/profile`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ badHabits: lista }) }).catch(() => showToast?.('Salvo só neste aparelho. Tente de novo com conexão.'));
  }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps
  const alterar = (fn) => { mudou.current = true; setLista(fn); };
  // A lista do servidor pode chegar com a aba já aberta (aparelho novo ou cópia antiga): o app grava a cópia local e
  // atualiza `user`. Sem isto, salvar aqui trocava a lista do servidor pela antiga. Se a pessoa já mexeu, junta as duas.
  const apagados = useRef(new Set());
  useEffect(() => {
    let chegou; try { chegou = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch { return; }
    if (!Array.isArray(chegou) || !chegou.length || JSON.stringify(chegou) === JSON.stringify(lista)) return;
    if (!mudou.current) { setLista(chegou); return; }
    const daqui = new Set(lista.map((h) => h.id));
    setLista([...lista, ...chegou.filter((h) => !daqui.has(h.id) && !apagados.current.has(h.id))]);
  }, [user, storageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const [novo, setNovo] = useState(null);
  const [recaida, setRecaida] = useState(null); // { habit, gatilho, licao }
  const [apagar, setApagar] = useState(null);
  const [editando, setEditando] = useState(null); // { id, title } | null
  const [abandonar, setAbandonar] = useState(null); // habit | null
  const [sos, setSos] = useState(null); // 'resp' | 'ater' | 'onda' | 'frio' | null
  const [telaCheia, setTelaCheia] = useState(false);
  // Esc fecha o diálogo de cima (auditoria de 21/12/2026).
  useFecharComEsc(Boolean(abandonar || apagar || recaida || novo || sos || telaCheia), () => {
    if (abandonar) setAbandonar(null);
    else if (apagar) setApagar(null);
    else if (recaida) setRecaida(null);
    else if (novo) setNovo(null);
    else if (sos) setSos(null);
    else setTelaCheia(false);
  });

  /* ---------- Exercícios ---------- */
  const [resp, setResp] = useState({ on: false, s: 0, ciclo: 1 });
  useEffect(() => {
    if (!resp.on || (!telaCheia && sos !== 'resp')) return undefined;
    const t = setInterval(() => setResp((r) => { const s = (r.s + 1) % 12; return { ...r, s, ciclo: s === 0 ? r.ciclo + 1 : r.ciclo }; }), 1000);
    return () => clearInterval(t);
  }, [resp.on, sos, telaCheia]);
  const fase = resp.s < 4 ? ['in', 'Inspire', 4 - resp.s] : resp.s < 8 ? ['in', 'Segure', 8 - resp.s] : ['out', 'Solte', 12 - resp.s];
  const [marcados, setMarcados] = useState({});
  const feitosAter = Object.values(marcados).filter(Boolean).length;
  const [onda, setOnda] = useState({ on: false, s: 900 });
  const [frio, setFrio] = useState({ on: false, s: 30 });
  useEffect(() => {
    if (!onda.on) return undefined;
    const t = setInterval(() => setOnda((o) => (o.s <= 1 ? { on: false, s: 0 } : { ...o, s: o.s - 1 })), 1000);
    return () => clearInterval(t);
  }, [onda.on]);
  useEffect(() => {
    if (!frio.on) return undefined;
    const t = setInterval(() => setFrio((o) => (o.s <= 1 ? { on: false, s: 0 } : { ...o, s: o.s - 1 })), 1000);
    return () => clearInterval(t);
  }, [frio.on]);
  const minutosOnda = Math.floor((900 - onda.s) / 60);
  const textoOnda = onda.s === 900 ? 'Toque em começar e espere a vontade passar, sem decidir nada agora.'
    : onda.s === 0 ? 'Passaram 15 minutos. A vontade passou ou ficou mais fraca: você atravessou.'
    : minutosOnda < 3 ? 'Subindo: parece urgente, mas costuma durar poucos minutos. Respire e não decida agora.'
    : minutosOnda < 7 ? 'No pico: você já está há alguns minutos aguentando. Daqui a pouco começa a baixar.'
    : minutosOnda < 12 ? 'Baixando: o pior já passou. Continue respirando.' : 'Quase lá: falta pouco para os 15 minutos.';
  const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  /* ---------- Ações ---------- */
  const criar = (e) => {
    e.preventDefault();
    if (!novo.title.trim()) return;
    const instante = new Date();
    const agoraMs = instante.getTime();
    const agoraIso = instante.toISOString();
    const v = parseFloat(String(novo.costValue).replace(',', '.')) || 0;
    const porDia = novo.costPeriod === 'day' ? v : novo.costPeriod === 'week' ? (v > 0 ? Number((v / 7).toFixed(2)) : 0) : novo.costPeriod === 'month' ? (v > 0 ? Number((v / 30).toFixed(2)) : 0) : 0;
    const h = {
      id: `bh_${agoraMs}`, title: novo.title.trim(), category: novo.category.trim() || 'Superação Pessoal', icon_name: 'ShieldOff',
      started_at: agoraIso, created_at: agoraIso,
      cost_per_day: porDia, cost_period: novo.costPeriod, cost_value: v,
      motivational_reason: novo.reason.trim() || 'Construir minha melhor versão com mais saúde e dignidade.',
      impact_description: 'Melhora progressiva da clareza mental e restabelecimento do equilíbrio corporal.',
      best_streak_days: 0, relapse_count: 0, relapses: []
    };
    setAgora(agoraMs);
    alterar((prev) => [h, ...prev]);
    setNovo(null);
    showToast?.(`${h.title}: contagem começou agora.`);
  };
  const confirmarRecaida = (e) => {
    e.preventDefault();
    const h = recaida.habit;
    const { dias } = tempoLimpo(h.started_at, Date.now());
    const best = Math.max(h.best_streak_days || 0, dias);
    const entrada = { date: new Date().toISOString(), days_achieved: dias, trigger: recaida.gatilho, lesson: recaida.licao.trim() || 'Acolher a recaída e retomar o foco imediatamente.' };
    alterar((prev) => prev.map((x) => (x.id === h.id ? { ...x, started_at: new Date().toISOString(), best_streak_days: best, relapse_count: (x.relapse_count || 0) + 1, relapses: [entrada, ...(x.relapses || [])] } : x)));
    setRecaida(null);
    showToast?.(`Contagem recomeçou. Seu recorde de ${best} ${best === 1 ? 'dia' : 'dias'} continua guardado.`);
  };
  const excluir = () => {
    apagados.current.add(apagar.id);
    alterar((prev) => prev.filter((x) => x.id !== apagar.id));
    showToast?.(`Acompanhamento de ${apagar.title} removido.`);
    setApagar(null);
  };
  const salvarNome = (e) => {
    e.preventDefault();
    if (!editando || !editando.title.trim()) return;
    const novoNome = editando.title.trim();
    alterar((prev) => prev.map((x) => (x.id === editando.id ? { ...x, title: novoNome } : x)));
    setEditando(null);
    showToast?.(`Nome atualizado para "${novoNome}".`);
  };
  const confirmarAbandono = () => {
    if (!abandonar) return;
    apagados.current.add(abandonar.id);
    alterar((prev) => prev.filter((x) => x.id !== abandonar.id));
    setAbandonar(null);
    showToast?.('Tudo bem dar um passo atrás e respirar. Estamos com você quando quiser recomeçar, sem culpa.');
  };
  const usarSugestao = (s) => setNovo((f) => ({ ...f, title: s.title, category: s.category, reason: s.motivational_reason, costPeriod: s.cost_per_day > 0 ? 'day' : 'none', costValue: s.cost_per_day > 0 ? String(s.cost_per_day) : '' }));

  const maior = lista.reduce((m, h) => Math.max(m, tempoLimpo(h.started_at, agora).dias), 0);
  const economia = lista.reduce((s, h) => s + tempoLimpo(h.started_at, agora).dias * (Number(h.cost_per_day) || 0), 0);
  // Fase 5 (decisão do usuário em 20/12/2026): o CVV vira uma linha discreta, uma vez por tela,
  // em vez do bloco grande repetido em cima da respiração. O telefone continua a um toque.
  const apoio = (
    <p className="mh-help-mini">
      <Phone size={14} aria-hidden="true" />
      <span>Precisa conversar com alguém? <a href="tel:188">Ligar 188 (CVV)</a>, gratuito e sigiloso, 24 horas.</span>
    </p>
  );

  return (
    <div className="es mh mh-tela">
      <div className="es-head">
        <div><h1>Maus hábitos</h1></div>
        <div className="acts">
          <BotaoVidro type="button" onClick={() => setNovo(formVazio())}><Plus size={16} />Novo acompanhamento</BotaoVidro>
          {/* no celular o cartão de apoio fica depois da lista: este atalho deixa a ajuda no topo */}
          <button type="button" className="rx-btn ghost mh-atalho" onClick={() => setSos('resp')}>Está difícil agora</button>
        </div>
      </div>
      <div className="es-grid">
        <div className="es-stack">
          {lista.length === 0 ? (
            <article className="es-card"><div className="es-empty"><h3>Nada sendo acompanhado</h3><p>Escolha algo que você quer largar e marque quando parou. O Ethos conta o tempo desde então e guarda seu recorde se houver uma recaída.</p><BotaoVidro type="button" onClick={() => setNovo(formVazio())}><Plus size={16} />Começar um acompanhamento</BotaoVidro></div></article>
          ) : lista.map((h) => {
            const t = tempoLimpo(h.started_at, agora);
            const m = marcos(t.dias);
            const gasto = t.dias * (Number(h.cost_per_day) || 0);
            const rel = h.relapses || [];
            return (
              <article className="es-card mh-item" key={h.id} data-testid="mau-habito">
                {editando?.id === h.id ? (
                  <form onSubmit={salvarNome} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                    <input
                      className="es-input"
                      aria-label="Novo nome do mau hábito"
                      value={editando.title}
                      onChange={(e) => setEditando({ ...editando, title: e.target.value })}
                      autoFocus
                      style={{ flex: '1 1 180px' }}
                    />
                    <BotaoVidro type="submit" pequeno>Salvar nome</BotaoVidro>
                    <button type="button" className="rx-btn ghost tiny" onClick={() => setEditando(null)}>Cancelar</button>
                  </form>
                ) : (
                  <h2>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span>{h.title}</span>
                      <button
                        type="button"
                        className="rx-link mh-editar"
                        aria-label={`Editar nome de ${h.title}`}
                        onClick={() => setEditando({ id: h.id, title: h.title })}
                       
                      >
                        <Pencil size={13} />
                        <span>Editar nome</span>
                      </button>
                    </span>
                    <span className="rx-sub" style={{ margin: 0, fontWeight: 500 }}>{h.category}</span>
                  </h2>
                )}
                <div className="mh-count" aria-label={`${t.dias} dias, ${t.horas} horas e ${t.minutos} minutos sem recaída`}>
                  <b className="d">{t.dias}</b><div><b>{t.dias === 1 ? 'dia' : 'dias'}</b><small>{t.horas} h e {t.minutos} min</small></div>
                </div>
                <Caminho dias={t.dias} />
                <p className="rx-sub mh-marco">{textoMarco(m)}</p>
                {h.motivational_reason && <p className="mh-why">{h.motivational_reason}</p>}
                <div className="mh-facts">
                  <span>Recorde <b>{Math.max(h.best_streak_days || 0, t.dias)} dias</b></span>
                  {gasto > 0 && <span>Economia <b>{reais(gasto)}</b> ({reais(h.cost_per_day)} por dia)</span>}
                  <span>{h.relapse_count > 0 ? <><b>{h.relapse_count}</b> {h.relapse_count === 1 ? 'recaída registrada' : 'recaídas registradas'}</> : 'Nenhuma recaída registrada'}</span>
                </div>
                {rel.length > 0 && (
                  <details className="mh-hist"><summary>O que você anotou nas recaídas ({rel.length})</summary>
                    <ul>{rel.map((r, i) => <li key={i}>{new Date(r.date).toLocaleDateString('pt-BR')}, depois de {r.days_achieved || 0} {r.days_achieved === 1 ? 'dia' : 'dias'}. Gatilho: {r.trigger}. {r.lesson}</li>)}</ul>
                  </details>
                )}
                <div className="mh-acts">
                  <button type="button" className="rx-btn ghost tiny" onClick={() => setRecaida({ habit: h, gatilho: GATILHOS[0], licao: '' })}>Registrar recaída</button>
                  <button type="button" className="rx-btn ghost tiny" onClick={() => setAbandonar(h)} aria-label={`Abandonar ${h.title}`}>Abandonar</button>
                  <span className="sp" />
                  <button type="button" className="mh-del" aria-label={`Excluir ${h.title}`} onClick={() => setApagar(h)}><Trash2 size={16} /></button>
                </div>
              </article>
            );
          })}
        </div>
        <aside className="rx-rail">
          <section className="summary">
            <h2>Maior sequência</h2>
            <div className="tl-big" style={{ marginTop: 12 }}>{maior}<small> {maior === 1 ? 'dia' : 'dias'}</small></div>
            {economia > 0 && <p className="rx-sub" style={{ marginTop: 10 }}>{reais(economia)} que deixaram de ser gastos, pelo custo que você informou.</p>}
          </section>
          <section className="mh-apoio">
            <h2>Se estiver difícil agora</h2>
            <p className="rx-sub">Respiração, cinco sentidos, onda de 15 minutos e água fria.</p>
            <button type="button" className="rx-btn" onClick={() => setSos('resp')}>Exercícios para passar o impulso</button>
            {apoio}
          </section>
          <section className="mh-lembrete"><h2>Lembrete</h2><p className="rx-sub">“A vitória sobre si mesmo é a maior de todas as conquistas.” Platão</p></section>
        </aside>
      </div>

      {sos && (
        <div className="rx-overlay" onClick={() => setSos(null)}>
          <div className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="mh-sos-t" style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h2 id="mh-sos-t" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>Para passar o impulso<button type="button" className="rx-link" aria-label="Fechar" onClick={() => setSos(null)}><X size={16} /></button></h2>
            <div className="tl-seg mh-sos-abas" role="group" aria-label="Exercício" style={{ marginBottom: 12 }}>
              {[['resp', 'Respiração'], ['ater', '5-4-3-2-1'], ['onda', 'Onda de 15 min'], ['frio', 'Água fria']].map(([k, l]) => <button key={k} type="button" aria-pressed={sos === k} onClick={() => setSos(k)}>{l}</button>)}
            </div>
            {sos === 'resp' && (<>
              <p>Inspire 4 segundos, segure 4, solte 4. Repita algumas vezes.</p>
              <div className={`mh-orb ${resp.on ? fase[0] : ''}`} aria-live="polite">{resp.on ? `${fase[1]} ${fase[2]}` : 'Pronto?'}</div>
              <p className="rx-sub" style={{ textAlign: 'center', margin: '0 0 12px' }}>{resp.on ? `Ciclo ${resp.ciclo}` : 'Siga o círculo: ele cresce ao inspirar e diminui ao soltar.'}</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                <BotaoVidro type="button" onClick={() => setResp((r) => ({ ...r, on: !r.on }))}>{resp.on ? 'Pausar' : 'Começar'}</BotaoVidro>
                <button type="button" className="rx-btn ghost" onClick={() => setResp({ on: false, s: 0, ciclo: 1 })}>Recomeçar</button>
                <button type="button" className="rx-btn ghost" onClick={() => setTelaCheia(true)}>Tela cheia</button>
              </div>
            </>)}
            {sos === 'ater' && (<>
              <p>Repare no que está à sua volta e marque cada item. {feitosAter} de {TOTAL_ATERRAMENTO}.</p>
              {ATERRAMENTO.map(([titulo, itens], gi) => (
                <div key={titulo} style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: '0 0 4px', fontSize: 14.5, fontWeight: 620 }}>{titulo}</h3>
                  <ul className="mh-g">{itens.map((it, ii) => { const id = `${gi}_${ii}`; return <li key={id}><button type="button" className="rx-check" aria-pressed={Boolean(marcados[id])} aria-label={it} onClick={() => setMarcados((m) => ({ ...m, [id]: !m[id] }))}><Check size={14} strokeWidth={2.6} /></button>{it}</li>; })}</ul>
                </div>
              ))}
              {feitosAter === TOTAL_ATERRAMENTO && <p role="status">Pronto. Você passou pelos cinco sentidos.</p>}
            </>)}
            {sos === 'onda' && (<>
              <p>A vontade costuma subir, chegar a um pico e baixar em alguns minutos.</p>
              <div className="mh-timer" aria-live="off">{relogio(onda.s)}</div>
              <p className="rx-sub" style={{ textAlign: 'center', minHeight: 40 }} aria-live="polite">{textoOnda}</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                <BotaoVidro type="button" disabled={onda.s === 0} onClick={() => setOnda((o) => ({ ...o, on: !o.on }))}>{onda.on ? 'Pausar' : onda.s === 900 ? 'Começar' : 'Continuar'}</BotaoVidro>
                <button type="button" className="rx-btn ghost" onClick={() => setOnda({ on: false, s: 900 })}>Recomeçar</button>
              </div>
            </>)}
            {sos === 'frio' && (<>
              <p>Lave o rosto com água bem fria ou segure gelo nas mãos por 30 segundos. Pode ajudar a desacelerar.</p>
              <div className="mh-timer">{relogio(frio.s)}</div>
              {frio.s === 0 && <p className="rx-sub" style={{ textAlign: 'center' }} role="status">Pronto. Respire devagar mais um pouco.</p>}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                <BotaoVidro type="button" disabled={frio.s === 0} onClick={() => setFrio((o) => ({ ...o, on: !o.on }))}>{frio.on ? 'Pausar' : frio.s === 30 ? 'Começar' : 'Continuar'}</BotaoVidro>
                <button type="button" className="rx-btn ghost" onClick={() => setFrio({ on: false, s: 30 })}>Recomeçar</button>
              </div>
            </>)}
            <div className="mh-sos-pe">{apoio}<button type="button" className="rx-btn ghost" onClick={() => { setSos(null); setResp((r) => ({ ...r, on: false })); }}>Estou melhor, fechar</button></div>
          </div>
        </div>
      )}

      {telaCheia && (
        <div className="rx-overlay mh-full" onClick={() => setTelaCheia(false)}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Respiração em tela cheia" style={{ textAlign: 'center' }}>
            <div className={`mh-orb big ${resp.on ? fase[0] : ''}`} aria-live="polite">{resp.on ? `${fase[1]} ${fase[2]}` : 'Pronto?'}</div>
            <p className="rx-sub">{resp.on ? `Ciclo ${resp.ciclo}` : 'Inspire 4, segure 4, solte 4.'}</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              <BotaoVidro type="button" onClick={() => setResp((r) => ({ ...r, on: !r.on }))}>{resp.on ? 'Pausar' : 'Começar'}</BotaoVidro>
              <button type="button" className="rx-btn ghost" onClick={() => setTelaCheia(false)}>Concluir</button>
            </div>
          </div>
        </div>
      )}

      {recaida && (() => {
        const t = tempoLimpo(recaida.habit.started_at, agora);
        const best = Math.max(recaida.habit.best_streak_days || 0, t.dias);
        return (
          <div className="rx-overlay" onClick={() => setRecaida(null)}>
            <form className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="mh-r-t" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()} onSubmit={confirmarRecaida}>
              <h2 id="mh-r-t" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>Registrar recaída<button type="button" className="rx-link" aria-label="Fechar" onClick={() => setRecaida(null)}><X size={16} /></button></h2>
              <p>Acontece. Os {t.dias} {t.dias === 1 ? 'dia' : 'dias'} que você fez continuam contando: seu recorde de {best} {best === 1 ? 'dia' : 'dias'} fica guardado e a contagem recomeça agora.</p>
              <div className="es-field"><SelectVidro rotulo="O que puxou a vontade?" valor={recaida.gatilho} aoMudar={(v) => setRecaida({ ...recaida, gatilho: v })} opcoes={GATILHOS} /></div>
              <div className="es-field"><label htmlFor="mh-l">O que você quer tentar da próxima vez? <span className="rx-sub">(opcional)</span></label><textarea id="mh-l" className="es-input pf-bio" rows={3} value={recaida.licao} onChange={(e) => setRecaida({ ...recaida, licao: e.target.value })} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="rx-btn ghost" onClick={() => setRecaida(null)}>Cancelar</button>
                <BotaoVidro type="submit">Recomeçar a contagem</BotaoVidro>
              </div>
            </form>
          </div>
        );
      })()}

      {novo && (
        <div className="rx-overlay" onClick={() => setNovo(null)}>
          <form className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="mh-n-t" style={{ maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()} onSubmit={criar}>
            <h2 id="mh-n-t" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>Novo acompanhamento<button type="button" className="rx-link" aria-label="Fechar" onClick={() => setNovo(null)}><X size={16} /></button></h2>
            <p>Sugestões</p>
            <div className="es-chips" style={{ marginBottom: 14 }}>{SUGESTOES.map((s) => <button key={s.title} type="button" className="es-chip" aria-pressed={novo.title === s.title} onClick={() => usarSugestao(s)}>{ROTULO[s.title]}</button>)}</div>
            <div className="ag-form">
              <div className="es-field full"><label htmlFor="mh-t">O que você quer largar</label><input id="mh-t" className="es-input" required value={novo.title} onChange={(e) => setNovo({ ...novo, title: e.target.value })} /></div>
              <div className="es-field full"><label htmlFor="mh-m">Por que isso importa para você <span className="rx-sub">(opcional)</span></label><input id="mh-m" className="es-input" value={novo.reason} onChange={(e) => setNovo({ ...novo, reason: e.target.value })} /></div>
              <div className="es-field"><label htmlFor="mh-c">Categoria <span className="rx-sub">(opcional)</span></label><input id="mh-c" className="es-input" placeholder="Ex.: Saúde" value={novo.category} onChange={(e) => setNovo({ ...novo, category: e.target.value })} /></div>
              <div className="es-field"><label htmlFor="mh-v">Quanto gastava <span className="rx-sub">(opcional)</span></label>
                <div className="ag-dt"><input id="mh-v" className="es-input" inputMode="decimal" placeholder="R$" value={novo.costValue} onChange={(e) => setNovo({ ...novo, costValue: e.target.value, costPeriod: novo.costPeriod === 'none' && e.target.value ? 'day' : novo.costPeriod })} />
                  <select className="es-input" aria-label="Período do gasto" value={novo.costPeriod} onChange={(e) => setNovo({ ...novo, costPeriod: e.target.value })}><option value="none">sem custo</option><option value="day">por dia</option><option value="week">por semana</option><option value="month">por mês</option></select></div>
              </div>
              <p className="rx-sub full" style={{ margin: '2px 0 6px' }} data-testid="mh-inicio-exato-msg">
                A contagem começa exatamente agora (0 dias, 0h, 0min), a partir do momento em que você iniciar o acompanhamento.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="rx-btn ghost" onClick={() => setNovo(null)}>Cancelar</button>
              <BotaoVidro type="submit">Começar a contar</BotaoVidro>
            </div>
          </form>
        </div>
      )}

      {apagar && (
        <div className="rx-overlay" onClick={() => setApagar(null)}>
          <div className="rx-dialog" role="alertdialog" aria-modal="true" aria-labelledby="mh-del-t" onClick={(e) => e.stopPropagation()}>
            <h2 id="mh-del-t">Excluir {apagar.title}?</h2>
            <p>A contagem, o recorde e as anotações deste acompanhamento serão apagados.</p>
            <div className="opts" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="rx-btn ghost" onClick={() => setApagar(null)}>Cancelar</button>
              <BotaoVidro type="button" onClick={excluir}>Excluir</BotaoVidro>
            </div>
          </div>
        </div>
      )}

      {abandonar && (
        <div className="rx-overlay" onClick={() => setAbandonar(null)}>
          <div className="rx-dialog" role="dialog" aria-modal="true" aria-labelledby="mh-ab-t" data-testid="mh-abandonar-dialog" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h2 id="mh-ab-t" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <HeartHandshake size={18} />
              <span>Pausar o acompanhamento de {abandonar.title}</span>
            </h2>
            <p style={{ lineHeight: 1.55 }}>
              Não se culpe. Mudar um hábito difícil não é uma linha reta, e cada hora ou dia que você tentou já foi um passo real de cuidado consigo mesmo. Se este não é o momento de continuar este acompanhamento, está tudo bem respirar, tirar esse peso dos ombros e recomeçar apenas quando você se sentir pronto — sem cobranças e sem julgamentos.
            </p>
            <div className="opts" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" className="rx-btn ghost" onClick={() => setAbandonar(null)}>Continuar tentando</button>
              <BotaoVidro type="button" onClick={confirmarAbandono}>Abandonar sem culpa</BotaoVidro>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
