import { rangoCampana } from './marketing.js';
import { FRECUENCIA_TSCP, SECUENCIA_EMAIL, enlacePublico } from './tscp.js';
import { elegir } from './idioma.js';
import { crearCronogramaTscp, formatoPermitido } from './cronograma-tscp.js';
import { ESTUDIOS_HORARIO, FUENTE_CONTRASTE } from './horarios-tscp.js';

export const REDES_TSCP = ['LinkedIn', 'Instagram', 'Facebook', 'TikTok'];
export const LENGUAJES_TSCP = {
  LinkedIn: 'Profesional y concreto: propósito, colaboración y argumentos verificables para quienes toman decisiones.',
  Instagram: 'Cercano y visual: una idea sencilla, beneficio claro y una acción por pieza.',
  Facebook: 'Comunitario y accesible: contexto, utilidad y participación sin jerga.',
  TikTok: 'Directo y conversacional: explicar una idea con claridad y sin promesas exageradas.'
};
export const OBJETIVOS_TSCP = {
  ong: 'Captar ONGs hacia el marketplace de TSCP: que agenden una reunión, soliciten información o se registren.',
  voluntario: 'Acercar TSCP a voluntarios que puedan aportar tiempo, habilidades o presentar la propuesta dentro de su organización.',
  empresa: 'Acercar TSCP a empresas interesadas en colaborar con recursos, servicios o capacidad logística.'
};
export const OBJETIVOS_TSCP_EN = {
  ong: 'Bring nonprofits to the TSCP marketplace: book a meeting, request information or register.',
  voluntario: 'Introduce TSCP to volunteers who can offer time, skills or present it inside their organization.',
  empresa: 'Introduce TSCP to companies interested in contributing resources, services or logistics capacity.'
};
export const DESTINOS_TSCP = ['reunion', 'informacion', 'registro', 'conocer'];
const LENGUAJES_EN = {
  LinkedIn: 'Professional and specific: purpose, collaboration and facts decision makers can check.',
  Instagram: 'Warm and visual: one simple idea, a clear benefit and one action per post.',
  Facebook: 'Neighborly and easy to follow: context, usefulness and participation, no jargon.',
  TikTok: 'Direct and conversational: explain one idea clearly, without overpromising.'
};
const MISION_EN = 'Orchestrate the movement of surplus and underused resources to strengthen communities, reduce waste and create measurable impact.';
const MISION = 'Orquestar el movimiento de recursos excedentes y subutilizados para fortalecer comunidades, reducir el desperdicio y crear impacto medible.';

function texto(valor, maximo, nombre) {
  if (typeof valor !== 'string' || valor.length > maximo) throw new Error(`${nombre}: utiliza un texto de hasta ${maximo} caracteres.`);
  return valor.trim();
}

export function crearConfiguracionTscp(perfil = {}, guardado = {}, hoy, idioma = 'Español') {
  if (!hoy) {
    const ahora = new Date();
    hoy = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  }
  const vocabulario = Array.isArray(perfil.vocabulario_aprobado) && perfil.vocabulario_aprobado.length ? perfil.vocabulario_aprobado : perfil.palabras_clave || [];
  return {
    objetivoTipo: 'ong', objetivo: elegir(idioma, OBJETIVOS_TSCP, OBJETIVOS_TSCP_EN).ong,
    inicio: hoy, cantidad: 3, unidad: 'meses', redes: [...REDES_TSCP],
    idioma, pais: 'US', zona: 'America/New_York',
    mision: perfil.mision || elegir(idioma, MISION, MISION_EN), vocabulario,
    manual: perfil.manual_marca || null, marcaConfirmada: false,
    enlaces: {},
    ...guardado,
    lenguajes: { ...elegir(guardado.idioma || idioma, LENGUAJES_TSCP, LENGUAJES_EN), ...(perfil.lenguajes || {}), ...(guardado.lenguajes || {}) }
  };
}

