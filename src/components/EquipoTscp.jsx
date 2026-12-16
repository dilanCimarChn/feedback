import { useState } from 'react';
import { useIdioma } from '../lib/useIdioma';
import { localeDe } from '../lib/idioma';

export default function EquipoTscp({ equipo, onSincronizar, onDejar, onDescargar, onRestaurar }) {
  const { idioma, T } = useIdioma();
  const [aviso, setAviso] = useState('');
  const restaurar = async e => {
    const archivo = e.target.files?.[0]; e.target.value = '';
    if (!archivo) return;
    try { const n = onRestaurar(JSON.parse(await archivo.text())); setAviso(T(`Copia restaurada: ${n} publicaciones trabajadas.`, `Backup restored: ${n} posts with your work.`)); }
    catch { setAviso(T('Ese archivo no es una copia de este planificador.', 'That file isn’t a backup from this planner.')); }
  };
  const trabajando = equipo.estado === 'sincronizando';
  return <section className="pl-bloque" aria-labelledby="titulo-equipo">
    <h2 id="titulo-equipo">{T('Equipo y copias', 'Team and backups')}</h2>
    {equipo.activo ? <>
      <p>{T('El plan, los textos y los resultados se comparten con tu equipo. Si dos personas cambian la misma publicación, queda el último cambio.', 'The plan, texts and results are shared with your team. If two people change the same post, the latest change is kept.')}</p>
      <div className="pl-acciones"><button type="button" className="pl-boton" disabled={trabajando} onClick={onSincronizar}>{trabajando ? T('Actualizando…', 'Updating…') : T('Actualizar ahora', 'Update now')}</button><button type="button" className="pl-enlace" onClick={onDejar}>{T('Dejar de compartir desde este navegador', 'Stop sharing from this browser')}</button>
        {equipo.hora && !trabajando && <span>{T('Al día a las', 'Up to date at')} {equipo.hora.toLocaleTimeString(localeDe(idioma), { hour: 'numeric', minute: '2-digit' })}</span>}</div>
    </> : <>
      <p>{T('Ahora el trabajo está solo en este navegador. Compártelo para que tu equipo redacte, apruebe y anote resultados en el mismo plan.', 'Your work is only in this browser for now. Share it so your team can write, approve and add results in the same plan.')}</p>
      <div className="pl-acciones"><button type="button" className="pl-principal" disabled={trabajando} onClick={onSincronizar}>{trabajando ? T('Compartiendo…', 'Sharing…') : T('Compartir con el equipo', 'Share with my team')}</button></div>
    </>}
    {equipo.error && <p className="pl-error" role="alert">{T('No se pudo sincronizar. Tu trabajo sigue en este navegador.', 'Couldn’t sync. Your work is still in this browser.')} {idioma === 'es' && equipo.error}</p>}
    <div className="pl-acciones pl-copias"><button type="button" className="pl-boton" onClick={onDescargar}>{T('Descargar una copia', 'Download a backup')}</button><label className="pl-boton pl-archivo">{T('Restaurar una copia', 'Restore a backup')}<input type="file" accept="application/json,.json" onChange={restaurar} /></label><span role="status">{aviso}</span></div>
  </section>;
}
