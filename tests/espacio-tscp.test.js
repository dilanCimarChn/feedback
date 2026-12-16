import test from 'node:test';
import assert from 'node:assert/strict';
import { anotar } from '../src/lib/seguimiento-tscp.js';
import { prepararEspacio } from '../src/lib/espacio-tscp.js';
import { crearGuiaTscp, crearConfiguracionTscp } from '../src/lib/agente-tscp.js';
import { crearRepositorioCampanas, ErrorCampana } from '../api/_lib/campanas-equipo.js';

const configuracion = crearConfiguracionTscp({}, { inicio: '2026-12-14', cantidad: 2 });
const [a, b] = crearGuiaTscp(configuracion, {}).publicaciones;
const t = n => new Date(Date.parse('2026-12-14T12:00:00Z') + n * 1000);

test('dos personas sincronizan a la vez sin perder su trabajo', async () => {
  let datos = { campanas: {}, referencias: [] }, version = 0;
  const repo = crearRepositorioCampanas({ async leer() { return { datos: structuredClone(datos), etag: version || null }; },
    async escribir(d, etag) { if ((version || null) !== etag) throw new ErrorCampana('Conflicto', 409); datos = structuredClone(d); version++; } });
  const ana = { plan: { configuracion, actualizado: t(1).toISOString() }, seguimiento: anotar({}, a, { texto: 'De Ana' }, t(1)) };
  const luis = { plan: { configuracion, actualizado: t(2).toISOString() }, seguimiento: anotar(anotar({}, b, { texto: 'De Luis' }, t(1)), a, { texto: 'Corregido por Luis' }, t(5)) };
  await Promise.all([repo.ejecutar({ accion: 'sincronizar', espacio: ana }), repo.ejecutar({ accion: 'sincronizar', espacio: luis })]);
  const { espacio } = await repo.ejecutar({ accion: 'sincronizar', espacio: { seguimiento: {} } });
  assert.equal(espacio.seguimiento[a.id].texto, 'Corregido por Luis');
  assert.equal(espacio.seguimiento[b.id].texto, 'De Luis');
  assert.equal(espacio.plan.actualizado, t(2).toISOString());
  const antes = version;
  await repo.ejecutar({ accion: 'sincronizar', espacio });
  assert.equal(version, antes, 'sin novedades no escribe');
  assert.equal((await repo.ejecutar({ accion: 'listar' })).campanas.length, 0, 'no altera las campañas compartidas');
  await assert.rejects(repo.ejecutar({ accion: 'sincronizar', espacio: [] }), e => e.status === 400);
});

test('el espacio compartido no guarda credenciales ni archivos', () => {
  const limpio = JSON.stringify(prepararEspacio({ plan: { configuracion: { ...configuracion, apiKey: 'oculta', logo: 'data:image/png;base64,AAAA' }, actualizado: t(1).toISOString() } }));
  assert.ok(!limpio.includes('oculta') && !limpio.includes('AAAA'));
  assert.equal(prepararEspacio({ plan: { configuracion } }).plan, null, 'un plan sin fecha no se comparte');
});
