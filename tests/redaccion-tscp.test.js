import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPrompt, normalizarPedido, redactarPieza, revisarRespuesta } from '../api/_lib/redaccion-tscp.js';
import handler from '../api/redactar-pieza.js';

const entrada = (extra = {}) => ({ configuracion: { idioma: 'English', mision: 'Connect surplus with need.' }, pieza: { red: 'LinkedIn', formato: 'Post', tema: 'Small team, big need', cta: 'Learn more' }, ...extra });
const buena = { texto: 'Your team is small. The shipment is not. Here is one way to look for help.', hashtags: ['#Nonprofits', 'Logistics', '#nonprofits'], visual: 'One photo of a loading dock.', textoAlternativo: 'A loading dock.' };

test('limpia enlaces y hashtags del texto, y acepta campos con otra forma', () => {
  const d = normalizarPedido(entrada());
  const r = revisarRespuesta({ ...buena, texto: `${buena.texto} https://inventado.org #Nonprofits #Aid`, visual: [{ escena: 1, texto: 'Dock' }] }, d);
  assert.equal(r.texto, buena.texto);
  assert.deepEqual(r.hashtags, ['#nonprofits', '#Logistics']);
  assert.equal(r.visual, '1: Dock');
  assert.equal(revisarRespuesta({ ...buena, visual: 'Scene 1: Dock. Scene 2: Truck.' }, d).visual, 'Scene 1: Dock.\nScene 2: Truck.');
  assert.equal(revisarRespuesta({ texto: '' }, d), null);
});

test('una afirmación sin confirmar se reintenta una vez y, si persiste, se señala', async () => {
  const pedidos = [];
  const responder = textos => async (_, partes) => { pedidos.push(partes[0].text); return { ...buena, texto: textos.shift() }; };
  const corregida = await redactarPieza(entrada(), { gemini: responder([`${buena.texto} It is free.`, buena.texto]) });
  assert.deepEqual(corregida.porConfirmar, []);
  assert.match(pedidos[1], /afirmó sin confirmar: free/);
  const insistente = await redactarPieza(entrada(), { gemini: responder([`${buena.texto} It is free.`, `${buena.texto} Free and verified.`]) });
  assert.deepEqual(insistente.porConfirmar, ['free']);
  assert.deepEqual((await redactarPieza(entrada(), { gemini: responder([`${buena.texto} Feel free to ask.`]) })).porConfirmar, []);
});

test('una demora pasajera se reintenta y una cuota agotada no', async () => {
  let llamadas = 0;
  const falla = status => async () => { if (++llamadas === 1) throw Object.assign(new Error('x'), { status }); return buena; };
  assert.equal((await redactarPieza(entrada(), { gemini: falla(504) })).texto, buena.texto);
  llamadas = 0;
  await assert.rejects(redactarPieza(entrada(), { gemini: falla(429) }), e => e.status === 429);
  assert.equal(llamadas, 1);
});

test('señala los datos que solo el equipo puede completar', async () => {
  const r = await redactarPieza(entrada(), { gemini: async () => ({ ...buena, texto: 'Thanks to [organization name], the shipment arrived on time.' }) });
  assert.deepEqual(r.porCompletar, ['[organization name]']);
});

test('un caso de éxito se entrega como plantilla hasta que el equipo aporta los hechos', async () => {
  const caso = textoActual => entrada({ textoActual, pieza: { red: 'Facebook', formato: 'Post', pilar: 'Success Stories', tema: 'A nonprofit shares its experience' } });
  let consultas = 0, prompt = '';
  const gemini = async (_, partes) => { consultas++; prompt = partes[0].text; return buena; };
  const r = await redactarPieza(caso(''), { gemini });
  assert.match(r.texto, /^\[Organization name\] needed/);
  assert.equal(r.porCompletar.length, 6);
  assert.equal((await redactarPieza(caso(r.texto), { gemini })).plantilla, true, 'con huecos pendientes no se consulta la IA');
  assert.equal(consultas, 0);
  await redactarPieza(caso('Harbor House needed two pallets moved by Friday.'), { gemini });
  assert.equal(consultas, 1);
  assert.match(prompt, /sin añadir ni suponer/);
});

test('las instrucciones cambian según la red, el ajuste y los textos que funcionaron', () => {
  const instagram = crearPrompt(normalizarPedido(entrada({ pieza: { red: 'Instagram', formato: 'Carousel', tema: 'X' }, ajuste: 'corto', textoActual: 'Largo', logrados: ['Texto que funcionó'] })));
  assert.match(instagram, /biografía/); assert.match(instagram, /láminas/); assert.match(instagram, /Acorta/); assert.match(instagram, /Texto que funcionó/);
  assert.doesNotMatch(crearPrompt(normalizarPedido(entrada({ ajuste: 'desconocido' }))), /textoActual y aplica/);
});

test('el borrador recibe la tendencia y los hashtags sugeridos, con el máximo de cada red', () => {
  const d = normalizarPedido(entrada({ pieza: { red: 'Facebook', formato: 'Post', tema: 'Nonprofit shipping' }, tendencia: { asunto: 'Logistics', ejemplo: 'Ejemplo del sector' }, hashtagsSugeridos: ['#SupplyChain'] }));
  const prompt = crearPrompt(d);
  assert.match(prompt, /Ejemplo del sector/); assert.match(prompt, /#SupplyChain/); assert.match(prompt, /nonprofit logistics/); assert.match(prompt, /no nombres a esa organización/);
  assert.equal(revisarRespuesta({ ...buena, hashtags: ['#aa', '#bb', '#cc'] }, d).hashtags.length, 2);
  assert.doesNotMatch(crearPrompt(normalizarPedido(entrada())), /En «tendencia» está/);
});

test('la ruta rechaza métodos y publicaciones no válidas antes de consultar la IA', async () => {
  const previa = process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY = 'prueba';
  const res = () => ({ status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; }, setHeader() {} });
  try {
    for (const [req, codigo] of [[{ method: 'GET', headers: {} }, 405], [{ method: 'POST', headers: {}, body: { pieza: { red: 'X', formato: 'Post', tema: 'a' } } }, 400], [{ method: 'POST', headers: {}, body: { pieza: { red: 'LinkedIn', formato: 'Post' } } }, 400], [{ method: 'POST', headers: {}, body: entrada({ textoActual: 'x'.repeat(41000) }) }, 400]]) {
      const r = res(); await handler(req, r); assert.equal(r.code, codigo);
    }
  } finally { if (previa === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = previa; }
});
