/**
 * Fase 5 (decisão do usuário em 20/12/2026): exportar a Agenda num arquivo .ics para importar no
 * Google Agenda, na Apple Agenda ou no Outlook. Só exporta: não sincroniza e não usa conta externa.
 * Horários vão sem fuso (hora local de quem importa), como a pessoa vê no Ethos.
 */

const DIAS_RRULE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const escapar = (s) => String(s || '')
  .replace(/\\/g, '\\\\')
  .replace(/;/g, '\\;')
  .replace(/,/g, '\\,')
  .replace(/\r?\n/g, '\\n');

const dataIcs = (iso) => String(iso || '').slice(0, 10).replace(/-/g, '');
const horaIcs = (t) => `${String(t || '00:00').slice(0, 5).replace(':', '')}00`;

function diaSeguinte(iso) {
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/** Quebra linhas longas como pede o padrão (no máximo 75 caracteres; continuação começa com espaço). */
function dobrar(linha) {
  if (linha.length <= 75) return linha;
  const partes = [linha.slice(0, 75)];
  for (let i = 75; i < linha.length; i += 74) partes.push(` ${linha.slice(i, i + 74)}`);
  return partes.join('\r\n');
}

function configDe(ev) {
  if (ev?.repeatConfig && typeof ev.repeatConfig === 'object') return ev.repeatConfig;
  try { return JSON.parse(ev?.repeatConfig || '{}') || {}; } catch { return {}; }
}

/** RRULE do evento, ou null se não repete. */
export function rruleDoEvento(ev) {
  const regra = ev?.repeat || ev?.repeatRule || ev?.repeat_rule || 'Nunca';
  const c = configDe(ev);
  let base = null;
  if (regra === 'Diário') base = 'FREQ=DAILY';
  else if (regra === 'Semanal' || regra === 'Quinzenal') {
    const dias = (Array.isArray(c.repeatDays) ? c.repeatDays : []).map((d) => DIAS_RRULE[Number(d) % 7]).filter(Boolean);
    base = `FREQ=WEEKLY;INTERVAL=${regra === 'Quinzenal' ? 2 : 1}${dias.length ? `;BYDAY=${dias.join(',')}` : ''}`;
  } else if (regra === 'Mensal') base = 'FREQ=MONTHLY';
  if (!base) return null;
  if (c.repeatEndType === 'until_date' && c.repeatEndDate) return `${base};UNTIL=${dataIcs(c.repeatEndDate)}T235959`;
  if (c.repeatEndType === 'count' && Number(c.repeatCount) > 0) return `${base};COUNT=${Number(c.repeatCount)}`;
  return base;
}

function linhasDoEvento(ev, carimbo) {
  if (!ev?.date || !ev?.title) return [];
  const diaTodo = Boolean(ev.allDay);
  const fim = ev.endDate && ev.endDate >= ev.date ? ev.endDate : ev.date;
  const l = [
    'BEGIN:VEVENT',
    `UID:${escapar(ev.id || `${ev.date}-${ev.title}`)}@ethos`,
    `DTSTAMP:${carimbo}`,
    `SUMMARY:${escapar(ev.title)}`
  ];
  if (diaTodo) {
    l.push(`DTSTART;VALUE=DATE:${dataIcs(ev.date)}`, `DTEND;VALUE=DATE:${diaSeguinte(fim)}`);
  } else {
    const inicio = ev.startTime || '09:00';
    const termino = ev.endTime && (fim > ev.date || ev.endTime > inicio) ? ev.endTime : inicio;
    l.push(`DTSTART:${dataIcs(ev.date)}T${horaIcs(inicio)}`, `DTEND:${dataIcs(fim)}T${horaIcs(termino)}`);
  }
  const rrule = rruleDoEvento(ev);
  if (rrule) {
    l.push(`RRULE:${rrule}`);
    const pular = configDe(ev).blackoutDates;
    if (Array.isArray(pular)) {
      for (const d of pular) {
        if (diaTodo) l.push(`EXDATE;VALUE=DATE:${dataIcs(d)}`);
        else l.push(`EXDATE:${dataIcs(d)}T${horaIcs(ev.startTime || '09:00')}`);
      }
    }
  }
  if (ev.location) l.push(`LOCATION:${escapar(ev.location)}`);
  const notas = ev.description || ev.notes;
  if (notas) l.push(`DESCRIPTION:${escapar(notas)}`);
  if (ev.category) l.push(`CATEGORIES:${escapar(ev.category)}`);
  l.push('END:VEVENT');
  return l;
}

export function gerarIcs(events, agora = new Date()) {
  const carimbo = agora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ethos//Agenda//PT-BR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Ethos'];
  for (const ev of Array.isArray(events) ? events : []) linhas.push(...linhasDoEvento(ev, carimbo));
  linhas.push('END:VCALENDAR');
  return `${linhas.map(dobrar).join('\r\n')}\r\n`;
}

/** Baixa o arquivo no navegador. */
export function baixarIcs(events, nome = 'ethos-agenda.ics') {
  const blob = new Blob([gerarIcs(events)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
