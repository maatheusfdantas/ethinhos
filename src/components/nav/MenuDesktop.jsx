import React, { useEffect, useRef, useState } from 'react';
import { Building2, ChevronDown, Grip, LifeBuoy, LogOut, Plus, Search, Settings, ShieldAlert, Sparkles, User, Users, Repeat } from 'lucide-react';
import { IconeRelevo } from '../rx/IconeRelevo';
import { BotaoFundo } from '../rx/FundoDeLuz';
import { corModulo } from '../rx/modulos';
import { atalhoTexto } from '../rx/CaixaComando';
import { EscolhaMenu } from './EscolhaMenu';
import '../../styles/menu.css';

/**
 * Menu do computador em três estilos, à escolha da pessoa (pedido do usuário em 28/12/2026):
 * trilho de ícones (padrão), barra no topo e barra embaixo. Recebe a lista de módulos pronta de Nav.jsx,
 * então permissões, preferências e o contexto "Meu espaço" valem igual nos três. No celular nada muda.
 */
const CURTO = { dashboard: 'Painel', habits: 'Hábitos', telemetry: 'Progresso' };
const curto = (m) => CURTO[m.id] || m.label;
const LUGARES = [
  { id: 'rotina', nome: 'Rotina', icone: Repeat, itens: ['habits', 'calendar', 'notes'] },
  { id: 'corpo', nome: 'Corpo e mente', icone: Sparkles, itens: ['workouts', 'alimentacao', 'focus', 'bad_habits'] },
  { id: 'pessoas', nome: 'Pessoas', icone: Users, itens: ['social', 'espacos'] }
];
const FRASE = {
  habits: 'Marcar o dia e ver a semana', calendar: 'Compromissos e horários', notes: 'Lembretes rápidos', workouts: 'Fichas, treino do dia e diário',
  alimentacao: 'Plano e registro das refeições', focus: 'Sessões de concentração', bad_habits: 'Dias sem recaída e apoio', social: 'Amigos e conquistas', espacos: 'Seus profissionais e turmas'
};

/** Abre ao clicar ou ao pousar o mouse; fecha com Esc, clique fora ou escolha. */
function usePainel([aberto, setAberto]) {
  const ref = useRef(null); const t = useRef(null); const porMouse = useRef(false); const gatilho = useRef(null);
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => { if (!ref.current?.contains(e.target)) setAberto(null); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setAberto(null); gatilho.current?.focus(); } };
    document.addEventListener('pointerdown', fora); document.addEventListener('keydown', tecla, true);
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', tecla, true); };
  }, [aberto, setAberto]);
  useEffect(() => () => clearTimeout(t.current), []);
  const fechar = () => { clearTimeout(t.current); setAberto(null); };
  const botao = (id, hover = true) => ({
    'aria-expanded': aberto === id,
    onClick: (e) => { gatilho.current = e.currentTarget; clearTimeout(t.current); if (aberto === id && !porMouse.current) setAberto(null); else setAberto(id); porMouse.current = false; },
    ...(hover ? { onPointerEnter: (e) => { if (e.pointerType !== 'mouse') return; const el = e.currentTarget; clearTimeout(t.current); t.current = setTimeout(() => { if (aberto !== id) { porMouse.current = true; gatilho.current = el; setAberto(id); } }, aberto ? 60 : 140); } } : {})
  });
  const area = { ref, onPointerLeave: () => { clearTimeout(t.current); if (porMouse.current) t.current = setTimeout(() => setAberto(null), 260); }, onPointerEnter: () => {}, onBlur: (e) => { if (e.relatedTarget && !ref.current?.contains(e.relatedTarget)) setAberto(null); } };
  const segura = { onPointerEnter: () => clearTimeout(t.current) };
  return { aberto, fechar, botao, area, segura };
}

function Linha({ icone: I, children, ...r }) {
  return <button type="button" className="np-linha" {...r}><I size={18} strokeWidth={1.9} />{children}</button>;
}

function Conta({ p, fechar }) {
  const faz = (f) => () => { fechar(); f?.(); };
  return (
    <div className="np-conta">
      <div className="np-quem"><b>{p.user?.name || p.user?.username || 'Visitante'}</b><small>{p.user?.subscription_tier || 'Conta Ethos'}</small></div>
      {p.contexto?.(fechar)}
      <Linha icone={User} onClick={faz(p.onOpenProfile)} aria-current={p.activeTab === 'profile' ? 'page' : undefined}>Perfil</Linha>
      <Linha icone={Settings} onClick={faz(p.onOpenAuth)}>Configurações</Linha>
      <BotaoFundo className="np-linha" />
      <EscolhaMenu compacto />
      <Linha icone={LifeBuoy} onClick={faz(p.onOpenSupport)}>Ajuda</Linha>
      {p.isAdmin && <Linha icone={ShieldAlert} onClick={faz(() => p.setActiveTab('admin'))}>Portal admin</Linha>}
      <Linha icone={LogOut} onClick={faz(p.onLogout)}>Sair</Linha>
    </div>
  );
}

