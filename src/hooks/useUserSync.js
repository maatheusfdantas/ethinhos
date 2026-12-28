import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../utils/api';
import { normalizeHealthForToday, todayLocal } from '../utils/healthDay';
import { normalizeHabitsForToday, stampProgressDates } from '../utils/habitDay';

/**
 * useUserSync
 * Hidratação e persistência dos dados do usuário.
 *
 * Regras (auditoria 15/11/2026: A1, S5, F1, F2):
 * - O servidor é a fonte da verdade depois de uma carga bem-sucedida. Itens que só existem no cache
 *   local NÃO são reenviados automaticamente (podiam ser itens apagados em outro aparelho); ficam
 *   guardados em `ethos_unsynced_backup_<id>` para não se perderem.
 * - Se a carga inicial falhar, nada é sincronizado (antes, listas vazias ou velhas apagavam dados).
 *   Uma nova tentativa de carga acontece em 30 s.
 * - A sincronização envia só o que mudou desde a última gravação confirmada. Exclusões viram chamadas
 *   explícitas de excluir. Uma aba antiga não ressuscita o que foi apagado em outra.
 * - Proteção contra "esvaziamento": uma lista que passa de 5 ou mais itens para zero de uma vez não
 *   gera exclusões (isso só acontece por reset de tela, não por ação da pessoa).
 * - Notas e música têm persistência própria (utils/postits.js e o Perfil); a sincronização não as reenvia.
 * - Ao sair da conta, o envio pendente é feito na hora, antes de o token ser apagado.
 * - Pendências (J02/J12, 20/12/2026): o que mudou e o servidor ainda não confirmou fica listado em
 *   `ethos_sync_pending_<id>`. Na próxima carga esses itens são mantidos (versão do aparelho) e
 *   reenviados, em vez de sumirem da tela. Item só local que NÃO está pendente segue a regra F1.
 * - Falha ao salvar (503, sem internet) não é mais silenciosa: `syncError` fica verdadeiro e
 *   `syncFailSeq` sobe a cada envio feito por uma ação que falhou (a tela avisa a cada vez). Há nova
 *   tentativa automática em 15 s, sem novo aviso.
 * - Água, sono e fichas de treino (26/12/2026) seguem a mesma regra de pendência, como `health: true` e
 *   `workouts: true`. Antes, o que era registrado sem internet era trocado pelo valor do servidor ao recarregar.
 * - Hábitos por dia (proposta 15): num dia novo o progresso de outro dia começa zerado, e toda mudança
 *   de progresso carimba o dia de hoje em `doneDate` (utils/habitDay.js).
 */
export const MASS_DELETE_GUARD = 5;

const COLLECTIONS = [
  { key: 'habits', prefix: 'hab', del: (uid, id) => `/api/user/${uid}/habit/${encodeURIComponent(id)}` },
  { key: 'events', prefix: 'ev', del: (uid, id) => `/api/user/${uid}/event/${encodeURIComponent(id)}` },
  { key: 'tags', prefix: 'tag', del: (uid, id) => `/api/user/${uid}/tag/${encodeURIComponent(id)}` }
];

const toSnapshot = (list) => new Map((Array.isArray(list) ? list : []).filter((i) => i?.id).map((i) => [String(i.id), JSON.stringify(i)]));

/** O que mudou numa coleção desde a última gravação confirmada. */
export function diffCollection(snapshot, list) {
  const items = Array.isArray(list) ? list : [];
  const upserts = [];
  const seen = new Set();
  for (const item of items) {
    if (!item?.id) continue;
    const id = String(item.id);
    seen.add(id);
    if (snapshot.get(id) !== JSON.stringify(item)) upserts.push(item);
  }
  let deletes = [...snapshot.keys()].filter((id) => !seen.has(id));
  let blocked = false;
  if (items.length === 0 && snapshot.size >= MASS_DELETE_GUARD) {
    deletes = [];
    blocked = true;
  }
  return { upserts, deletes, blocked };
}

const pendingKey = (uid) => `ethos_sync_pending_${uid}`;

/** Ids com alteração ainda não confirmada pelo servidor, por coleção. */
export function readPending(uid) {
  try {
    const p = JSON.parse(localStorage.getItem(pendingKey(uid)) || '{}');
    return p && typeof p === 'object' ? p : {};
  } catch (_e) {
    return {};
  }
}

