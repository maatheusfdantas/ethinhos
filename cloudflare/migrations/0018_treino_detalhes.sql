-- Treino novo (etapas 2 e 3 do plano de 27/12/2026): tempo de cada série, aquecimento, final e como foi.
-- Uma linha por treino terminado, separada das séries. Sem esta tabela o treino é gravado do mesmo jeito, só sem os detalhes.
-- Só acrescenta uma tabela e um índice; não altera nem apaga dados existentes.

CREATE TABLE IF NOT EXISTS workout_session_extra (
  session_id TEXT PRIMARY KEY,         -- workout_sessions.id
  user_id TEXT NOT NULL,
  felt TEXT,                           -- 'facil' | 'certo' | 'dificil' | nulo
  detail_json TEXT NOT NULL DEFAULT '{}', -- { series: [[chave, número, começo, duração, pausa]], antes, depois, sentiu }
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_workout_session_extra_user ON workout_session_extra (user_id);
