import { useMemo, useRef, useState } from 'react';
import { descargarArchivo } from '../lib/marketing';
import { cronogramaCsv, cronogramaIcs } from '../lib/cronograma-tscp';

const DIA = 86400000;
const enlace = valor => { try { const u = new URL(valor); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
const nombreMes = mes => new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mes}-01`));
const fechaLarga = fecha => new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(fecha));

function semanasDelMes(mes) {
  const primero = Date.parse(`${mes}-01`), fin = new Date(primero);
  fin.setUTCMonth(fin.getUTCMonth() + 1);
  const inicio = primero - ((new Date(primero).getUTCDay() + 6) % 7) * DIA, semanas = [];
  for (let t = inicio; t < fin.getTime(); t += 7 * DIA) semanas.push(Array.from({ length: 7 }, (_, i) => new Date(t + i * DIA).toISOString().slice(0, 10)));
  return semanas;
}

function Detalle({ p, catalogo }) {
  const abrirEjemplo = () => { const ejemplo = document.getElementById(p.sugerenciaId); if (ejemplo) ejemplo.open = true; };
  return <article className="tscp-ficha" aria-live="polite">
    <h4>{p.tema}</h4>
    <p>{p.mensaje}</p>
    <dl>
      <dt>Cuándo</dt><dd>{fechaLarga(p.fecha)}, {p.hora}{p.horaAlternativa && ` (para comparar: ${p.horaAlternativa})`}</dd>
      <dt>Plataforma y formato</dt><dd>{p.red} · {p.formato}</dd>
      <dt>Propósito</dt><dd>{p.proposito} · {p.pilar}</dd>
      <dt>Público objetivo</dt><dd>{p.segmento}</dd>
      <dt>CTA</dt><dd>{enlace(p.url) ? <a href={enlace(p.url)} target="_blank" rel="noopener noreferrer">{p.cta} (enlace con UTM)</a> : <>{p.cta}<span className="tscp-subtexto">{p.url}</span></>}</dd>
      <dt>Por qué esta hora</dt><dd>{p.motivoHorario}</dd>
      {p.efemeride && <><dt>Fecha señalada</dt><dd>{p.efemeride.nombre}, {fechaLarga(p.efemeride.fecha)}. Valora enlazar el tema.</dd></>}
    </dl>
    <ol className="tscp-lista">{p.estructura.map((paso, i) => <li key={i}>{paso}</li>)}</ol>
    {p.avisos.map(a => <p className="tscp-aviso" key={a}>{a}</p>)}
    {p.sugerenciaId && <p><a href={`#${p.sugerenciaId}`} onClick={abrirEjemplo}>Ver ejemplo de copy y hashtags</a></p>}
    {p.referencias.length > 0 && <p className="tscp-ayuda">Inspirado en: {p.referencias.map((id, i) => {
      const f = catalogo.find(x => x.id === id);
      return <span key={id}>{i > 0 && ', '}{enlace(f?.url) ? <a href={enlace(f.url)} target="_blank" rel="noopener noreferrer">{f.tipo}</a> : f?.tipo || id}</span>;
    })}</p>}
  </article>;
}

export default function CalendarioTscp({ guia, catalogo = [] }) {
  const meses = useMemo(() => [...new Set(guia.publicaciones.map(p => p.fecha.slice(0, 7)))], [guia]);
  const redes = useMemo(() => [...new Set(guia.publicaciones.map(p => p.red))], [guia]);
  const [indiceMes, setIndiceMes] = useState(0);
  const [red, setRed] = useState('');
  const [elegida, setElegida] = useState('');
  const fichaRef = useRef(null);
  const elegir = id => {
    setElegida(id);
    // En pantallas estrechas la ficha queda debajo del mes.
    requestAnimationFrame(() => { const ficha = fichaRef.current; if (ficha && ficha.getBoundingClientRect().top > window.innerHeight - 120) ficha.scrollIntoView({ block: 'start' }); });
  };
  if (!guia.publicaciones.length) return <p className="tscp-aviso">El período no incluye días con salidas propuestas. Amplía la duración a una semana o más.</p>;
  const indice = Math.min(indiceMes, meses.length - 1), mes = meses[indice];
  const visibles = guia.publicaciones.filter(p => p.fecha.startsWith(mes) && (!red || p.red === red));
  const actual = visibles.find(p => p.id === elegida) || visibles[0];
  const nombre = `tscp-cronograma-${guia.inicio}`;
  return <section className="tscp-calendario" aria-label="Cronograma de publicaciones">
    <div className="tscp-cabecera-resultados">
      <div><h4>Cronograma · {guia.publicaciones.length} salidas</h4><p className="tscp-ayuda">Horas en {guia.zona}. Al importar el archivo .ics, tu calendario las muestra en tu propia zona.</p></div>
      <div className="tscp-acciones">
        <button type="button" className="btn-secundario" onClick={() => descargarArchivo(`${nombre}.csv`, cronogramaCsv(guia), 'text/csv;charset=utf-8')}>Descargar para Excel (CSV)</button>
        <button type="button" className="btn-secundario" onClick={() => descargarArchivo(`${nombre}.ics`, cronogramaIcs(guia), 'text/calendar;charset=utf-8')}>Descargar para calendario (.ics)</button>
      </div>
    </div>
    <div className="tscp-calendario-controles">
      <div className="tscp-acciones">
        <button type="button" className="btn-secundario" disabled={!indice} onClick={() => setIndiceMes(indice - 1)}>Mes anterior</button>
        <strong aria-live="polite">{nombreMes(mes)}</strong>
        <button type="button" className="btn-secundario" disabled={indice === meses.length - 1} onClick={() => setIndiceMes(indice + 1)}>Mes siguiente</button>
      </div>
      <label>Canal<select value={red} onChange={e => setRed(e.target.value)}><option value="">Todos</option>{redes.map(r => <option key={r}>{r}</option>)}</select></label>
    </div>
    <div className="tscp-calendario-cuerpo">
      <div className="tscp-mes">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => <span className="tscp-mes-cabecera" key={d} aria-hidden="true">{d}</span>)}
        {semanasDelMes(mes).flat().map(fecha => {
          const salidas = visibles.filter(p => p.fecha === fecha);
          return <div key={fecha} className={`tscp-dia${fecha.startsWith(mes) ? '' : ' fuera'}${salidas.length ? '' : ' vacio'}`}>
            <time dateTime={fecha}><span className="tscp-dia-numero">{Number(fecha.slice(8))}</span><span className="tscp-dia-nombre">{fechaLarga(fecha)}</span></time>
            {salidas.map(p => <button type="button" key={p.id} data-red={p.red} aria-pressed={actual?.id === p.id} onClick={() => elegir(p.id)} aria-label={`${fechaLarga(p.fecha)}, ${p.hora}, ${p.red}, ${p.formato}: ${p.tema}`}>
              <b>{p.hora} {p.red}</b><span>{p.tema}</span>
            </button>)}
          </div>;
        })}
      </div>
      {actual ? <div ref={fichaRef} className="tscp-ficha-lugar"><Detalle p={actual} catalogo={catalogo} /></div> : <p className="tscp-ayuda">No hay salidas de {red} este mes.</p>}
    </div>
  </section>;
}
