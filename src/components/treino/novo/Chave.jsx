import React, { lazy, Suspense } from 'react';

const aviso = { padding: 32, color: 'var(--rx-ink)' };
const SemTela = () => <div role="alert" style={aviso}><p style={{ margin: '0 0 16px' }}>Não foi possível abrir o Treino. Confira a conexão e recarregue a página.</p><button type="button" className="rx-btn" onClick={() => window.location.reload()}>Recarregar</button></div>;
const baixa = () => import('./Novo');
const Novo = lazy(() => baixa().catch(() => ({ default: SemTela })));

// A tela vem em um arquivo à parte: baixa logo depois de abrir o app, para o Treino também abrir se a internet cair.
if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(() => baixa().catch(() => {}), 2500), { once: true });

/** Aba Treino. Desde 28/12/2026 a tela nova é a única, para todas as contas. */
export const AbaTreino = (p) => <Suspense fallback={<p role="status" style={aviso}>Abrindo o Treino…</p>}><Novo {...p} /></Suspense>;
