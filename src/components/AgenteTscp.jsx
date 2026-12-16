import { useEffect, useMemo, useRef, useState } from 'react';
import { llamarApi } from '../lib/api';
import { leerComoDataUrl } from '../lib/archivos';
import { descargarArchivo } from '../lib/marketing';
import { useGuardadoDiferido } from '../lib/useGuardadoDiferido';
import { useSeguimientoTscp } from '../lib/useSeguimientoTscp';
import { useIdioma } from '../lib/useIdioma';
import { OBJETIVOS_TSCP, OBJETIVOS_TSCP_EN, crearConfiguracionTscp, validarConfiguracionTscp, crearReferentesTscp, crearGuiaTscp, exportarGuiaTscp } from '../lib/agente-tscp';
import { enlacePublico, enlacesTscp } from '../lib/tscp';
import { combinar, hoyEn, lunesDe, nuevaPieza, sanearSeguimiento, sumarDias } from '../lib/seguimiento-tscp';
import { sugerirHashtags, tendenciaDe } from '../lib/alcance-tscp';
import { aplicarHallazgo, aprender, probarHoras } from '../lib/aprendizaje-tscp';
import SemanaTscp from './SemanaTscp';
import CalendarioTscp from './CalendarioTscp';
import ResultadosTscp from './ResultadosTscp';
import EstrategiaTscp from './EstrategiaTscp';
import ConfiguracionTscp from './ConfiguracionTscp';
import InicioTscp from './InicioTscp';
import EquipoTscp from './EquipoTscp';
import PiezaTscp from './PiezaTscp';

const CLAVE = 'agente-feedback:tscp:v2';
const CLAVE_PULSO = 'agente-feedback:tscp-tendencias:v1', DIAS_PULSO = 2;
const leerPulso = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE_PULSO)); return Array.isArray(p?.temas) ? p : null; } catch { return null; } };

function leerGuardado() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; }
  catch { return {}; }
}