function Categorias({ p, fechar }) {
  return (
    <div className="np-cats">
      <h3>Categorias</h3>
      {(p.tags || []).map((c) => <button key={c.id || c.name} type="button" onClick={() => { fechar(); p.onConfigureCategory?.(c); }}><i style={{ background: c.color || 'var(--m)' }} />{c.name}</button>)}
      {p.onCreateCategory && <button type="button" onClick={() => { fechar(); p.onCreateCategory(); }}><Plus size={15} />Nova categoria</button>}
    </div>
  );
}

const iniciais = (u) => (u?.name || u?.username || 'E').split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join('');

function lugaresDe(modulos, inSpace) {
  if (inSpace) {
    const g = [];
    modulos.forEach((m) => { const u = g.find((x) => x.nome === (m.group || m.label)); if (u) u.mods.push(m); else g.push({ id: m.group || m.id, nome: m.group || m.label, icone: m.icon || Building2, mods: [m] }); });
    return g;
  }
  const um = (id) => { const m = modulos.find((x) => x.id === id); return m ? [{ id, nome: curto(m), icone: m.icon, mods: [m] }] : []; };
  const gr = (l) => { const mods = l.itens.map((i) => modulos.find((m) => m.id === i)).filter(Boolean); return mods.length ? [{ ...l, mods }] : []; };
  return [...um('dashboard'), ...gr(LUGARES[0]), ...gr(LUGARES[1]), ...um('telemetry'), ...gr(LUGARES[2])];
}

