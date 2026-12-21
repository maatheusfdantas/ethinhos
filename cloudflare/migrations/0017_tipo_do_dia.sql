-- Tipo de cada dia registrado (20/12/2026): 'minimo' (dia mínimo ligado) ou 'folga' (todos os hábitos de folga).
-- Dia normal não tem linha. Só cria tabela nova; daily_log (0016) não é alterada.
CREATE TABLE IF NOT EXISTS daily_log_tipo (
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('minimo', 'folga')),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, date)
);
