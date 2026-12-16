import { useIdioma } from '../lib/useIdioma';
import { esIngles } from '../lib/idioma';
import { OBJETIVOS_TSCP, OBJETIVOS_TSCP_EN, REDES_TSCP } from '../lib/agente-tscp';
import { PUBLICOS } from './InicioTscp';

const PAISES = ['US', 'BO', 'AR', 'CL', 'CO', 'MX', 'PE', 'ES', 'CA', 'GB', 'BR', 'DE', 'FR', 'IN', 'AU', 'ZA', 'KE'];
const ZONAS = [['America/New_York', 'Eastern'], ['America/Chicago', 'Central'], ['America/Denver', 'Mountain'], ['America/Phoenix', 'Arizona'], ['America/Los_Angeles', 'Pacific'], ['America/Anchorage', 'Alaska'], ['Pacific/Honolulu', 'Hawaii']];
const inicial = (tipo, idioma) => (esIngles(idioma) ? OBJETIVOS_TSCP_EN : OBJETIVOS_TSCP)[tipo];
const esInicial = objetivo => [...Object.values(OBJETIVOS_TSCP), ...Object.values(OBJETIVOS_TSCP_EN)].includes(objetivo.trim()) || !objetivo.trim();

export default function ConfiguracionTscp({ configuracion, setConfiguracion, referentes, setReferentes, borradoresMetricas, setBorradoresMetricas, perfil, ocupado, leyendoManual, avisoManual, rango, cambiado, onEnviar, onManual, onConfigurar }) {
  const { idioma, T } = useIdioma();
  const poner = (campo, valor) => setConfiguracion(c => ({ ...c, [campo]: valor, ...(['mision', 'vocabulario'].includes(campo) ? { marcaConfirmada: false } : {}) }));
  // El objetivo inicial acompaña al público y al idioma; uno escrito por el equipo no se toca.
  const ponerBase = cambios => setConfiguracion(c => { const n = { ...c, ...cambios }; return { ...n, objetivo: esInicial(c.objetivo) ? inicial(n.objetivoTipo, n.idioma) : c.objetivo }; });
  const ponerReferente = (id, campo, valor) => setReferentes(r => r.map(x => x.id === id ? { ...x, [campo]: valor, ...(['url', 'cuenta', 'paginaId', 'nombre'].includes(campo) ? { identificacion: null } : {}) } : x));
  const nombresPais = new Intl.DisplayNames([idioma], { type: 'region' });
  const canales = REDES_TSCP.filter(r => configuracion.redes.includes(r));
  const otroIdioma = !/^(español|english)$/i.test(configuracion.idioma || '');

  return <form className="pl-bloque pl-config" onSubmit={onEnviar}>
    <fieldset disabled={ocupado || leyendoManual}>
      <legend><h2>{T('Tu campaña', 'Your campaign')}</h2></legend>
      <div className="pl-tres">
        <label>{T('Público', 'Audience')}<select value={configuracion.objetivoTipo} onChange={e => ponerBase({ objetivoTipo: e.target.value })}>{PUBLICOS(T).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
        <label>{T('Inicio', 'Start date')}<input type="date" required min="2020-01-01" max="2100-12-31" value={configuracion.inicio} onChange={e => poner('inicio', e.target.value)} /></label>
        <label>{T('Duración', 'Length')}<span className="pl-pareja"><input type="number" required min="1" max={configuracion.unidad === 'meses' ? 12 : configuracion.unidad === 'semanas' ? 52 : 366} value={configuracion.cantidad} onChange={e => poner('cantidad', e.target.value === '' ? '' : Number(e.target.value))} aria-label={T('Duración', 'Length')} /><select value={configuracion.unidad} aria-label={T('Unidad de duración', 'Length unit')} onChange={e => poner('unidad', e.target.value)}><option value="semanas">{T('semanas', 'weeks')}</option><option value="meses">{T('meses', 'months')}</option><option value="dias">{T('días', 'days')}</option></select></span></label>
      </div>
      <label>{T('Objetivo', 'Goal')}<textarea required maxLength={1200} rows={2} value={configuracion.objetivo} onChange={e => poner('objetivo', e.target.value)} /></label>
      <fieldset className="pl-opciones"><legend>{T('Redes', 'Networks')}</legend>{REDES_TSCP.map(red => <label key={red}><input type="checkbox" checked={configuracion.redes.includes(red)} onChange={e => poner('redes', REDES_TSCP.filter(r => r === red ? e.target.checked : configuracion.redes.includes(r)))} />{red}</label>)}</fieldset>
      <div className="pl-tres">
        <label>{T('Idioma de las publicaciones', 'Language of the posts')}<select value={configuracion.idioma} onChange={e => ponerBase({ idioma: e.target.value })}><option>English</option><option>Español</option>{otroIdioma && <option>{configuracion.idioma}</option>}</select></label>
        <label>{T('Zona horaria del público', 'Audience time zone')}<select value={configuracion.zona} onChange={e => poner('zona', e.target.value)}>{ZONAS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}{!ZONAS.some(([v]) => v === configuracion.zona) && <option value={configuracion.zona}>{configuracion.zona}</option>}{['America/La_Paz', 'America/Mexico_City', 'America/Bogota', 'America/Lima', 'Europe/Madrid', 'UTC'].filter(z => z !== configuracion.zona).map(z => <option key={z} value={z}>{z.replace('_', ' ')}</option>)}</select></label>
        <label>{T('País', 'Country')}<select value={configuracion.pais} onChange={e => poner('pais', e.target.value)}>{PAISES.map(p => <option key={p} value={p}>{nombresPais.of(p)}</option>)}</select></label>
      </div>

      <details><summary>{T('Enlaces a los que llevan las publicaciones', 'Links your posts point to')}</summary>
        <p>{T('Cada publicación añade su propia medición a estos enlaces.', 'Each post adds its own tracking to these links.')}</p>
        <div className="pl-dos">{[['reunion', T('Agendar una reunión', 'Book a meeting')], ['informacion', T('Pedir información', 'Request info')], ['registro', T('Registrarse', 'Register')], ['conocer', T('Conocer más', 'Learn more')]].map(([clave, nombre]) => <label key={clave}>{nombre}<input type="url" maxLength={600} value={configuracion.enlaces?.[clave] || ''} onChange={e => poner('enlaces', { ...configuracion.enlaces, [clave]: e.target.value })} placeholder={configuracion.objetivoTipo === 'ong' ? { registro: 'https://app.thesupplychainproject.org/', conocer: 'https://thesupplychainproject.org/how-it-works.html' }[clave] || 'https://' : 'https://'} /></label>)}</div>
      </details>

      <details><summary>{T('Marca y tono', 'Brand and tone')}</summary>
        <div className="pl-dos"><label>{T('Misión', 'Mission')}<textarea rows={4} maxLength={3000} value={configuracion.mision || ''} onChange={e => poner('mision', e.target.value)} /></label>
          <label>{T('Palabras de la marca, una por línea', 'Brand words, one per line')}<textarea rows={4} maxLength={2000} value={(configuracion.vocabulario || []).join('\n')} onChange={e => poner('vocabulario', e.target.value.split('\n'))} /></label>
          {canales.map(canal => <label key={canal}>{T(`Tono en ${canal}`, `Tone on ${canal}`)}<textarea rows={2} maxLength={500} value={configuracion.lenguajes?.[canal] || ''} onChange={e => poner('lenguajes', { ...configuracion.lenguajes, [canal]: e.target.value })} /></label>)}</div>
        <div className="pl-acciones"><label className="pl-boton pl-archivo">{leyendoManual ? T('Leyendo el manual…', 'Reading the guide…') : T('Leer manual de marca (PDF)', 'Read brand guide (PDF)')}<input type="file" accept="application/pdf,.pdf" onChange={onManual} /></label><button type="button" className="pl-boton" onClick={onConfigurar}>{T('Editar perfil de marca', 'Edit brand profile')}</button><span>{configuracion.manual?.nombre || T('PDF de hasta 2 MB. El archivo no se guarda.', 'PDF up to 2 MB. The file isn’t stored.')}</span></div>
        {avisoManual && <p role="status">{avisoManual}</p>}
        <label className="pl-casilla"><input type="checkbox" checked={Boolean(configuracion.marcaConfirmada)} onChange={e => poner('marcaConfirmada', e.target.checked)} />{T('El equipo revisó la misión y las palabras de la marca', 'The team reviewed the mission and brand words')}</label>
      </details>

      <details><summary>{T('Organizaciones con las que te comparas', 'Organizations you compare with')}</summary>
        <p>{T('Hasta tres por red. Buscamos sus perfiles públicos; puedes corregirlos.', 'Up to three per network. We look up their public profiles; you can correct them.')}</p>
        {canales.map(canal => {
          const lista = referentes.filter(r => r.canal === canal);
          return <fieldset className="pl-referentes" key={canal}><legend>{canal}</legend>
            {lista.map(ref => <div key={ref.id} className="pl-referente">
              <label>{T('Nombre', 'Name')}<input maxLength={160} value={ref.nombre || ''} onChange={e => ponerReferente(ref.id, 'nombre', e.target.value)} /></label>
              <label>{T('Perfil', 'Profile')}<input type="url" maxLength={1000} value={ref.url || ''} placeholder="https://" onChange={e => ponerReferente(ref.id, 'url', e.target.value)} /></label>
              <button type="button" className="pl-enlace" onClick={() => setReferentes(r => r.filter(x => x.id !== ref.id))} aria-label={T(`Quitar ${ref.nombre || 'referente'} de ${canal}`, `Remove ${ref.nombre || 'organization'} from ${canal}`)}>{T('Quitar', 'Remove')}</button>
              <details><summary>{T('Añadir datos que observaste', 'Add data you observed')}</summary><div className="pl-tres">
                <label>{T('Seguidores', 'Followers')}<input type="number" min="0" value={ref.seguidores ?? ''} onChange={e => ponerReferente(ref.id, 'seguidores', e.target.value === '' ? null : Number(e.target.value))} /></label>
                <label>{T('Fecha', 'Date')}<input type="date" value={(ref.fechaConsulta || '').slice(0, 10)} onChange={e => ponerReferente(ref.id, 'fechaConsulta', e.target.value)} /></label>
                <label>{canal === 'Facebook' ? T('ID de página', 'Page ID') : T('Cuenta', 'Handle')}<input maxLength={120} value={(canal === 'Facebook' ? ref.paginaId : ref.cuenta) || ''} onChange={e => ponerReferente(ref.id, canal === 'Facebook' ? 'paginaId' : 'cuenta', e.target.value)} /></label></div>
                <label>{T('Publicaciones observadas (JSON, opcional)', 'Observed posts (JSON, optional)')}<textarea rows={3} spellCheck={false} value={borradoresMetricas[ref.id] ?? (ref.publicaciones?.length ? JSON.stringify(ref.publicaciones, null, 2) : '')} onChange={e => setBorradoresMetricas(b => ({ ...b, [ref.id]: e.target.value }))} placeholder={'[{"fecha":"2026-12-01","url":"https://…","reacciones":12,"comentarios":3}]'} /></label>
              </details>
            </div>)}
            {lista.length < 3 && <button type="button" className="pl-enlace" onClick={() => setReferentes(r => [...r, { id: crypto.randomUUID(), canal, nombre: '', url: '', cuenta: '', paginaId: '', seguidores: null, publicaciones: [], fechaConsulta: '', periodoDias: 30 }])}>{T('Añadir organización', 'Add an organization')}</button>}
          </fieldset>;
        })}
      </details>

      <div className="pl-acciones pl-enviar"><button type="submit" className="pl-principal">{ocupado ? T('Actualizando el plan…', 'Updating the plan…') : T('Actualizar el plan', 'Update the plan')}</button>
        <span>{cambiado ? T('Hay cambios sin aplicar. Lo que ya escribiste se conserva.', 'You have changes to apply. Anything you’ve written stays.') : rango && T(`Del ${rango.inicio} al ${rango.fin}`, `${rango.inicio} to ${rango.fin}`)}</span></div>
    </fieldset>
  </form>;
}
