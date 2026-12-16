import { anotar, enSemana, lunesDe, sumarDias } from './seguimiento-tscp.js';
import { elegir, fechaCorta } from './idioma.js';

export const MUESTRA_MINIMA = 3;
const DIFERENCIA_MINIMA = 0.15;
const mediana = v => { const o = [...v].sort((a, b) => a - b), m = Math.floor(o.length / 2); return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
const suma = (piezas, campo) => piezas.reduce((s, p) => s + (p.resultados?.[campo] || 0), 0);

export const medidas = piezas => piezas.filter(p => p.estado === 'publicada' && p.resultados?.alcance > 0);
/** Respuesta: interacciones más clics por cada 100 personas alcanzadas. */
export const respuesta = p => ((p.resultados.interacciones || 0) + (p.resultados.clics || 0)) / p.resultados.alcance * 100;

/**
 * Compara horas y formatos dentro de cada red, y pilares entre redes.
 * Exige tres publicaciones por opción y una diferencia del 15 % para proponer algo; con menos, calla.
 */
export function aprender(piezas) {
  const datos = medidas(piezas), normal = {}, hallazgos = [];
  for (const red of new Set(datos.map(p => p.red))) normal[red] = mediana(datos.filter(p => p.red === red).map(respuesta));
  const comparar = (grupo, dimension, red) => {
    const valores = new Map();
    for (const p of grupo) if (p[dimension] && normal[p.red] > 0) valores.set(p[dimension], [...(valores.get(p[dimension]) || []), respuesta(p) / normal[p.red]]);
    const opciones = [...valores].filter(([, v]) => v.length >= MUESTRA_MINIMA).map(([valor, v]) => ({ valor, muestra: v.length, indice: mediana(v) })).sort((a, b) => b.indice - a.indice);
    if (opciones.length < 2) return;
    const [mejor, segunda] = opciones;
    if (segunda.indice > 0 && mejor.indice / segunda.indice - 1 < DIFERENCIA_MINIMA) return;
    hallazgos.push({ dimension, red: red || null, valor: mejor.valor, muestra: mejor.muestra, frente: segunda.valor, diferencia: segunda.indice > 0 ? Math.round((mejor.indice / segunda.indice - 1) * 100) : null });
  };
  for (const red of Object.keys(normal)) for (const d of ['hora', 'formato']) comparar(datos.filter(p => p.red === red), d, red);
  comparar(datos, 'pilar');
  return { medidas: datos.length, hallazgos, mejores: [...datos].sort((a, b) => respuesta(b) / (normal[b.red] || 1) - respuesta(a) / (normal[a.red] || 1)).slice(0, 3) };
}

const porPublicar = (p, hoy) => p.fecha > hoy && ['pendiente', 'borrador', 'aprobada'].includes(p.estado);
/** Cambiar el formato exige rehacer la pieza: solo se aplica donde aún no hay texto. */
export const futurasCon = (piezas, h, hoy) => piezas.filter(p => porPublicar(p, hoy) && p.red === h.red && p[h.dimension] !== h.valor && (h.dimension !== 'formato' || p.estado === 'pendiente'));
/** Lleva lo aprendido a las próximas publicaciones de esa red. */
export function aplicarHallazgo(seguimiento, piezas, hallazgo, hoy, ahora) {
  return futurasCon(piezas, hallazgo, hoy).reduce((s, p) => anotar(s, p, { [hallazgo.dimension]: hallazgo.valor }, ahora), seguimiento);
}

/** Alterna la hora principal y la de comparación por semanas, durante ocho, para obtener una prueba justa. */
export const candidatasPrueba = (piezas, hoy) => piezas.filter(p => porPublicar(p, hoy) && p.horaAlternativa && p.hora !== p.horaAlternativa && p.fecha <= sumarDias(hoy, 56) && Math.round((Date.parse(lunesDe(p.fecha)) - Date.parse(lunesDe('2024-01-01'))) / 604800000) % 2 === 0);
export const probarHoras = (seguimiento, piezas, hoy, ahora) => candidatasPrueba(piezas, hoy).reduce((s, p) => anotar(s, p, { hora: p.horaAlternativa }, ahora), seguimiento);

export function totalesSemana(piezas, lunes) {
  const publicadas = enSemana(piezas, lunes).filter(p => p.estado === 'publicada');
  return { lunes, publicadas: publicadas.length, conDatos: publicadas.filter(p => Number.isFinite(p.resultados?.alcance)).length, alcance: suma(publicadas, 'alcance'), interacciones: suma(publicadas, 'interacciones'), clics: suma(publicadas, 'clics') };
}

/** Resumen breve para enviar a dirección, en texto plano. */
export function resumenSemanal(piezas, lunes, idioma) {
  const L = (es, en) => elegir(idioma, es, en), n = v => new Intl.NumberFormat(elegir(idioma, 'es', 'en-US')).format(v);
  const t = totalesSemana(piezas, lunes), previa = totalesSemana(piezas, sumarDias(lunes, -7));
  const semana = enSemana(piezas, lunes), mejor = aprender(semana).mejores[0];
  const proxima = enSemana(piezas, sumarDias(lunes, 7)).filter(p => p.estado !== 'omitida');
  const lineas = [L(`Redes sociales de TSCP, semana del ${fechaCorta(lunes, idioma)}`, `TSCP social media, week of ${fechaCorta(lunes, idioma)}`), '',
    L(`Publicaciones: ${t.publicadas}`, `Posts published: ${t.publicadas}`)];
  if (t.conDatos) {
    lineas.push(L(`Alcance: ${n(t.alcance)}. Interacciones: ${n(t.interacciones)}. Clics: ${n(t.clics)}.`, `Reach: ${n(t.alcance)}. Interactions: ${n(t.interacciones)}. Clicks: ${n(t.clics)}.`));
    if (t.conDatos < t.publicadas) lineas.push(L(`Los totales incluyen ${t.conDatos} de ${t.publicadas} publicaciones; faltan datos del resto.`, `Totals cover ${t.conDatos} of ${t.publicadas} posts; results for the rest are still missing.`));
    else if (previa.alcance && previa.conDatos === previa.publicadas) { const d = Math.round((t.alcance / previa.alcance - 1) * 100); lineas.push(L(`Alcance frente a la semana anterior: ${d > 0 ? '+' : ''}${d} %.`, `Reach vs. the week before: ${d > 0 ? '+' : ''}${d}%.`)); }
    if (mejor) lineas.push(L(`La que mejor respondió: «${mejor.tema}» en ${mejor.red}.`, `Best response: “${mejor.tema}” on ${mejor.red}.`));
  } else if (t.publicadas) lineas.push(L('Resultados pendientes de registrar.', 'Results not recorded yet.'));
  if (proxima.length) {
    lineas.push('', L(`La próxima semana (${proxima.length}):`, `Next week (${proxima.length}):`));
    const temas = new Map();
    for (const p of proxima) { const clave = `${fechaCorta(p.fecha, idioma)}: ${p.tema}`; temas.set(clave, [...(temas.get(clave) || []), p.red]); }
    for (const [clave, redes] of temas) lineas.push(`- ${clave} (${[...new Set(redes)].join(', ')})`);
  }
  return lineas.join('\n');
}
