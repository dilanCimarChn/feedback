// Fuente: «Flujo de trabajo para las campañas de marketing y IT de TSCP», aportado por marketing.
export const TSCP = {
  objetivo: 'Captar ONGs hacia el marketplace de TSCP; redes como campaña principal y email como apoyo a voluntarios que presentan TSCP a sus organizaciones.',
  descripcion: 'The Supply Chain Project conecta recursos excedentes y capacidad logística con necesidades humanas mediante un marketplace de apoyo logístico, tecnológico, capacitación y consultoría para ONGs.',
  oferta: 'Apoyo logístico, apoyo tecnológico, capacitación especializada y consultoría, mediante consultores, proveedores logísticos, proveedores de software y profesionales. Para recibir apoyo hace falta una cuenta. No es un catálogo de productos ni una tienda de donaciones.',
  segmentos: ['Operadores de primera línea', 'ONGs pequeñas / grassroots', 'ONGs establecidas', 'Redes y coaliciones'],
  pilares: ['Discover the Platform', 'Success Stories', 'Why Join', 'Behind the Project', 'Join Now'],
  ctas: ['Learn more', 'Request info', 'Book intro meeting', 'Register now'],
  pendiente: 'Validar testimonios, resultados, socios, precios y elegibilidad antes de publicar. El documento menciona gratuidad para empezar: no afirmarla sin confirmación. No inventar enlaces de reuniones ni permisos. Confirmar responsable de publicación y aprobación en la entrega.',
};

// Sección 4.3: cantidades semanales. El documento no fija días de publicación.
export const FRECUENCIA_TSCP = {
  Instagram: { minima: 3, maxima: 3, propuesta: 3, diasPropuestos: [1, 3, 5] },
  LinkedIn: { minima: 2, maxima: 3, propuesta: 2, diasPropuestos: [1, 5] },
  Facebook: { minima: 2, maxima: 2, propuesta: 2, diasPropuestos: [1, 3] },
  TikTok: { minima: 2, maxima: 2, propuesta: 2, diasPropuestos: [3, 5] },
};

export function agendaTscp(inicio, fin, origen = inicio) {
  const filas=[];
  for(let t=Date.parse(inicio);t<=Date.parse(fin);t+=86400000){
    const fecha=new Date(t).toISOString().slice(0,10);
    const mes=(new Date(t).getUTCFullYear()-Number(origen.slice(0,4)))*12+new Date(t).getUTCMonth()-Number(origen.slice(5,7))+2;
    for(const [red, regla] of Object.entries(FRECUENCIA_TSCP)) {
      if(regla.diasPropuestos.includes(new Date(t).getUTCDay())) filas.push({fecha,red,proposito:mes<=1?'Awareness':mes===2?'Consideration':'Conversion',campana:'NGO Acquisition – Social'});
    }
  }
  return filas;
}

// Promesas que el flujo de marketing pide no afirmar sin confirmación.
export const PROMESA_TSCP = /\b(?:gratis|gratuit\w*|sin (?:\S+ ){0,2}costos?|(?<!feel )free|no cost|garantiza\w*|guarante\w*|verificad\w+|verified|vetted|trazabilidad|inventario disponible)\b/i;
export const SEGMENTOS_EN = ['Frontline operators', 'Small / grassroots nonprofits', 'Established nonprofits', 'Networks and coalitions'];

export const enlacePublico = valor => { try { const u = new URL(String(valor || '').trim()); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; } };

/** Enlace con UTM por pieza. Usa primero el que confirmó el equipo y nunca inventa el que falta. */
export function enlacesTscp(cta, red, id, enlaces = {}, conBase = true) {
  const propio = { 'Request info': enlaces?.informacion, 'Book intro meeting': enlaces?.reunion, 'Register now': enlaces?.registro, 'Learn more': enlaces?.conocer }[cta];
  const base = enlacePublico(propio) || (!conBase ? '' : cta==='Register now'?'https://app.thesupplychainproject.org/':cta==='Learn more'?'https://thesupplychainproject.org/how-it-works.html':'');
  if(!base)return conBase ? 'Pendiente: confirmar enlace de información o reunión con TSCP' : 'Pendiente: confirmar enlace de destino con TSCP';
  const u=new URL(base);
  for(const [k,v] of Object.entries({utm_source:red.toLowerCase(),utm_medium:red==='Email'?'email':'social',utm_campaign:'ngo_acquisition',utm_content:id}))u.searchParams.set(k,v);
  return u.toString();
}

export const SECUENCIA_EMAIL = [
  [0,'What you do matters','Primer contacto'],
  [3,'Less bureaucracy, more real impact','Solo si no hubo clic ni respuesta'],
  [7,'Much more than just connections','Solo si no hubo respuesta; refuerzo por LinkedIn/Instagram'],
  [13,'Maybe one small step is all it takes','Solo si no hubo acción'],
  [20,'Before we say goodbye…','Cierre: registro, newsletter mensual o baja; terminar el ciclo'],
];
