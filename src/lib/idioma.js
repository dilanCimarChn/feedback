// La interfaz y la campaña trabajan en español o en inglés; cualquier otro idioma usa las bases en español.
export const esIngles = valor => /^(en\b|ingl[eé]s|english)/i.test(String(valor ?? '').trim());
export const elegir = (idioma, es, en) => esIngles(idioma) ? en : es;
export const localeDe = idioma => esIngles(idioma) ? 'en-US' : 'es';

const CLAVE = 'agente-feedback:idioma';
/** Preferencia guardada o, la primera vez, el idioma del navegador. */
export function idiomaInicial(almacen = globalThis.localStorage, navegador = globalThis.navigator?.language) {
  try { const guardado = almacen?.getItem(CLAVE); if (['es', 'en'].includes(guardado)) return guardado; } catch { /* Sin almacenamiento. */ }
  return /^es\b/i.test(navegador || '') ? 'es' : 'en';
}
export function guardarIdioma(idioma) { try { localStorage.setItem(CLAVE, idioma); } catch { /* Se recordará solo en esta visita. */ } }

export const nombreDia = (fecha, idioma, estilo = 'long') => new Intl.DateTimeFormat(localeDe(idioma), { weekday: estilo, timeZone: 'UTC' }).format(new Date(fecha));
export const fechaLarga = (fecha, idioma) => new Intl.DateTimeFormat(localeDe(idioma), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(fecha));
export const fechaCorta = (fecha, idioma) => new Intl.DateTimeFormat(localeDe(idioma), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(fecha));
/** Las horas se guardan en 24 h; en inglés se muestran como las usa el público de EE. UU. */
export function horaLegible(hora, idioma) {
  if (!esIngles(idioma) || !/^\d{2}:\d{2}$/.test(hora || '')) return hora || '';
  const h = Number(hora.slice(0, 2)), m = hora.slice(3);
  return `${h % 12 || 12}${m === '00' ? '' : `:${m}`} ${h < 12 ? 'AM' : 'PM'}`;
}
