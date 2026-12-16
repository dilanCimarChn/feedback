import test from 'node:test';
import assert from 'node:assert/strict';
import { anotar, combinar, datosPorCompletar, enSemana, esperaResultados, fusionarSeguimiento, hoyEn, lunesDe, nuevaPieza, sanearSeguimiento, siguientePaso, textoParaPublicar } from '../src/lib/seguimiento-tscp.js';
import { crearGuiaTscp, crearConfiguracionTscp } from '../src/lib/agente-tscp.js';

const guia = crearGuiaTscp(crearConfiguracionTscp({}, { inicio: '2026-12-14', cantidad: 2 }), {});
const pieza = guia.publicaciones[0];
const t = n => new Date(Date.parse('2026-12-14T12:00:00Z') + n * 1000);

test('una publicación avanza de pendiente a publicada y cambiar el texto retira la aprobación', () => {
  let s = anotar({}, pieza, { texto: 'Hola' }, t(1));
  assert.equal(s[pieza.id].estado, 'borrador');
  s = anotar(s, pieza, { estado: 'aprobada' }, t(2));
  assert.equal(anotar(s, pieza, { hora: '09:00' }, t(3))[pieza.id].estado, 'aprobada', 'cambiar la hora no exige aprobar de nuevo');
  assert.equal(anotar(s, pieza, { texto: 'Otro' }, t(3))[pieza.id].estado, 'borrador');
  s = anotar(s, pieza, { estado: 'publicada' }, t(4));
  assert.equal(s[pieza.id].publicadaEl, t(4).toISOString());
  assert.equal(anotar(s, pieza, { resultados: { alcance: 10 } }, t(5))[pieza.id].estado, 'publicada');
  assert.equal(anotar(s, pieza, { estado: 'aprobada' }, t(5))[pieza.id].publicadaEl, undefined);
});

test('no se aprueba sin texto ni con datos por completar', () => {
  assert.throws(() => anotar({}, pieza, { estado: 'aprobada' }), /incompleta/);
  const s = anotar({}, pieza, { texto: 'Gracias a [nombre de la ONG] y [nombre de la ONG]' });
  assert.throws(() => anotar(s, pieza, { estado: 'aprobada' }), /incompleta/);
  assert.deepEqual(datosPorCompletar(s[pieza.id].texto), ['[nombre de la ONG]']);
  assert.throws(() => anotar({}, pieza, { fecha: '2026-02-31' }), /fecha/);
  assert.throws(() => anotar({}, pieza, { hora: '25:00' }), /hora/);
});

test('actualizar el plan conserva lo trabajado y solo sustituye lo que nadie ha tocado', () => {
  const s = anotar({}, pieza, { texto: 'Trabajo del equipo' });
  const nuevoPlan = guia.publicaciones.map(p => ({ ...p, tema: 'Tema nuevo' }));
  const unidas = combinar(nuevoPlan, s);
  assert.equal(unidas.find(p => p.id === pieza.id).tema, pieza.tema);
  assert.equal(unidas.filter(p => p.tema === 'Tema nuevo').length, nuevoPlan.length - 1);
  assert.ok(combinar([], s).some(p => p.id === pieza.id), 'permanece aunque la salida ya no exista');
  assert.equal(combinar([], anotar({}, pieza, { estado: 'omitida' })).length, 0);
});

test('mover una publicación la coloca en su nueva semana', () => {
  const s = anotar({}, pieza, { fecha: '2026-12-23' });
  assert.ok(enSemana(combinar(guia.publicaciones, s), '2026-12-21').some(p => p.id === pieza.id));
});