/** Calcula as pendências: o que difere do snapshot confirmado, mais as herdadas que ainda existem. */
export function computePending(snapshots, lists, carried = null) {
  const out = {};
  for (const c of COLLECTIONS) {
    const list = Array.isArray(lists[c.key]) ? lists[c.key] : [];
    const ids = new Set(diffCollection(snapshots[c.key] || new Map(), list).upserts.map((i) => String(i.id)));
    if (carried?.[c.key]) {
      const present = new Set(list.filter((i) => i?.id).map((i) => String(i.id)));
      for (const id of carried[c.key]) if (present.has(String(id))) ids.add(String(id));
    }
    if (ids.size) out[c.key] = [...ids];
  }
  return out;
}

function writePending(uid, pending) {
  try {
    if (Object.keys(pending).length) localStorage.setItem(pendingKey(uid), JSON.stringify(pending));
    else localStorage.removeItem(pendingKey(uid));
  } catch (_e) {}
}

/** Junta a lista do servidor com os itens pendentes do aparelho (a versão do aparelho vence para eles). */
export function mergePending(local, server, pendingIds) {
  const p = new Set((pendingIds || []).map(String));
  if (!p.size) return server;
  const localById = new Map((Array.isArray(local) ? local : []).filter((i) => i?.id).map((i) => [String(i.id), i]));
  const serverIds = new Set(server.map((i) => String(i?.id)));
  const added = [...localById.values()].filter((i) => p.has(String(i.id)) && !serverIds.has(String(i.id)));
  const updated = server.map((i) => (p.has(String(i?.id)) && localById.has(String(i.id)) ? localById.get(String(i.id)) : i));
  return [...added, ...updated];
}

/** Saúde do aparelho ainda não confirmada: vence se for do mesmo dia (ou mais nova) que a do servidor. */
export function mergeHealth(local, server, isPending) {
  if (!isPending || !local) return server;
  const [escolhida, outra] = server?.waterDate && local.waterDate && server.waterDate > local.waterDate ? [server, local] : [local, server];
  // A noite mais nova fica, venha de onde vier: a água de um aparelho não apaga o sono registrado no outro.
  const noite = (h) => (h?.sleep?.logged && h.sleep.date) || '';
  return noite(outra) > noite(escolhida) ? { ...escolhida, sleep: outra.sleep } : escolhida;
}

