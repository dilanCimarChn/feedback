export default function FrecuenciaTscp({ guia }) {
  const frecuencias = guia.frecuencias || [];
  return <section className="tscp-frecuencia" aria-label="Días y horas propuestos">
    <h4>Días y horas propuestos</h4>
    <p className="tscp-ayuda">{guia.criterioFrecuencia}</p>
    <div className="tscp-tabla" tabIndex={0} role="region" aria-label="Días y horas por canal"><table className="tscp-tabla-compacta">
      <thead><tr><th scope="col">Canal</th><th scope="col">Por semana</th><th scope="col">Cuándo publicar</th><th scope="col">En qué se basa</th></tr></thead>
      <tbody>{frecuencias.map(f => <tr key={f.canal}>
        <th scope="row">{f.canal}</th>
        <td>{f.propuesta}{f.minima !== f.maxima && <span className="tscp-subtexto">El flujo permite de {f.minima} a {f.maxima}</span>}</td>
        <td>{f.horarios.map(h => <div key={h.dia}><strong>{h.nombre} {h.hora}</strong><span className="tscp-subtexto">Ventana {h.ventana}{h.alternativa && `; comparar con ${h.alternativa}`}</span></div>)}</td>
        <td><a href={f.estudio.url} target="_blank" rel="noopener noreferrer">{f.estudio.fuente}</a>{f.estudio.ambito !== 'ONG' && <span className="tscp-subtexto">No hay un dato específico para ONGs.</span>}<span className="tscp-subtexto">Otra lectura: {f.estudio.contraste}</span></td>
      </tr>)}</tbody>
    </table></div>
  </section>;
}
