import { useEffect, useRef, useState } from 'react';
import { useIdioma } from '../lib/useIdioma';
import { fechaLarga, horaLegible } from '../lib/idioma';
import { datosPorCompletar, enlaceEnBio, fechaValida, LIMITE_TEXTO, textoParaPublicar } from '../lib/seguimiento-tscp';
import { EstadoPieza } from './SemanaTscp';
import { FORMATOS_RED } from './NuevaPieza';
import AlcanceTscp from './AlcanceTscp';

const ABRIR_RED = { LinkedIn: 'https://www.linkedin.com/feed/?shareActive=true', Instagram: 'https://www.instagram.com/', Facebook: 'https://www.facebook.com/', TikTok: 'https://www.tiktok.com/upload' };
const DESTINO = { 'Book intro meeting': 'reunion', 'Request info': 'informacion', 'Register now': 'registro', 'Learn more': 'conocer' };
const esEnlace = url => /^https:\/\//.test(url || '');

function Resultados({ pieza, onCambiar }) {
  const { T } = useIdioma();
  const inicial = campo => Number.isFinite(pieza.resultados?.[campo]) ? String(pieza.resultados[campo]) : '';
  const [r, setR] = useState({ alcance: inicial('alcance'), interacciones: inicial('interacciones'), clics: inicial('clics') });
  const [guardado, setGuardado] = useState(false);
  const campo = (clave, nombre, ayuda) => <label>{nombre}<input type="number" min="0" step="1" inputMode="numeric" required={clave === 'alcance'} value={r[clave]} onChange={e => { setR(x => ({ ...x, [clave]: e.target.value })); setGuardado(false); }} /><small>{ayuda}</small></label>;
  return <form className="pl-resultados-pieza" onSubmit={e => { e.preventDefault(); onCambiar({ resultados: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v === '' ? null : Number(v)])) }); setGuardado(true); }}>
    <h3>{T('¿Cómo le fue?', 'How did it do?')}</h3>
    <p>{T(`Copia estos números desde las estadísticas de ${pieza.red}, mejor a los dos días de publicar.`, `Copy these numbers from ${pieza.red}’s insights, ideally two days after posting.`)}</p>
    <div className="pl-tres">
      {campo('alcance', T('Alcance', 'Reach'), T('Personas que la vieron', 'People who saw it'))}
      {campo('interacciones', T('Interacciones', 'Interactions'), T('Reacciones, comentarios, compartidos y guardados', 'Likes, comments, shares and saves'))}
      {campo('clics', T('Clics', 'Clicks'), T('Déjalo vacío si no lo sabes', 'Leave blank if you don’t know'))}
    </div>
    <div className="pl-acciones"><button type="submit" className="pl-principal">{T('Guardar resultados', 'Save results')}</button>{guardado && <span role="status">{T('Resultados guardados', 'Results saved')}</span>}</div>
  </form>;
}

