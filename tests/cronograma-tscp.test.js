import test from 'node:test';
import assert from 'node:assert/strict';
import { crearConfiguracionTscp, crearGuiaTscp, validarConfiguracionTscp, REDES_TSCP } from '../src/lib/agente-tscp.js';
import { cronogramaCsv, cronogramaIcs, efemerides, formatoPermitido, horaUtc } from '../src/lib/cronograma-tscp.js';
import { ESTUDIOS_HORARIO, planificarHorarios } from '../src/lib/horarios-tscp.js';
import { IDEAS_TSCP } from '../src/lib/ideas-tscp.js';
import { TSCP } from '../src/lib/tscp.js';

const config = (extra = {}) => ({ ...crearConfiguracionTscp({}, {}, '2026-12-14'), ...extra });
const permitidos = {
  campana: ['NGO Acquisition – Social'], proposito: ['Awareness', 'Consideration', 'Conversion'], cta: ['Learn more', 'Request info', 'Book intro meeting', 'Register now'],
  formato: ['Reel', 'Carousel', 'Post', 'Video', 'Story'], red: REDES_TSCP, segmento: [...TSCP.segmentos, 'All segments'], pilar: TSCP.pilares,
};

test('cada salida cumple los nueve campos y valores permitidos del flujo', () => {
  const { publicaciones } = crearGuiaTscp(config());
  assert.ok(publicaciones.length > 100);
  for (const p of publicaciones) {
    for (const [campo, valores] of Object.entries(permitidos)) assert.ok(valores.includes(p[campo]), `${campo}: ${p[campo]}`);
    assert.ok(p.tema && p.mensaje && /^\d{4}-\d{2}-\d{2}$/.test(p.fecha));
  }
  assert.equal(new Set(publicaciones.map(p => p.id)).size, publicaciones.length);
});

test('el propósito predominante avanza cada mes y los temas no se repiten antes de agotarse', () => {
  const { publicaciones } = crearGuiaTscp(config());
  for (const [mes, esperado] of [[1, 'Awareness'], [2, 'Consideration'], [3, 'Conversion']]) {
    const filas = publicaciones.filter(p => p.mes === mes);
    assert.ok(filas.filter(p => p.proposito === esperado).length > filas.length / 2, `mes ${mes}`);
  }
  const ideas = new Map(publicaciones.map(p => [p.idea, p.tema]));
  assert.ok(new Set(ideas.values()).size >= ideas.size - 1);
});

test('toda hora está dentro de la ventana del estudio y ninguna red coincide', () => {
  for (const redes of [REDES_TSCP, ['TikTok'], ['Facebook'], ['Instagram', 'Facebook'], ['LinkedIn', 'TikTok']]) {
    const plan = planificarHorarios(redes), vistas = new Set();
    for (const red of redes) for (const h of plan[red]) {
      const hora = Number(h.hora.slice(0, 2));
      assert.ok(ESTUDIOS_HORARIO[red].ventanas[h.dia].some(([a, b]) => hora >= a && hora < b));
      assert.ok(!vistas.has(`${h.dia}:${h.hora}`)); vistas.add(`${h.dia}:${h.hora}`);
    }
  }
});

test('la actividad observada ajusta la hora solo con muestra suficiente y sin salir de la ventana', () => {
  const hora = horas => planificarHorarios(['Instagram'], { horas })['Instagram'].find(h => h.dia === 2).hora;
  assert.equal(hora([]), '13:00');
  assert.equal(hora([{ hora: 15, publicaciones: 20, indice: 1.8 }]), '15:00');
  assert.equal(hora([{ hora: 15, publicaciones: 3, indice: 4 }]), '13:00');
  assert.equal(hora([{ hora: 21, publicaciones: 50, indice: 4 }]), '13:00');
});