function enlaceSeguro(valor) {
  try { const url = new URL(valor); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}

function fusionarReferencias(actuales, resueltas, canales) {
  const resultado = actuales.map(ref => ({ ...ref }));
  for (const resuelta of Array.isArray(resueltas) ? resueltas : []) {
    if (!resuelta || !canales.includes(resuelta.canal) || typeof resuelta.id !== 'string') continue;
    const indice = resultado.findIndex(ref => ref.id === resuelta.id && ref.canal === resuelta.canal);
    if (indice < 0) {
      if (resultado.filter(ref => ref.canal === resuelta.canal).length >= 3 || !resuelta.nombre) continue;
      resultado.push({ id: resuelta.id, canal: resuelta.canal, nombre: resuelta.nombre, url: enlaceSeguro(resuelta.url) || '', cuenta: resuelta.cuenta || '', paginaId: resuelta.paginaId || '', identificacion: resuelta.identificacion || null, seguidores: null, publicaciones: [], fechaConsulta: '', periodoDias: 30 });
      continue;
    }
    const actual = resultado[indice];
    const tieneDatosManuales = actual.seguidores !== null && actual.seguidores !== undefined && actual.seguidores !== '' || Boolean(actual.publicaciones?.length);
    const sustituir = Boolean(resuelta.identificacion?.sustituye);
    if (sustituir && (actual.url || actual.cuenta || actual.paginaId || tieneDatosManuales)) continue;
    const url = !actual.url ? enlaceSeguro(resuelta.url) || '' : actual.url;
    const mismaCuenta = !actual.cuenta || !resuelta.cuenta || actual.cuenta.toLowerCase().replace(/^@/, '') === resuelta.cuenta.toLowerCase().replace(/^@/, '');
    const mismoPerfil = !actual.url || !resuelta.url || actual.url.replace(/\/$/, '') === resuelta.url.replace(/\/$/, '');
    resultado[indice] = { ...actual, nombre: sustituir ? resuelta.nombre || actual.nombre : actual.nombre, url,
      cuenta: mismaCuenta && mismoPerfil ? actual.cuenta || resuelta.cuenta || '' : actual.cuenta,
      paginaId: mismoPerfil ? actual.paginaId || resuelta.paginaId || '' : actual.paginaId,
      identificacion: mismoPerfil && mismaCuenta ? resuelta.identificacion || actual.identificacion : actual.identificacion };
  }
  return resultado;
}

export default function AgenteTscp({ vista, onVista, perfil = {}, comportamiento = {}, contexto, onConfigurar, onActualizarMarca, onRevisarTexto }) {
  const { idioma, T } = useIdioma();
  const idiomaCampana = T('Español', 'English');
  const [guardado] = useState(leerGuardado);
  const [configuracion, setConfiguracion] = useState(() => crearConfiguracionTscp(perfil, guardado.configuracion || {}, null, idiomaCampana));
  const [referentes, setReferentes] = useState(() => Array.isArray(guardado.referentes) ? guardado.referentes : crearReferentesTscp());
  const [diagnostico, setDiagnostico] = useState(() => Array.isArray(guardado.diagnostico?.canales) ? guardado.diagnostico : null);
  const [contextoDiagnostico, setContextoDiagnostico] = useState(guardado.contextoDiagnostico || null);
  const [planActualizado, setPlanActualizado] = useState(guardado.planActualizado || guardado.diagnostico?.consultado || '');
  const [borradoresMetricas, setBorradoresMetricas] = useState(guardado.borradoresMetricas || {});
  const [ocupado, setOcupado] = useState(false), [leyendoManual, setLeyendoManual] = useState(false);
  const [error, setError] = useState(''), [aviso, setAviso] = useState(''), [avisoManual, setAvisoManual] = useState(''), [errorGuardado, setErrorGuardado] = useState(false);
  const [abierta, setAbierta] = useState(null), [redactando, setRedactando] = useState(null), [lote, setLote] = useState(null), [errorPieza, setErrorPieza] = useState({}), [avisosTexto, setAvisosTexto] = useState({});
  const [hoy, setHoy] = useState(() => hoyEn(configuracion.zona));
  const enCurso = useRef(false), detener = useRef(false), perfilAnterior = useRef(perfil);
  const bloqueado = ocupado || leyendoManual;

  const tienePlan = Boolean(contextoDiagnostico?.configuracion);
  const plan = useMemo(() => tienePlan ? { configuracion, referentes, diagnostico, contextoDiagnostico, actualizado: planActualizado || new Date(0).toISOString() } : null, [tienePlan, configuracion, referentes, diagnostico, contextoDiagnostico, planActualizado]);
  const recibirPlan = recibido => {
    if (!recibido?.configuracion || !recibido.contextoDiagnostico?.configuracion) return;
    setConfiguracion(crearConfiguracionTscp(perfil, recibido.configuracion));
    if (Array.isArray(recibido.referentes)) setReferentes(recibido.referentes);
    setDiagnostico(Array.isArray(recibido.diagnostico?.canales) ? recibido.diagnostico : null);
    setContextoDiagnostico(recibido.contextoDiagnostico);
    setPlanActualizado(recibido.actualizado);
  };
  const { seguimiento, setSeguimiento, cambiar, restaurar, equipo, sincronizar, dejarDeCompartir, errorGuardado: errorSeguimiento } = useSeguimientoTscp({ plan, onPlan: recibirPlan });

  useEffect(() => {
    const anterior = crearConfiguracionTscp(perfilAnterior.current);
    const nuevo = crearConfiguracionTscp(perfil);
    perfilAnterior.current = perfil;
    setConfiguracion(actual => {
      const mision = !actual.mision || actual.mision === anterior.mision ? nuevo.mision : actual.mision;
      const vocabulario = !actual.vocabulario?.length || JSON.stringify(actual.vocabulario) === JSON.stringify(anterior.vocabulario) ? nuevo.vocabulario : actual.vocabulario;
      return { ...actual, mision, vocabulario, manual: perfil.manual_marca || actual.manual || null,
        marcaConfirmada: mision !== actual.mision || JSON.stringify(vocabulario) !== JSON.stringify(actual.vocabulario) ? false : actual.marcaConfirmada };
    });
  }, [perfil]);

  useEffect(() => { setAviso(''); }, [vista]);
  // Antes de crear el plan, el idioma de las publicaciones sigue al de la pantalla.
  useEffect(() => {
    if (tienePlan) return;
    setConfiguracion(c => ({ ...crearConfiguracionTscp(perfil, {}, null, idiomaCampana), inicio: c.inicio }));
  }, [idiomaCampana, tienePlan]); // eslint-disable-line react-hooks/exhaustive-deps
  // Una pestaña abierta varios días debe mostrar el día correcto.
  useEffect(() => {
    const revisar = () => setHoy(hoyEn(configuracion.zona));
    revisar();
    const reloj = setInterval(revisar, 60000);
    return () => clearInterval(reloj);
  }, [configuracion.zona]);

  const perfilSolicitud = useMemo(() => ({
    nombre: perfil.nombre || 'TSCP', descripcion: perfil.descripcion || '', mision: perfil.mision || '', publico: perfil.publico || '',
    tono: perfil.tono || '', colores: perfil.colores || [], tipografias: perfil.tipografias || {},
    estilo_visual: perfil.estilo_visual || '', palabras_clave: perfil.palabras_clave || [],
    palabras_prohibidas: perfil.palabras_prohibidas || [], vocabulario_aprobado: perfil.vocabulario_aprobado || [], instrucciones: comportamiento.instrucciones || '',
  }), [perfil, comportamiento.instrucciones]);
  const firmaActual = JSON.stringify({ configuracion, referentes });
  const cambiado = Boolean(tienePlan && contextoDiagnostico.firma !== firmaActual);
  const datosGuardar = useMemo(() => ({ configuracion, referentes, diagnostico, contextoDiagnostico, borradoresMetricas, planActualizado }), [configuracion, referentes, diagnostico, contextoDiagnostico, borradoresMetricas, planActualizado]);
  useGuardadoDiferido(CLAVE, datosGuardar, mensaje => setErrorGuardado(Boolean(mensaje)));

  let rango = null;
  try { rango = validarConfiguracionTscp(configuracion); } catch { /* Se informa el detalle al enviar. */ }
  const configPlan = contextoDiagnostico?.configuracion;
  const guia = useMemo(() => {
    if (!tienePlan) return null;
    try { return crearGuiaTscp(configPlan, diagnostico || {}); }
    catch { return null; }
  }, [tienePlan, configPlan, diagnostico]);
  const piezas = useMemo(() => guia ? combinar(guia.publicaciones, seguimiento).map(p => /^https:/.test(p.url || '') ? p : { ...p, url: enlacesTscp(p.cta, p.red, p.id, configPlan.enlaces, configPlan.objetivoTipo === 'ong') }) : [], [guia, seguimiento, configPlan]);
  // Las sugerencias usan la lectura más reciente; se renueva sola y no altera los temas ni las horas del plan.
  const [pulso, setPulso] = useState(leerPulso);
  const pedidoPulso = useRef(false);
  const tendencias = [pulso, diagnostico?.tendencias].filter(t => t?.temas?.length).sort((a, b) => (b.consultado || '').localeCompare(a.consultado || ''))[0] || null;
  useEffect(() => {
    if (!configPlan || ocupado || pedidoPulso.current) return;
    if (tendencias?.hashtagsActivos?.length && Date.now() - Date.parse(tendencias.consultado) < DIAS_PULSO * 86400000) return;
    pedidoPulso.current = true;
    llamarApi('/api/diagnostico-tscp', { accion: 'tendencias', configuracion: configPlan }).then(r => {
      if (!Array.isArray(r?.temas) || !r.temas.length) return;
      setPulso(r);
      try { localStorage.setItem(CLAVE_PULSO, JSON.stringify(r)); } catch { /* Se volverá a consultar en otra visita. */ }
    }).catch(() => { /* Se conservan las anteriores. */ });
  }, [configPlan, ocupado, tendencias]);
  const lunesActual = lunesDe(hoy);
  const fechas = piezas.map(p => p.fecha), semanas = { primero: lunesDe(fechas[0] || hoy), ultimo: lunesDe(fechas.at(-1) || hoy) };
  const [lunesElegido, setLunes] = useState('');
  const lunes = lunesElegido || (lunesActual < semanas.primero ? semanas.primero : lunesActual > semanas.ultimo ? semanas.ultimo : lunesActual);
  const pieza = piezas.find(p => p.id === abierta);
  const piezasRef = useRef(piezas); piezasRef.current = piezas;

  const prepararReferentes = redes => referentes.filter(ref => redes.includes(ref.canal)).map(ref => {
    if (!Object.hasOwn(borradoresMetricas, ref.id)) return ref;
    let publicaciones;
    try { publicaciones = JSON.parse(borradoresMetricas[ref.id] || '[]'); }
    catch { throw new Error(`Revisa las publicaciones de ${ref.nombre || ref.canal}: el JSON no es válido.`); }
    if (!Array.isArray(publicaciones) || publicaciones.some(p => !p || typeof p !== 'object' || Array.isArray(p))) throw new Error(`Las publicaciones de ${ref.nombre || ref.canal} deben ser un arreglo de objetos.`);
    return { ...ref, publicaciones };
  }).filter(ref => ref.nombre?.trim() || ref.url?.trim() || ref.cuenta?.trim() || ref.paginaId?.trim());

  const generar = async (entrada = configuracion) => {
    if (enCurso.current) return;
    setError(''); setAviso('');
    try {
      validarConfiguracionTscp(entrada);
      const referencias = prepararReferentes(entrada.redes);
      const referenciasGuardadas = referentes.map(ref => referencias.find(preparada => preparada.id === ref.id) || ref);
      const snapshot = JSON.parse(JSON.stringify({ configuracion: entrada, referentes: referencias, perfil: perfilSolicitud }));
      const firmar = refs => JSON.stringify({ configuracion: entrada, referentes: refs });
      snapshot.firma = firmar(referenciasGuardadas);
      enCurso.current = true;
      setOcupado(true);
      setReferentes(referenciasGuardadas);
      setBorradoresMetricas(actuales => Object.fromEntries(Object.entries(actuales).filter(([id]) => !referencias.some(ref => ref.id === id))));
      // El plan se puede usar de inmediato; las tendencias y las ideas de la IA lo completan al llegar.
      setContextoDiagnostico(snapshot);
      setPlanActualizado(new Date().toISOString());
      const respuesta = await llamarApi('/api/diagnostico-tscp', { configuracion: snapshot.configuracion, perfil: snapshot.perfil, referentes: snapshot.referentes });
      if (!respuesta || !Array.isArray(respuesta.canales)) throw new Error('incompleta');
      const completo = { ...snapshot };
      if (Array.isArray(respuesta.referenciasResueltas)) {
        const actualizadas = fusionarReferencias(referenciasGuardadas, respuesta.referenciasResueltas, entrada.redes);
        completo.referentes = actualizadas.filter(ref => entrada.redes.includes(ref.canal));
        completo.firma = firmar(actualizadas);
        setReferentes(actualizadas);
      }
      setDiagnostico(respuesta);
      setContextoDiagnostico(previo => ({ ...completo, configuracion: { ...completo.configuracion, enlaces: previo?.configuracion?.enlaces || completo.configuracion.enlaces } }));
      setPlanActualizado(new Date().toISOString());
      setAviso(T('El plan ya incluye lo que está publicando el sector.', 'Your plan now includes what the sector is posting about.'));
    } catch (fallo) {
      setError(enCurso.current ? T('El plan está listo, pero no se pudieron añadir las tendencias. Vuelve a intentarlo desde Estrategia.', 'Your plan is ready, but sector trends couldn’t be added. Try again from Strategy.') + (idioma === 'es' ? ` ${fallo.message}` : '') : T(fallo.message, 'Check the campaign details: some field is missing or not valid.'));
    } finally { enCurso.current = false; setOcupado(false); }
  };

  const crearPlan = datos => {
    const objetivo = T(OBJETIVOS_TSCP, OBJETIVOS_TSCP_EN)[datos.objetivoTipo];
    const nueva = { ...configuracion, ...datos, objetivo, idioma: idiomaCampana };
    setConfiguracion(nueva); setLunes(''); onVista('semana');
    generar(nueva);
  };

  const analizarManual = async evento => {
    const archivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!archivo || bloqueado) return;
    setError(''); setAvisoManual('');
    if ((!archivo.type && !/\.pdf$/i.test(archivo.name)) || (archivo.type && archivo.type !== 'application/pdf')) return setError(T('Selecciona un manual en PDF.', 'Choose a PDF file.'));
    if (archivo.size > 2 * 1024 * 1024) return setError(T('El manual debe pesar hasta 2 MB. Usa las páginas de misión, identidad y tono.', 'The guide can be up to 2 MB. Use the mission, identity and tone pages.'));
    setLeyendoManual(true);
    try {
      const documento = await leerComoDataUrl(archivo);
      const resultado = await llamarApi('/api/analizar-marca', { documento, imagenes: [], descripcion: perfil.descripcion || '' });
      if (!resultado?.perfil) throw new Error('No se pudo extraer la identidad del manual.');
      const aprendido = Object.fromEntries(Object.entries(resultado.perfil).filter(([, valor]) => Array.isArray(valor) ? valor.length : typeof valor === 'string' ? valor.trim() : valor && typeof valor === 'object' ? Object.values(valor).some(Boolean) : Boolean(valor)));
      const manual = { nombre: archivo.name, analizado: true, fecha: new Date().toISOString() };
      const actualizado = { ...perfil, ...aprendido, tipografias: { ...perfil.tipografias, ...aprendido.tipografias }, manual_marca: manual };
      const guardado = await onActualizarMarca?.(actualizado);
      if (guardado === false) throw new Error('Se analizó el manual, pero no se pudo guardar la marca. Vuelve a intentarlo.');
      setConfiguracion(actual => ({ ...actual, mision: aprendido.mision || aprendido.descripcion || actual.mision, vocabulario: aprendido.vocabulario_aprobado?.length ? aprendido.vocabulario_aprobado : aprendido.palabras_clave?.length ? aprendido.palabras_clave : actual.vocabulario, manual, marcaConfirmada: false }));
      setAvisoManual(T('Manual leído. Revisa la misión y las palabras antes de confirmarlas.', 'Guide read. Review the mission and brand words before confirming.'));
    } catch (fallo) { setError(T(fallo.message || 'No se pudo leer el manual.', 'The guide couldn’t be read. Try again.')); }
    finally { setLeyendoManual(false); }
  };

  const guardarEnlace = (destino, valor) => {
    const url = enlacePublico(valor);
    if (!url || !destino) return false;
    const poner = c => ({ ...c, enlaces: { ...c.enlaces, [destino]: url } });
    const nueva = poner(configuracion);
    setConfiguracion(nueva);
    setContextoDiagnostico(c => ({ ...c, configuracion: poner(c.configuracion), firma: cambiado ? c.firma : JSON.stringify({ configuracion: nueva, referentes }) }));
    setPlanActualizado(new Date().toISOString());
    return true;
  };

  const pedirTexto = async (p, opciones = {}) => {
    const logrados = aprender(piezas).mejores.filter(x => x.red === p.red && x.id !== p.id && x.texto).map(x => x.texto.slice(0, 900));
    const tendencia = tendenciaDe(p, tendencias);
    const r = await llamarApi('/api/redactar-pieza', { ...(tendencia ? { tendencia: { asunto: tendencia.nombre.en, ejemplo: tendencia.ejemplo?.texto } } : {}), hashtagsSugeridos: sugerirHashtags(p, { objetivoTipo: configPlan.objetivoTipo, tendencias }).map(h => h.hashtag), configuracion: { idioma: configPlan.idioma, mision: configPlan.mision, vocabulario: configPlan.vocabulario, lenguajes: configPlan.lenguajes }, perfil: { tono: perfil.tono, emojis: perfil.emojis, palabras_prohibidas: perfil.palabras_prohibidas, hashtags: perfil.hashtags },
      pieza: { red: p.red, formato: p.formato, tema: p.tema, mensaje: p.mensaje, pilar: p.pilar, proposito: p.proposito, segmento: p.segmento, cta: p.cta, estructura: p.estructura, efemeride: p.efemeride, nota: p.nota }, textoActual: p.texto, logrados, ...opciones });
    if (!r?.texto) throw new Error('incompleta');
    cambiar(p, { texto: r.texto, hashtags: r.hashtags || [], ...(r.visual ? { visual: r.visual } : {}), ...(r.textoAlternativo ? { textoAlternativo: r.textoAlternativo } : {}) });
    const previo = { texto: p.texto, hashtags: p.hashtags, visual: p.visual || '', textoAlternativo: p.textoAlternativo || '' };
    setAvisosTexto(a => ({ ...a, [p.id]: { porConfirmar: r.porConfirmar, ...(p.texto?.trim() ? { anterior: p.texto, deshacer: () => { cambiar(p, previo); setAvisosTexto(x => ({ ...x, [p.id]: undefined })); } } : {}) } }));
  };
  const mensajeRedaccion = fallo => T(fallo.message === 'incompleta' ? 'La propuesta llegó incompleta. Vuelve a intentarlo.' : fallo.message, fallo.status === 429 ? 'The AI quota is busy. Wait a minute and try again.' : 'The draft didn’t arrive. Your text is safe; try again.');
  const redactar = async (p, opciones) => {
    if (redactando) return;
    setRedactando(p.id); setErrorPieza({});
    try { await pedirTexto(p, opciones); }
    catch (fallo) { setErrorPieza({ [p.id]: mensajeRedaccion(fallo) }); }
    finally { setRedactando(null); }
  };
  // Una a una: se ve el avance, se puede detener y una cuota agotada no pierde lo anterior.
  const redactarTodas = async lista => {
    if (redactando) return;
    detener.current = false; setError(''); setAviso('');
    let hechas = 0;
    try {
      for (const p of lista) {
        if (detener.current) break;
        if (piezasRef.current.find(x => x.id === p.id)?.texto.trim()) continue; // Alguien la escribió mientras tanto.
        setLote({ hechas, total: lista.length, tema: p.tema }); setRedactando(p.id);
        await pedirTexto(p);
        hechas++;
      }
      setAviso(T(`${hechas} borradores listos para revisar.`, `${hechas} drafts ready to review.`));
    } catch (fallo) { setError(`${T(`Se redactaron ${hechas} de ${lista.length}.`, `${hechas} of ${lista.length} were written.`)} ${mensajeRedaccion(fallo)}`); }
    finally { setLote(null); setRedactando(null); }
  };

  const agregar = datos => {
    const nueva = nuevaPieza({ ...datos, zona: configPlan.zona, objetivo: configPlan.objetivo });
    cambiar(nueva, { estado: 'pendiente' });
    setLunes(lunesDe(nueva.fecha)); setAbierta(nueva.id);
  };

  const descargar = tipo => {
    const nombre = `tscp-${configPlan.inicio}`;
    if (tipo === 'json') descargarArchivo(`${nombre}.json`, JSON.stringify({ version: 3, plan, seguimiento }, null, 2), 'application/json');
    else descargarArchivo(`${nombre}.md`, exportarGuiaTscp(configPlan, diagnostico || {}, guia), 'text/markdown;charset=utf-8');
  };
  const restaurarCopia = copia => {
    const recibido = sanearSeguimiento(copia?.seguimiento);
    if (!copia?.plan?.contextoDiagnostico?.configuracion && !Object.keys(recibido).length) throw new Error('copia');
    if (copia.plan) { validarConfiguracionTscp(copia.plan.contextoDiagnostico.configuracion); recibirPlan({ ...copia.plan, actualizado: new Date().toISOString() }); }
    restaurar(recibido);
    return Object.keys(recibido).length;
  };

  if (!tienePlan) return <div className="planificador"><InicioTscp key={idioma} configuracion={configuracion} onCrear={crearPlan} uniendose={equipo.estado === 'sincronizando'}
    onUnirse={async () => { const espacio = await sincronizar(); if (espacio && !espacio.plan) setError(T('Tu equipo todavía no ha compartido un plan. Crea uno y compártelo desde Estrategia.', 'Your team hasn’t shared a plan yet. Create one and share it from Strategy.')); }}
    errorEquipo={error || (equipo.error && T(equipo.error, 'Couldn’t open the team plan. Check the team code or ask your administrator.'))} /></div>;

  return <div className="planificador">
    {ocupado && <p className="pl-progreso" role="status">{T('Revisando qué publica el sector. Puedes empezar a trabajar; tarda menos de un minuto.', 'Checking what the sector is posting. You can start working; this takes under a minute.')}</p>}
    {aviso && !ocupado && <p className="pl-progreso" role="status">{aviso} <button type="button" className="pl-enlace" onClick={() => setAviso('')}>{T('Cerrar', 'Dismiss')}</button></p>}
    {error && <p className="pl-error" role="alert">{error} <button type="button" className="pl-enlace" onClick={() => setError('')}>{T('Cerrar', 'Dismiss')}</button></p>}
    {(errorGuardado || errorSeguimiento) && <p className="pl-error" role="alert">{T('Este navegador no puede guardar más. Descarga una copia desde Estrategia.', 'This browser can’t save any more. Download a backup from Strategy.')}</p>}
    {!guia && <p className="pl-error" role="alert">{T('Revisa los datos de la campaña en Estrategia y actualiza el plan.', 'Check the campaign details in Strategy and update the plan.')}</p>}

    {guia && vista === 'semana' && <SemanaTscp piezas={piezas} hoy={hoy} lunes={lunes} lunesActual={lunesActual} rango={semanas} redes={configPlan.redes} onLunes={valor => setLunes(valor)} onAbrir={setAbierta} onRedactar={p => redactar(p, {})} onRedactarTodas={redactarTodas} onDetener={() => { detener.current = true; }} lote={lote} redactando={redactando} onNueva={agregar} onRestaurarPieza={p => cambiar(p, { estado: p.texto.trim() ? 'borrador' : 'pendiente' })} onResultados={() => onVista('resultados')} />}
    {guia && vista === 'calendario' && <CalendarioTscp guia={guia} piezas={piezas} hoy={hoy} onAbrir={setAbierta} />}
    {guia && vista === 'resultados' && <ResultadosTscp piezas={piezas} hoy={hoy} onAbrir={setAbierta} onAplicar={h => setSeguimiento(s => aplicarHallazgo(s, piezas, h, hoy))} onProbar={() => setSeguimiento(s => probarHoras(s, piezas, hoy))} />}
    {vista === 'estrategia' && <section className="pl-vista" aria-labelledby="titulo-estrategia">
      <div className="pl-encabezado"><div><h1 id="titulo-estrategia">{T('Estrategia', 'Strategy')}</h1></div></div>
      {contexto?.referencias?.length > 0 && <p className="pl-nota">{T(`Recibiste ${contexto.referencias.length} referencias de Fuentes:`, `You brought ${contexto.referencias.length} references from Sources:`)} {contexto.referencias.slice(0, 5).map((r, i) => <span key={r.url || i}>{i > 0 && ', '}{enlaceSeguro(r.url) ? <a href={enlaceSeguro(r.url)} target="_blank" rel="noopener noreferrer">{r.titulo || r.nombre || r.url}</a> : r.titulo}</span>)}</p>}
      <ConfiguracionTscp {...{ configuracion, setConfiguracion, referentes, setReferentes, borradoresMetricas, setBorradoresMetricas, perfil, ocupado, leyendoManual, avisoManual, rango, cambiado, onConfigurar }} onEnviar={e => { e.preventDefault(); generar(); }} onManual={analizarManual} />
      {guia && <EstrategiaTscp diagnostico={diagnostico} guia={guia} referentes={contextoDiagnostico.referentes || referentes} />}
      <EquipoTscp equipo={equipo} onSincronizar={sincronizar} onDejar={dejarDeCompartir} onDescargar={() => descargar('json')} onRestaurar={restaurarCopia} />
      {idioma === 'es' && guia && <button type="button" className="pl-enlace" onClick={() => descargar('markdown')}>Descargar la estrategia completa (Markdown)</button>}
    </section>}

    {pieza && <PiezaTscp pieza={pieza} hoy={hoy} fuentes={diagnostico?.fuentes} tendencias={tendencias} configuracion={configPlan} redactando={redactando === pieza.id} error={errorPieza[pieza.id]} avisoTexto={avisosTexto[pieza.id]} onCambiar={cambios => cambiar(pieza, cambios)} onRedactar={redactar} onEnlace={guardarEnlace} onCerrar={() => setAbierta(null)}
      onSiguiente={(() => { const otra = piezas.find(p => p.estado === 'borrador' && p.id !== pieza.id && p.fecha <= sumarDias(lunesDe(pieza.fecha), 6) && p.fecha >= lunesDe(pieza.fecha)); return otra && (() => setAbierta(otra.id)); })()}
      onRevisarMarca={texto => { setAbierta(null); onRevisarTexto(texto); }} />}
  </div>;
}