export default function PiezaTscp({ pieza, hoy, fuentes = [], tendencias, configuracion = {}, redactando, error, avisoTexto, onCambiar, onRedactar, onEnlace, onCerrar, onSiguiente, onRevisarMarca }) {
  const { idioma, T } = useIdioma();
  const dialogo = useRef(null);
  const [peticion, setPeticion] = useState(''), [aviso, setAviso] = useState(''), [enlace, setEnlace] = useState('');
  // Al cerrar, el teclado vuelve a la publicación desde la que se abrió.
  useEffect(() => { const d = dialogo.current, previo = document.activeElement; if (!d.open) d.showModal(); return () => { d.close(); previo?.focus?.(); }; }, []);
  useEffect(() => { setAviso(''); setPeticion(''); setEnlace(''); dialogo.current?.scrollTo?.(0, 0); }, [pieza.id]);

  const texto = pieza.texto || '', faltan = datosPorCompletar(texto), limite = LIMITE_TEXTO[pieza.red];
  const publicada = pieza.estado === 'publicada', puedeAprobar = texto.trim() && !faltan.length && texto.length <= limite;
  const redactar = opciones => onRedactar(pieza, opciones);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoParaPublicar(pieza)); setAviso(T('Texto copiado', 'Text copied')); return true; }
    catch { setAviso(T('El navegador no permitió copiar. Selecciona el texto y cópialo.', 'The browser blocked copying. Select the text and copy it.')); return false; }
  };
  const guardarEnlace = e => { e.preventDefault(); if (onEnlace(DESTINO[pieza.cta], enlace)) setAviso(T('Enlace guardado para todo el plan', 'Link saved for the whole plan')); else setAviso(T('El enlace debe empezar con https://', 'The link must start with https://')); };
  const referencias = (pieza.fuentesTema || []).map(id => fuentes.find(f => f.id === id)).filter(f => esEnlace(f?.url));

  return <dialog ref={dialogo} className="pl-pieza" aria-labelledby="titulo-pieza" onCancel={e => { e.preventDefault(); onCerrar(); }} onMouseDown={e => { if (e.target === e.currentTarget) onCerrar(); }}>
    <div className="pl-pieza-cuerpo">
      <header>
        <div><p><b data-red={pieza.red}>{pieza.red}</b> {pieza.formato}, {fechaLarga(pieza.fecha, idioma)}, {horaLegible(pieza.hora, idioma)}</p><EstadoPieza pieza={pieza} hoy={hoy} /></div>
        <button type="button" className="pl-boton" onClick={onCerrar}>{T('Cerrar', 'Close')}</button>
      </header>
      <h2 id="titulo-pieza">{pieza.tema}</h2>
      {pieza.mensaje && <p className="pl-idea">{pieza.mensaje}</p>}
      {pieza.efemeride && <p className="pl-nota">{T(`Cerca de ${pieza.efemeride.nombre}, ${fechaLarga(pieza.efemeride.fecha, idioma)}. Puedes enlazar el tema.`, `Close to ${pieza.efemeride.nombre}, ${fechaLarga(pieza.efemeride.fecha, idioma)}. You could tie it in.`)}</p>}
      {pieza.avisos?.map(a => <p className="pl-nota" key={a}>{a}</p>)}

      {publicada && <Resultados key={pieza.id} pieza={pieza} onCambiar={onCambiar} />}

      <label className="pl-texto">{T('Texto de la publicación', 'Post text')}
        <textarea value={texto} disabled={redactando} rows={texto ? Math.min(16, Math.max(7, texto.split('\n').length + Math.floor(texto.length / 80))) : 5} onChange={e => onCambiar({ texto: e.target.value })} placeholder={T('Escribe aquí o pide un borrador.', 'Write here or ask for a draft.')} />
      </label>
      <div className="pl-texto-pie">
        <span data-exceso={texto.length > limite || undefined}>{texto.length.toLocaleString(idioma === 'en' ? 'en-US' : 'es')} / {limite.toLocaleString(idioma === 'en' ? 'en-US' : 'es')}</span>
        {!publicada && (texto.trim() ? <div className="pl-ajustes">{[['corto', T('Más corto', 'Shorter')], ['cercano', T('Más cercano', 'Warmer')], ['apertura', T('Otra apertura', 'New opening')], ['otro', T('Otro enfoque', 'New angle')]].map(([ajuste, nombre]) => <button type="button" key={ajuste} className="pl-boton" disabled={redactando} onClick={() => redactar({ ajuste })}>{nombre}</button>)}</div>
          : <button type="button" className="pl-principal" disabled={redactando} onClick={() => redactar({})}>{redactando ? T('Redactando…', 'Writing…') : T('Redactar un borrador', 'Write a draft')}</button>)}
      </div>
      {redactando && texto.trim() && <p className="pl-nota" role="status">{T('Redactando otra versión. La actual se conserva hasta que llegue.', 'Writing another version. The current one stays until it arrives.')}</p>}
      {!publicada && texto.trim() && <form className="pl-peticion" onSubmit={e => { e.preventDefault(); if (peticion.trim()) { redactar({ indicacion: peticion.trim() }); setPeticion(''); } }}>
        <label><span className="pl-oculto">{T('Pide un cambio', 'Ask for a change')}</span><input maxLength={500} value={peticion} onChange={e => setPeticion(e.target.value)} placeholder={T('Pide un cambio: menciona el plazo del viernes', 'Ask for a change: mention the Friday deadline')} /></label>
        <button type="submit" className="pl-boton" disabled={redactando || !peticion.trim()}>{T('Cambiar', 'Change it')}</button>
      </form>}
      {error && <p className="pl-error" role="alert">{error}</p>}
      {avisoTexto?.anterior !== undefined && <p className="pl-nota">{T('Se cambió el texto.', 'The text was changed.')} <button type="button" className="pl-enlace" onClick={avisoTexto.deshacer}>{T('Volver al anterior', 'Go back to the previous one')}</button></p>}
      {avisoTexto?.porConfirmar?.length > 0 && <p className="pl-aviso">{T('Confirma antes de publicar:', 'Confirm before posting:')} {avisoTexto.porConfirmar.join(', ')}</p>}
      {faltan.length > 0 && <div className="pl-aviso"><strong>{T('Completa estos datos en el texto para poder aprobar:', 'Fill these in to approve the post:')}</strong> {faltan.join(' ')}</div>}

      <label>{T('Hashtags', 'Hashtags')}<input key={`${pieza.id}-${(pieza.hashtags || []).join()}`} defaultValue={(pieza.hashtags || []).join(' ')} placeholder="#Nonprofits #SupplyChain" onBlur={e => { const lista = [...new Set(e.target.value.split(/[\s,]+/).map(h => `#${h.replace(/[^\p{L}\p{N}_]/gu, '')}`).filter(h => h.length > 1))].slice(0, 12); if (lista.join() !== (pieza.hashtags || []).join()) onCambiar({ hashtags: lista }); }} /></label>

      {!publicada && <AlcanceTscp pieza={pieza} tendencias={tendencias} configuracion={configuracion} redactando={redactando} onHashtags={hashtags => onCambiar({ hashtags })} onRedactar={redactar} />}

      {pieza.visual && <section className="pl-visual"><h3>{['Reel', 'Video'].includes(pieza.formato) ? T('Guion', 'Script') : T('Imagen', 'Visual')}</h3><p>{pieza.visual}</p></section>}

      {DESTINO[pieza.cta] && (esEnlace(pieza.url)
        ? <p className="pl-destino">{enlaceEnBio(pieza.red) ? T('Enlace para la biografía:', 'Link for your bio:') : T('Enlace que se añade al copiar:', 'Link added when you copy:')} <a href={pieza.url} target="_blank" rel="noopener noreferrer">{new URL(pieza.url).hostname}</a></p>
        : <form className="pl-aviso pl-peticion" onSubmit={guardarEnlace}><label>{pieza.cta === 'Book intro meeting' ? T('Falta el enlace para agendar una reunión. Se usará en todo el plan.', 'The booking link is missing. It will be used across the plan.') : T('Falta el enlace para pedir información. Se usará en todo el plan.', 'The “request info” link is missing. It will be used across the plan.')}<input type="url" required placeholder="https://" value={enlace} onChange={e => setEnlace(e.target.value)} /></label><button type="submit" className="pl-boton">{T('Guardar enlace', 'Save link')}</button></form>)}

      <details><summary>{T('Fecha, hora y formato', 'Date, time and format')}</summary>
        <div className="pl-tres">
          <label>{T('Día', 'Day')}<input type="date" value={pieza.fecha} onChange={e => { if (fechaValida(e.target.value)) onCambiar({ fecha: e.target.value }); }} /></label>
          <label>{T('Hora', 'Time')}<input type="time" value={pieza.hora} onChange={e => { if (e.target.value) onCambiar({ hora: e.target.value.slice(0, 5) }); }} /></label>
          <label>{T('Formato', 'Format')}<select value={pieza.formato} onChange={e => onCambiar({ formato: e.target.value })}>{[...new Set([pieza.formato, ...FORMATOS_RED[pieza.red]])].map(f => <option key={f}>{f}</option>)}</select></label>
        </div>
        <label>{T('Título interno', 'Internal title')}<input maxLength={300} value={pieza.tema} onChange={e => onCambiar({ tema: e.target.value })} /></label>
        {pieza.motivoHorario && <p>{T('Por qué esta hora:', 'Why this time:')} {pieza.motivoHorario}</p>}
      </details>
      <details><summary>{T('Público, pasos y fuentes', 'Audience, steps and sources')}</summary>
        {pieza.segmento && <p>{T('Público:', 'Audience:')} {pieza.segmento}</p>}
        {pieza.cta && <p>{T('Acción:', 'Action:')} {pieza.cta}</p>}
        {pieza.estructura?.length > 0 && <ol>{pieza.estructura.map(x => <li key={x}>{x}</li>)}</ol>}
        {referencias.length > 0 && <ul>{referencias.map(f => <li key={f.id}><a href={f.url} target="_blank" rel="noopener noreferrer">{f.texto?.slice(0, 90) || f.tipo}</a></li>)}</ul>}
      </details>
      <details><summary>{T('Texto alternativo y nota del equipo', 'Alt text and team note')}</summary>
        <label>{T('Texto alternativo', 'Alt text')}<textarea rows={2} maxLength={300} value={pieza.textoAlternativo || ''} onChange={e => onCambiar({ textoAlternativo: e.target.value })} /></label>
        <label>{T('Nota', 'Note')}<textarea rows={2} maxLength={1000} value={pieza.nota || ''} onChange={e => onCambiar({ nota: e.target.value })} /></label>
        {texto.trim() && <button type="button" className="pl-boton" onClick={() => onRevisarMarca(texto)}>{T('Revisar con la marca', 'Check against the brand')}</button>}
      </details>
    </div>

    <footer>
      <span role="status">{aviso}</span>
      {pieza.estado === 'omitida' ? <button type="button" className="pl-principal" onClick={() => onCambiar({ estado: texto.trim() ? 'borrador' : 'pendiente' })}>{T('Recuperar', 'Put back')}</button> : <>
        {!publicada && <button type="button" className="pl-enlace" onClick={() => { onCambiar({ estado: 'omitida' }); onCerrar(); }}>{T('Omitir', 'Skip')}</button>}
        {publicada && <button type="button" className="pl-enlace" onClick={() => { onCambiar({ estado: 'aprobada' }); setAviso(''); }}>{T('Aún no se publicó', 'Not posted yet')}</button>}
        {['pendiente', 'borrador'].includes(pieza.estado) && <button type="button" className="pl-principal" disabled={!puedeAprobar || redactando} onClick={() => { onCambiar({ estado: 'aprobada' }); setAviso(T('Aprobada', 'Approved')); }}>{T('Aprobar', 'Approve')}</button>}
        {pieza.estado === 'aprobada' && <><a className="pl-boton" href={ABRIR_RED[pieza.red]} target="_blank" rel="noopener noreferrer" onClick={copiar}>{T(`Copiar y abrir ${pieza.red}`, `Copy and open ${pieza.red}`)}</a><button type="button" className="pl-principal" onClick={() => { onCambiar({ estado: 'publicada' }); setAviso(T('Publicada', 'Posted')); }}>{T('Ya la publiqué', 'I posted it')}</button></>}
        {publicada && <button type="button" className="pl-boton" onClick={copiar}>{T('Copiar texto', 'Copy text')}</button>}
      </>}
      {onSiguiente && ['aprobada', 'publicada'].includes(pieza.estado) && <button type="button" className="pl-boton" onClick={onSiguiente}>{T('Siguiente borrador', 'Next draft')}</button>}
    </footer>
  </dialog>;
}
