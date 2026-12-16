import { fusionarSeguimiento, sanearSeguimiento } from './seguimiento-tscp.js';

const CAMPOS = ['configuracion', 'referentes', 'diagnostico', 'contextoDiagnostico'];
const limpiar = (valor, nivel = 0) => {
  if (nivel > 14) return null;
  if (typeof valor === 'string') return /^data:[^,]*;base64,/i.test(valor) ? '' : valor.slice(0, 120000);
  if (Array.isArray(valor)) return valor.slice(0, 800).map(v => limpiar(v, nivel + 1));
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k) && !/access.?token|api.?key|password|client.?secret/i.test(k)).slice(0, 200).map(([k, v]) => [k, limpiar(v, nivel + 1)]));
  return ['number', 'boolean'].includes(typeof valor) ? valor : null;
};

/** Plan y trabajo del equipo en un formato acotado, sin archivos ni credenciales. */
export function prepararEspacio(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error('El espacio de trabajo no es válido.');
  const plan = entrada.plan && Number.isFinite(Date.parse(entrada.plan.actualizado)) && entrada.plan.configuracion
    ? { ...Object.fromEntries(CAMPOS.map(c => [c, limpiar(entrada.plan[c] ?? null)])), actualizado: new Date(entrada.plan.actualizado).toISOString() } : null;
  const espacio = { plan, seguimiento: sanearSeguimiento(entrada.seguimiento) };
  if (JSON.stringify(espacio).length > 3000000) throw new Error('El espacio de trabajo supera el tamaño permitido. Descarga una copia y retira publicaciones antiguas.');
  return espacio;
}

/** El plan más reciente y, en cada publicación, el último cambio. */
export function fusionarEspacio(a, b) {
  const planes = [a?.plan, b?.plan].filter(Boolean).sort((x, y) => y.actualizado.localeCompare(x.actualizado) || (JSON.stringify(y) > JSON.stringify(x) ? 1 : -1));
  return { plan: planes[0] || null, seguimiento: fusionarSeguimiento(a?.seguimiento, b?.seguimiento) };
}
