import { validarSolicitud } from './_lib/comun.js';
import { responderErrorServicio } from './_lib/carga.js';
import { normalizarPedido, redactarPieza } from './_lib/redaccion-tscp.js';

export default async function handler(req, res) {
  const apiKey = validarSolicitud(req, res);
  if (!apiKey) return;
  const entrada = req.body || {};
  try {
    if (JSON.stringify(entrada).length > 40000) throw new Error('La solicitud supera el tamaño permitido.');
    normalizarPedido(entrada);
  } catch (error) { return res.status(400).json({ error: error.message }); }
  try {
    res.setHeader?.('Cache-Control', 'private, no-store');
    return res.status(200).json(await redactarPieza(entrada, { apiKey }));
  } catch (error) {
    if (responderErrorServicio(res, error)) return;
    return res.status(502).json({ error: 'No se pudo redactar la publicación. Tu texto actual se conserva; vuelve a intentarlo.' });
  }
}
