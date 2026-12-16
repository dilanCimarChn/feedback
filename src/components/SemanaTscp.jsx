import { useState } from 'react';
import { useIdioma } from '../lib/useIdioma';
import { fechaCorta, fechaLarga, horaLegible } from '../lib/idioma';
import { activas, enSemana, esperaResultados, siguientePaso, sumarDias } from '../lib/seguimiento-tscp';
import NuevaPieza from './NuevaPieza';

const AVANCE = { pendiente: 0, borrador: 1, aprobada: 2, publicada: 3 };

export function EstadoPieza({ pieza, hoy }) {
  const { T } = useIdioma();
  const nombre = { pendiente: T('Sin texto', 'No text yet'), borrador: T('Por aprobar', 'Needs approval'), aprobada: pieza.fecha < hoy ? T('Aprobada, sin publicar', 'Approved, not posted') : T('Aprobada', 'Approved'), publicada: T('Publicada', 'Posted'), omitida: T('Omitida', 'Skipped') }[pieza.estado];
  return <span className="pl-estado" data-estado={pieza.estado}>
    <span className="pl-tramos" aria-hidden="true">{[1, 2, 3].map(n => <i key={n} data-hecho={AVANCE[pieza.estado] >= n || undefined} />)}</span>{nombre}
  </span>;
}

function Fila({ pieza, hoy, onAbrir, onRedactar, redactando }) {
  const { idioma, T } = useIdioma();
  const [accion, redactar] = {
    pendiente: [T('Redactar', 'Write'), true], borrador: [T('Revisar', 'Review')], aprobada: [T('Publicar', 'Post')],
    publicada: [esperaResultados(pieza, hoy) ? T('Anotar resultados', 'Add results') : T('Ver', 'View')],
  }[pieza.estado];
  return <li className="pl-fila">
    <span className="pl-hora">{horaLegible(pieza.hora, idioma)}</span>
    <button type="button" className="pl-fila-tema" onClick={() => onAbrir(pieza.id)}>
      <strong>{pieza.tema}</strong>
      <span><b data-red={pieza.red}>{pieza.red}</b> {pieza.formato}</span>
    </button>
    <EstadoPieza pieza={pieza} hoy={hoy} />
    <button type="button" className="pl-boton" disabled={redactando} aria-label={`${accion}: ${pieza.tema}, ${pieza.red}`} onClick={() => { onAbrir(pieza.id); if (redactar) onRedactar(pieza); }}>{redactando ? T('Redactando…', 'Writing…') : accion}</button>
  </li>;
}

