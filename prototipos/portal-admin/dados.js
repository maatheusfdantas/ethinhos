// Dados fictícios, só para o protótipo.
const ABAS = [['habits', 'Hábitos'], ['calendar', 'Agenda'], ['workouts', 'Treino'], ['focus', 'Foco'], ['bad_habits', 'Maus hábitos'], ['notes', 'Notas'], ['telemetry', 'Progresso'], ['social', 'Comunidade'], ['espacos', 'Espaços']];
const todas = () => Object.fromEntries(ABAS.map(([id]) => [id, true]));
const MODELOS = { personal: 'Personal', nutricionista: 'Nutricionista', clinica: 'Organização Clínica' };
const agora = new Date('2026-12-28T14:30:00');
const ha = (h) => new Date(agora - h * 36e5);

const D = {
  eu: 'eu',
  pessoas: [
    ['eu', 'Você', 'admin', 'admin', 5000, 0.1, 1, 1],
    ['ana', 'Ana Beatriz Moura', 'anabmoura', 'user', 2100, 5, 1, 1],
    ['bruno', 'Bruno Carvalho', 'brunoc', 'user', 47, null, 1, 0],
    ['carla', 'Carla Dias', 'carladias', 'user', 1900, 900, 0, 1],
    ['diego', 'Diego Fernandes de Albuquerque', 'diegofa', 'user', 1500, 30, 1, 1],
    ['elisa', 'Elisa Prado', 'elisap', 'user', 9, null, 1, 0],
    ['fabio', 'Fábio Nunes', 'fabionunes', 'user', 3100, 70, 1, 1],
    ['gio', 'Giovana Reis', 'gioreis', 'user', 620, 2, 1, 1],
    ['heitor', 'Heitor Lima', 'heitorl', 'user', 2800, 26, 1, 1],
    ['iara', 'Iara Santos', 'iarasantos', 'user', 400, 12, 1, 1],
    ['joao', 'João Pedro Teles', 'jpteles', 'user', 1100, 200, 1, 1],
    ['lia', 'Lia Monteiro', 'liam', 'admin', 3900, 50, 1, 1]
  ].map(([id, nome, user, papel, desde, ultimo, ativa, validada]) => ({ id, nome, user, email: `${user}@exemplo.com`, papel, desde: ha(desde), ultimo: ultimo === null ? null : ha(ultimo), ativa: !!ativa, validada: !!validada, abas: { ...todas(), ...(id === 'joao' ? { social: false } : {}) } })),
  chamados: [
    { id: 'c1', de: 'diego', assunto: 'Treino não salvou', texto: 'Terminei o treino de ontem e ele não aparece no histórico. Fiz pelo celular, sem internet na academia.', em: ha(44), st: 'aberto', resp: '' },
    { id: 'c2', de: 'ana', assunto: 'Não consigo mudar a meta de água', texto: 'Mudei a meta para 2,5 litros, mas ela volta para 2 litros quando abro o app no celular.', em: ha(6), st: 'aberto', resp: '', libera: { o: 'Hábitos e Saúde', ate: 'amanhã, 8h' } },
    { id: 'c3', de: 'gio', assunto: 'Como convido uma amiga?', texto: 'Quero que ela veja minha sequência na Comunidade.', em: ha(80), st: 'em_andamento', resp: 'Oi, Giovana. Na Comunidade, toque em Adicionar e procure pelo @ dela. Conseguiu?', respEm: ha(70) },
    { id: 'c4', de: 'fabio', assunto: 'Modo para tablet', texto: 'Seria bom ter duas colunas no tablet.', em: ha(247), st: 'resolvido', resp: 'Obrigado pela ideia, Fábio. Guardamos aqui.', respEm: ha(240) }
  ],
  espera: [
    { id: 'w1', nome: 'Gabriela Lima', email: 'gabi@exemplo.com', em: ha(20) },
    { id: 'w2', nome: 'Henrique Sá', email: 'henrique@exemplo.com', em: ha(98) }
  ],
  prof: [
    { id: 'heitor', modelo: 'personal', espaco: 'Heitor Lima Treinos', gente: 14, ativo: true, desde: ha(1400) },
    { id: 'iara', modelo: 'nutricionista', espaco: 'Nutrição com Iara', gente: 6, ativo: true, desde: ha(300) }
  ],
  denuncias: [{ id: 'd1', o: 'Capa da turma', espaco: 'Heitor Lima Treinos', n: 2, motivo: 'imagem de outra pessoa sem autorização', em: ha(15) }],
  abas: todas(),
  log: [
    ['admin', 'Você', 'reativou a conta de João Pedro Teles', 3],
    ['conta', 'Giovana Reis', 'entrou no app', 2],
    ['conta', 'Ana Beatriz Moura', 'liberou Hábitos e Saúde para o suporte até amanhã, 8h', 5],
    ['conta', 'Elisa Prado', 'criou a conta e ainda não validou', 9],
    ['seguranca', 'Alguém', 'errou a senha de @carladias 5 vezes e foi bloqueado por 15 minutos', 21],
    ['admin', 'Lia Monteiro', 'trocou a senha de Fábio Nunes', 73],
    ['seguranca', 'Fábio Nunes', 'tentou abrir o portal admin sem permissão', 75],
    ['admin', 'Lia Monteiro', 'desativou a conta de Carla Dias', 880]
  ].map(([tipo, quem, oque, h]) => ({ tipo, quem, oque, em: ha(h) })).sort((a, b) => b.em - a.em)
};
