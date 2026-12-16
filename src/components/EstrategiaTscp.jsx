import { useIdioma } from '../lib/useIdioma';
import { elegir, fechaCorta, horaLegible } from '../lib/idioma';

const TEMAS_EN = { emergencias: 'Emergency response', alimentos: 'Food and food waste', salud: 'Health and medicine', logistica: 'Logistics and supply chain', donaciones: 'In-kind and surplus donations', voluntariado: 'Volunteering', recaudacion: 'Fundraising and donors', tecnologia: 'Technology and AI for nonprofits', alianzas: 'Partnerships' };
const DIAS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const enlace = v => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
const Externo = ({ url, children }) => enlace(url) ? <a href={enlace(url)} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>;

function Tendencias({ tendencias }) {
  const { idioma, T } = useIdioma();
  const temas = tendencias?.temas || [];
  const frente = n => n === null || n === undefined ? T('sin dato de respuesta', 'no response data') : Math.abs(n - 1) < 0.05 ? T('respuesta normal', 'typical response') : n > 1 ? T(`${Math.round((n - 1) * 100)} % más respuesta de lo normal`, `${Math.round((n - 1) * 100)}% more response than usual`) : T(`${Math.round((1 - n) * 100)} % menos respuesta de lo normal`, `${Math.round((1 - n) * 100)}% less response than usual`);
  return <section className="pl-bloque"><h2>{T('De qué habla el sector', 'What the sector is talking about')}</h2>
    {temas.length ? <><p>{T(`${tendencias.publicacionesAnalizadas} publicaciones públicas de organizaciones comparables, de los últimos ${tendencias.ventanaDias} días. Tu plan ya las tuvo en cuenta.`, `${tendencias.publicacionesAnalizadas} public posts from similar organizations over the last ${tendencias.ventanaDias} days. Your plan already takes them into account.`)}</p>
      <ul className="pl-temas">{temas.slice(0, 6).map(t => <li key={t.id}><details><summary><strong>{idioma === 'en' ? TEMAS_EN[t.id] || t.nombre : t.nombre}</strong><span>{t.organizaciones.length} {T('organizaciones', 'organizations')}, {frente(t.indice)}</span></summary>
        <ul>{t.ejemplos.map(e => <li key={e.url}><Externo url={e.url}>{e.texto.length > 110 ? `${e.texto.slice(0, 110)}…` : e.texto}</Externo><span>{e.organizacion}, {e.red}, {fechaCorta(e.fecha.slice(0, 10), idioma)}</span></li>)}</ul></details></li>)}</ul></>
      : <p>{T('Las fuentes no respondieron. El plan usa los estudios de horarios y los temas de marketing.', 'The sources didn’t respond. The plan uses the timing studies and the marketing topics.')}</p>}
  </section>;
}

