/* Tudo aqui é inventado para o teste. Nada vem de uma conta real. */
function dadosDeTeste(agora) {
  const p = (id, nome, previsto, opcional) => ({ id, nome, previsto, opcional: Boolean(opcional) });
  const habitos = [
    { id: 'manha', nome: 'Manhã', dias: [0, 1, 2, 3, 4, 5, 6], rotina: true, cron: true, ate: '08:00', passos: [
      p('a', 'Levantar', null), p('b', 'Lavar o rosto', null), p('c', 'Escovar os dentes', null),
      p('d', 'Tomar banho', null), p('e', 'Arrumar o cabelo', null, true), p('f', 'Tomar café da manhã', null)] },
    { id: 'agua', nome: 'Beber água ao acordar', dias: [0, 1, 2, 3, 4, 5, 6], feito: true },
    { id: 'andar', nome: 'Caminhar no parque', dias: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'noite', nome: 'Noite', dias: [0, 1, 2, 3, 4, 5, 6], rotina: true, cron: true, ate: '', passos: [
      p('n1', 'Guardar o celular', 1), p('n2', 'Separar a roupa de amanhã', 5), p('n3', 'Escovar os dentes', 4), p('n4', 'Ler na cama', 15, true)] }
  ];
  const base = { a: 190, b: 95, c: 215, d: 640, e: 400, f: 930 }, hist = [];
  let s = 7;
  const acaso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let n = 24; n >= 1; n--) {
    if ([19, 11].includes(n)) continue;
    const d = new Date(agora); d.setDate(d.getDate() - n); d.setHours(6, 48 + Math.floor(acaso() * 24), 0, 0);
    const curta = n === 15, lento = 1 + (n / 24) * .16;
    hist.push({ id: `h${n}`, rid: 'manha', dia: L.dia(d), inicio: d.getTime(), curta, pausa: 0, cron: true,
      passos: habitos[0].passos.filter((x) => !curta || !x.opcional).map((x) => {
        const r = { id: x.id, nome: x.nome, estado: 'feito', seg: Math.round(base[x.id] * lento * (.8 + acaso() * .45)) };
        if (x.id === 'e' && [22, 16, 9, 4, 2].includes(n)) return { ...r, estado: 'pulado', seg: 0 };
        if (x.id === 'f' && [13, 6].includes(n)) return { ...r, aprox: true, medido: 5400, seg: base.f };
        return r;
      }) });
  }
  return { habitos, hist, sessao: null, desvio: 0, fechada: null };
}