export default function SemanaTscp({ piezas, hoy, lunes, lunesActual, rango, redes, onLunes, onAbrir, onRedactar, onRedactarTodas, onDetener, lote, redactando, onNueva, onRestaurarPieza, onResultados }) {
  const { idioma, T } = useIdioma();
  const [creando, setCreando] = useState(false);
  const semana = enSemana(piezas, lunes), vivas = activas(semana), omitidas = semana.filter(p => p.estado === 'omitida');
  const dias = [...new Set(vivas.map(p => p.fecha))];
  const publicadas = vivas.filter(p => p.estado === 'publicada').length;
  const paso = siguientePaso(piezas, lunes, hoy), n = paso.piezas.length, primera = paso.piezas[0];
  const una = n === 1;

  const mensaje = {
    publicar: [una ? T('Hay una publicación aprobada que toca publicar.', 'One approved post is due.') : T(`Hay ${n} publicaciones aprobadas que toca publicar.`, `${n} approved posts are due.`), primera && `${primera.tema}. ${primera.red}, ${fechaCorta(primera.fecha, idioma)}, ${horaLegible(primera.hora, idioma)}.`, T('Publicar ahora', 'Post it now'), () => onAbrir(primera.id)],
    redactar: [una ? T('Falta el texto de una publicación.', 'One post still needs its text.') : T(`Faltan los textos de ${n} publicaciones.`, `${n} posts still need their text.`), T('La IA escribe un borrador para cada una. Tú revisas y apruebas.', 'AI drafts each one. You review and approve.'), una ? T('Redactar', 'Write it') : T(`Redactar las ${n}`, `Write all ${n}`), () => onRedactarTodas(paso.piezas)],
    aprobar: [una ? T('Un borrador espera tu revisión.', 'One draft is waiting for your review.') : T(`${n} borradores esperan tu revisión.`, `${n} drafts are waiting for your review.`), primera && T(`Empieza por «${primera.tema}».`, `Start with “${primera.tema}.”`), T('Revisar el primero', 'Review the first one'), () => onAbrir(primera.id)],
    medir: [una ? T('Anota cómo le fue a una publicación.', 'Add how one post did.') : T(`Anota cómo les fue a ${n} publicaciones.`, `Add how ${n} posts did.`), T('Con tres por horario, el plan empieza a ajustarse a tu público.', 'With three per time slot, the plan starts adapting to your audience.'), T('Anotar resultados', 'Add results'), () => onAbrir(primera.id)],
    listo: [T('Esta semana está al día.', 'This week is on track.'), T('Puedes adelantar la siguiente.', 'You can get ahead on next week.'), T('Ver la próxima semana', 'See next week'), () => onLunes(sumarDias(lunes, 7))],
    vacia: [T('No hay publicaciones esta semana.', 'Nothing is planned this week.'), T('Añade una o ve a otra semana.', 'Add a post or pick another week.'), T('Añadir publicación', 'Add a post'), () => setCreando(true)],
  }[paso.tipo];

  return <section className="pl-semana" aria-labelledby="titulo-semana">
    <div className="pl-encabezado">
      <div>
        <h1 id="titulo-semana">{lunes === lunesActual ? T('Esta semana', 'This week') : T('Semana', 'Week')}</h1>
        <p>{fechaCorta(lunes, idioma)} – {fechaCorta(sumarDias(lunes, 6), idioma)}</p>
      </div>
      <div className="pl-acciones">
        <button type="button" className="pl-boton" disabled={lunes <= rango.primero} onClick={() => onLunes(sumarDias(lunes, -7))}>{T('Anterior', 'Previous')}</button>
        {lunes !== lunesActual && lunesActual >= rango.primero && lunesActual <= rango.ultimo && <button type="button" className="pl-boton" onClick={() => onLunes(lunesActual)}>{T('Hoy', 'Today')}</button>}
        <button type="button" className="pl-boton" disabled={lunes >= rango.ultimo} onClick={() => onLunes(sumarDias(lunes, 7))}>{T('Siguiente', 'Next')}</button>
        <button type="button" className="pl-boton" onClick={() => setCreando(true)}>{T('Añadir publicación', 'Add a post')}</button>
      </div>
    </div>

    <div className="pl-paso" data-tipo={paso.tipo} role="status">
      {lote ? <>
        <div><h2>{T(`Redactando ${lote.hechas + 1} de ${lote.total}…`, `Writing ${lote.hechas + 1} of ${lote.total}…`)}</h2><p>{lote.tema}</p></div>
        <button type="button" className="pl-boton" onClick={onDetener}>{T('Detener', 'Stop')}</button>
      </> : <>
        <div><h2>{mensaje[0]}</h2><p>{mensaje[1]}</p></div>
        <button type="button" className="pl-principal" onClick={mensaje[3]}>{mensaje[2]}</button>
      </>}
    </div>

    {creando && <NuevaPieza redes={redes} fecha={hoy >= lunes && hoy <= sumarDias(lunes, 6) ? hoy : lunes} onCerrar={() => setCreando(false)} onCrear={datos => { setCreando(false); onNueva(datos); }} />}

    {vivas.length > 0 && <ol className="pl-ruta">
      {dias.map(fecha => {
        const delDia = vivas.filter(p => p.fecha === fecha);
        return <li key={fecha} data-hecho={delDia.every(p => p.estado === 'publicada') || undefined} data-hoy={fecha === hoy || undefined}>
          <h2>{fechaLarga(fecha, idioma)}{fecha === hoy && <span className="pl-hoy">{T('Hoy', 'Today')}</span>}</h2>
          <ul>{delDia.map(p => <Fila key={p.id} pieza={p} hoy={hoy} onAbrir={onAbrir} onRedactar={onRedactar} redactando={redactando === p.id} />)}</ul>
        </li>;
      })}
      <li className="pl-llegada" data-hecho={publicadas === vivas.length || undefined}>
        <h2>{T(`${publicadas} de ${vivas.length} publicadas`, `${publicadas} of ${vivas.length} posted`)}</h2>
        <button type="button" className="pl-enlace" onClick={onResultados}>{T('Ver el resumen de la semana', 'See the weekly summary')}</button>
      </li>
    </ol>}

    {omitidas.length > 0 && <details className="pl-omitidas"><summary>{T(`Omitidas esta semana: ${omitidas.length}`, `Skipped this week: ${omitidas.length}`)}</summary>
      <ul>{omitidas.map(p => <li key={p.id}>{p.red}: {p.tema} <button type="button" className="pl-enlace" onClick={() => onRestaurarPieza(p)}>{T('Recuperar', 'Put back')}</button></li>)}</ul>
    </details>}
  </section>;
}
