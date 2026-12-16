import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_HASHTAGS, revisarAlcance, sugerirHashtags, temaDe, tendenciaDe } from '../src/lib/alcance-tscp.js';

const pieza = (extra = {}) => ({ red: 'LinkedIn', formato: 'Post', tema: 'Signs your nonprofit needs logistics support', mensaje: '', hashtags: [], ...extra });

test('reconoce el tema en español e inglés, con o sin acentos', () => {
  assert.equal(temaDe(pieza()).id, 'logistica');
  assert.equal(temaDe(pieza({ tema: '¿Donación útil o problema de almacén?' })).id, 'donaciones');
  assert.equal(temaDe(pieza({ tema: 'Tu primer paso como voluntario' })).id, 'voluntariado');
  assert.equal(temaDe(pieza({ tema: 'What is TSCP? In under a minute', mensaje: 'TSCP connects surplus goods with organizations.' })).id, 'donaciones');
  assert.equal(temaDe(pieza({ tema: 'Meet us', mensaje: '' })), null);
});

test('ordena los hashtags por actividad medida e incluye tema, público y fecha señalada', () => {
  const tendencias = { hashtagsActivos: [{ hashtag: '#Logistics', usos: 90 }, { hashtag: '#SupplyChain', usos: 20 }] };
  const r = sugerirHashtags(pieza({ efemeride: { nombre: 'GivingTuesday' } }), { tendencias });
  assert.deepEqual(r.slice(0, 3).map(h => h.hashtag), ['#GivingTuesday', '#Logistics', '#Nonprofits']);
  assert.equal(r[1].usos, 90); assert.equal(r[0].usos, null, 'sin dato no se inventa un número');
  assert.ok(sugerirHashtags(pieza(), { objetivoTipo: 'voluntario' }).some(h => h.hashtag === '#Volunteers'));
});

test('la tendencia exige coincidencia con el tema y un enlace válido', () => {
  const temas = [{ id: 'logistica', organizaciones: ['A', 'B'], menciones30d: 5, indice: 1.2, ejemplos: [{ texto: 'x', url: 'javascript:alert(1)' }, { texto: 'y', url: 'https://example.org' }] }];
  assert.equal(tendenciaDe(pieza(), { temas }).ejemplo.texto, 'y');
  assert.equal(tendenciaDe(pieza({ tema: 'Become a volunteer' }), { temas }), null);
  assert.equal(tendenciaDe(pieza(), null), null);
});

test('la revisión señala apertura larga, falta de palabras buscadas y exceso de hashtags', () => {
  assert.deepEqual(revisarAlcance(pieza(), 'en'), []);
  const mal = revisarAlcance(pieza({ texto: 'a'.repeat(200), hashtags: ['#a', '#b', '#c', '#d'] }), 'en', 'English');
  assert.deepEqual(mal.map(p => p.ok), [false, false, false]);
  assert.match(mal[1].texto, /nonprofit logistics/); assert.match(mal[2].texto, new RegExp(`to ${MAX_HASHTAGS.LinkedIn}`));
  const bien = revisarAlcance(pieza({ texto: 'Short opening.\nNonprofit logistics is hard.', hashtags: ['#a'] }), 'en', 'English');
  assert.ok(bien.every(p => p.ok));
});
