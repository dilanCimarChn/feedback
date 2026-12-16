import { FRECUENCIA_TSCP } from './tscp.js';
import { esIngles } from './idioma.js';

export const NOMBRES_DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Ventanas de mayor interacción en hora local de la audiencia: { día: [[inicio, fin sin incluir], …] }.
// Sprout Social 2026: casi 2.000 millones de interacciones y 307.000 perfiles. Consultado el 14 de diciembre de 2026.
export const ESTUDIOS_HORARIO = {
  Instagram: { ambito: 'ONG', fuente: 'Sprout Social 2026 · Instagram para ONGs', url: 'https://sproutsocial.com/insights/best-times-to-post-on-instagram/',
    ventanas: { 1: [[13, 14]], 2: [[11, 16]], 3: [[11, 17]], 4: [[10, 16]], 5: [[11, 12], [15, 16]] }, contraste: 'Buffer 2026 (todos los sectores) favorece las 9:00 y las 18:00 entre semana.' },
  LinkedIn: { ambito: 'ONG', fuente: 'Sprout Social 2026 · LinkedIn para ONGs', url: 'https://sproutsocial.com/insights/best-times-to-post-on-linkedin/',
    ventanas: { 1: [[10, 14]], 2: [[10, 14]], 3: [[10, 16]], 4: [[10, 14]], 5: [[10, 11]] }, contraste: 'Buffer 2026 (todos los sectores) favorece de 15:00 a 20:00; su mejor hora es el miércoles a las 16:00.' },
  Facebook: { ambito: 'ONG', fuente: 'Sprout Social 2026 · Facebook para ONGs y entidades cívicas', url: 'https://sproutsocial.com/insights/best-times-to-post-on-facebook/',
    ventanas: { 2: [[9, 16]], 3: [[10, 18]], 4: [[10, 16]] }, contraste: 'Buffer 2026 (todos los sectores) favorece de 8:00 a 12:00 entre semana.' },
  TikTok: { ambito: 'general', fuente: 'Sprout Social 2026 · TikTok, todos los sectores', url: 'https://sproutsocial.com/insights/best-times-to-post-on-social-media/',
    ventanas: { 1: [[15, 17]], 2: [[14, 18]], 3: [[13, 20]], 4: [[13, 17]], 5: [[15, 17]] }, contraste: 'Buffer 2026 favorece las noches, de 18:00 a 23:00, y los fines de semana.' },
};
export const FUENTE_CONTRASTE = { nombre: 'Buffer · Best time to post 2026', url: 'https://buffer.com/resources/best-time-to-post-social-media/' };

const DIAS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fuenteEn = red => red === 'TikTok' ? 'Sprout Social 2026, TikTok across all industries' : `Sprout Social 2026, ${red} for nonprofits`;
const LABORABLES = [1, 2, 3, 4, 5];
const horasDe = (red, dia) => (ESTUDIOS_HORARIO[red].ventanas[dia] || []).flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i));
const combinaciones = (lista, n) => n === 0 ? [[]] : lista.flatMap((x, i) => combinaciones(lista.slice(i + 1), n - 1).map(r => [x, ...r]));
const formatoHora = h => `${String(h).padStart(2, '0')}:00`;

// Señal secundaria: respuesta de las cuentas públicas comparables, solo con una muestra mínima y peso acotado.
function senal(filas, clave, valor) {
  const f = (Array.isArray(filas) ? filas : []).find(x => x?.[clave] === valor);
  return f && f.publicaciones >= 8 && Number.isFinite(f.indice) ? Math.max(-1, Math.min(1, f.indice - 1)) : 0;
}

