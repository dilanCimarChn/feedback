import { useState } from 'react';
import { useIdioma } from '../lib/useIdioma';
import { fechaValida } from '../lib/seguimiento-tscp';

export const FORMATOS_RED = { Instagram: ['Reel', 'Carousel', 'Story'], LinkedIn: ['Post', 'Carousel', 'Video'], Facebook: ['Post', 'Carousel', 'Video'], TikTok: ['Video'] };

/** Publicación propia: una feria, una noticia o cualquier idea que no estaba en el plan. */
export default function NuevaPieza({ redes, fecha, onCrear, onCerrar }) {
  const { T } = useIdioma();
  const [d, setD] = useState({ tema: '', red: redes[0], formato: FORMATOS_RED[redes[0]][0], fecha, hora: '12:00' });
  const poner = cambios => setD(x => ({ ...x, ...cambios }));
  return <form className="pl-nueva" onSubmit={e => { e.preventDefault(); if (d.tema.trim() && fechaValida(d.fecha)) onCrear({ ...d, tema: d.tema.trim() }); }}>
    <label className="pl-ancho">{T('¿Sobre qué trata?', 'What is it about?')}<input autoFocus required maxLength={200} value={d.tema} onChange={e => poner({ tema: e.target.value })} placeholder={T('Feria de voluntarios del sábado', 'Saturday’s volunteer fair')} /></label>
    <label>{T('Red', 'Network')}<select value={d.red} onChange={e => poner({ red: e.target.value, formato: FORMATOS_RED[e.target.value][0] })}>{redes.map(r => <option key={r}>{r}</option>)}</select></label>
    <label>{T('Formato', 'Format')}<select value={d.formato} onChange={e => poner({ formato: e.target.value })}>{FORMATOS_RED[d.red].map(f => <option key={f}>{f}</option>)}</select></label>
    <label>{T('Día', 'Day')}<input type="date" required value={d.fecha} onChange={e => poner({ fecha: e.target.value })} /></label>
    <label>{T('Hora', 'Time')}<input type="time" required value={d.hora} onChange={e => poner({ hora: e.target.value })} /></label>
    <div className="pl-acciones pl-ancho"><button type="submit" className="pl-principal">{T('Añadir publicación', 'Add post')}</button><button type="button" className="pl-boton" onClick={onCerrar}>{T('Cancelar', 'Cancel')}</button></div>
  </form>;
}
