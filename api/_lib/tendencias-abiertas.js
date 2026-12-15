import { crearCacheAsync, crearLimitador, huella } from './carga.js';

// Fuentes públicas que no exigen clave ni aprobación. Cuentas, canales y feeds comprobados el 14 de diciembre de 2026.
export const FUENTES_ABIERTAS = {
  bluesky: [
    { nombre: 'TechSoup', cuenta: 'techsoup.bsky.social' },
    { nombre: 'Direct Relief', cuenta: 'directrelief.org' },
    { nombre: 'Feeding America', cuenta: 'feedingamerica.org' },
    { nombre: 'American Red Cross', cuenta: 'americanredcross.bsky.social' },
    { nombre: 'Doctors Without Borders', cuenta: 'doctorswithoutborders.org' },
    { nombre: 'World Food Programme', cuenta: 'wfp.org' },
    { nombre: 'UNICEF', cuenta: 'unicef.org' },
  ],
  youtube: [
    { nombre: 'Good360', canal: 'UCItn_VoR1grL7MqOWFgAArA' },
    { nombre: 'TechSoup', canal: 'UCCmpLKiazEanMTLg4GtRBUA' },
    { nombre: 'charity: water', canal: 'UCavdVHbAHk06wT9zS_aYQRg' },
    { nombre: 'Direct Relief', canal: 'UC69hSSQqD4YC4xl6Gz6tNFg' },
    { nombre: 'Feeding America', canal: 'UCsroi4rRBMwrs9CIpJP4jiw' },
    { nombre: 'American Red Cross', canal: 'UC0aMPje3ZACnQPKM_qzY0vw' },
    { nombre: 'Doctors Without Borders', canal: 'UC4oxZI46DHqBxVogf_T256Q' },
  ],
  blogs: [
    { nombre: 'Good360', url: 'https://good360.org/feed/' },
    { nombre: 'TechSoup', url: 'https://blog.techsoup.org/en-us/posts/rss.xml' },
    { nombre: 'Direct Relief', url: 'https://www.directrelief.org/feed/' },
  ],
  sector: [
    { nombre: 'NonProfit PRO', url: 'https://www.nonprofitpro.com/feed/' },
    { nombre: 'Nonprofit Quarterly', url: 'https://nonprofitquarterly.org/feed/' },
    { nombre: 'Supply Chain Dive', url: 'https://www.supplychaindive.com/feeds/news/' },
    { nombre: 'ReliefWeb', url: 'https://reliefweb.int/updates/rss.xml' },
  ],
};

// Afinidad editorial con el marketplace de TSCP: criterio propio, ajustable por Marketing.
export const TEMAS_SECTOR = [
  { id: 'emergencias', afinidad: 1.2, nombre: 'Respuesta a emergencias', articulo: 'Emergency_management', patron: /\b(disasters?|emergenc\w+|hurricanes?|earthquakes?|floods?|flooding|wildfires?|cyclones?|typhoons?|storms?)\b/i },
  { id: 'alimentos', afinidad: 1, nombre: 'Alimentos y desperdicio', articulo: 'Food_loss_and_waste', patron: /\b(food|hunger|hungry|famine|nutrition|meals?|malnutrition)\b/i },
  { id: 'salud', afinidad: 1, nombre: 'Salud y medicinas', articulo: 'Global_health', patron: /\b(health|medical|medicines?|hospitals?|vaccin\w+|clinics?|malaria|cholera|ebola)\b/i },
  { id: 'logistica', afinidad: 1.5, nombre: 'Logística y cadena de suministro', articulo: 'Supply_chain_management', patron: /\b(logistics?|supply chains?|shipments?|shipping|warehous\w+|freight|deliver(?:y|ies|ed|ing)|suppl(?:y|ies))\b/i },
  { id: 'donaciones', afinidad: 1.5, nombre: 'Donación de bienes y excedentes', articulo: 'Donation', patron: /\b(donated|donations? of|product donations?|in-kind|surplus|excess inventory|overstock|returns)\b/i },
  { id: 'voluntariado', afinidad: 1.2, nombre: 'Voluntariado', articulo: 'Volunteering', patron: /\b(volunteer\w*)\b/i },
  { id: 'recaudacion', afinidad: 0.8, nombre: 'Recaudación y donantes', articulo: 'Fundraising', patron: /\b(fundrais\w+|donors?|grants?|giving tuesday|givingtuesday|philanthrop\w+)\b/i },
  { id: 'tecnologia', afinidad: 1.1, nombre: 'Tecnología e IA para ONGs', articulo: 'Nonprofit_technology', patron: /\b(AI|artificial intelligence|software|digital|technology|tech|cybersecurity|data|website)\b/ },
  { id: 'alianzas', afinidad: 1.3, nombre: 'Alianzas y colaboración', articulo: 'Non-governmental_organization', patron: /\b(partner\w*|collaborat\w+|coalitions?|networks?|alliances?)\b/i },
  { id: 'infancia', afinidad: 0.6, nombre: 'Infancia y educación', articulo: 'Right_to_education', patron: /\b(child(?:ren)?|kids?|schools?|students?|education)\b/i },
  { id: 'desplazamiento', afinidad: 0.6, nombre: 'Conflicto y desplazamiento', articulo: 'Refugee', patron: /\b(refugees?|displaced|displacement|conflict|war|ceasefire|migrants?)\b/i },
];

