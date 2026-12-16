import { esIngles } from './idioma.js';

// Qué puede hacer cada publicación para que más personas la encuentren. Los hashtags salen de este catálogo, revisado para
// TSCP: los más usados por las grandes organizaciones son de sus campañas (#UNGA, #Yemen) y no sirven aquí.
// `patron` reconoce el tema en español e inglés, sobre texto en minúsculas y sin acentos; `frases` son búsquedas que el texto debería contener.
export const TEMAS_ALCANCE = [
  { id: 'voluntariado', es: 'Voluntariado', en: 'Volunteering', patron: /\bvolunt(eer|ar)\w*/, hashtags: ['Volunteer', 'Volunteering', 'SkillsBasedVolunteering'], frases: { en: ['volunteer'], es: ['voluntari'] } },
  { id: 'alimentos', es: 'Alimentos y desperdicio', en: 'Food and food waste', patron: /\b(food|hunger|meals?|aliment\w*|comida|hambre)\b/, hashtags: ['FoodWaste', 'FoodRescue', 'FoodSecurity', 'FoodBank'], frases: { en: ['food bank', 'food waste', 'food donation'], es: ['banco de alimentos', 'desperdicio de alimentos', 'donación de alimentos'] } },
  { id: 'salud', es: 'Salud y medicinas', en: 'Health and medicine', patron: /\b(health|medical|medicines?|clinics?|salud|medic\w+)\b/, hashtags: ['GlobalHealth', 'PublicHealth', 'HealthEquity'], frases: { en: ['medical supplies', 'health'], es: ['insumos médicos', 'salud'] } },
  { id: 'emergencias', es: 'Respuesta a emergencias', en: 'Emergency response', patron: /\b(disasters?|emergenc\w+|hurricanes?|desastres?|huracan\w*)\b/, hashtags: ['DisasterRelief', 'EmergencyManagement', 'DisasterResponse'], frases: { en: ['disaster relief', 'emergency'], es: ['ayuda humanitaria', 'emergencia'] } },
  { id: 'donaciones', es: 'Donación de bienes y excedentes', en: 'In-kind and surplus donations', patron: /\b(donat\w+|donacion\w*|in-kind|surplus|excess|overstock|excedentes?|sobrantes?)\b/, hashtags: ['InKindDonations', 'Donations', 'CircularEconomy', 'ReduceWaste'], frases: { en: ['in-kind donation', 'surplus', 'product donation'], es: ['donación en especie', 'excedente'] } },
  { id: 'recaudacion', es: 'Recaudación y donantes', en: 'Fundraising and donors', patron: /\b(fundrais\w+|donors?|grants?|recaudacion|donantes?|subvencion\w*)\b/, hashtags: ['Fundraising', 'Philanthropy'], frases: { en: ['fundraising', 'donors'], es: ['recaudación', 'donantes'] } },
  { id: 'tecnologia', es: 'Tecnología e IA para ONGs', en: 'Technology and AI for nonprofits', patron: /\b(ai|ia|software|digital|technolog\w+|tecnolog\w+|data)\b/, hashtags: ['NonprofitTech', 'TechForGood'], frases: { en: ['nonprofit technology', 'nonprofit tech'], es: ['tecnología para ONG'] } },
  { id: 'logistica', es: 'Logística y cadena de suministro', en: 'Logistics and supply chain', patron: /\b(logistic\w*|supply chains?|shipments?|shipping|warehous\w+|freight|trucks?|deliver\w*|providers?|cadenas? de suministro|envios?|almacen\w*|camion\w*|transporte|entregas?|proveedor\w*|mover|to move)\b/, hashtags: ['SupplyChain', 'Logistics', 'HumanitarianLogistics'], frases: { en: ['nonprofit logistics', 'supply chain', 'shipping'], es: ['logística para ONG', 'cadena de suministro', 'transporte'] } },
  { id: 'alianzas', es: 'Alianzas y colaboración', en: 'Partnerships and collaboration', patron: /\b(partner\w*|collaborat\w+|coalitions?|networks?|coordinat\w+|alianzas?|colabora\w+|coordina\w+|red)\b/, hashtags: ['Partnerships', 'Collaboration', 'NonprofitLeadership'], frases: { en: ['nonprofit partnership', 'nonprofit network'], es: ['alianza', 'red de ONG'] } },
];
const PUBLICO = { ong: ['Nonprofits', 'NonprofitLeadership'], voluntario: ['Volunteers', 'SocialImpact'], empresa: ['CSR', 'SocialImpact'] };
const FECHAS = [[/giving ?tuesday/, 'GivingTuesday'], [/mlk/, 'MLKDay'], [/ngo day/, 'WorldNGODay'], [/cero desechos|zero waste/, 'ZeroWasteDay'], [/mundial de la salud|world health/, 'WorldHealthDay'], [/dia de la tierra|earth day/, 'EarthDay'], [/huracan|hurricane/, 'HurricaneSeason'], [/refugiad|refugee/, 'WorldRefugeeDay'], [/humanitari/, 'WorldHumanitarianDay'], [/desperdicio|food loss/, 'FoodLossWasteDay'], [/reduccion del riesgo|risk reduction/, 'DRRDay'], [/mundial de la alimentacion|world food/, 'WorldFoodDay'], [/voluntari|volunteer/, 'VolunteerDay']];

