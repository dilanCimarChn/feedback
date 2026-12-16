import { enlacesTscp } from './tscp.js';
import { NOMBRES_DIAS, horarioDelDia, planificarHorarios } from './horarios-tscp.js';
import { CASOS, EQUIPO, ESTRUCTURA_PILAR, ETAPA_PILAR, IDEAS_TSCP, MEZCLA_MENSUAL } from './ideas-tscp.js';
import { ESTRUCTURA_PILAR_EN, IDEAS_TSCP_EN } from './ideas-tscp-en.js';
import { esIngles, nombreDia } from './idioma.js';

const DIA = 86400000;
const iso = t => new Date(t).toISOString().slice(0, 10);
const PUBLICO_ALTERNO = { voluntario: 'Voluntarios interesados en colaborar', empresa: 'Empresas interesadas en colaborar' };
// Segmentos de la sección 4.1, asignados según el rol de cada red en la sección 4.3.
const SEGMENTOS_RED = {
  LinkedIn: ['ONGs establecidas', 'Redes y coaliciones'], Instagram: ['ONGs pequeñas / grassroots', 'Operadores de primera línea'],
  Facebook: ['ONGs pequeñas / grassroots', 'Redes y coaliciones'], TikTok: ['ONGs pequeñas / grassroots', 'Operadores de primera línea'],
};
const EN = {
  'ONGs establecidas': 'Established nonprofits', 'Redes y coaliciones': 'Networks and coalitions', 'ONGs pequeñas / grassroots': 'Small / grassroots nonprofits', 'Operadores de primera línea': 'Frontline operators',
  [PUBLICO_ALTERNO.voluntario]: 'Volunteers who want to help', [PUBLICO_ALTERNO.empresa]: 'Companies that want to collaborate',
  'Necesita un caso real, comprobado y autorizado.': 'Needs a real story, confirmed and approved by the organization.',
  'Tema propuesto por la IA a partir de las fuentes: comprobar las afirmaciones antes de producir.': 'Topic suggested from sector trends: check the facts before you publish.',
  'Tema reutilizado: renovar el enfoque con lo aprendido.': 'Repeated topic: refresh the angle with what you have learned.',
  'Mes 4 o posterior: priorizar los temas y formatos que mejor funcionaron.': 'Month 4 or later: favor the topics and formats that worked best.',
  'Día Internacional de la Educación': 'International Day of Education', 'Día Internacional de Cero Desechos': 'International Day of Zero Waste', 'Día Mundial de la Salud': 'World Health Day', 'Día de la Tierra': 'Earth Day',
  'Inicio de la temporada de huracanes del Atlántico': 'Atlantic hurricane season begins', 'Día Mundial de los Refugiados': 'World Refugee Day', 'Día Mundial de la Asistencia Humanitaria': 'World Humanitarian Day',
  'Día de Concienciación sobre la Pérdida y el Desperdicio de Alimentos': 'Food Loss and Waste Awareness Day', 'Día para la Reducción del Riesgo de Desastres': 'Disaster Risk Reduction Day', 'Día Mundial de la Alimentación': 'World Food Day', 'Día Internacional de los Voluntarios': 'International Volunteer Day',
};
const FORMATOS = { Instagram: ['Reel', 'Carousel', 'Story'], LinkedIn: ['Post', 'Carousel'], Facebook: ['Post', 'Carousel'], TikTok: ['Video'] };

function enesimo(anio, mes, diaSemana, n) {
  const primero = new Date(Date.UTC(anio, mes, 1)).getUTCDay();
  return iso(Date.UTC(anio, mes, 1 + (diaSemana - primero + 7) % 7 + (n - 1) * 7));
}