test('el siguiente paso sigue el orden publicar, redactar, aprobar, medir', () => {
  const lunes = '2026-12-14', hoy = pieza.fecha;
  const paso = (s, h = hoy) => siguientePaso(combinar(guia.publicaciones, s), lunes, h).tipo;
  assert.equal(paso({}), 'redactar');
  let s = anotar(anotar({}, pieza, { texto: 'Hola' }), pieza, { estado: 'aprobada' });
  assert.equal(paso(s), 'publicar');
  const semana = enSemana(guia.publicaciones, lunes);
  s = semana.reduce((a, p) => anotar(a, p, { texto: 'Hola' }), {});
  assert.equal(paso(s), 'aprobar');
  s = semana.reduce((a, p) => anotar(a, p, { estado: 'publicada' }), s);
  assert.equal(paso(s, '2026-12-20'), 'medir');
  s = semana.reduce((a, p) => anotar(a, p, { resultados: { alcance: 0 } }), s);
  assert.equal(paso(s, '2026-12-20'), 'listo', 'un alcance de cero también es un resultado');
  assert.equal(esperaResultados({ ...pieza, estado: 'publicada', resultados: null }, pieza.fecha), false);
});

test('las fechas se calculan en la zona de la audiencia', () => {
  assert.equal(hoyEn('America/New_York', new Date('2026-12-15T03:00:00Z')), '2026-12-14');
  assert.equal(lunesDe('2026-12-20'), '2026-12-14');
  assert.equal(lunesDe('2026-12-21'), '2026-12-21');
});

test('el texto para publicar deja el enlace en la biografía cuando la red no enlaza', () => {
  const base = { texto: 'Hola', hashtags: ['#TSCP'], url: 'https://ejemplo.org/a' };
  assert.equal(textoParaPublicar({ ...base, red: 'Instagram' }), 'Hola\n\n#TSCP');
  assert.equal(textoParaPublicar({ ...base, red: 'LinkedIn' }), 'Hola\n\nhttps://ejemplo.org/a\n\n#TSCP');
  assert.equal(textoParaPublicar({ ...base, red: 'LinkedIn', url: 'Pendiente: confirmar' }), 'Hola\n\n#TSCP');
});

test('sanear descarta campos desconocidos, identificadores peligrosos y valores fuera de rango', () => {
  const s = anotar({}, pieza, { texto: 'x'.repeat(7000), hashtags: ['#ok', 'mal', '#<b>'], resultados: { alcance: -4, interacciones: 2.4, clics: 'x' } });
  s[pieza.id].token = 'secreto';
  const limpio = sanearSeguimiento({ ...s, 'a b': s[pieza.id], mala: { base: {} } });
  assert.deepEqual(Object.keys(limpio), [pieza.id]);
  assert.equal(limpio[pieza.id].texto.length, 6000);
  assert.deepEqual(limpio[pieza.id].hashtags, ['#ok']);
  assert.deepEqual(limpio[pieza.id].resultados, { alcance: null, interacciones: 2, clics: null });
  assert.ok(!JSON.stringify(limpio).includes('secreto'));
  assert.deepEqual(sanearSeguimiento(null), {});
});

test('unir dos copias da el mismo resultado en cualquier orden y conserva el último cambio', () => {
  const [a, b] = guia.publicaciones;
  const ana = anotar({}, a, { texto: 'De Ana' }, t(1));
  const luis = anotar(anotar({}, b, { texto: 'De Luis' }, t(1)), a, { texto: 'Corregido' }, t(5));
  const unida = fusionarSeguimiento(ana, luis);
  assert.deepEqual(unida, fusionarSeguimiento(luis, ana));
  assert.equal(unida[a.id].texto, 'Corregido');
  assert.equal(unida[b.id].texto, 'De Luis');
  assert.equal(fusionarSeguimiento(unida, ana), unida, 'sin novedades conserva la misma referencia y no vuelve a guardar');
});

test('una publicación propia entra en el calendario y se puede retirar', () => {
  const propia = nuevaPieza({ fecha: '2026-12-17', red: 'Facebook', formato: 'Post', tema: 'Feria local', zona: 'America/New_York' });
  const s = anotar({}, propia, { estado: 'pendiente' });
  assert.equal(combinar([], s)[0].tema, 'Feria local');
  assert.ok(sanearSeguimiento(s)[propia.id]);
  assert.equal(combinar([], anotar(s, propia, { estado: 'omitida' })).length, 0);
});
