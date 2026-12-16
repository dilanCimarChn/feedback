import { useIdioma } from '../lib/useIdioma';
import { fechaCorta } from '../lib/idioma';
import { MAX_HASHTAGS, revisarAlcance, sugerirHashtags, tendenciaDe } from '../lib/alcance-tscp';

/** Sugerencias para que más personas encuentren esta publicación, con los datos de los que salen. */
export default function AlcanceTscp({ pieza, tendencias, configuracion, redactando, onHashtags, onRedactar }) {
  const { idioma, T } = useIdioma();
  const puestos = pieza.hashtags || [], max = MAX_HASHTAGS[pieza.red];
  const sugeridos = sugerirHashtags(pieza, { objetivoTipo: configuracion.objetivoTipo, tendencias });
  const tendencia = tendenciaDe(pieza, tendencias), puntos = revisarAlcance(pieza, idioma, configuracion.idioma), hayTexto = Boolean(pieza.texto?.trim());
  const tiene = h => puestos.some(x => x.toLowerCase() === h.toLowerCase());
  const alternar = h => onHashtags(tiene(h) ? puestos.filter(x => x.toLowerCase() !== h.toLowerCase()) : [...puestos, h]);
  const n = v => v.toLocaleString(idioma === 'en' ? 'en-US' : 'es');
  const razon = h => h.usos ? T(`${n(h.usos)} usos esta semana`, `${n(h.usos)} uses this week`) : { fecha: T('por la fecha', 'for the date'), tema: T('de tu tema', 'your topic'), publico: T('de tu público', 'your audience') }[h.motivo];
  const mejora = tendencia?.indice >= 1.05 ? T(` y reciben ${Math.round((tendencia.indice - 1) * 100)} % más respuesta de lo normal`, ` and those posts get ${Math.round((tendencia.indice - 1) * 100)}% more response than usual`) : '';

  return <section className="pl-alcance" aria-labelledby="titulo-alcance">
    <h3 id="titulo-alcance">{T('Para que la vea más gente', 'Help more people see it')}</h3>

    {tendencia && <div>
      <h4>{T('Lo que publica el sector', 'What the sector is posting')}</h4>
      <p>{tendencia.organizaciones === 1 ? T(`Una organización parecida habló de «${tendencia.nombre.es}» este mes${mejora}.`, `One similar organization posted about “${tendencia.nombre.en}” this month${mejora}.`) : T(`${tendencia.organizaciones} organizaciones y medios hablaron de «${tendencia.nombre.es}» este mes${mejora}.`, `${tendencia.organizaciones} organizations and news outlets posted about “${tendencia.nombre.en}” this month${mejora}.`)}</p>
      {tendencia.ejemplo && <blockquote><a href={tendencia.ejemplo.url} target="_blank" rel="noopener noreferrer">{tendencia.ejemplo.texto.length > 140 ? `${tendencia.ejemplo.texto.slice(0, 140)}…` : tendencia.ejemplo.texto}</a><span>{tendencia.ejemplo.organizacion}, {tendencia.ejemplo.red}, {fechaCorta(tendencia.ejemplo.fecha.slice(0, 10), idioma)}</span></blockquote>}
      {hayTexto ? <button type="button" className="pl-boton" disabled={redactando} onClick={() => onRedactar({ ajuste: 'tendencia' })}>{T('Reescribir con este enfoque', 'Rewrite with this angle')}</button>
        : <p className="pl-tenue">{T('El borrador lo tendrá en cuenta.', 'Your draft will take this into account.')}</p>}
    </div>}

    <div>
      <h4>{T('Hashtags sugeridos', 'Suggested hashtags')}</h4>
      <ul className="pl-etiquetas">{sugeridos.map(h => <li key={h.hashtag}><button type="button" aria-pressed={tiene(h.hashtag)} disabled={!tiene(h.hashtag) && puestos.length >= max} onClick={() => alternar(h.hashtag)}><b>{h.hashtag}</b><span>{razon(h)}</span></button></li>)}</ul>
      <p className="pl-tenue">{puestos.length >= max ? T(`Ya tienes ${puestos.length}. En ${pieza.red} bastan ${max}; quita uno para cambiarlo.`, `You have ${puestos.length}. ${max} is enough on ${pieza.red}; remove one to swap it.`) : T(`Pulsa para añadir o quitar. En ${pieza.red}, hasta ${max}.`, `Click to add or remove. Up to ${max} on ${pieza.red}.`)}{sugeridos.some(h => h.usos) && T(' Los usos se miden en Mastodon, una red abierta; Instagram, LinkedIn, Facebook y TikTok no dan ese dato.', ' Uses are measured on Mastodon, an open network; Instagram, LinkedIn, Facebook and TikTok don’t share that number.')}</p>
    </div>

    {puntos.length > 0 && <div>
      <h4>{T('Revisión del texto', 'Text check')}</h4>
      <ul className="pl-puntos">{puntos.map(p => <li key={p.id} data-ok={p.ok}><span className="pl-oculto">{p.ok ? T('Bien:', 'Good:') : T('Por mejorar:', 'To improve:')}</span><p>{p.texto}</p>{!p.ok && p.arreglo && <button type="button" className="pl-boton" disabled={redactando} onClick={() => onRedactar({ indicacion: p.arreglo })}>{T('Corregir', 'Fix it')}</button>}</li>)}</ul>
    </div>}
  </section>;
}
