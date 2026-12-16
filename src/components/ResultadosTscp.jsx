import { useState } from 'react';
import { useIdioma } from '../lib/useIdioma';
import { fechaCorta, horaLegible } from '../lib/idioma';
import { aprender, candidatasPrueba, futurasCon, MUESTRA_MINIMA, respuesta, resumenSemanal } from '../lib/aprendizaje-tscp';
import { esperaResultados, lunesDe, sumarDias } from '../lib/seguimiento-tscp';

export default function ResultadosTscp({ piezas, hoy, onAbrir, onAplicar, onProbar }) {
  const { idioma, T } = useIdioma();
  const semanas = [...new Set(piezas.filter(p => p.fecha <= hoy && p.estado === 'publicada').map(p => lunesDe(p.fecha)))].sort().reverse();
  const [elegida, setElegida] = useState(''), [aviso, setAviso] = useState(''), [todas, setTodas] = useState(false);
  const lunes = semanas.includes(elegida) ? elegida : semanas[0] || lunesDe(hoy);
  const { medidas, hallazgos, mejores } = aprender(piezas);
  const publicadas = piezas.filter(p => p.estado === 'publicada').sort((a, b) => b.fecha.localeCompare(a.fecha));
  const resumen = resumenSemanal(piezas, lunes, idioma), prueba = candidatasPrueba(piezas, hoy);
  const nombre = h => h.dimension === 'hora' ? horaLegible(h.valor, idioma) : h.valor;
  const numero = v => Number.isFinite(v) ? v.toLocaleString(idioma === 'en' ? 'en-US' : 'es') : '–';
  const decimal = v => v.toLocaleString(idioma === 'en' ? 'en-US' : 'es', { maximumFractionDigits: 1 });
  const copiar = async () => {
    try { await navigator.clipboard.writeText(resumen); setAviso(T('Resumen copiado', 'Summary copied')); }
    catch { setAviso(T('Selecciona el resumen y cópialo.', 'Select the summary and copy it.')); }
  };
  const frase = h => {
    const donde = h.red ? T(` en ${h.red}`, ` on ${h.red}`) : '', otro = h.dimension === 'hora' ? horaLegible(h.frente, idioma) : h.frente;
    return h.diferencia === null ? T(`${nombre(h)}${donde} recibe respuesta; ${otro}, casi ninguna.`, `${nombre(h)}${donde} gets a response; ${otro} gets almost none.`)
      : T(`${nombre(h)}${donde} responde un ${h.diferencia} % mejor que ${otro}.`, `${nombre(h)}${donde} gets ${h.diferencia}% more response than ${otro}.`);
  };

  if (!publicadas.length) return <section className="pl-vista"><div className="pl-encabezado"><div><h1>{T('Resultados', 'Results')}</h1></div></div>
    <p className="pl-vacio">{T('Cuando marques una publicación como publicada aparecerá aquí, con un resumen semanal listo para enviar.', 'Once you mark a post as posted it shows up here, with a weekly summary ready to send.')}</p></section>;

  return <section className="pl-vista" aria-labelledby="titulo-resultados">
    <div className="pl-encabezado"><div><h1 id="titulo-resultados">{T('Resultados', 'Results')}</h1></div></div>

    <div className="pl-dos">
      <section className="pl-bloque">
        <h2>{T('Lo que funciona con tu público', 'What works with your audience')}</h2>
        {hallazgos.length > 0 ? <ul className="pl-hallazgos">{hallazgos.map(h => {
          const futuras = h.red ? futurasCon(piezas, h, hoy).length : 0;
          return <li key={`${h.red}-${h.dimension}`}><strong>{frase(h)}</strong>
            <span>{T(`Según ${h.muestra} publicaciones. Es un indicio, no una regla.`, `Based on ${h.muestra} posts. A signal, not a rule.`)}</span>
            {futuras > 0 && <button type="button" className="pl-boton" onClick={() => { onAplicar(h); setAviso(T(`${futuras} publicaciones cambiadas`, `${futuras} posts updated`)); }}>{T(`Usarlo en las próximas ${futuras}`, `Use it in the next ${futuras} posts`)}</button>}
          </li>;
        })}</ul> : <p>{medidas < MUESTRA_MINIMA * 2
          ? T(`Con resultados: ${medidas}. Hacen falta al menos ${MUESTRA_MINIMA} por horario o formato para comparar sin adivinar.`, `Posts with results: ${medidas}. It takes at least ${MUESTRA_MINIMA} per time or format to compare without guessing.`)
          : T('Todavía no hay una diferencia clara entre horarios, formatos o temas.', 'There’s no clear difference yet between times, formats or topics.')}</p>}
        {!hallazgos.some(h => h.dimension === 'hora') && prueba.length > 0 && <div className="pl-prueba"><p>{T('¿Quieres saber qué hora te conviene? Alterna dos horarios por semanas durante dos meses.', 'Want to know your best time? Alternate two time slots by week for two months.')}</p><button type="button" className="pl-boton" onClick={() => { onProbar(); setAviso(T(`${prueba.length} publicaciones cambiadas`, `${prueba.length} posts updated`)); }}>{T('Probar dos horarios', 'Test two times')}</button></div>}
        {mejores.length > 1 && <><h3>{T('Las que mejor respondieron', 'Best responses')}</h3><ol className="pl-mejores">{mejores.map(p => <li key={p.id}><button type="button" className="pl-enlace" onClick={() => onAbrir(p.id)}>{p.tema}</button><span>{p.red}, {decimal(respuesta(p))} {T('por cada 100 personas', 'per 100 people')}</span></li>)}</ol><p className="pl-tenue">{T('Los nuevos borradores aprenden del tono de estas publicaciones.', 'New drafts learn from the tone of these posts.')}</p></>}
      </section>

      <section className="pl-bloque">
        <div className="pl-bloque-cabecera"><h2>{T('Resumen para dirección', 'Summary for leadership')}</h2>
          {semanas.length > 1 && <label><span className="pl-oculto">{T('Semana', 'Week')}</span><select value={lunes} onChange={e => setElegida(e.target.value)}>{semanas.map(s => <option key={s} value={s}>{fechaCorta(s, idioma)} – {fechaCorta(sumarDias(s, 6), idioma)}</option>)}</select></label>}</div>
        <pre className="pl-resumen">{resumen}</pre>
        <div className="pl-acciones"><button type="button" className="pl-principal" onClick={copiar}>{T('Copiar resumen', 'Copy summary')}</button><a className="pl-boton" href={`mailto:?subject=${encodeURIComponent(resumen.split('\n')[0])}&body=${encodeURIComponent(resumen.split('\n').slice(2).join('\n'))}`}>{T('Abrir en el correo', 'Open in email')}</a><span role="status">{aviso}</span></div>
      </section>
    </div>

    <h2>{T('Publicadas', 'Posted')}</h2>
    <div className="pl-tabla" tabIndex={0} role="region" aria-label={T('Publicaciones y resultados', 'Posts and results')}><table>
      <thead><tr><th scope="col">{T('Publicación', 'Post')}</th><th scope="col">{T('Cuándo', 'When')}</th><th scope="col" className="pl-num">{T('Alcance', 'Reach')}</th><th scope="col" className="pl-num">{T('Interacciones', 'Interactions')}</th><th scope="col" className="pl-num">{T('Clics', 'Clicks')}</th><th scope="col"><span className="pl-oculto">{T('Acción', 'Action')}</span></th></tr></thead>
      <tbody>{(todas ? publicadas : publicadas.slice(0, 12)).map(p => <tr key={p.id}><th scope="row">{p.tema}<span><b data-red={p.red}>{p.red}</b> {p.formato}</span></th><td>{fechaCorta(p.fecha, idioma)}, {horaLegible(p.hora, idioma)}</td><td className="pl-num">{numero(p.resultados?.alcance)}</td><td className="pl-num">{numero(p.resultados?.interacciones)}</td><td className="pl-num">{numero(p.resultados?.clics)}</td>
        <td><button type="button" className={esperaResultados(p, hoy) ? 'pl-boton' : 'pl-enlace'} onClick={() => onAbrir(p.id)} aria-label={`${T('Resultados de', 'Results for')} ${p.tema}, ${p.red}`}>{Number.isFinite(p.resultados?.alcance) ? T('Editar', 'Edit') : T('Anotar resultados', 'Add results')}</button></td></tr>)}</tbody>
    </table></div>
    {publicadas.length > 12 && !todas && <button type="button" className="pl-enlace" onClick={() => setTodas(true)}>{T(`Ver las ${publicadas.length}`, `Show all ${publicadas.length}`)}</button>}
  </section>;
}
