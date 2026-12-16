import test from 'node:test';
import assert from 'node:assert/strict';
import { esIngles, horaLegible, idiomaInicial } from '../src/lib/idioma.js';
import { IDEAS_TSCP, ESTRUCTURA_PILAR } from '../src/lib/ideas-tscp.js';
import { IDEAS_TSCP_EN, ESTRUCTURA_PILAR_EN } from '../src/lib/ideas-tscp-en.js';
import { crearConfiguracionTscp, crearGuiaTscp, validarConfiguracionTscp } from '../src/lib/agente-tscp.js';
import { cronogramaCsv, cronogramaIcs } from '../src/lib/cronograma-tscp.js';
import { enlacesTscp } from '../src/lib/tscp.js';

test('reconoce el idioma y recuerda la preferencia antes que el navegador', () => {
  assert.ok(['en', 'English', 'Inglés', 'en-US'].every(esIngles));
  assert.ok(['es', 'Español', '', null].every(v => !esIngles(v)));
  assert.equal(idiomaInicial({ getItem: () => 'es' }, 'en-US'), 'es');
  assert.equal(idiomaInicial({ getItem: () => null }, 'es-BO'), 'es');
  assert.equal(idiomaInicial({ getItem: () => { throw new Error(); } }, 'en-US'), 'en');
  assert.deepEqual(['00:00', '12:00', '13:30'].map(h => horaLegible(h, 'en')), ['12 AM', '12 PM', '1:30 PM']);
  assert.equal(horaLegible('13:00', 'es'), '13:00');
});

test('el repertorio en inglés cubre los mismos públicos, pilares e ideas', () => {
  for (const [publico, pilares] of Object.entries(IDEAS_TSCP)) for (const [pilar, ideas] of Object.entries(pilares)) assert.equal(IDEAS_TSCP_EN[publico][pilar]?.length, ideas.length, `${publico} ${pilar}`);
  assert.deepEqual(Object.keys(ESTRUCTURA_PILAR_EN), Object.keys(ESTRUCTURA_PILAR));
});

test('una campaña en inglés no mezcla español en el calendario ni en sus descargas', () => {
  const enlaces = { reunion: 'https://ejemplo.org/cita', informacion: 'https://ejemplo.org/info', registro: 'https://ejemplo.org/r', conocer: 'https://ejemplo.org/c' };
  for (const objetivoTipo of ['ong', 'voluntario', 'empresa']) {
    const guia = crearGuiaTscp(crearConfiguracionTscp({}, { objetivoTipo, inicio: '2026-12-14', cantidad: 6, enlaces }, null, 'English'),
      { tendencias: { feriados: [{ fecha: '2026-12-24', nombre: 'Christmas Eve' }, { fecha: '2027-01-13', nombre: 'Test holiday' }] } });
    const visible = guia.publicaciones.map(p => [p.tema, p.mensaje, p.dia, p.segmento, p.motivoHorario, p.efemeride?.nombre, p.url, ...p.avisos, ...p.estructura].join(' ')).join(' ');
    assert.doesNotMatch(visible, /[áéíóúñ¿¡]|\b(según|para|ventana|publicar|semana|feriado|pendiente)\b/i, objetivoTipo);
    assert.match(visible, /Moved from/);
    assert.match(cronogramaCsv(guia), /"Campaign","Topic"/);
    assert.match(cronogramaIcs(guia), /Audience: /);
  }
});

test('los enlaces confirmados reemplazan los pendientes y se rechazan los inseguros', () => {
  assert.match(enlacesTscp('Book intro meeting', 'LinkedIn', 'a', { reunion: 'https://ejemplo.org/cita?x=1' }), /x=1&utm_source=linkedin/);
  assert.match(enlacesTscp('Book intro meeting', 'LinkedIn', 'a'), /Pendiente/);
  for (const reunion of ['http://ejemplo.org', 'javascript:alert(1)']) assert.throws(() => validarConfiguracionTscp({ enlaces: { reunion } }), /https/);
  assert.deepEqual(validarConfiguracionTscp({ enlaces: { reunion: 'https://ejemplo.org/cita', otro: 'x' } }).enlaces, { reunion: 'https://ejemplo.org/cita' });
});
