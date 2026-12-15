const enlace = valor => { try { const u = new URL(valor); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
const relativo = n => n === null || n === undefined ? 'Sin dato' : `${n > 1 ? '+' : ''}${Math.round((n - 1) * 100)} %`;

export default function TendenciasTscp({ tendencias }) {
  if (!tendencias) return null;
  const { temas = [], formatos = [], estados = [], hashtags = [] } = tendencias;
  return <section className="tscp-sugerencias" aria-label="Tendencias del sector">
    <h3>Qué está publicando el sector</h3>
    {temas.length ? <>
      <p className="tscp-ayuda">{tendencias.publicacionesAnalizadas} publicaciones públicas de los últimos {tendencias.ventanaDias} días. El orden combina cuántas organizaciones hablan del tema, la respuesta que recibe y su afinidad con TSCP.</p>
      <div className="tscp-tabla" tabIndex={0} role="region" aria-label="Temas del sector"><table className="tscp-tabla-compacta">
        <thead><tr><th scope="col">Tema</th><th scope="col">Últimos 30 días</th><th scope="col">Respuesta frente a lo normal</th><th scope="col">Ejemplos</th></tr></thead>
        <tbody>{temas.slice(0, 6).map(t => <tr key={t.id}>
          <th scope="row">{t.nombre}</th>
          <td>{t.menciones30d} {t.menciones30d === 1 ? 'publicación' : 'publicaciones'} de {t.organizaciones.length} {t.organizaciones.length === 1 ? 'organización' : 'organizaciones'}</td>
          <td>{relativo(t.indice)}</td>
          <td><ul className="tscp-fuentes">{t.ejemplos.map(e => <li key={e.url}>{enlace(e.url) ? <a href={enlace(e.url)} target="_blank" rel="noopener noreferrer">{e.texto.length > 90 ? `${e.texto.slice(0, 90)}…` : e.texto}</a> : e.texto}<span className="tscp-subtexto">{e.organizacion} · {e.red} · {e.fecha.slice(0, 10)}</span></li>)}</ul></td>
        </tr>)}</tbody>
      </table></div>
      {formatos.length > 0 && <p className="tscp-ayuda"><strong>Formatos en Bluesky:</strong> {formatos.map(f => `${f.formato} ${relativo(f.indice)} (${f.publicaciones})`).join(' · ')}</p>}
      {hashtags.length > 0 && <p className="tscp-ayuda tscp-hashtags"><strong>Hashtags observados:</strong> {hashtags.slice(0, 8).map(h => h.hashtag).join(' ')}</p>}
    </> : <p className="tscp-aviso">Las fuentes de tendencias no respondieron. El cronograma usa los estudios de horarios y los temas del flujo de marketing.</p>}
    <details className="tscp-detalle"><summary>Fuentes consultadas y alcance</summary>
      <ul className="tscp-lista">{estados.map(e => <li key={e.fuente}><strong>{e.fuente}: {e.estado}.</strong> {e.detalle}</li>)}</ul>
      {tendencias.limite && <p className="tscp-ayuda">{tendencias.limite}</p>}
    </details>
  </section>;
}