function newId(prefix) {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function useUserSync({
  user,
  setUser,
  habits,
  setHabits,
  events,
  setEvents,
  tags,
  setTags,
  health,
  setHealth,
  workouts,
  setWorkouts
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [syncFailSeq, setSyncFailSeq] = useState(0);
  const syncRetryRef = useRef(null);
  const carriedPendingRef = useRef(null);
  const isHydratedRef = useRef(false);
  const syncTimeoutRef = useRef(null);
  const retryTimeoutRef = useRef(null);
  const hasLoadedFromServerRef = useRef(false);
  const snapshotRef = useRef({ habits: new Map(), events: new Map(), tags: new Map() });
  // Última versão confirmada (texto) de saúde e treinos; null = o servidor ainda precisa receber.
  const confirmedRef = useRef({ health: null, workouts: null });
  // Depois de uma falha, a saúde vai também pela rota própria: a sincronização geral ignora água igual a 0.
  const healthDirectRef = useRef(false);
  const latestRef = useRef({});
  const chainRef = useRef(Promise.resolve());
  const setters = { habits: setHabits, events: setEvents, tags: setTags };
  const prevHabitsRef = useRef([]);

  latestRef.current = { user, habits, events, tags, health, workouts };

  /** Pendências de tudo o que é sincronizado: listas (por id), saúde e treinos (por inteiro). */
  const pendingNow = (cur, carried = null) => {
    const out = computePending(snapshotRef.current, cur, carried);
    for (const k of ['health', 'workouts']) {
      if (carried?.[k] || JSON.stringify(cur[k]) !== confirmedRef.current[k]) out[k] = true;
    }
    return out;
  };

  // Carrega e hidrata dados do usuário
  const loadUserData = async (activeUser) => {
    if (!activeUser?.id) return;
    isHydratedRef.current = false;
    setIsHydrated(false);
    hasLoadedFromServerRef.current = false;
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);

    const uid = activeUser.id;
    const readLocal = (k, fallback) => {
      try {
        const raw = localStorage.getItem(`ethos_${k}_${uid}`);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_e) {
        return fallback;
      }
    };
    const localHabits = normalizeHabitsForToday(readLocal('habits', []));
    const localEvents = readLocal('events', []);
    const localTags = readLocal('tags', []);
    const localWorkouts = readLocal('workouts', []);
    const localHealth = normalizeHealthForToday({
      waterGlasses: 0,
      waterTarget: 10,
      glassMl: 250,
      waterHistory: [],
      sleep: { bedTime: '23:30', wakeTime: '07:00', targetHours: 8, logged: false },
      ...readLocal('health', {})
    });

    // Pendências da sessão anterior. Até o servidor responder, o que muda é comparado com o cache local.
    carriedPendingRef.current = readPending(uid);
    snapshotRef.current = { habits: toSnapshot(localHabits), events: toSnapshot(localEvents), tags: toSnapshot(localTags) };
    confirmedRef.current = { health: JSON.stringify(localHealth), workouts: JSON.stringify(localWorkouts) };

    // 1. Cache local para a tela aparecer na hora
    prevHabitsRef.current = localHabits;
    setHabits(localHabits);
    setEvents(localEvents);
    setTags(localTags);
    setWorkouts(localWorkouts);
    setHealth(localHealth);

    // 2. Servidor
    try {
      const res = await apiFetch(`/api/user/${uid}/data`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const serverHabits = Array.isArray(data.habits) ? data.habits : [];
      const serverEvents = Array.isArray(data.events) ? data.events : [];
      const serverTags = Array.isArray(data.tags) ? data.tags : [];
      const serverWorkouts = Array.isArray(data.workouts) ? data.workouts : [];

      // Itens alterados aqui e ainda não confirmados pelo servidor continuam na tela e são reenviados.
      const pending = readPending(uid);
      const latestHabits = normalizeHabitsForToday(readLocal('habits', []));
      const latestEvents = readLocal('events', []);
      const latestTags = readLocal('tags', []);
      const mergedHabits = mergePending(latestHabits, serverHabits, pending.habits);
      const mergedEvents = mergePending(latestEvents, serverEvents, pending.events);
      const mergedTags = mergePending(latestTags, serverTags, pending.tags);

      // Itens que só existem neste aparelho: guardados à parte, não reenviados nem apagados.
      const localOnly = (local, server) => {
        const ids = new Set(server.map((i) => String(i?.id)));
        return (Array.isArray(local) ? local : []).filter((i) => i?.id && !ids.has(String(i.id)));
      };
      const orphans = { habits: localOnly(localHabits, mergedHabits), events: localOnly(localEvents, mergedEvents), tags: localOnly(localTags, mergedTags) };
      if (orphans.habits.length || orphans.events.length || orphans.tags.length) {
        try {
          const key = `ethos_unsynced_backup_${uid}`;
          const prev = JSON.parse(localStorage.getItem(key) || '[]');
          const list = Array.isArray(prev) ? prev : [];
          list.push({ savedAt: new Date().toISOString(), ...orphans });
          localStorage.setItem(key, JSON.stringify(list.slice(-10)));
        } catch (_e) {}
      }

      const latestWorkouts = readLocal('workouts', []);
      const mergedWorkouts = pending.workouts ? latestWorkouts : serverWorkouts.length > 0 ? serverWorkouts : localWorkouts;
      // Água vale só para o dia em que foi registrada (correção A): valor de outro dia começa em 0.
      const serverHealth =
        data.health && (data.health.waterGlasses > 0 || data.health.sleep?.logged || data.health.waterTarget !== 10)
          ? data.health
          : localHealth;
      const chosenHealth = mergeHealth(readLocal('health', null), serverHealth, pending.health);
      const healthPending = Boolean(pending.health) && chosenHealth !== serverHealth;
      const mergedHealth = normalizeHealthForToday(chosenHealth);
      confirmedRef.current = {
        health: healthPending ? null : JSON.stringify(mergedHealth),
        workouts: pending.workouts ? null : JSON.stringify(mergedWorkouts)
      };
      healthDirectRef.current = healthPending;

      snapshotRef.current = { habits: toSnapshot(serverHabits), events: toSnapshot(serverEvents), tags: toSnapshot(serverTags) };
      carriedPendingRef.current = null;
      const habitsHoje = normalizeHabitsForToday(mergedHabits);
      prevHabitsRef.current = habitsHoje;
      setHabits(habitsHoje);
      setEvents(mergedEvents);
      setTags(mergedTags);
      setWorkouts(mergedWorkouts);
      setHealth(mergedHealth);

      try {
        localStorage.setItem(`ethos_habits_${uid}`, JSON.stringify(mergedHabits));
        localStorage.setItem(`ethos_events_${uid}`, JSON.stringify(mergedEvents));
        localStorage.setItem(`ethos_tags_${uid}`, JSON.stringify(mergedTags));
        localStorage.setItem(`ethos_workouts_${uid}`, JSON.stringify(mergedWorkouts));
        localStorage.setItem(`ethos_health_${uid}`, JSON.stringify(mergedHealth));
        if (Array.isArray(data.badHabits) && data.badHabits.length > 0) {
          localStorage.setItem(`ethos_bad_habits_${uid}`, JSON.stringify(data.badHabits));
        }
        // Mesmas chaves que as Notas e o Perfil leem (antes eram outras e ficavam velhas).
        if (Array.isArray(data.user?.postIts)) {
          localStorage.setItem(`ethos_postits_${uid}`, JSON.stringify(data.user.postIts));
        }
        if (data.user?.activeTrack) {
          localStorage.setItem(`ethos_music_track_${uid}`, JSON.stringify(data.user.activeTrack));
        }
      } catch (_e) {}

      if (data.user) {
        setUser((prev) => (prev ? { ...prev, ...data.user } : data.user));
      }

      hasLoadedFromServerRef.current = true;
    } catch (e) {
      console.warn('[Ethos Sync] Não foi possível carregar do servidor; mostrando o cache local, sem sincronizar. Nova tentativa em 30 s.', e);
      retryTimeoutRef.current = setTimeout(() => {
        if (latestRef.current.user?.id === uid && !hasLoadedFromServerRef.current) loadUserData(latestRef.current.user);
      }, 30000);
    } finally {
      isHydratedRef.current = true;
      setIsHydrated(true);
    }
  };

  /** Envia o que mudou. Chama apiFetch de forma síncrona (o token é lido no momento da chamada). */
  const flushNow = (isRetry = false) => {
    const { user: u, habits: h, events: e, tags: t, health: hl, workouts: w } = latestRef.current;
    if (!u?.id || !hasLoadedFromServerRef.current) return Promise.resolve();
    const uid = u.id;
    const lists = { habits: h, events: e, tags: t };
    const diffs = {};
    for (const c of COLLECTIONS) {
      diffs[c.key] = diffCollection(snapshotRef.current[c.key], lists[c.key]);
      if (diffs[c.key].blocked) console.warn(`[Ethos Sync] ${c.key}: lista esvaziada de uma vez; nenhuma exclusão enviada.`);
    }

    let currentBadHabits;
    try {
      const rawBh = localStorage.getItem(`ethos_bad_habits_${uid}`);
      if (rawBh) currentBadHabits = JSON.parse(rawBh);
    } catch (_e) {}

    const payload = { health: hl, workouts: w, badHabits: currentBadHabits, weight: u.weight };
    for (const c of COLLECTIONS) if (diffs[c.key].upserts.length) payload[c.key] = diffs[c.key].upserts;

    setIsSyncing(true);
    const syncReq = apiFetch(`/api/user/${uid}/sync`, { method: 'PUT', body: JSON.stringify(payload) });
    const healthReq = healthDirectRef.current && hl
      ? apiFetch(`/api/user/${uid}/health`, { method: 'POST', body: JSON.stringify(hl) }).then((r) => r.ok || r.status === 400, () => false)
      : Promise.resolve(true);
    const deleteReqs = COLLECTIONS.flatMap((c) =>
      diffs[c.key].deletes.map((id) =>
        apiFetch(c.del(uid, id), { method: 'DELETE' }).then((r) => ({ key: c.key, id, ok: r.ok }), () => ({ key: c.key, id, ok: false }))
      )
    );

    const falhou = () => {
      healthDirectRef.current = true;
      console.warn('[Ethos Sync] Não foi possível salvar agora; nova tentativa em 15 s.');
      setSyncError(true);
      // Cada ação da pessoa que não foi salva gera um aviso; as novas tentativas automáticas, não.
      if (!isRetry) setSyncFailSeq((n) => n + 1);
      // Nova tentativa sozinha: o que não foi confirmado continua diferente do snapshot.
      if (!syncRetryRef.current) {
        syncRetryRef.current = setTimeout(() => {
          syncRetryRef.current = null;
          if (latestRef.current.user?.id === uid && hasLoadedFromServerRef.current) chainRef.current = chainRef.current.then(() => flushNow(true), () => flushNow(true));
        }, 15000);
      }
    };

    return (async () => {
      try {
        const res = await syncReq;
        const deleted = await Promise.all(deleteReqs);
        const healthOk = await healthReq;
        if (!res.ok || !healthOk || deleted.some((d) => !d.ok)) falhou();
        else {
          healthDirectRef.current = false;
          setSyncError(false);
        }
        if (res.ok) {
          confirmedRef.current.workouts = JSON.stringify(w);
          if (healthOk) confirmedRef.current.health = JSON.stringify(hl);
          let skipped = null;
          try {
            skipped = (await res.json())?.skipped || null;
          } catch (_e) {}
          for (const c of COLLECTIONS) {
            const skip = new Set((skipped?.[c.key] || []).map(String));
            for (const item of diffs[c.key].upserts) {
              if (!skip.has(String(item.id))) snapshotRef.current[c.key].set(String(item.id), JSON.stringify(item));
            }
            // id já usado por outra conta: o item ganha um id novo e vai no próximo envio.
            if (skip.size) setters[c.key]((prev) => prev.map((it) => (skip.has(String(it?.id)) ? { ...it, id: newId(c.prefix) } : it)));
          }
        }
        for (const d of deleted) if (d.ok) snapshotRef.current[d.key].delete(String(d.id));
      } catch (_err) {
        // Conexão instável: o que não foi confirmado continua diferente do snapshot e vai no próximo envio.
        falhou();
      } finally {
        setIsSyncing(false);
        const cur = latestRef.current;
        if (cur.user?.id === uid) writePending(uid, pendingNow(cur));
      }
    })();
  };

  // Virada do dia com o app aberto: a água do dia novo começa em 0 (correção A).
  useEffect(() => {
    let day = todayLocal();
    const t = setInterval(() => {
      const now = todayLocal();
      if (now !== day) {
        day = now;
        setHealth((h) => normalizeHealthForToday(h, now));
        setHabits((hs) => normalizeHabitsForToday(hs, now));
      }
    }, 60000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Carrega ao alterar o usuário logado
  useEffect(() => {
    if (user?.id) {
      loadUserData(user);
    }
  }, [user?.id]);

  // Persistência contínua com debouncing
  useEffect(() => {
    if (!user?.id || !isHydratedRef.current) return;
    const uid = user.id;

    // Progresso mudou: carimba o dia de hoje (o próximo ciclo grava e sincroniza).
    const carimbados = stampProgressDates(prevHabitsRef.current, habits);
    prevHabitsRef.current = carimbados;
    if (carimbados !== habits) {
      setHabits(carimbados);
      return;
    }

    try {
      localStorage.setItem(`ethos_habits_${uid}`, JSON.stringify(habits));
      localStorage.setItem(`ethos_events_${uid}`, JSON.stringify(events));
      localStorage.setItem(`ethos_tags_${uid}`, JSON.stringify(tags));
      localStorage.setItem(`ethos_health_${uid}`, JSON.stringify(health));
      localStorage.setItem(`ethos_workouts_${uid}`, JSON.stringify(workouts));
    } catch (_e) {}
    writePending(uid, pendingNow({ habits, events, tags, health, workouts }, hasLoadedFromServerRef.current ? null : carriedPendingRef.current));

    // Sem carga confirmada do servidor, nada é enviado.
    if (!hasLoadedFromServerRef.current) return;

    // Itens sem id ganham um antes de ir para o servidor (senão viravam duplicados a cada envio).
    let missing = false;
    for (const c of COLLECTIONS) {
      const list = latestRef.current[c.key];
      if (Array.isArray(list) && list.some((i) => i && !i.id)) {
        missing = true;
        setters[c.key]((prev) => prev.map((i) => (i && !i.id ? { ...i, id: newId(c.prefix) } : i)));
      }
    }
    if (missing) return;

    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      syncTimeoutRef.current = null;
      chainRef.current = chainRef.current.then(() => flushNow(), () => flushNow());
    }, 400);

    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, [habits, events, tags, health, workouts, user?.id, user?.weight]);

  const resetSyncState = () => {
    // Envia na hora o que estava pendente (o token ainda existe neste momento).
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
      flushNow();
    }
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
    if (syncRetryRef.current) clearTimeout(syncRetryRef.current);
    syncRetryRef.current = null;
    setSyncError(false);
    isHydratedRef.current = false;
    setIsHydrated(false);
    hasLoadedFromServerRef.current = false;
    snapshotRef.current = { habits: new Map(), events: new Map(), tags: new Map() };
  };

  return {
    isHydrated,
    isSyncing,
    syncError,
    syncFailSeq,
    loadUserData,
    resetSyncState
  };
}