export function efemerides(anio) {
  const accionGracias = enesimo(anio, 10, 4, 4);
  return [
    [enesimo(anio, 0, 1, 3), 'MLK Day of Service', 'US'], [`${anio}-01-24`, 'Día Internacional de la Educación'], [`${anio}-02-27`, 'World NGO Day'],
    [`${anio}-03-30`, 'Día Internacional de Cero Desechos'], [`${anio}-04-07`, 'Día Mundial de la Salud'], [`${anio}-04-22`, 'Día de la Tierra'],
    [`${anio}-06-01`, 'Inicio de la temporada de huracanes del Atlántico'], [`${anio}-06-20`, 'Día Mundial de los Refugiados'], [`${anio}-08-19`, 'Día Mundial de la Asistencia Humanitaria'],
    [`${anio}-09-29`, 'Día de Concienciación sobre la Pérdida y el Desperdicio de Alimentos'], [`${anio}-10-13`, 'Día para la Reducción del Riesgo de Desastres'], [`${anio}-10-16`, 'Día Mundial de la Alimentación'],
    [iso(Date.parse(accionGracias) + 5 * DIA), 'GivingTuesday'], [`${anio}-12-05`, 'Día Internacional de los Voluntarios'],
  ].map(([fecha, nombre, pais]) => ({ fecha, nombre, pais: pais || null }));
}

// Traduce el formato libre de la IA a los valores permitidos en la sección 4.4 para esa red.
export function formatoPermitido(valor, red) {
  const t = String(valor || '').toLowerCase();
  const f = /carrus|carous/.test(t) ? 'Carousel' : /reel/.test(t) ? 'Reel' : /stor|histori/.test(t) ? 'Story' : /video|clip/.test(t) ? 'Video' : 'Post';
  if (red === 'TikTok') return 'Video';
  if (red === 'Instagram') return f === 'Video' || f === 'Post' ? 'Reel' : f;
  return f === 'Reel' ? 'Video' : f === 'Story' ? 'Post' : f;
}

function ctaPara(proposito, red, vuelta) {
  if (proposito === 'Awareness') return 'Learn more';
  if (red === 'LinkedIn' && vuelta % 2) return 'Book intro meeting';
  return proposito === 'Consideration' ? 'Request info' : 'Register now';
}

const mesCampana = (inicio, fecha) => (Number(fecha.slice(0, 4)) - Number(inicio.slice(0, 4))) * 12 + Number(fecha.slice(5, 7)) - Number(inicio.slice(5, 7)) - (fecha.slice(8) < inicio.slice(8) ? 1 : 0);

function moverFeriados(filas, feriados, inicio, fin, ingles) {
  const nombres = new Map(feriados.map(f => [f.fecha, f.nombre]));
  for (const fila of filas) {
    const feriado = nombres.get(iso(fila.t));
    if (!feriado) continue;
    const lunes = fila.t - (fila.dia - 1) * DIA;
    const opcion = [0, 1, 2, 3, 4].map(d => lunes + d * DIA)
      .filter(t => t >= inicio && t <= fin && !nombres.has(iso(t)) && !filas.some(f => f.red === fila.red && f.t === t))
      .sort((a, b) => Math.abs(a - fila.t) - Math.abs(b - fila.t))
      .map(t => ({ t, horario: horarioDelDia(fila.red, new Date(t).getUTCDay(), new Set(filas.filter(f => f.t === t).map(f => f.hora)), ingles ? 'en' : 'es') })).find(x => x.horario);
    if (opcion) Object.assign(fila, opcion.horario, { avisos: [ingles ? `Moved from ${iso(fila.t)} because of a holiday: ${feriado}.` : `Movida desde el ${iso(fila.t)} por feriado: ${feriado}.`], t: opcion.t });
    else fila.avisos.push(ingles ? `Falls on a holiday (${feriado}): decide whether to publish.` : `Cae en feriado (${feriado}): confirmar si se publica.`);
  }
}

// Una idea por día de publicación, adaptada a cada red: reutiliza piezas como pide el paso 6.
function asignarIdeas(config, fechas, temas, semanaDe) {
  const base = (esIngles(config.idioma) ? IDEAS_TSCP_EN : IDEAS_TSCP)[config.objetivoTipo];
  const usados = {}, porMes = {}, ideas = new Map();
  for (const t of fechas) {
    const mes = mesCampana(config.inicio, iso(t));
    const mezcla = MEZCLA_MENSUAL[mes < 3 ? mes : mes % 2 ? 2 : 1];
    const posicion = porMes[mes] = (porMes[mes] ?? -1) + 1;
    const pilar = mezcla[posicion % mezcla.length];
    // Cada pilar abre con su pieza base («What is TSCP?» es la prioridad del paso 9) y sigue con lo observado en el sector.
    const [apertura, ...resto] = base[pilar].map(([tema, mensaje]) => ({ tema, mensaje, fuentes: [] }));
    const repertorio = [apertura, ...temas.filter(x => x.pilar === pilar).map(x => ({ ...x, deTendencia: true })), ...resto];
    const n = usados[pilar] = (usados[pilar] ?? -1) + 1;
    ideas.set(t, { ...repertorio[n % repertorio.length], pilar, mes: mes + 1, repetida: n >= repertorio.length,
      id: `S${String(semanaDe(t)).padStart(2, '0')}-${NOMBRES_DIAS[new Date(t).getUTCDay()].slice(0, 2).toUpperCase()}` });
  }
  const anios = [...new Set([config.inicio, config.fin].map(f => Number(f.slice(0, 4))))];
  for (const e of anios.flatMap(efemerides).filter(x => x.fecha <= config.fin && (!x.pais || x.pais === config.pais))) {
    const t = fechas.filter(x => x <= Date.parse(e.fecha) && x >= Date.parse(e.fecha) - 4 * DIA).pop();
    if (t !== undefined) ideas.get(t).efemeride = e;
  }
  return ideas;
}