export default function EstrategiaTscp({ diagnostico, guia, referentes }) {
  const { idioma, T } = useIdioma();
  const fuente = id => (diagnostico?.fuentes || []).find(f => f.id === id);
  const nombreRef = id => referentes.find(r => r.id === id)?.nombre;
  const numero = v => Number.isFinite(v) ? v.toLocaleString(elegir(idioma, 'es', 'en-US')) : '–';
  const citas = ids => (ids || []).map(fuente).filter(f => enlace(f?.url)).slice(0, 3).map((f, i) => <span key={f.id}>{i > 0 && ', '}<Externo url={f.url}>{f.tipo}</Externo></span>);
  return <>
    {diagnostico?.mensaje?.central && <section className="pl-bloque pl-mensaje"><h2>{T('Tu mensaje', 'Your message')}</h2><blockquote>{diagnostico.mensaje.central}</blockquote>
      <ul>{diagnostico.mensaje.apoyos?.map(a => <li key={a.texto}>{a.texto}</li>)}</ul>
      <p className="pl-tenue">{T('Propuesta de la IA. Confírmala con tu equipo antes de usarla.', 'AI suggestion. Confirm it with your team before using it.')}</p></section>}
    {diagnostico?.estadoGuia === 'Pendiente' && <p className="pl-aviso">{T('La IA no pudo proponer el mensaje y los segmentos. El plan funciona con los temas de marketing; pulsa «Actualizar el plan» para intentarlo otra vez.', 'AI couldn’t suggest a message and segments. The plan works with the marketing topics; choose “Update the plan” to try again.')}</p>}
    {diagnostico && <Tendencias tendencias={diagnostico.tendencias} />}

    <section className="pl-bloque pl-detalles"><h2>{T('El detalle, cuando lo necesites', 'The details, when you need them')}</h2>
      <details><summary>{T('Días y horas, y por qué', 'Days and times, and why')}</summary><p>{guia.criterioFrecuencia}</p>
        <div className="pl-tabla"><table><thead><tr><th scope="col">{T('Red', 'Network')}</th><th scope="col">{T('Cuándo', 'When')}</th><th scope="col">{T('Estudio', 'Study')}</th></tr></thead><tbody>{guia.frecuencias.map(f => <tr key={f.canal}><th scope="row">{f.canal}</th><td>{f.horarios.map(h => `${elegir(idioma, h.nombre, DIAS_EN[h.dia])} ${horaLegible(h.hora, idioma)}`).join(', ')}</td><td><Externo url={f.estudio.url}>Sprout Social 2026</Externo>{f.estudio.ambito !== 'ONG' && T(' (todos los sectores)', ' (all industries)')}</td></tr>)}</tbody></table></div>
        <p className="pl-tenue">{T('Son promedios publicados, no datos de tu público. En Resultados puedes probar dos horarios.', 'These are published averages, not data from your audience. You can test two times in Results.')}</p></details>
      {diagnostico?.segmentos?.length > 0 && <details><summary>{T('Segmentos y qué necesitan', 'Segments and what they need')}</summary><div className="pl-tabla"><table><thead><tr><th scope="col">{T('Segmento', 'Segment')}</th><th scope="col">{T('Necesidad', 'Need')}</th><th scope="col">{T('Objetivo', 'Goal')}</th><th scope="col">{T('Red', 'Network')}</th></tr></thead><tbody>{diagnostico.segmentos.map((s, i) => <tr key={i}><th scope="row">{s.segmento}</th><td>{s.necesidad}</td><td>{s.objetivo}</td><td>{s.canal}</td></tr>)}</tbody></table></div></details>}
      {diagnostico?.benchmark?.length > 0 && <details><summary>{T('Qué aprender de otras organizaciones', 'What to learn from other organizations')}</summary><div className="pl-tabla"><table><thead><tr><th scope="col">{T('Red', 'Network')}</th><th scope="col">{T('Contenido', 'Content')}</th><th scope="col">{T('Recomendación', 'Recommendation')}</th><th scope="col">{T('Fuentes', 'Sources')}</th></tr></thead><tbody>{diagnostico.benchmark.map((b, i) => { const c = citas(b.fuentes); return <tr key={i}><th scope="row">{b.canal}{nombreRef(b.referenteId) && <span>{nombreRef(b.referenteId)}</span>}</th><td>{b.tipoContenido}</td><td>{b.recomendacion}</td><td>{c.length ? c : T('Hipótesis, sin fuente', 'Hypothesis, no source')}</td></tr>; })}</tbody></table></div></details>}
      {diagnostico?.canales?.length > 0 && <details><summary>{T('Perfiles comparados y sus números', 'Compared profiles and their numbers')}</summary><p>{T('Un guion significa que la red no da el dato sin permiso, no que sea cero.', 'A dash means the network doesn’t share that number without permission, not that it’s zero.')}</p><div className="pl-tabla"><table><thead><tr><th scope="col">{T('Organización', 'Organization')}</th><th scope="col">{T('Red', 'Network')}</th><th scope="col" className="pl-num">{T('Seguidores', 'Followers')}</th><th scope="col" className="pl-num">{T('Por semana', 'Per week')}</th><th scope="col" className="pl-num">{T('Reacciones', 'Reactions')}</th></tr></thead><tbody>{diagnostico.canales.flatMap(c => (c.referentes || []).map(r => <tr key={`${c.canal}-${r.id}`}><th scope="row"><Externo url={r.url}>{r.nombre}</Externo></th><td>{c.canal}</td><td className="pl-num">{numero(r.seguidores)}</td><td className="pl-num">{numero(r.publicacionesPorSemana)}</td><td className="pl-num">{numero(r.reaccionesPromedio)}</td></tr>))}</tbody></table></div></details>}
      <details><summary>{T('Secuencia de email', 'Email sequence')}</summary><div className="pl-tabla"><table><thead><tr><th scope="col">{T('Día', 'Day')}</th><th scope="col">{T('Objetivo', 'Goal')}</th><th scope="col">{T('Cuándo se envía', 'When to send')}</th></tr></thead><tbody>{guia.emails.map(e => <tr key={e.dia}><th scope="row">{e.dia}</th><td>{e.objetivo}</td><td>{e.condicion}</td></tr>)}</tbody></table></div><p className="pl-tenue">{T('Es una guía; la herramienta no envía correos.', 'This is a guide; the tool doesn’t send emails.')}</p></details>
      {idioma === 'es' && <details><summary>Pendientes y límites</summary><ul>{[...guia.pendientesPaso2, ...(diagnostico?.pendientes || []), ...guia.limites, ...(diagnostico?.limites || [])].map((x, i) => <li key={i}>{typeof x === 'string' ? x : x.detalle || x.mensaje}</li>)}</ul></details>}
    </section>
  </>;
}
