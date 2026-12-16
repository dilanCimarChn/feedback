import { useState } from 'react';
import { useIdioma } from '../lib/useIdioma';
import { REDES_TSCP } from '../lib/agente-tscp';

export const PUBLICOS = T => [['ong', T('Organizaciones sin fines de lucro', 'Nonprofits')], ['voluntario', T('Voluntarios', 'Volunteers')], ['empresa', T('Empresas', 'Companies')]];

/** Primera visita: tres decisiones y el plan queda listo. Lo demás tiene un valor inicial editable en Estrategia. */
export default function InicioTscp({ configuracion, onCrear, onUnirse, uniendose, errorEquipo }) {
  const { T } = useIdioma();
  const [d, setD] = useState({ objetivoTipo: configuracion.objetivoTipo, redes: configuracion.redes, inicio: configuracion.inicio });
  return <section className="pl-inicio" aria-labelledby="titulo-inicio">
    <div>
      <h1 id="titulo-inicio">{T('Tres meses de publicaciones para TSCP, listos en un minuto', 'Three months of TSCP posts, ready in a minute')}</h1>
      <p>{T('Elige a quién quieres llegar. El plan trae tema, día y hora para cada publicación, y te ayuda a escribirla.', 'Choose who you want to reach. The plan gives every post a topic, a day and a time, and helps you write it.')}</p>
    </div>
    <form onSubmit={e => { e.preventDefault(); onCrear(d); }}>
      <fieldset className="pl-opciones"><legend>{T('¿A quién quieres llegar?', 'Who do you want to reach?')}</legend>
        {PUBLICOS(T).map(([valor, nombre]) => <label key={valor}><input type="radio" name="publico" checked={d.objetivoTipo === valor} onChange={() => setD(x => ({ ...x, objetivoTipo: valor }))} />{nombre}</label>)}
      </fieldset>
      <fieldset className="pl-opciones"><legend>{T('¿Dónde publicas?', 'Where do you post?')}</legend>
        {REDES_TSCP.map(red => <label key={red}><input type="checkbox" checked={d.redes.includes(red)} onChange={e => setD(x => ({ ...x, redes: REDES_TSCP.filter(r => r === red ? e.target.checked : x.redes.includes(r)) }))} />{red}</label>)}
      </fieldset>
      <label>{T('¿Cuándo empiezas?', 'When do you start?')}<input type="date" required min="2020-01-01" max="2100-12-31" value={d.inicio} onChange={e => setD(x => ({ ...x, inicio: e.target.value }))} /></label>
      <button type="submit" className="pl-principal" disabled={!d.redes.length}>{T('Crear mi plan', 'Create my plan')}</button>
    </form>
    <p className="pl-tenue">{T('¿Tu equipo ya tiene un plan?', 'Does your team already have a plan?')} <button type="button" className="pl-enlace" disabled={uniendose} onClick={onUnirse}>{uniendose ? T('Abriendo…', 'Opening…') : T('Abrir el plan del equipo', 'Open the team plan')}</button></p>
    {errorEquipo && <p className="pl-error" role="alert">{errorEquipo}</p>}
  </section>;
}
