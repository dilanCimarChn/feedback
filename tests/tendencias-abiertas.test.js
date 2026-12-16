import test from 'node:test';
import assert from 'node:assert/strict';
import { analizarTendencias, leerBluesky, leerRss, leerYoutubeRss, momentoLocal, recopilarTendenciasAbiertas } from '../api/_lib/tendencias-abiertas.js';
import { validarTemas } from '../api/_lib/diagnostico-tscp.js';

const ahora = new Date('2026-12-14T12:00:00Z');
const item = (extra = {}) => ({ texto: 'New shipments and logistics', url: 'https://bsky.app/a', fecha: '2026-12-08T17:00:00Z', organizacion: 'A', red: 'Bluesky', indice: 1, ...extra });

test('RSS limpia etiquetas, CDATA y entidades, y descarta enlaces o fechas no válidos', () => {
  const xml = `<rss><channel><item><title><![CDATA[Food &amp; <b>logistics</b> &#8217;26]]></title><link>https://example.org/a</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item>
    <item><title>Malo</title><link>javascript:alert(1)</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Sin fecha</title><link>https://example.org/b</link></item></channel></rss>`;
  assert.deepEqual(leerRss(xml), [{ texto: 'Food & logistics ’26', url: 'https://example.org/a', fecha: '2026-12-14T10:00:00.000Z' }]);
});

test('YouTube RSS conserva vistas y valida el identificador', () => {
  const entrada = id => `<entry><yt:videoId>${id}</yt:videoId><title>Video</title><published>2026-12-01T15:00:00+00:00</published><media:statistics views="105"/></entry>`;
  const videos = leerYoutubeRss(entrada('abcdefghijk') + entrada('"><script>'));
  assert.equal(videos.length, 1);
  assert.equal(videos[0].vistas, 105);
});

test('Bluesky excluye republicaciones y contenido de otras cuentas', () => {
  const post = (handle, extra = {}) => ({ post: { uri: 'at://x/app.bsky.feed.post/abc', author: { handle }, record: { text: 'Hola #TSCP', createdAt: '2026-12-01T15:00:00Z', facets: [{ features: [{ tag: 'TSCP' }] }] }, likeCount: 2, repostCount: 1 }, ...extra });
  const leidas = leerBluesky({ feed: [post('a.org'), post('b.org'), post('a.org', { reason: {} })] }, 'a.org');
  assert.equal(leidas.length, 1);
  assert.equal(leidas[0].interacciones, 3);
  assert.deepEqual(leidas[0].hashtags, ['#TSCP']);
  assert.throws(() => leerBluesky({}, 'a.org'));
});

test('el análisis convierte a la zona de la campaña, ignora lo antiguo y no usa tragedias como ejemplo', () => {
  assert.deepEqual(momentoLocal('2026-12-15T02:00:00Z', 'America/New_York'), { dia: 1, hora: 21 });
  const r = analizarTendencias([
    item(), item({ organizacion: 'B', url: 'https://bsky.app/b' }), item({ texto: 'Workers killed in attack on logistics hub', url: 'https://bsky.app/c', indice: 4 }),
    item({ fecha: '2026-01-01T00:00:00Z', url: 'https://bsky.app/viejo' }), item({ fecha: '2027-01-01T00:00:00Z', url: 'https://bsky.app/futuro' }),
  ], { ahora });
  assert.equal(r.publicacionesAnalizadas, 3);
  const tema = r.temas.find(t => t.id === 'logistica');
  assert.equal(tema.menciones30d, 3);
  assert.deepEqual(tema.ejemplos.map(e => e.url), ['https://bsky.app/a', 'https://bsky.app/b']);
  assert.deepEqual(r.actividad.horas.map(h => h.hora), [12]);
});

test('una fuente caída no detiene las demás y se declara su estado', async () => {
  const rss = `<rss><item><title>Nonprofit logistics network</title><link>https://example.org/a</link><pubDate>Thu, 10 Dec 2026 10:00:00 GMT</pubDate></item></rss>`;
  const fetchImpl = async url => {
    if (String(url).includes('good360.org')) return { ok: true, text: async () => rss };
    if (String(url).includes('nager')) return { ok: true, json: async () => [{ date: '2026-12-25', name: 'Christmas Day', global: true }, { date: '2026-12-26', name: 'Regional', global: false }] };
    if (String(url).endsWith('/tags/Logistics')) return { ok: true, json: async () => ({ history: [{ uses: '5', accounts: '3' }, { uses: '7', accounts: '2' }] }) };
    throw new Error('secreto del proveedor');
  };
  const r = await recopilarTendenciasAbiertas({ configuracion: { pais: 'US', zona: 'America/New_York', inicio: '2026-12-14', fin: '2026-12-20' } }, { fetchImpl, ahora });
  const estado = nombre => r.estados.find(e => e.fuente === nombre).estado;
  assert.equal(estado('Bluesky'), 'No disponible');
  assert.equal(estado('Blogs de referentes'), 'Parcial');
  assert.deepEqual(r.feriados, [{ fecha: '2026-12-25', nombre: 'Christmas Day' }]);
  assert.ok(r.fuentes.length && r.fuentes.every(f => f.url === 'https://example.org/a'));
  assert.deepEqual(r.hashtagsActivos, [{ hashtag: '#Logistics', usos: 12, cuentas: 5 }]);
  assert.ok(!JSON.stringify(r).includes('secreto'));
});

test('los temas de la IA exigen pilar conocido y una fuente real', () => {
  const fuentes = [{ id: 'tendencia:1', texto: 'x' }, { id: 'brief:mision', texto: 'y' }];
  const base = { pilar: 'Why Join', tema: 'Tema', mensaje: 'Mensaje', fuentes: ['tendencia:1', 'inventada'] };
  const validos = validarTemas([base, base, { ...base, tema: 'B', pilar: 'Otro' }, { ...base, tema: 'D', pilar: 'Success Stories' }, { ...base, tema: 'Recursos sin sumar costos' }, { ...base, tema: 'E', mensaje: 'Apoyo garantizado y gratuito' }, { ...base, tema: 'C', fuentes: ['brief:mision'] }, null], fuentes);
  assert.deepEqual(validos, [{ ...base, fuentes: ['tendencia:1'] }]);
  assert.deepEqual(validarTemas(undefined, fuentes), []);
});