export function validarConfiguracionTscp(entrada, perfil = {}) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error('Completa la configuración de campaña.');
  const base = crearConfiguracionTscp(perfil, entrada);
  if (!Object.hasOwn(OBJETIVOS_TSCP, base.objetivoTipo)) throw new Error('Elige ONG, voluntario o empresa como destinatario.');
  const objetivo = texto(base.objetivo, 1200, 'Objetivo');
  if (objetivo.length < 10) throw new Error('Describe el objetivo de la campaña con al menos diez caracteres.');
  if (!Number.isInteger(Number(base.cantidad))) throw new Error('La duración debe ser un número entero.');
  const cantidad = Number(base.cantidad);
  const rango = rangoCampana(base.inicio, cantidad, base.unidad);
  if (cantidad > ({ dias: 366, semanas: 52, meses: 12, anos: 1 }[base.unidad] || 0)) throw new Error('La duración mínima es un día y la máxima es un año.');
  if (!Array.isArray(base.redes) || !base.redes.length || base.redes.length > 4 || new Set(base.redes).size !== base.redes.length || base.redes.some(red => !REDES_TSCP.includes(red))) throw new Error('Selecciona entre LinkedIn, Instagram, Facebook y TikTok.');
  const idioma = texto(base.idioma, 80, 'Idioma');
  if (!idioma) throw new Error('Indica el idioma de trabajo.');
  if (typeof base.pais !== 'string' || !/^[A-Z]{2}$/.test(base.pais)) throw new Error('El país de referencia debe utilizar dos letras mayúsculas.');
  const zona = texto(base.zona, 80, 'Zona horaria');
  try { new Intl.DateTimeFormat('es', { timeZone: zona }).format(); } catch { throw new Error('La zona horaria no es válida.'); }
  const mision = texto(base.mision || '', 3000, 'Misión');
  if (!Array.isArray(base.vocabulario) || base.vocabulario.length > 40) throw new Error('El vocabulario admite hasta cuarenta términos.');
  const vocabulario = [...new Set(base.vocabulario.map(v => texto(v, 160, 'Vocabulario')).filter(Boolean))];
  const lenguajes = Object.fromEntries(base.redes.map(red => [red, texto(base.lenguajes[red] || '', 700, `Lenguaje de ${red}`)]));
  const enlaces = {};
  for (const destino of DESTINOS_TSCP) {
    const valor = texto(base.enlaces?.[destino] || '', 600, 'Enlace');
    if (valor && !enlacePublico(valor)) throw new Error('Los enlaces de destino deben comenzar con https://.');
    if (valor) enlaces[destino] = enlacePublico(valor);
  }
  let manual = null;
  if (base.manual !== null && base.manual !== undefined) {
    if (typeof base.manual !== 'object' || Array.isArray(base.manual)) throw new Error('Los datos del manual de marca no son válidos.');
    manual = { nombre: texto(base.manual.nombre || '', 200, 'Nombre del manual'), analizado: base.manual.analizado === true, fecha: texto(base.manual.fecha || '', 50, 'Fecha del manual') };
  }
  return { objetivoTipo: base.objetivoTipo, objetivo, ...rango, cantidad, unidad: base.unidad,
    redes: REDES_TSCP.filter(red => base.redes.includes(red)), idioma, pais: base.pais, zona,
    mision, vocabulario, lenguajes, enlaces, manual, marcaConfirmada: base.marcaConfirmada === true };
}

export function crearReferentesTscp() {
  return REDES_TSCP.flatMap(canal => ['Good360', 'TechSoup'].map((nombre, i) => ({
    id: `${canal.toLowerCase()}-${i + 1}`, canal, nombre, url: '', cuenta: '', paginaId: '',
    seguidores: null, publicaciones: [], fechaConsulta: '', periodoDias: 30
  })));
}

const CONDICION_EMAIL_EN = ['First contact', 'Only if there was no click or reply', 'Only if there was no reply; follow up on LinkedIn or Instagram', 'Only if no action was taken', 'Closing: register, monthly newsletter or unsubscribe; end the sequence'];