/* ---------- A: barra no topo ---------- */
function Topo({ p, modulos, inSpace, estado }) {
  const P = usePainel(estado);
  const ir = (id) => { P.fechar(); p.setActiveTab(id); };
  return (
    <header className="np-topo" {...P.area}>
      <button type="button" className="np-marca" onClick={() => ir(inSpace ? 'pro-visao' : 'dashboard')} aria-label="Ethos, ir para o painel">{p.marca}<span>ethos</span></button>
      <nav className="np-lugares" aria-label="Módulos">
        {lugaresDe(modulos, inSpace).map((l) => {
          const ativo = l.mods.find((m) => m.id === p.activeTab);
          const direto = l.mods.length === 1;
          const Icone = ativo?.icon || (direto ? l.mods[0].icon : l.icone);
          return (
            <div key={l.id} className="np-lugar">
              <button type="button" className="np-lbtn" aria-current={ativo ? 'page' : undefined} style={{ '--c': corModulo(ativo?.id || l.mods[0].id) }} {...(direto ? { onClick: () => ir(l.mods[0].id) } : P.botao(l.id))} aria-label={ativo && !direto ? `${l.nome}: ${ativo.label}` : undefined}>
                {ativo ? <IconeRelevo icon={Icone} cor={corModulo(ativo.id)} tamanho={26} /> : null}
                <span>{ativo ? curto(ativo) : direto ? curto(l.mods[0]) : l.nome}</span>
                {!direto && <ChevronDown className="np-seta" size={15} strokeWidth={2.2} />}
              </button>
              {!direto && P.aberto === l.id && (
                <div className="np-painel" {...P.segura}>
                  {l.mods.map((m) => (
                    <button key={m.id} type="button" className="np-mod" aria-current={m.id === p.activeTab ? 'page' : undefined} onClick={() => ir(m.id)}>
                      <IconeRelevo icon={m.icon} cor={corModulo(m.id)} tamanho={38} /><span><b>{m.label}</b>{FRASE[m.id] && <small>{FRASE[m.id]}</small>}</span>
                    </button>
                  ))}
                  {l.id === 'rotina' && !inSpace && <Categorias p={p} fechar={P.fechar} />}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="np-acoes">
        {p.onOpenComando && <button type="button" className="rx-icon-btn" onClick={p.onOpenComando} aria-label={`Buscar ou registrar (${atalhoTexto()})`} title={`Buscar ou registrar (${atalhoTexto()})`}><Search size={19} /></button>}
        {p.acoes}
        <div className="np-lugar">
          <button type="button" className="np-avatar" aria-label="Sua conta" {...P.botao('conta', false)}>{iniciais(p.user)}</button>
          {P.aberto === 'conta' && <div className="np-painel dir"><Conta p={p} fechar={P.fechar} /></div>}
        </div>
      </div>
    </header>
  );
}

/* ---------- B: trilho leve ---------- */
function Trilho({ p, modulos, inSpace, estado }) {
  const P = usePainel(estado);
  const ir = (id) => { P.fechar(); p.setActiveTab(id); };
  const grupos = lugaresDe(modulos, inSpace);
  return (
    <aside className="np-trilho" aria-label="Navegação principal" {...P.area} data-aberto={P.aberto ? '' : undefined}>
      <button type="button" className="np-tbtn np-tmarca" onClick={() => ir(inSpace ? 'pro-visao' : 'dashboard')} aria-label="Ethos, ir para o painel"><i>{p.marca}</i><span>ethos</span></button>
      {p.onOpenComando && <button type="button" className="np-tbtn" onClick={p.onOpenComando} aria-label={`Buscar ou registrar (${atalhoTexto()})`}><i><Search size={20} strokeWidth={1.9} /></i><span>Buscar</span><kbd>{atalhoTexto()}</kbd></button>}
      <nav aria-label="Módulos">
        {grupos.map((g) => <div key={g.id} className="np-tgrupo">{g.mods.map((m) => (
          <button key={m.id} type="button" className="np-tbtn" aria-current={m.id === p.activeTab ? 'page' : undefined} onClick={() => ir(m.id)} aria-label={m.label}>
            <i>{m.id === p.activeTab ? <IconeRelevo icon={m.icon} cor={corModulo(m.id)} tamanho={32} /> : <m.icon size={20} strokeWidth={1.9} />}</i><span><span className="np-longo">{m.label}</span><span className="np-curto" aria-hidden="true">{curto(m)}</span></span>
          </button>))}</div>)}
      </nav>
      <button type="button" className="np-tbtn np-tconta" aria-label="Sua conta" {...P.botao('conta', false)}><i><em className="np-avatar">{iniciais(p.user)}</em></i><span>{p.user?.name || p.user?.username || 'Sua conta'}</span></button>
      {P.aberto === 'conta' && <div className="np-painel np-tpainel"><Conta p={p} fechar={P.fechar} />{!inSpace && <Categorias p={p} fechar={P.fechar} />}</div>}
    </aside>
  );
}

/* ---------- C: dock embaixo ---------- */
function Dock({ p, modulos, inSpace, estado }) {
  const P = usePainel(estado);
  const ir = (id) => { P.fechar(); p.setActiveTab(id); };
  let fixos = (inSpace ? modulos.slice(0, 6) : ['dashboard', 'habits', 'calendar', 'workouts', 'focus', 'telemetry'].map((i) => modulos.find((m) => m.id === i)).filter(Boolean));
  const atual = modulos.find((m) => m.id === p.activeTab);
  if (atual && !fixos.includes(atual)) fixos = [...fixos, atual];
  return (
    <div className="np-dock-area" {...P.area}>
      {P.aberto === 'conta' && (
        <div className="np-painel np-tudo">
          <div className="np-tudo-mods">{lugaresDe(modulos, inSpace).filter((g) => g.mods.length > 1).map((g) => <section key={g.id}><h3>{g.nome}</h3>{g.mods.map((m) => <button key={m.id} type="button" className="np-mod" aria-current={m.id === p.activeTab ? 'page' : undefined} onClick={() => ir(m.id)}><IconeRelevo icon={m.icon} cor={corModulo(m.id)} tamanho={34} /><span><b>{m.label}</b></span></button>)}</section>)}{!inSpace && <Categorias p={p} fechar={P.fechar} />}</div>
          <Conta p={p} fechar={P.fechar} />
        </div>
      )}
      <nav className="np-dock" aria-label="Módulos">
        {p.onOpenComando && <><button type="button" onClick={p.onOpenComando} aria-label={`Buscar ou registrar (${atalhoTexto()})`}><i><Search size={21} strokeWidth={1.9} /></i><span>Buscar</span></button><hr /></>}
        {fixos.map((m) => <button key={m.id} type="button" aria-current={m.id === p.activeTab ? 'page' : undefined} onClick={() => ir(m.id)}><i>{m.id === p.activeTab ? <IconeRelevo icon={m.icon} cor={corModulo(m.id)} tamanho={32} /> : <m.icon size={21} strokeWidth={1.9} />}</i><span>{curto(m)}</span></button>)}
        <hr />
        <button type="button" onClick={p.onNovo} aria-label="Ações rápidas"><i className="np-mais"><Plus size={20} strokeWidth={2.4} /></i><span>Novo</span></button>
        <button type="button" {...P.botao('conta', false)}><i><Grip size={21} strokeWidth={1.9} /></i><span>Tudo</span></button>
      </nav>
    </div>
  );
}

const ESTILO = { topo: Topo, trilho: Trilho, dock: Dock };

export function MenuDesktop({ estilo, modulos, inSpace, ...p }) {
  const V = ESTILO[estilo] || Trilho;
  // Fica aqui em cima para o menu da conta continuar aberto quando a pessoa troca o estilo por ele.
  const estado = useState(null);
  // Perfil mora no menu da conta: aqui ele repetiria.
  return <V p={p} modulos={modulos.filter((m) => m.id !== 'profile')} inSpace={inSpace} estado={estado} />;
}
