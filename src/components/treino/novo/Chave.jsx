import React, { lazy, Suspense } from 'react';
import { apiFetch } from '../../../utils/api';

const Novo = lazy(() => import('./Novo'));

/** Guarda a escolha junto das outras preferências de tela da conta, sem mexer nelas. */
function salva(user, setUser, liga) {
  const pagePreferences = { ...(user.pagePreferences || {}), treinoNovo: liga };
  setUser((u) => ({ ...u, pagePreferences }));
  try { localStorage.setItem(`ethos_pages_${user.id}`, JSON.stringify(pagePreferences)); } catch { /* vale nesta visita */ }
  apiFetch(`/api/user/${encodeURIComponent(user.id)}/profile`, { method: 'PUT', body: JSON.stringify({ pagePreferences }) }).catch(() => { /* fica no aparelho */ });
}

/** Escolhe entre a tela atual do Treino e a nova. A nova só aparece para a conta que ligou; hoje, só o administrador pode ligar. */
export function ChaveDoTreino({ Antiga, podeTrocar, setUser, ...p }) {
  const nova = podeTrocar && p.user?.pagePreferences?.treinoNovo === true;
  if (nova) return <Suspense fallback={<p role="status" style={{ padding: 32 }}>Abrindo o Treino…</p>}><Novo {...p} onTelaAntiga={() => salva(p.user, setUser, false)} /></Suspense>;
  return <>{podeTrocar && <p style={{ margin: '0 0 12px', textAlign: 'right' }}><button type="button" className="rx-btn ghost tiny" onClick={() => salva(p.user, setUser, true)}>Experimentar o Treino novo</button></p>}<Antiga {...p} /></>;
}