/** Elige días y horas por red. Concentra el trabajo en tres días y evita que dos redes coincidan en la misma hora. */
export function planificarHorarios(redes, actividad = {}, idioma = 'es') {
  const peso = (red, dia) => {
    const mayor = Math.max(...LABORABLES.map(d => horasDe(red, d).length));
    return horasDe(red, dia).length / mayor + senal(actividad?.dias, 'dia', dia) * 0.2;
  };
  const dias = LABORABLES.map(dia => ({ dia, total: redes.reduce((s, red) => s + peso(red, dia), 0) }))
    .sort((a, b) => b.total - a.total || a.dia - b.dia).slice(0, 3).map(x => x.dia).sort();
  const carga = Object.fromEntries(dias.map(d => [d, 0]));
  const ocupadas = new Set();
  const plan = {};
  // Primero las redes con más salidas: tienen menos margen para repartirse.
  for (const red of [...redes].sort((a, b) => FRECUENCIA_TSCP[b].propuesta - FRECUENCIA_TSCP[a].propuesta)) {
    const cantidad = FRECUENCIA_TSCP[red].propuesta;
    // Si los días compartidos no bastan para esta red, se amplía a cualquier día con ventana.
    const compartidos = dias.filter(d => horasDe(red, d).length);
    const disponibles = compartidos.length >= cantidad ? compartidos : LABORABLES.filter(d => horasDe(red, d).length);
    const opciones = combinaciones(disponibles, cantidad)
      .map(c => ({ c, valor: c.reduce((s, d) => s + peso(red, d) - (carga[d] || 0) * 0.5, 0) })).sort((a, b) => b.valor - a.valor);
    plan[red] = opciones[0].c.map(dia => {
      const horas = horasDe(red, dia), centro = horas[Math.floor((horas.length - 1) / 2)];
      const orden = horas.map(h => ({ h, valor: senal(actividad?.horas, 'hora', h) * 0.6 - Math.abs(h - centro) * 0.05 - (ocupadas.has(`${dia}:${h}`) ? 5 : 0) }))
        .sort((a, b) => b.valor - a.valor || a.h - b.h);
      carga[dia] = (carga[dia] || 0) + 1;
      ocupadas.add(`${dia}:${orden[0].h}`);
      const alternativa = orden.find(o => Math.abs(o.h - orden[0].h) >= 2) || orden[1];
      const ventana = ESTUDIOS_HORARIO[red].ventanas[dia].map(([a, b]) => `${formatoHora(a)}–${formatoHora(b)}`).join(' y ');
      const respaldo = senal(actividad?.horas, 'hora', orden[0].h) > 0 ? '; las cuentas comparables también recibieron más respuesta de lo normal a esa hora' : '';
      return { dia, nombre: NOMBRES_DIAS[dia], hora: formatoHora(orden[0].h), alternativa: alternativa ? formatoHora(alternativa.h) : null, ventana,
        motivo: esIngles(idioma) ? `${DIAS_EN[dia]} ${ventana.replace(' y ', ' and ')} window from ${fuenteEn(red)}${respaldo ? '; similar accounts also got more response than usual at this hour' : ''}.` : `Ventana ${ventana} del ${NOMBRES_DIAS[dia]} según ${ESTUDIOS_HORARIO[red].fuente}${respaldo}.` };
    });
  }
  return Object.fromEntries(redes.map(red => [red, plan[red]]));
}

/** Hora propuesta para un día suelto, por ejemplo al mover una salida que cae en feriado. */
export function horarioDelDia(red, dia, ocupadas = new Set(), idioma = 'es') {
  const horas = horasDe(red, dia);
  if (!horas.length) return null;
  const centro = horas[Math.floor((horas.length - 1) / 2)];
  const hora = [...horas].sort((a, b) => ocupadas.has(formatoHora(a)) - ocupadas.has(formatoHora(b)) || Math.abs(a - centro) - Math.abs(b - centro))[0];
  return { dia, nombre: NOMBRES_DIAS[dia], hora: formatoHora(hora), alternativa: null, motivo: esIngles(idioma) ? `${DIAS_EN[dia]} window from ${fuenteEn(red)}.` : `Ventana del ${NOMBRES_DIAS[dia]} según ${ESTUDIOS_HORARIO[red].fuente}.` };
}