test('los feriados mueven la salida dentro de la semana o la dejan avisada', () => {
  const semana = { cantidad: 1, unidad: 'semanas' };
  const guia = crearGuiaTscp(config(semana), { tendencias: { feriados: [{ fecha: '2026-12-17', nombre: 'Festivo' }] } });
  assert.equal(guia.publicaciones.length, 9);
  assert.ok(guia.publicaciones.every(p => p.fecha !== '2026-12-17'));
  assert.ok(guia.publicaciones.some(p => p.avisos.some(a => a.includes('Movida desde el 2026-12-17'))));
  const unDia = crearGuiaTscp(config({ inicio: '2026-12-17', cantidad: 1, unidad: 'dias' }), { tendencias: { feriados: [{ fecha: '2026-12-17', nombre: 'Festivo' }] } });
  assert.ok(unDia.publicaciones.length && unDia.publicaciones.every(p => p.avisos.some(a => a.includes('Cae en feriado'))));
});

test('los temas de tendencia siguen a la pieza de apertura de su pilar y conservan la fuente', () => {
  const diagnostico = { fuentes: [{ id: 'tendencia:1', url: 'https://bsky.app/x' }], temas: [{ pilar: 'Discover the Platform', tema: 'Tema observado', mensaje: 'Mensaje', fuentes: ['tendencia:1'] }] };
  const { publicaciones } = crearGuiaTscp(config(), diagnostico);
  const pilar = [...new Map(publicaciones.filter(p => p.pilar === 'Discover the Platform').map(p => [p.idea, p])).values()];
  assert.match(pilar[0].tema, /What is TSCP/);
  assert.equal(pilar[1].tema, 'Tema observado');
  assert.deepEqual(pilar[1].referencias, ['tendencia:1']);
});

test('efemérides con fecha variable', () => {
  const fecha = (anio, nombre) => efemerides(anio).find(e => e.nombre === nombre).fecha;
  assert.equal(fecha(2026, 'GivingTuesday'), '2026-12-01');
  assert.equal(fecha(2027, 'GivingTuesday'), '2027-11-30');
  assert.equal(fecha(2027, 'MLK Day of Service'), '2027-01-18');
});

test('CSV e ICS conservan todas las salidas, escapan texto y respetan el horario de verano', () => {
  const guia = crearGuiaTscp(config());
  guia.publicaciones[0].tema = '=HYPERLINK("x"), uno; dos';
  const csv = cronogramaCsv(guia);
  assert.match(csv, /^﻿"Campaña","Tema","Mensaje","Propósito","Público objetivo","CTA","Formato","Plataforma","Fecha estimada"/);
  assert.ok(csv.includes(`"'=HYPERLINK(""x""), uno; dos"`));
  assert.equal(csv.split('\r\n').length, guia.publicaciones.length + 1);
  const ics = cronogramaIcs(guia);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, guia.publicaciones.length);
  assert.ok(ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
  assert.ok(ics.replace(/\r\n /g, '').includes('uno\\; dos'));
  assert.equal(horaUtc('2026-12-15', '11:00', 'America/New_York').toISOString(), '2026-12-15T16:00:00.000Z');
  assert.equal(horaUtc('2027-07-15', '11:00', 'America/New_York').toISOString(), '2027-07-15T15:00:00.000Z');
});

test('los tres destinatarios tienen repertorio en todos los pilares y los formatos libres se normalizan', () => {
  for (const tipo of ['ong', 'voluntario', 'empresa']) {
    assert.equal(validarConfiguracionTscp(config({ objetivoTipo: tipo })).objetivoTipo, tipo);
    for (const pilar of TSCP.pilares) assert.ok(IDEAS_TSCP[tipo][pilar].length >= 3);
  }
  assert.throws(() => validarConfiguracionTscp(config({ objetivoTipo: 'toString' })));
  assert.equal(formatoPermitido('Carrusel de 5 láminas', 'LinkedIn'), 'Carousel');
  assert.equal(formatoPermitido('Publicación', 'TikTok'), 'Video');
  assert.equal(formatoPermitido('Reel', 'Facebook'), 'Video');
});
