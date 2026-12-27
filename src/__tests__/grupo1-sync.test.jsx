/**
 * Grupo 1 (26/12/2026): água e treinos registrados sem internet não podem sumir ao recarregar.
 */
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { todayLocal } from '../utils/healthDay';

const calls = [];
let data = null;
let online = true;
vi.mock('../utils/api', () => ({
  apiFetch: vi.fn(async (url, opts = {}) => {
    if (!online) throw new Error('sem internet');
    calls.push({ url, body: opts.body ? JSON.parse(opts.body) : null });
    return { ok: true, status: 200, json: async () => (url.endsWith('/data') ? data : { success: true }) };
  })
}));
const { useUserSync, mergeHealth } = await import('../hooks/useUserSync');

const hoje = todayLocal();
const saude = (waterGlasses, waterDate = hoje) => ({ waterGlasses, waterTarget: 10, waterDate, waterHistory: [], sleep: { logged: false } });
function useHarness() {
  const [user, setUser] = useState({ id: 'u1', weight: 70 });
  const [habits, setHabits] = useState([]);
  const [events, setEvents] = useState([]);
  const [tags, setTags] = useState([]);
  const [health, setHealth] = useState({});
  const [workouts, setWorkouts] = useState([]);
  const sync = useUserSync({ user, setUser, habits, setHabits, events, setEvents, tags, setTags, health, setHealth, workouts, setWorkouts });
  return { health, setHealth, workouts, setWorkouts, sync };
}
const pendencias = () => JSON.parse(localStorage.getItem('ethos_sync_pending_u1') || 'null');
const abrir = async (copos) => {
  const r = renderHook(() => useHarness());
  await waitFor(() => expect(r.result.current.health.waterGlasses).toBe(copos));
  await waitFor(() => expect(calls.some((c) => c.url.endsWith('/sync'))).toBe(true));
  await waitFor(() => expect(pendencias()).toBeNull());
  return r;
};

beforeEach(() => {
  calls.length = 0;
  online = true;
  localStorage.clear();
  data = { habits: [], events: [], tags: [], workouts: [{ id: 'w1', name: 'A' }], health: saude(2), user: {} };
});

describe('sem internet', () => {
  it.each([3, 0])('a água mudada para %i continua depois de recarregar e chega ao servidor', async (copos) => {
    const { result, unmount } = await abrir(2);
    online = false;
    act(() => result.current.setHealth((h) => ({ ...h, waterGlasses: copos })));
    await waitFor(() => expect(result.current.sync.syncError).toBe(true));
    expect(pendencias().health).toBe(true);
    unmount();

    online = true;
    calls.length = 0;
    await abrir(copos);
    // Rota própria da saúde: a sincronização geral ignora água igual a 0.
    expect(calls.find((c) => c.url.endsWith('/health')).body.waterGlasses).toBe(copos);
  });

  it('a ficha de treino criada continua depois de recarregar e é reenviada', async () => {
    const { result, unmount } = await abrir(2);
    online = false;
    act(() => result.current.setWorkouts((w) => [...w, { id: 'w2', name: 'B' }]));
    await waitFor(() => expect(result.current.sync.syncError).toBe(true));
    unmount();

    online = true;
    calls.length = 0;
    const { result: depois } = await abrir(2);
    expect(depois.current.workouts.map((w) => w.id)).toEqual(['w1', 'w2']);
    expect(calls.filter((c) => c.url.endsWith('/sync')).at(-1).body.workouts).toHaveLength(2);
  });
});

describe('com o servidor em dia', () => {
  it('sem pendência, vale o servidor (outro aparelho pode ter registrado mais)', async () => {
    localStorage.setItem('ethos_health_u1', JSON.stringify(saude(1)));
    data.health = saude(5);
    await abrir(5);
  });
  it('pendência de um dia anterior não apaga a água de hoje do servidor', () => {
    const servidor = saude(4);
    expect(mergeHealth(saude(9, '2020-01-01'), servidor, true)).toBe(servidor);
  });
});
