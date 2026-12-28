-- O sono registrado numa noite continuava contando nos dias seguintes porque `health` não guardava de que dia ele é.
-- Só acrescenta a coluna com o dia (YYYY-MM-DD, no fuso de quem registrou). Não altera nem apaga dados existentes.
-- Linhas antigas ficam com NULL e o app trata como "não é de hoje": pede o registro da noite.
ALTER TABLE health ADD COLUMN sleep_date TEXT;
