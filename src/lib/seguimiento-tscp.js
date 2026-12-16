// Trabajo del equipo sobre cada publicación. Se guarda aparte del cronograma para que
// actualizar el plan nunca borre un texto, una aprobación o un resultado.
const DIA = 86400000;
export const ESTADOS_PIEZA = ['pendiente', 'borrador', 'aprobada', 'publicada', 'omitida'];
export const LIMITE_TEXTO = { LinkedIn: 3000, Instagram: 2200, Facebook: 5000, TikTok: 2200 };
const FORMATOS = ['Reel', 'Carousel', 'Story', 'Post', 'Video'];
const BASE = ['id', 'campana', 'fecha', 'hora', 'horaAlternativa', 'zona', 'red', 'formato', 'pilar', 'tema', 'mensaje', 'proposito', 'segmento', 'objetivo', 'cta', 'url', 'estructura', 'motivoHorario', 'avisos'];
const EDITABLES = ['fecha', 'hora', 'tema', 'mensaje', 'formato', 'texto', 'hashtags', 'textoAlternativo', 'visual', 'nota', 'enlace', 'resultados', 'estado', 'publicadaEl'];
const CONTENIDO = ['texto', 'hashtags', 'tema', 'formato', 'textoAlternativo'];

const iso = t => new Date(t).toISOString().slice(0, 10);
export const fechaValida = f => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && Number.isFinite(Date.parse(f)) && iso(Date.parse(f)) === f;
const horaValida = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '');
export const lunesDe = fecha => iso(Date.parse(fecha) - ((new Date(fecha).getUTCDay() + 6) % 7) * DIA);
export const sumarDias = (fecha, n) => iso(Date.parse(fecha) + n * DIA);
export function hoyEn(zona, ahora = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ahora).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Datos que la redacción deja entre corchetes porque solo el equipo puede confirmarlos. */
export const datosPorCompletar = texto => [...new Set(String(texto || '').match(/\[[^\]\n]{2,80}\]/g) || [])];

function siguienteEstado(previa, cambios) {
  if (cambios.estado) return cambios.estado;
  const texto = Object.hasOwn(cambios, 'texto') ? cambios.texto : previa.texto;
  if (!CONTENIDO.some(c => Object.hasOwn(cambios, c)) || ['publicada', 'omitida'].includes(previa.estado)) return previa.estado;
  return texto?.trim() ? 'borrador' : 'pendiente';
}

/** Registra un cambio y devuelve un seguimiento nuevo. Cambiar el contenido aprobado lo devuelve a borrador. */
export function anotar(seguimiento, pieza, cambios, ahora = new Date()) {
  const previa = seguimiento[pieza.id] || { base: Object.fromEntries(BASE.filter(c => pieza[c] !== undefined).map(c => [c, pieza[c]])), estado: 'pendiente' };
  const permitidos = Object.fromEntries(Object.entries(cambios).filter(([c]) => EDITABLES.includes(c)));
  if (permitidos.fecha !== undefined && !fechaValida(permitidos.fecha)) throw new Error('fecha');
  if (permitidos.hora !== undefined && !horaValida(permitidos.hora)) throw new Error('hora');
  if (permitidos.estado !== undefined && !ESTADOS_PIEZA.includes(permitidos.estado)) throw new Error('estado');
  const nueva = { ...previa, ...permitidos, estado: siguienteEstado(previa, permitidos) };
  if (nueva.estado === 'aprobada' && (!nueva.texto?.trim() || datosPorCompletar(nueva.texto).length)) throw new Error('incompleta');
  if (nueva.estado === 'publicada' && !nueva.publicadaEl) nueva.publicadaEl = ahora.toISOString();
  if (nueva.estado !== 'publicada') delete nueva.publicadaEl;
  // Dos cambios en el mismo milisegundo deben conservar su orden al sincronizar.
  nueva.actualizado = new Date(Math.max(ahora.getTime(), (Date.parse(previa.actualizado) || 0) + 1)).toISOString();
  return { ...seguimiento, [pieza.id]: nueva };
}

export function nuevaPieza({ fecha, hora = '12:00', red, formato, tema, zona, objetivo = '', url = '', cta = 'Learn more', segmento = '' }) {
  return { id: `propia-${crypto.randomUUID()}`, campana: 'NGO Acquisition – Social', fecha, hora, horaAlternativa: null, zona, red, formato, pilar: '', tema, mensaje: '', proposito: '', segmento, objetivo, cta, url, estructura: [], motivoHorario: '', avisos: [] };
}

/** Une el cronograma con el trabajo del equipo. Lo trabajado permanece aunque el plan nuevo ya no incluya esa salida. */
export function combinar(publicaciones = [], seguimiento = {}) {
  const enPlan = new Set(publicaciones.map(p => p.id));
  const aplicar = (p, s) => {
    const { base, ...cambios } = s;
    return { ...p, ...base, ...cambios, id: p.id, texto: s.texto || '', hashtags: s.hashtags || [], resultados: s.resultados || null };
  };
  const piezas = publicaciones.map(p => seguimiento[p.id] ? aplicar(p, seguimiento[p.id]) : { ...p, estado: 'pendiente', texto: '', hashtags: [], resultados: null });
  for (const [id, s] of Object.entries(seguimiento)) {
    if (!enPlan.has(id) && s.base && (s.texto?.trim() || ['aprobada', 'publicada'].includes(s.estado) || (id.startsWith('propia-') && s.estado !== 'omitida'))) piezas.push(aplicar({ id, avisos: [], referencias: [], estructura: [] }, s));
  }
  return piezas.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora) || a.red.localeCompare(b.red));
}