export function crearGuiaTscp(configuracion, diagnostico = {}) {
  const config = validarConfiguracionTscp(configuracion);
  const segmentos = Array.isArray(diagnostico?.segmentos) ? diagnostico.segmentos : [];
  const fuentes = new Set((diagnostico?.fuentes || []).map(f => f.id));
  const consultado = Date.parse(diagnostico?.consultado);
  const sugerencias = (Array.isArray(diagnostico?.sugerencias) ? diagnostico.sugerencias : []).filter(s => config.redes.includes(s.canal)).map((s, i) => ({ ...s, id: `sugerencia-${i + 1}` }));
  const tendencias = diagnostico?.tendencias || {};
  const { horarios, filas } = crearCronogramaTscp(config, { segmentos, temas: diagnostico?.temas || [], actividad: tendencias.actividad, feriados: tendencias.feriados });
  const frecuencias = config.redes.map(canal => {
    const { minima, maxima, propuesta } = FRECUENCIA_TSCP[canal], { fuente, url, ambito, contraste } = ESTUDIOS_HORARIO[canal];
    return { canal, minima, maxima, propuesta, diasPropuestos: horarios[canal].map(h => h.nombre), horarios: horarios[canal], estudio: { fuente, url, ambito, contraste } };
  });
  const redesConEjemplo = new Set();
  // Los ejemplos de copy no sustituyen la pieza de apertura, salvo en canales con una única salida.
  const admiteEjemplo = fila => fila.idea !== filas[0].idea || !filas.some(f => f.red === fila.red && f.idea !== filas[0].idea);
  const publicaciones = filas.map(({ fuentesTema, ...fila }) => {
    const referencia = (diagnostico?.benchmark || []).find(b => b.canal === fila.red && b.fuentes?.some(id => fuentes.has(id)));
    const distanciaConsulta = (Date.parse(fila.fecha) - consultado) / 86400000;
    const vigentes = distanciaConsulta >= -1 && distanciaConsulta <= 30 ? referencia?.fuentes || [] : [];
    const ejemplo = !redesConEjemplo.has(fila.red) && admiteEjemplo(fila) && sugerencias.find(s => s.canal === fila.red);
    if (ejemplo) redesConEjemplo.add(fila.red);
    const referencias = [...new Set([...(ejemplo ? ejemplo.fuentes || [] : fuentesTema), ...vigentes])].filter(id => fuentes.has(id));
    return { ...fila, ...(ejemplo ? { formato: formatoPermitido(ejemplo.formato, fila.red), tema: ejemplo.tema, mensaje: ejemplo.gancho || ejemplo.idea, estructura: ejemplo.estructura, deTendencia: false } : {}),
      referencias, sugerenciaId: ejemplo?.id || null,
      fundamento: referencias.length ? 'Tema apoyado en las fuentes vinculadas; no garantiza rendimiento.' : 'Tema del flujo de marketing, pendiente de validar.' };
  });
  return {
    tipo: 'orientativo', estado: 'Propuesta por confirmar con marketing', inicio: config.inicio, fin: config.fin, zona: config.zona, idioma: config.idioma,
    frecuencia: Object.fromEntries(frecuencias.map(f => [f.canal, f.propuesta])), frecuencias,
    criterioFrecuencia: elegir(config.idioma, 'Las cantidades por semana vienen de la sección 4.3 del flujo de marketing; no exige publicar todos los días. Los días y las horas salen de estudios publicados y se contrastan con cuentas comparables. Las horas son locales de la audiencia.',
      'Weekly amounts come from section 4.3 of the marketing workflow; you don’t need to post every day. Days and times come from published studies, checked against similar accounts. Times are local to your audience.'),
    fuenteContraste: FUENTE_CONTRASTE,
    publicaciones, sugerencias,
    emails: SECUENCIA_EMAIL.map(([dia, , condicion], i) => ({ dia, condicion: elegir(config.idioma, condicion, CONDICION_EMAIL_EN[i]),
      objetivo: elegir(config.idioma, ['Reconocer el propósito del destinatario', 'Explicar un beneficio confirmado', 'Explicar la comunidad y colaboración', 'Proponer un próximo paso sencillo', 'Cerrar el ciclo y ofrecer preferencias'], ['Acknowledge what the reader cares about', 'Explain one confirmed benefit', 'Explain the community and how people collaborate', 'Offer one easy next step', 'Close the loop and offer preferences'])[i],
      estructura: elegir(config.idioma, ['Identificar al destinatario y el contexto.', 'Usar únicamente información aprobada para este objetivo.', 'Proponer una acción y una opción de baja.'], ['Identify the reader and the context.', 'Use only information approved for this purpose.', 'Offer one action and a way to unsubscribe.']) })),
    pendientesPaso2: [
      'Marketing debe confirmar cómo comienza el trabajo después de aprobar configuración y diagnóstico.',
      'Acordar casos de uso, objetivo esperado y qué debe incluir cada entrega.',
      'Confirmar o ajustar la frecuencia por canal antes de producir.',
      'Definir responsables de aprobación, producción y atención de consultas.',
      'Confirmar destinatarios, enlaces, condiciones de salida y baja de la secuencia de email.'
    ],
    limites: ['Los ejemplos de copy, hashtags e ideas son borradores para revisar. El resto del cronograma contiene estructuras; no son piezas finales.',
      'Los hashtags se proponen por afinidad temática, sin acreditar popularidad ni alcance. Cada ejemplo de copy se vincula a una de las primeras salidas de su canal; las demás requieren desarrollo editorial.',
      'La frecuencia procede del documento de marketing: LinkedIn usa dos de las dos a tres salidas propuestas.',
      'Los días y las horas parten de promedios publicados, no de la audiencia de TSCP, y los estudios no coinciden entre sí. Prueba la hora alternativa y, tras cuatro semanas, usa tus propias estadísticas.',
      'Los cinco emails son una guía relativa a cada contacto, no envíos programados.',
      'No se publican piezas ni se envían correos.']
  };
}

