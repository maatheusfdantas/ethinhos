/* Contas da Rotina, sem tela. Tempos em segundos, horários em milissegundos. */
const L = (() => {
  const HORA = 3600e3;
  const mediana = (v) => {
    if (!v.length) return null;
    const o = [...v].sort((a, b) => a - b), m = o.length >> 1;
    return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
  };
  const dia = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* Só entra o que foi medido ou corrigido pela pessoa: o aproximado não pode ensinar a si mesmo. */
  const tipicoPasso = (rot, hist, pid) => {
    const v = hist.filter((r) => r.rid === rot.id).slice(-30)
      .flatMap((r) => r.passos.filter((p) => p.id === pid && p.estado === 'feito' && !p.aprox && !p.junto && p.seg > 0).map((p) => p.seg));
    if (v.length) return { seg: mediana(v), n: v.length, fonte: 'medido' };
    const p = rot.passos.find((x) => x.id === pid);
    return p?.previsto ? { seg: p.previsto * 60, n: 0, fonte: 'previsto' } : null;
  };
  const tiposDe = (rot, hist) => Object.fromEntries(rot.passos.map((p) => [p.id, tipicoPasso(rot, hist, p.id)]));
  const somaTipica = (rot, hist, curta) => {
    const v = rot.passos.filter((p) => !curta || !p.opcional).map((p) => tipicoPasso(rot, hist, p.id));
    return v.length && v.every(Boolean) ? v.reduce((a, t) => a + t.seg, 0) : null;
  };

  /* A partir daqui o app desconfia que a pessoa esqueceu. */
  const limite = (t) => (t ? Math.max(t.seg * 2, t.seg + 300) : 1800);

  const iniciar = (rot, agora, curta) => ({
    rid: rot.id, inicio: agora, mexeu: agora, curta: Boolean(curta), pausa: 0, pausouEm: null, desde: agora, atual: 0, trilha: [], fim: null,
    passos: rot.passos.filter((p) => !curta || !p.opcional).map((p) => ({ id: p.id, nome: p.nome, estado: 'espera', seg: 0 }))
  });
  const decorrido = (s, agora) => s.passos[s.atual].seg + (s.desde ? Math.max(0, (agora - s.desde) / 1000) : 0);
  const esqueceu = (s, tipos, agora) => {
    if (!s.desde || s.fim) return false;
    const p = s.passos[s.atual];
    return decorrido(s, agora) > (p.novoLimite || limite(tipos[p.id]));
  };
  const seguir = (s, agora) => {
    s.trilha.push(s.atual);
    s.mexeu = agora;
    let i = s.passos.findIndex((p, k) => k > s.atual && p.estado === 'espera');
    if (i < 0) i = s.passos.findIndex((p) => p.estado === 'espera');
    if (s.pausouEm) { s.pausa += (agora - s.pausouEm) / 1000; s.pausouEm = null; }
    if (i < 0) { s.fim = agora; s.desde = null; } else { s.atual = i; s.desde = agora; }
  };
  const feito = (s, tipos, agora, cron = true) => {
    const p = s.passos[s.atual], seg = decorrido(s, agora);
    p.estado = 'feito';
    if (!cron) p.seg = null;
    else if (esqueceu(s, tipos, agora)) { p.medido = seg; p.seg = tipos[p.id]?.seg ?? null; p.aprox = true; }
    else p.seg = seg;
    seguir(s, agora);
  };
  const pular = (s, agora) => { const p = s.passos[s.atual]; p.seg = 0; p.estado = 'pulado'; seguir(s, agora); };
  const aindaEstou = (s, agora) => { const p = s.passos[s.atual]; p.novoLimite = decorrido(s, agora) * 1.5 + 300; s.mexeu = agora; };
  const pausar = (s, agora) => {
    if (s.desde) { s.passos[s.atual].seg = decorrido(s, agora); s.desde = null; s.pausouEm = agora; }
    else { s.pausa += (agora - s.pausouEm) / 1000; s.pausouEm = null; s.desde = agora; }
    s.mexeu = agora;
  };
  /* Voltar devolve ao passo anterior também o tempo corrido no atual: o toque em Feito foi cedo demais. */
  const voltar = (s, agora) => {
    if (!s.trilha.length) return;
    const extra = decorrido(s, agora), de = s.passos[s.atual];
    de.seg = 0; de.estado = 'espera';
    s.atual = s.trilha.pop();
    const p = s.passos[s.atual];
    p.seg = (p.medido ?? p.seg ?? 0) + extra; p.estado = 'espera';
    delete p.medido; delete p.aprox;
    if (s.desde) s.desde = agora;
    s.mexeu = agora;
  };
  const irPara = (s, i, agora) => {
    if (i === s.atual || s.passos[i]?.estado !== 'espera') return;
    if (s.pausouEm) { s.pausa += (agora - s.pausouEm) / 1000; s.pausouEm = null; } else s.passos[s.atual].seg = decorrido(s, agora);
    s.atual = i; s.desde = agora; s.mexeu = agora;
  };
  const usarSempre = (p, tipos) => { p.estado = 'feito'; p.seg = tipos[p.id]?.seg ?? null; p.aprox = true; };
  /* Ninguém corrigiu: o que falta entra com o tempo de sempre, marcado como aproximado. */
  const fecharComSempre = (s, tipos, agora) => {
    s.passos.forEach((p) => { if (p.estado === 'espera') usarSempre(p, tipos); });
    s.desde = null; s.pausouEm = null; s.fim = agora;
  };
  const abandonada = (s, agora) => !s.fim && (agora - s.mexeu > 3 * HORA || dia(agora) !== dia(s.inicio) && agora - s.mexeu > HORA);

  /* Vários passos marcados de uma vez: o tempo do grupo é real, só a divisão é estimada pelo tempo de sempre. */
  const separarJuntos = (s, tipos) => {
    const feitos = s.trilha.map((k) => s.passos[k]).filter((p) => p.estado === 'feito' && !p.aprox && p.seg != null);
    const rapido = (p) => p.seg < Math.max(5, Math.min(30, (tipos[p.id]?.seg || 0) * .15));
    for (let i = 0; i < feitos.length;) {
      let f = i + 1;
      while (f < feitos.length && rapido(feitos[f])) f++;
      const g = feitos.slice(i, f); i = f;
      if (g.length < 2) continue;
      const tudo = g.reduce((a, p) => a + p.seg, 0), sabe = g.every((p) => tipos[p.id]), peso = (p) => (sabe ? tipos[p.id].seg : 1), soma = g.reduce((a, p) => a + peso(p), 0);
      g.forEach((p) => { p.seg = tudo * peso(p) / soma; p.junto = true; });
    }
  };
  const registro = (s, id, cron = true) => ({
    id, rid: s.rid, dia: dia(s.inicio), inicio: s.inicio, fim: s.fim, curta: s.curta, pausa: Math.round(s.pausa), cron,
    passos: s.passos.map(({ id: i, nome, estado, seg, aprox, medido, junto }) => ({ id: i, nome, estado, seg: cron && seg != null ? Math.round(seg) : null, ...(aprox && { aprox }), ...(junto && { junto }), ...(medido && { medido: Math.round(medido) }) }))
  });
  const jaFiz = (rot, hist, agora, id, totalSeg, curta) => {
    const tipos = tiposDe(rot, hist), ps = rot.passos.filter((p) => !curta || !p.opcional);
    const soma = ps.reduce((a, p) => a + (tipos[p.id]?.seg || 0), 0), todos = ps.every((p) => tipos[p.id]);
    return {
      id, rid: rot.id, dia: dia(agora), inicio: null, curta: Boolean(curta), pausa: 0, cron: true, depois: true,
      passos: ps.map((p) => ({ id: p.id, nome: p.nome, estado: 'feito', aprox: true,
        seg: totalSeg == null ? tipos[p.id]?.seg ?? null : Math.round(todos ? totalSeg * tipos[p.id].seg / soma : totalSeg / ps.length) }))
    };
  };
  const total = (r) => r.passos.reduce((a, p) => a + (p.estado === 'feito' ? p.seg || 0 : 0), 0);
  const aproximado = (r) => r.passos.some((p) => p.estado === 'feito' && (p.aprox || p.seg == null));

  /* Menos da metade do normal: a sequência foi tocada de uma vez, não vivida. */
  const relampago = (r, usual) => Boolean(usual && !aproximado(r) && r.passos.some((p) => p.junto) && total(r) < usual / 2);

  const metricas = (rot, hist) => {
    const usual = somaTipica(rot, hist);
    const rs = hist.filter((r) => r.rid === rot.id && r.cron);
    const obrig = new Set(rot.passos.filter((p) => !p.opcional).map((p) => p.id));
    const limpas = rs.filter((r) => !r.curta && !aproximado(r) && !relampago(r, usual) && !r.passos.some((p) => p.estado === 'pulado' && obrig.has(p.id)));
    const tot = limpas.map(total).sort((a, b) => a - b), q = (f) => tot[Math.round((tot.length - 1) * f)];
    const passos = rot.passos.map((p) => {
      const vs = hist.filter((r) => r.rid === rot.id).flatMap((r) => r.passos.filter((x) => x.id === p.id));
      return { ...p, tipico: tipicoPasso(rot, hist, p.id), vezes: vs.length, pulos: vs.filter((x) => x.estado === 'pulado').length };
    });
    const ini = rs.filter((r) => r.inicio).map((r) => { const d = new Date(r.inicio); return d.getHours() * 60 + d.getMinutes(); });
    const meio = Math.floor(limpas.length / 2);
    return {
      vezes: rs.length, medidas: limpas.length, tipico: mediana(tot), de: q(.25), ate: q(.75), passos,
      comeca: mediana(ini),
      antes: limpas.length >= 6 ? mediana(limpas.slice(0, meio).map(total)) : null,
      agora: limpas.length >= 6 ? mediana(limpas.slice(meio).map(total)) : null
    };
  };
  return { mediana, dia, tipicoPasso, tiposDe, somaTipica, limite, iniciar, decorrido, esqueceu, feito, pular, aindaEstou, pausar, voltar, irPara, usarSempre, fecharComSempre, abandonada, registro, jaFiz, separarJuntos, relampago, total, aproximado, metricas };
})();
if (typeof module !== 'undefined') module.exports = L;