// Instagram limita los hashtags a cinco desde diciembre de 2025; en las demás redes es un criterio editorial.
export const MAX_HASHTAGS = { Instagram: 5, TikTok: 5, LinkedIn: 3, Facebook: 2 };
// Caracteres que suelen verse antes de «ver más» en el móvil: valores aproximados.
export const APERTURA_VISIBLE = { Instagram: 125, LinkedIn: 140, Facebook: 125, TikTok: 100 };
export const HASHTAGS_MEDIBLES = [...new Set([...TEMAS_ALCANCE.flatMap(t => t.hashtags), ...Object.values(PUBLICO).flat()])];

const sinAcentos = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const temaDe = pieza => TEMAS_ALCANCE.find(t => t.patron.test(sinAcentos(pieza.tema))) || TEMAS_ALCANCE.find(t => t.patron.test(sinAcentos(pieza.mensaje))) || null;

export const fraseDeBusqueda = (tema, idioma) => tema ? tema.frases[esIngles(idioma) ? 'en' : 'es'][0] : '';

/** Hashtags ordenados para esta publicación. `usos` es actividad medida en los últimos siete días, o null si no hay dato. */
export function sugerirHashtags(pieza, { objetivoTipo = 'ong', tendencias } = {}) {
  const medidos = new Map((tendencias?.hashtagsActivos || []).map(h => [h.hashtag.toLowerCase(), h.usos]));
  const usos = t => medidos.get(`#${t}`.toLowerCase()) ?? null;
  const porActividad = lista => [...lista].sort((a, b) => (usos(b) ?? -1) - (usos(a) ?? -1));
  const tema = porActividad((temaDe(pieza) || TEMAS_ALCANCE.find(t => t.id === 'logistica')).hashtags);
  const publico = porActividad(PUBLICO[objetivoTipo] || PUBLICO.ong);
  const fecha = pieza.efemeride ? FECHAS.find(([patron]) => patron.test(sinAcentos(pieza.efemeride.nombre)))?.[1] : null;
  // Con pocos huecos entran primero la fecha señalada, el tema y el público.
  const orden = [fecha && [fecha, 'fecha'], [tema[0], 'tema'], [publico[0], 'publico'], ...tema.slice(1).map(t => [t, 'tema']), [publico[1], 'publico']].filter(Boolean);
  return orden.filter(([t], i) => orden.findIndex(([x]) => x.toLowerCase() === t.toLowerCase()) === i).slice(0, 6).map(([t, motivo]) => ({ hashtag: `#${t}`, motivo, usos: usos(t) }));
}

/** Lo que el sector publica sobre el mismo asunto. Sin una coincidencia real no se propone ninguna tendencia. */
export function tendenciaDe(pieza, tendencias) {
  const tema = temaDe(pieza), dato = tema && tendencias?.temas?.find(t => t.id === tema.id);
  if (!dato?.organizaciones?.length) return null;
  const ejemplo = (dato.ejemplos || []).find(e => /^https:/.test(e?.url || '') && e.texto) || null;
  return { id: tema.id, nombre: { es: tema.es, en: tema.en }, organizaciones: dato.organizaciones.length, menciones: dato.menciones30d, indice: dato.indice, ejemplo };
}

/** Comprobaciones sobre el texto escrito. `arreglo` es la petición que corrige el punto con la IA. */
export function revisarAlcance(pieza, idioma, idiomaCampana = idioma) {
  const texto = (pieza.texto || '').trim();
  if (!texto) return [];
  const ingles = esIngles(idioma), L = (es, en) => ingles ? en : es, puntos = [];
  const apertura = texto.split('\n')[0].trim(), visible = APERTURA_VISIBLE[pieza.red];
  puntos.push({ id: 'apertura', ok: apertura.length <= visible, texto: apertura.length <= visible ? L('La primera línea se lee completa antes de «ver más».', 'The first line shows in full before “see more”.') : L(`La primera línea tiene ${apertura.length} caracteres; en el móvil se ven unos ${visible}.`, `The first line is ${apertura.length} characters; phones show about ${visible}.`), arreglo: `La primera línea debe ser una frase completa de menos de ${visible - 15} caracteres, seguida de un salto de línea. Conserva el resto del texto.` });
  const tema = temaDe(pieza);
  if (tema) {
    const limpio = sinAcentos(texto), presentes = [...tema.frases.en, ...tema.frases.es].some(f => limpio.includes(sinAcentos(f)));
    const frase = fraseDeBusqueda(tema, idiomaCampana);
    puntos.push({ id: 'busqueda', ok: presentes, texto: presentes ? L('Usa palabras con las que la gente busca este tema.', 'It uses words people search for on this topic.') : L(`No menciona «${frase}», la forma en que se busca este tema.`, `It doesn’t mention “${frase}”, the way people search for this topic.`), arreglo: `Incluye de forma natural «${frase}» en las dos primeras frases. Conserva el resto del texto.` });
  }
  const n = (pieza.hashtags || []).length, max = MAX_HASHTAGS[pieza.red], bien = n >= 1 && n <= max;
  puntos.push({ id: 'hashtags', ok: bien, texto: bien ? L(`Lleva ${n} hashtags; en ${pieza.red} bastan hasta ${max}.`, `It has ${n} hashtag${n === 1 ? '' : 's'}; up to ${max} is enough on ${pieza.red}.`) : n ? L(`Lleva ${n} hashtags. En ${pieza.red} deja ${max} como máximo.`, `It has ${n} hashtags. Keep it to ${max} on ${pieza.red}.`) : L('Aún no lleva hashtags. Elige alguno de los sugeridos.', 'No hashtags yet. Pick from the suggestions.'), arreglo: null });
  return puntos;
}