// Tragedias y ataques cuentan como conversación del sector, pero no se ofrecen como inspiración para una campaña.
const SENSIBLE = /\b(kill\w*|dead|deaths?|died|dies|murder\w*|massacre|drone strikes?|airstrikes?|bomb\w*|attack\w*|rape\w*|sexual violence|suicide)\b/i;
const DIA = 86400000;
const VENTANA = 90;
const cache = crearCacheAsync({ max: 40 });
const limitar = crearLimitador({ concurrencia: 12, colaMaxima: 200, esperaMs: 9000 });
const DIAS_SEMANA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const redondear = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const promedio = valores => valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0;

const entidades = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodificar = s => s.replace(/&#(x[\da-f]+|\d+);/gi, (_, n) => { const c = /^x/i.test(n) ? parseInt(n.slice(1), 16) : Number(n); return c > 31 && c <= 0x10ffff ? String.fromCodePoint(c) : ' '; })
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => entidades[n]);
function limpiar(valor, max = 280) {
  const sinCdata = String(valor ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  return decodificar(decodificar(sinCdata).replace(/<[^>]*>/g, ' ')).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
const etiqueta = (xml, nombre) => limpiar(xml.match(new RegExp(`<${nombre}(?:\\s[^>]*)?>([\\s\\S]*?)</${nombre}>`, 'i'))?.[1]);
const fechaIso = valor => Number.isFinite(Date.parse(valor)) ? new Date(valor).toISOString() : null;
function enlaceHttps(valor) {
  try { const u = new URL(valor); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}

async function pedir(url, tipo, fetchImpl) {
  return limitar(async () => {
    const r = await fetchImpl(url, { headers: { 'User-Agent': 'agente-marketing/1.0 (feed reader)' }, signal: AbortSignal.timeout(7000) });
    if (!r.ok) throw new Error(`Fuente no disponible (${r.status}).`);
    return tipo === 'json' ? r.json() : r.text();
  });
}

export function leerRss(xml) {
  return [...String(xml).matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)].slice(0, 40)
    .map(m => ({ texto: etiqueta(m[1], 'title'), url: enlaceHttps(etiqueta(m[1], 'link')), fecha: fechaIso(etiqueta(m[1], 'pubDate')) }))
    .filter(x => x.texto && x.url && x.fecha);
}

export function leerYoutubeRss(xml) {
  return [...String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 15).map(m => {
    const id = etiqueta(m[1], 'yt:videoId');
    return { texto: etiqueta(m[1], 'title'), url: /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : '', fecha: fechaIso(etiqueta(m[1], 'published')), vistas: Number(m[1].match(/<media:statistics[^>]*views="(\d+)"/)?.[1] ?? NaN) };
  }).filter(x => x.texto && x.url && x.fecha);
}

function formatoBluesky(embed) {
  const tipo = embed?.media?.$type || embed?.$type || '';
  if (tipo.includes('video')) return 'Video';
  if (tipo.includes('images')) return (embed?.media?.images || embed?.images || []).length > 1 ? 'Varias imágenes' : 'Imagen';
  return tipo.includes('external') ? 'Enlace' : 'Solo texto';
}

export function leerBluesky(datos, cuenta) {
  if (!Array.isArray(datos?.feed)) throw new Error('Respuesta de Bluesky no válida.');
  // Se excluyen republicaciones: la hora y las reacciones pertenecen a otra cuenta.
  return datos.feed.filter(x => !x.reason && x.post?.author?.handle === cuenta).map(({ post: p }) => ({
    texto: limpiar(p.record?.text, 400), url: `https://bsky.app/profile/${cuenta}/post/${String(p.uri).split('/').pop()}`, fecha: fechaIso(p.record?.createdAt),
    interacciones: ['likeCount', 'repostCount', 'replyCount', 'quoteCount'].reduce((s, k) => s + (Number(p[k]) || 0), 0), formato: formatoBluesky(p.record?.embed),
    hashtags: (p.record?.facets || []).flatMap(f => f.features || []).map(f => f.tag).filter(t => typeof t === 'string' && /^[\p{L}\p{N}_]{2,60}$/u.test(t)).map(t => `#${t}`),
  })).filter(x => x.texto && x.fecha);
}

// Cada pieza se compara con el promedio de su propia cuenta: UNICEF no desplaza a TechSoup por tamaño.
function conIndice(items, medida) {
  const media = promedio(items.map(x => x[medida]).filter(Number.isFinite));
  return items.map(x => ({ ...x, indice: Number.isFinite(x[medida]) && media > 0 && items.length >= 4 ? Math.min(4, (x[medida] + 1) / (media + 1)) : null }));
}

export function momentoLocal(fecha, zona) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zona, weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(fecha)).map(p => [p.type, p.value]));
  return { dia: DIAS_SEMANA[partes.weekday], hora: Number(partes.hour) };
}