export const activas = piezas => piezas.filter(p => p.estado !== 'omitida');
export const enSemana = (piezas, lunes) => piezas.filter(p => p.fecha >= lunes && p.fecha <= sumarDias(lunes, 6));
const tieneResultados = p => Number.isFinite(p.resultados?.alcance);
/** Los resultados se piden dos días después, cuando la publicación ya tuvo recorrido. */
export const esperaResultados = (p, hoy) => p.estado === 'publicada' && !tieneResultados(p) && Date.parse(hoy) - Date.parse(p.fecha) >= 2 * DIA;

/** Una sola cosa por hacer, en orden de urgencia. */
export function siguientePaso(piezas, lunes, hoy) {
  const vivas = activas(piezas), semana = enSemana(vivas, lunes);
  const vencidas = vivas.filter(p => p.estado === 'aprobada' && p.fecha <= hoy && Date.parse(hoy) - Date.parse(p.fecha) <= 14 * DIA);
  if (vencidas.length) return { tipo: 'publicar', piezas: vencidas };
  const sinTexto = semana.filter(p => p.estado === 'pendiente' && p.fecha >= hoy);
  if (sinTexto.length) return { tipo: 'redactar', piezas: sinTexto };
  const borradores = semana.filter(p => p.estado === 'borrador');
  if (borradores.length) return { tipo: 'aprobar', piezas: borradores };
  const sinDatos = vivas.filter(p => esperaResultados(p, hoy));
  if (sinDatos.length) return { tipo: 'medir', piezas: sinDatos };
  return { tipo: semana.length ? 'listo' : 'vacia', piezas: [] };
}

const texto = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const numero = v => Number.isFinite(v) && v >= 0 && v <= 1e12 ? Math.round(v) : null;
/** Deja solo campos conocidos y acotados: se usa antes de compartir y al restaurar una copia. */
export function sanearSeguimiento(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return {};
  const salida = {};
  for (const [id, s] of Object.entries(entrada).slice(0, 2000)) {
    if (!/^[\w-]{3,80}$/.test(id) || ['__proto__', 'constructor', 'prototype'].includes(id) || !s?.base || !ESTADOS_PIEZA.includes(s.estado) || !Number.isFinite(Date.parse(s.actualizado))) continue;
    const b = s.base;
    if (!fechaValida(b.fecha) || !horaValida(b.hora) || !Object.hasOwn(LIMITE_TEXTO, b.red) || !FORMATOS.includes(b.formato)) continue;
    const base = { id, fecha: b.fecha, hora: b.hora, red: b.red, formato: b.formato };
    for (const c of ['campana', 'horaAlternativa', 'zona', 'pilar', 'tema', 'mensaje', 'proposito', 'segmento', 'objetivo', 'cta', 'url', 'motivoHorario']) if (typeof b[c] === 'string') base[c] = b[c].slice(0, 1500);
    for (const c of ['estructura', 'avisos']) base[c] = (Array.isArray(b[c]) ? b[c] : []).slice(0, 10).map(x => texto(x, 500));
    const limpia = { base, estado: s.estado, actualizado: new Date(s.actualizado).toISOString() };
    if (fechaValida(s.fecha)) limpia.fecha = s.fecha;
    if (horaValida(s.hora)) limpia.hora = s.hora;
    if (FORMATOS.includes(s.formato)) limpia.formato = s.formato;
    for (const [c, max] of [['tema', 300], ['mensaje', 1500], ['texto', 6000], ['textoAlternativo', 600], ['visual', 2000], ['nota', 1500], ['enlace', 1000]]) if (typeof s[c] === 'string') limpia[c] = s[c].slice(0, max);
    if (Array.isArray(s.hashtags)) limpia.hashtags = s.hashtags.filter(h => /^#[\p{L}\p{N}_]{1,60}$/u.test(h)).slice(0, 12);
    if (Number.isFinite(Date.parse(s.publicadaEl))) limpia.publicadaEl = s.publicadaEl;
    if (s.resultados && typeof s.resultados === 'object') limpia.resultados = Object.fromEntries(['alcance', 'interacciones', 'clics'].map(c => [c, numero(s.resultados[c])]));
    salida[id] = limpia;
  }
  return salida;
}

/** Une dos copias: en cada publicación gana el cambio más reciente. El orden de los argumentos no altera el contenido; sin novedades devuelve la misma copia. */
export function fusionarSeguimiento(a = {}, b = {}) {
  let salida = a;
  for (const [id, s] of Object.entries(b)) {
    const previa = salida[id];
    if (!previa || s.actualizado > previa.actualizado || (s.actualizado === previa.actualizado && JSON.stringify(s) > JSON.stringify(previa))) salida = { ...salida, [id]: s };
  }
  return salida;
}

/** Texto listo para pegar. Instagram y TikTok no enlazan en el texto: el enlace va en la biografía. */
export const enlaceEnBio = red => ['Instagram', 'TikTok'].includes(red);
export function textoParaPublicar(p) {
  const url = /^https:/.test(p.url || '') && !enlaceEnBio(p.red) && !p.texto.includes(p.url) ? p.url : '';
  return [p.texto.trim(), url, (p.hashtags || []).join(' ')].filter(Boolean).join('\n\n');
}
