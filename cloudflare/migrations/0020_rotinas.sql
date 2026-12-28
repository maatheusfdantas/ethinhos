-- Rotina, função especial dos hábitos (28/12/2026): o tempo de cada passo, um registro por hábito e por dia.
-- Os passos em si ficam no hábito (period_config). Sem esta tabela tudo funciona, só que os registros ficam no aparelho.
-- Só acrescenta uma tabela; não altera nem apaga dados existentes. Reversão: rollback do deploy, a tabela fica sem uso.

CREATE TABLE IF NOT EXISTS habit_routine_log (
  user_id TEXT NOT NULL,
  habit_id TEXT NOT NULL,
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  detail_json TEXT NOT NULL DEFAULT '{}', -- { inicio, fim, curta, cron, depois, pausa, passos: [{ id, nome, estado, seg, aprox, junto, medido }] }
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, habit_id, date)
);
