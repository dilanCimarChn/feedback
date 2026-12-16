import { useMemo, useState } from 'react';
import { descargarArchivo } from '../lib/marketing';
import { cronogramaCsv, cronogramaIcs } from '../lib/cronograma-tscp';
import { useIdioma } from '../lib/useIdioma';
import { fechaLarga, horaLegible, localeDe, nombreDia } from '../lib/idioma';
import { activas } from '../lib/seguimiento-tscp';

const DIA = 86400000;
const LUNES = '2024-01-01';

function semanasDelMes(mes) {
  const primero = Date.parse(`${mes}-01`), fin = new Date(primero);
  fin.setUTCMonth(fin.getUTCMonth() + 1);
  const inicio = primero - ((new Date(primero).getUTCDay() + 6) % 7) * DIA, semanas = [];
  for (let t = inicio; t < fin.getTime(); t += 7 * DIA) semanas.push(Array.from({ length: 7 }, (_, i) => new Date(t + i * DIA).toISOString().slice(0, 10)));
  return semanas;
}

export default function CalendarioTscp({ guia, piezas, hoy, onAbrir }) {
  const { idioma, T } = useIdioma();
  const ESTADO = { pendiente: T('Sin texto', 'No text yet'), borrador: T('Por aprobar', 'Needs approval'), aprobada: T('Aprobada', 'Approved'), publicada: T('Publicada', 'Posted') };
  const vivas = useMemo(() => activas(piezas), [piezas]);
  const meses = useMemo(() => [...new Set(vivas.map(p => p.fecha.slice(0, 7)))].sort(), [vivas]);
  const redes = useMemo(() => [...new Set(vivas.map(p => p.red))], [vivas]);
  const [mesElegido, setMes] = useState(''), [red, setRed] = useState('');
  const mes = meses.includes(mesElegido) ? mesElegido : meses.find(m => m >= hoy.slice(0, 7)) || meses.at(-1);
  if (!mes) return <p className="pl-vacio">{T('El período no incluye publicaciones. Amplía la duración en Estrategia.', 'This period has no posts. Extend the dates in Strategy.')}</p>;
  const indice = meses.indexOf(mes), visibles = vivas.filter(p => p.fecha.startsWith(mes) && (!red || p.red === red));
  const archivo = { ...guia, idioma, publicaciones: vivas };
  const nombre = `tscp-${guia.inicio}`;
  const nombreMes = new Intl.DateTimeFormat(localeDe(idioma), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mes}-01`));
  const nombreZona = new Intl.DateTimeFormat(localeDe(idioma), { timeZone: guia.zona, timeZoneName: 'longGeneric' }).formatToParts(new Date()).find(x => x.type === 'timeZoneName')?.value || guia.zona;
  return <section className="pl-vista" aria-labelledby="titulo-calendario">
    <div className="pl-encabezado">
      <div><h1 id="titulo-calendario" aria-live="polite">{nombreMes}</h1><p>{T('Horas en', 'Times in')} {nombreZona}</p></div>
      <div className="pl-acciones">
        <button type="button" className="pl-boton" disabled={!indice} onClick={() => setMes(meses[indice - 1])}>{T('Anterior', 'Previous')}</button>
        <button type="button" className="pl-boton" disabled={indice === meses.length - 1} onClick={() => setMes(meses[indice + 1])}>{T('Siguiente', 'Next')}</button>
        <label><span className="pl-oculto">{T('Red', 'Network')}</span><select value={red} onChange={e => setRed(e.target.value)}><option value="">{T('Todas las redes', 'All networks')}</option>{redes.map(r => <option key={r}>{r}</option>)}</select></label>
      </div>
    </div>
    <div className="pl-mes">
      {[0, 1, 2, 3, 4, 5, 6].map(i => <span className="pl-mes-cabecera" key={i} aria-hidden="true">{nombreDia(Date.parse(LUNES) + i * DIA, idioma, 'short')}</span>)}
      {semanasDelMes(mes).flat().map(fecha => {
        const salidas = visibles.filter(p => p.fecha === fecha);
        return <div key={fecha} className="pl-dia" data-fuera={!fecha.startsWith(mes) || undefined} data-vacio={!salidas.length || undefined} data-hoy={fecha === hoy || undefined}>
          <time dateTime={fecha}><span className="pl-dia-numero">{Number(fecha.slice(8))}</span><span className="pl-dia-nombre">{fechaLarga(fecha, idioma)}</span></time>
          {salidas.map(p => <button type="button" key={p.id} data-red={p.red} data-estado={p.estado} onClick={() => onAbrir(p.id)} aria-label={`${fechaLarga(p.fecha, idioma)}, ${horaLegible(p.hora, idioma)}, ${p.red}, ${p.formato}: ${p.tema}. ${ESTADO[p.estado]}`}>
            <b>{horaLegible(p.hora, idioma)} {p.red}</b><span>{p.tema}</span>
          </button>)}
        </div>;
      })}
    </div>
    <p className="pl-leyenda">{Object.entries(ESTADO).map(([estado, nombre]) => <span key={estado} data-estado={estado}>{nombre}</span>)}</p>
    <div className="pl-acciones">
      <button type="button" className="pl-boton" onClick={() => descargarArchivo(`${nombre}.ics`, cronogramaIcs(archivo), 'text/calendar;charset=utf-8')}>{T('Añadir a Google Calendar u Outlook (.ics)', 'Add to Google Calendar or Outlook (.ics)')}</button>
      <button type="button" className="pl-boton" onClick={() => descargarArchivo(`${nombre}.csv`, cronogramaCsv({ ...archivo, publicaciones: vivas.map(p => ({ ...p, estado: ESTADO[p.estado] })) }), 'text/csv;charset=utf-8')}>{T('Descargar para Excel (.csv)', 'Download for Excel (.csv)')}</button>
    </div>
  </section>;
}