/** Calendario completo: fechas, horas, pilares, etapas y los nueve campos del flujo de marketing (sección 4.4). */
export function crearCronogramaTscp(config, { temas = [], actividad = {}, feriados = [], segmentos = [] } = {}) {
  const ingles = esIngles(config.idioma), L = valor => ingles ? EN[valor] || valor : valor;
  const horarios = planificarHorarios(config.redes, actividad, config.idioma);
  const inicio = Date.parse(config.inicio), fin = Date.parse(config.fin);
  const primerLunes = inicio - ((new Date(inicio).getUTCDay() + 6) % 7) * DIA;
  const semanaDe = t => Math.floor((t - primerLunes) / (7 * DIA)) + 1;
  const salidas = [];
  for (let t = inicio; t <= fin; t += DIA) for (const red of config.redes) {
    const horario = horarios[red].find(x => x.dia === new Date(t).getUTCDay());
    if (horario) salidas.push({ t, red, ...horario, avisos: [] });
  }
  moverFeriados(salidas, feriados, inicio, fin, ingles);
  salidas.sort((a, b) => a.t - b.t || a.hora.localeCompare(b.hora) || config.redes.indexOf(a.red) - config.redes.indexOf(b.red));
  const ideas = asignarIdeas(config, [...new Set(salidas.map(f => f.t))], temas, semanaDe);
  const esOng = config.objetivoTipo === 'ong', vueltas = {};
  const filas = salidas.map(f => {
    const idea = ideas.get(f.t), n = vueltas[f.red] = (vueltas[f.red] ?? -1) + 1, fecha = iso(f.t), semana = semanaDe(f.t);
    const dia = ingles ? nombreDia(fecha, 'en') : f.nombre;
    const proposito = idea.pilar === EQUIPO && idea.mes > 1 ? 'Consideration' : ETAPA_PILAR[idea.pilar];
    const propio = esOng ? null : segmentos.find(s => s.canal === f.red) || segmentos[n % Math.max(segmentos.length, 1)];
    const cta = ctaPara(proposito, f.red, n), id = `${fecha}-${f.red}`;
    return {
      id, campana: 'NGO Acquisition – Social', fecha, dia, hora: f.hora, horaAlternativa: f.alternativa, zona: config.zona,
      semana, fechaEstimada: `Wk${semana} – ${dia}`, mes: idea.mes, red: f.red, formato: FORMATOS[f.red][n % FORMATOS[f.red].length],
      pilar: idea.pilar, idea: idea.id, tema: idea.tema, mensaje: idea.mensaje, proposito,
      segmento: esOng ? L(SEGMENTOS_RED[f.red][n % 2]) : propio?.segmento || L(PUBLICO_ALTERNO[config.objetivoTipo]), objetivo: propio?.objetivo || config.objetivo,
      cta, url: enlacesTscp(cta, f.red, id, config.enlaces, esOng),
      estructura: [...(ingles ? ESTRUCTURA_PILAR_EN : ESTRUCTURA_PILAR)[idea.pilar]], fuentesTema: idea.fuentes || [], deTendencia: Boolean(idea.deTendencia), efemeride: idea.efemeride ? { ...idea.efemeride, nombre: L(idea.efemeride.nombre) } : null, motivoHorario: f.motivo,
      avisos: [...f.avisos, ...(idea.pilar === CASOS ? ['Necesita un caso real, comprobado y autorizado.'] : []),
        ...(idea.deTendencia ? ['Tema propuesto por la IA a partir de las fuentes: comprobar las afirmaciones antes de producir.'] : []),
        ...(idea.repetida ? ['Tema reutilizado: renovar el enfoque con lo aprendido.'] : []),
        ...(idea.mes > 3 ? ['Mes 4 o posterior: priorizar los temas y formatos que mejor funcionaron.'] : [])].map(L),
    };
  });
  return { horarios, filas };
}