const celda = valor => String(valor ?? '').replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');
export function exportarGuiaTscp(configuracion, diagnostico = {}, guia = crearGuiaTscp(configuracion, diagnostico)) {
  const config = validarConfiguracionTscp(configuracion);
  const lineas = ['# Agente TSCP · Configuración y diagnóstico', '', `Objetivo: ${config.objetivo}`, `Destinatario: ${config.objetivoTipo}`, `Período: ${config.inicio} a ${config.fin}`, `Canales: ${config.redes.join(', ')}`, '',
    '## Marca y lenguaje', '', `Misión: ${config.mision || 'Pendiente'}`, `Vocabulario: ${config.vocabulario.join(', ') || 'Pendiente'}`, `Manual: ${config.manual?.nombre || 'Pendiente'}`, `Validación institucional: ${config.marcaConfirmada ? 'Confirmada por el equipo' : 'Pendiente'}`, '',
    ...config.redes.map(red => `- ${red}: ${config.lenguajes[red]}`), '', '## Diagnóstico', '',
    `Consulta: ${diagnostico?.consultado || 'Pendiente'}`, ''];
  for (const canal of diagnostico?.canales || []) {
    lineas.push(`### ${canal.canal}`, '', `Estado: ${canal.estado}`, '', '| Referente | Seguidores | Frecuencia observada / semana | Reacciones por publicación | Estado |', '| --- | --- | --- | --- | --- |');
    for (const r of canal.referentes || []) lineas.push(`| ${celda(r.nombre)} | ${celda(r.seguidores ?? 'Sin dato')} | ${celda(r.publicacionesPorSemana ?? 'Sin dato')} | ${celda(r.reaccionesPromedio ?? 'Sin dato')} | ${celda(r.estado)} |`);
    lineas.push('');
  }
  for (const b of diagnostico?.benchmark || []) lineas.push(`- ${b.canal}: ${b.recomendacion || 'Pendiente'} (${b.limite || b.estado || 'Por validar'})`);
  if (diagnostico?.apoyo) {
    lineas.push('', '## Referencias automáticas de apoyo', '', diagnostico.apoyo.limite || 'Inspiración temática; no acredita métricas de los competidores.');
    for (const e of diagnostico.apoyo.estados || []) lineas.push(`- ${e.fuente}: ${e.estado}. ${e.detalle || ''}`);
    for (const f of diagnostico.apoyo.fuentes || []) lineas.push(`- ${f.id} · ${f.canalOrigen}: ${f.texto} · ${f.url} · ${f.alcance || ''}`);
  }
  const tendencias = diagnostico?.tendencias;
  if (tendencias?.temas?.length) {
    lineas.push('', '## Tendencias del sector', '', `${tendencias.publicacionesAnalizadas} publicaciones públicas en ${tendencias.ventanaDias} días. ${tendencias.limite}`, '', '| Tema | Menciones en 30 días | Organizaciones | Respuesta relativa |', '| --- | --- | --- | --- |');
    for (const t of tendencias.temas) lineas.push(`| ${celda(t.nombre)} | ${t.menciones30d} | ${celda(t.organizaciones.join(', '))} | ${t.indice ?? 'Sin dato'} |`);
  }
  lineas.push('', '## Segmentos', '', '| Segmento | Necesidad | Objetivo | Canal |', '| --- | --- | --- | --- |');
  for (const s of diagnostico?.segmentos || []) lineas.push(`| ${celda(s.segmento)} | ${celda(s.necesidad)} | ${celda(s.objetivo)} | ${celda(s.canal)} |`);
  lineas.push('', '## Mensaje estratégico', '', diagnostico?.mensaje?.central || 'Pendiente de diagnóstico y validación.');
  for (const a of diagnostico?.mensaje?.apoyos || []) lineas.push(`- ${a.texto} · ${a.estado || 'Por validar'}`);
  for (const v of diagnostico?.mensaje?.variantes || []) lineas.push(`- ${v.segmento}: ${v.mensaje}`);
  lineas.push('', '## Sugerencias de contenido por canal · borradores para revisión', '');
  if (!guia.sugerencias.length) lineas.push('Este diagnóstico no contiene ejemplos. Actualiza el diagnóstico para generarlos.');
  for (const s of guia.sugerencias) lineas.push(`### ${s.canal} · ${s.tema}`, '', `${s.estado} · ${s.id}`, `Formato: ${s.formato}`, `Idea: ${s.idea}`, `Gancho: ${s.gancho}`, '', 'Copy sugerido:', '', s.copy, '', `Hashtags sugeridos: ${s.hashtags.join(' ')}`, `CTA: ${s.cta}`, `Estructura: ${s.estructura.join(' → ')}`, `${s.fundamento} Fuentes: ${s.fuentes.join(', ') || 'Sin fuente vinculada'}`, '');
  lineas.push('', '## Fuentes y pendientes', '');
  for (const f of diagnostico?.fuentes || []) lineas.push(`- ${f.id}: ${f.url || 'Sin enlace'} · ${f.tipo || ''} · ${f.fecha || 'Sin fecha'}`);
  for (const p of diagnostico?.pendientes || []) lineas.push(`- ${typeof p === 'string' ? p : p.detalle || p.mensaje || JSON.stringify(p)}`);
  lineas.push('', '## Frecuencia de publicación', '', guia.criterioFrecuencia, '', '| Canal | Frecuencia del flujo / semana | Propuesta / semana | Días propuestos, por aprobar | Horas | Fuente |', '| --- | --- | --- | --- | --- | --- |');
  for (const f of guia.frecuencias) lineas.push(`| ${f.canal} | ${f.minima === f.maxima ? f.minima : `${f.minima}–${f.maxima}`} | ${f.propuesta} | ${f.diasPropuestos.join(', ')} | ${f.horarios.map(h => `${h.nombre} ${h.hora}`).join(', ')} | ${celda(f.estudio.fuente)} · ${f.estudio.url} |`);
  lineas.push('', '## Cronograma orientativo', '', guia.estado, '', `Horas en ${guia.zona}.`, '', '| Fecha y hora | Canal y formato | Tema y propósito | Segmento y objetivo | CTA propuesto | Estructura de trabajo | Referencias |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const p of guia.publicaciones) lineas.push(`| ${p.dia} ${p.fecha} ${p.hora} | ${p.red} · ${celda(p.formato)} | ${celda(p.tema)}: ${celda(p.mensaje)} · ${p.pilar} · ${p.proposito}${p.efemeride ? ` · ${celda(p.efemeride.nombre)} (${p.efemeride.fecha})` : ''}${p.sugerenciaId ? ` · Ejemplo: ${p.sugerenciaId}` : ''} | ${celda(p.segmento)} · ${celda(p.objetivo)} | ${celda(p.cta)} | ${celda(p.estructura.join(' → '))} | ${celda(p.referencias.join(', ') || 'Hipótesis editorial')} |`);
  lineas.push('', '## Estructura de email · máximo cinco correos en veinte días por contacto', '');
  for (const e of guia.emails) lineas.push(`- Día ${e.dia}: ${e.objetivo}. ${e.condicion}. Estructura: ${e.estructura.join(' → ')}`);
  lineas.push('', '## Paso 2 · Pendiente de marketing', '', ...guia.pendientesPaso2.map(p => `- ${p}`), '', ...guia.limites.map(p => `- ${p}`));
  return lineas.join('\n');
}
