import test from 'node:test';
import assert from 'node:assert/strict';
import { combinar, lunesDe } from '../src/lib/seguimiento-tscp.js';
import { aplicarHallazgo, aprender, candidatasPrueba, probarHoras, resumenSemanal, totalesSemana } from '../src/lib/aprendizaje-tscp.js';
import { crearGuiaTscp, crearConfiguracionTscp } from '../src/lib/agente-tscp.js';

const guia = crearGuiaTscp(crearConfiguracionTscp({}, { inicio: '2026-12-14', cantidad: 2 }), {});
const medida = (i, hora, interacciones, extra = {}) => ({ id: `m-${i}`, fecha: '2026-12-01', red: 'Instagram', formato: 'Reel', pilar: 'A', hora, estado: 'publicada', tema: `T${i}`, resultados: { alcance: 1000, interacciones, clics: 0 }, ...extra });

test('solo aprende con tres publicaciones por opción y una diferencia suficiente', () => {
  const pocas = [medida(1, '11:00', 90), medida(2, '11:00', 90), medida(3, '15:00', 30), medida(4, '15:00', 30)];
  assert.deepEqual(aprender(pocas).hallazgos, []);
  const suficientes = [...pocas, medida(5, '11:00', 90), medida(6, '15:00', 30)];
  const [h] = aprender(suficientes).hallazgos;
  assert.deepEqual([h.dimension, h.red, h.valor, h.frente, h.diferencia], ['hora', 'Instagram', '11:00', '15:00', 200]);
  const parecidas = suficientes.map(p => ({ ...p, resultados: { ...p.resultados, interacciones: p.hora === '11:00' ? 33 : 30 } }));
  assert.deepEqual(aprender(parecidas).hallazgos, []);
  assert.equal(aprender([medida(1, '11:00', 5, { resultados: { alcance: 0, interacciones: 5 } })]).medidas, 0);
});

test('lo aprendido cambia solo las próximas publicaciones de esa red', () => {
  const piezas = combinar(guia.publicaciones, {}), hoy = '2026-12-16';
  const despues = combinar(guia.publicaciones, aplicarHallazgo({}, piezas, { dimension: 'hora', red: 'Instagram', valor: '08:00' }, hoy));
  assert.ok(despues.filter(p => p.red === 'Instagram' && p.fecha > hoy).every(p => p.hora === '08:00'));
  assert.ok(despues.filter(p => p.red !== 'Instagram' || p.fecha <= hoy).every(p => p.hora !== '08:00'));
});

test('la prueba de horas alterna semanas y no se aplica dos veces', () => {
  const piezas = combinar(guia.publicaciones, {}), hoy = '2026-12-16', s = probarHoras({}, piezas, hoy);
  const semanas = [...new Set(Object.values(s).map(x => lunesDe(x.base.fecha)))].sort();
  assert.ok(semanas.length >= 4);
  assert.ok(semanas.every((x, i) => !i || Date.parse(x) - Date.parse(semanas[i - 1]) === 14 * 86400000), 'una semana sí y otra no');
  assert.equal(candidatasPrueba(combinar(guia.publicaciones, s), hoy).length, 0);
});

test('el resumen semanal no completa datos que faltan', () => {
  const piezas = [medida(1, '11:00', 90), medida(2, '11:00', 10, { resultados: null })];
  assert.equal(totalesSemana(piezas, '2026-11-30').conDatos, 1);
  const en = resumenSemanal(piezas, '2026-11-30', 'en');
  assert.match(en, /Posts published: 2/); assert.match(en, /cover 1 of 2 posts/); assert.match(en, /Reach: 1,000/);
  const proximas = ['Instagram', 'LinkedIn'].map((red, i) => medida(10 + i, '11:00', 0, { red, tema: 'Igual', fecha: '2026-12-08', estado: 'pendiente' }));
  assert.match(resumenSemanal([...piezas, ...proximas], '2026-11-30', 'en'), /Next week \(2\):\n- Dec 8: Igual \(Instagram, LinkedIn\)$/);
  assert.match(resumenSemanal([piezas[1]], '2026-11-30', 'es'), /pendientes de registrar/);
});