function agrupar(items, clave) {
  const grupos = new Map();
  for (const item of items) for (const k of [clave(item)].flat()) { if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(item); }
  return [...grupos].map(([valor, filas]) => {
    const indices = filas.map(f => f.indice).filter(Number.isFinite);
    return { valor, publicaciones: filas.length, indice: indices.length ? redondear(promedio(indices)) : null };
  });
}

export function analizarTendencias(items, { zona = 'America/New_York', ahora = new Date(), interes = {} } = {}) {
  const t = ahora.getTime();
  const recientes = items.filter(x => Date.parse(x.fecha) <= t && Date.parse(x.fecha) >= t - VENTANA * DIA);
  const temas = TEMAS_SECTOR.map(tema => {
    const suyos = recientes.filter(x => tema.patron.test(x.texto));
    const mes = suyos.filter(x => Date.parse(x.fecha) >= t - 30 * DIA);
    const indices = suyos.map(x => x.indice).filter(Number.isFinite);
    const indice = indices.length >= 3 ? redondear(promedio(indices)) : null;
    const organizaciones = [...new Set(mes.map(x => x.organizacion))];
    const variacionInteres = interes[tema.id] ?? null;
    // Cobertura entre organizaciones, respuesta relativa y variación de interés, ponderadas por afinidad; un tema sin menciones recientes no es tendencia.
    const puntuacion = mes.length ? redondear(tema.afinidad * (organizaciones.length * 2 + Math.min(mes.length, 20) / 4 + (indice ?? 1) * 3 + Math.max(-1, Math.min(1, (variacionInteres ?? 0) / 25)))) : 0;
    const ejemplos = mes.filter(x => !SENSIBLE.test(x.texto)).sort((a, b) => (b.indice ?? 0) - (a.indice ?? 0) || b.fecha.localeCompare(a.fecha))
      .filter((x, i, l) => l.findIndex(y => y.organizacion === x.organizacion) === i).slice(0, 3)
      .map(({ texto, url, fecha, organizacion, red, indice }) => ({ texto, url, fecha, organizacion, red, indice: indice === null ? null : redondear(indice) }));
    return { id: tema.id, nombre: tema.nombre, menciones30d: mes.length, organizaciones, indice, variacionInteres, puntuacion, ejemplos };
  }).filter(x => x.menciones30d).sort((a, b) => b.puntuacion - a.puntuacion);
  const conHora = recientes.filter(x => x.red === 'Bluesky' && Number.isFinite(x.indice)).map(x => ({ ...x, ...momentoLocal(x.fecha, zona) }));
  const hashtags = new Map();
  for (const x of recientes) for (const h of new Set(x.hashtags || [])) {
    const clave = h.toLowerCase(), previo = hashtags.get(clave) || { hashtag: h, usos: 0, organizaciones: new Set() };
    previo.usos++; previo.organizaciones.add(x.organizacion); hashtags.set(clave, previo);
  }
  return {
    publicacionesAnalizadas: recientes.length, ventanaDias: VENTANA, zona, temas,
    formatos: agrupar(recientes.filter(x => x.formato), x => x.formato).map(({ valor, ...r }) => ({ formato: valor, ...r })).filter(x => x.publicaciones >= 5).sort((a, b) => (b.indice ?? 0) - (a.indice ?? 0)),
    hashtags: [...hashtags.values()].map(h => ({ ...h, organizaciones: [...h.organizaciones] })).sort((a, b) => b.organizaciones.length - a.organizaciones.length || b.usos - a.usos).slice(0, 12),
    actividad: { muestra: conHora.length, dias: agrupar(conHora, x => x.dia).map(({ valor, ...r }) => ({ dia: valor, ...r })).sort((a, b) => a.dia - b.dia), horas: agrupar(conHora, x => x.hora).map(({ valor, ...r }) => ({ hora: valor, ...r })).sort((a, b) => a.hora - b.hora) },
  };
}