const celda = valor => {
  let s = Array.isArray(valor) ? valor.join(' · ') : String(valor ?? '');
  if (/^\s*[=+@-]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
};

export function cronogramaCsv(guia) {
  const ingles = esIngles(guia.idioma), nombres = ['Campaign', 'Topic', 'Message', 'Purpose', 'Target audience', 'CTA', 'Format', 'Platform', 'Estimated date', 'Week', 'Time', 'Alternate time', 'Time zone', 'Pillar', 'Idea', 'UTM link', 'Why this time', 'Notes', 'Status', 'Copy', 'Hashtags'];
  const columnas = [['Campaña', 'campana'], ['Tema', 'tema'], ['Mensaje', 'mensaje'], ['Propósito', 'proposito'], ['Público objetivo', 'segmento'], ['CTA', 'cta'], ['Formato', 'formato'], ['Plataforma', 'red'], ['Fecha estimada', 'fecha'],
    ['Semana', 'fechaEstimada'], ['Hora', 'hora'], ['Hora alternativa', 'horaAlternativa'], ['Zona horaria', 'zona'], ['Pilar', 'pilar'], ['Idea', 'idea'], ['Enlace UTM', 'url'], ['Por qué esta hora', 'motivoHorario'], ['Avisos', 'avisos'], ['Estado', 'estado'], ['Texto', 'texto'], ['Hashtags', 'hashtags']];
  return '\uFEFF' + [columnas.map(([nombre], i) => celda(ingles ? nombres[i] : nombre)).join(','), ...guia.publicaciones.map(p => columnas.map(([, campo]) => celda(p[campo])).join(','))].join('\r\n');
}

// Pasa la hora local de la audiencia a UTC para que cada calendario la muestre en su propia zona.
export function horaUtc(fecha, hora, zona) {
  const objetivo = Date.parse(`${fecha}T${hora}:00Z`);
  const formato = new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const desfase = t => {
    const p = Object.fromEntries(formato.formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - t;
  };
  return new Date(objetivo - desfase(objetivo - desfase(objetivo)));
}

// RFC 5545: líneas de hasta 75 octetos, sin partir caracteres.
function plegar(linea) {
  const codificador = new TextEncoder();
  let salida = '', bytes = 0;
  for (const c of linea) {
    const n = codificador.encode(c).length;
    if (bytes + n > 74) { salida += '\r\n '; bytes = 1; }
    salida += c; bytes += n;
  }
  return salida;
}

export function cronogramaIcs(guia, ahora = new Date()) {
  const sello = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const texto = v => String(v ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const [PROPOSITO, PUBLICO, ENLACE] = esIngles(guia.idioma) ? ['Purpose', 'Audience', 'Link'] : ['Propósito', 'Público', 'Enlace'];
  const eventos = guia.publicaciones.flatMap(p => {
    const desde = horaUtc(p.fecha, p.hora, p.zona);
    const detalle = [p.texto ? [p.texto, (p.hashtags || []).join(' ')].filter(Boolean).join('\n\n') : p.mensaje, `${PROPOSITO}: ${p.proposito}`, `${PUBLICO}: ${p.segmento}`, `CTA: ${p.cta}`, `${ENLACE}: ${p.url}`, ...p.avisos].join('\n');
    return ['BEGIN:VEVENT', `UID:${p.id}@agente-tscp`, `DTSTAMP:${sello(ahora)}`, `DTSTART:${sello(desde)}`, `DTEND:${sello(new Date(desde.getTime() + 1800000))}`,
      `SUMMARY:${texto(`${p.red} · ${p.formato} · ${p.tema}`)}`, `DESCRIPTION:${texto(detalle)}`, 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Agente TSCP//Cronograma//ES', 'CALSCALE:GREGORIAN', ...eventos, 'END:VCALENDAR', ''].map(plegar).join('\r\n');
}
