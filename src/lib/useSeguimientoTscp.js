import { useCallback, useEffect, useRef, useState } from 'react';
import { llamarApi } from './api';
import { useGuardadoDiferido } from './useGuardadoDiferido';
import { anotar, fusionarSeguimiento, sanearSeguimiento } from './seguimiento-tscp';

const CLAVE = 'agente-feedback:tscp-seguimiento:v1';
const CLAVE_EQUIPO = 'agente-feedback:tscp-equipo';
const leer = valor => { try { return sanearSeguimiento(JSON.parse(valor)); } catch { return {}; } };
const guardado = clave => { try { return localStorage.getItem(clave); } catch { return null; } };
const firmar = (plan, seguimiento) => `${plan?.actualizado || ''}|${Object.entries(seguimiento).map(([id, s]) => id + s.actualizado).sort().join()}`;

/** Trabajo por publicación: se guarda en el navegador y, si el equipo lo activa, se sincroniza solo. */
export function useSeguimientoTscp({ plan, onPlan }) {
  const [seguimiento, setSeguimiento] = useState(() => leer(guardado(CLAVE)));
  const [errorGuardado, setErrorGuardado] = useState(false);
  const [equipo, setEquipo] = useState(() => ({ activo: guardado(CLAVE_EQUIPO) === 'si', estado: '', error: '', hora: null }));
  useGuardadoDiferido(CLAVE, seguimiento, mensaje => setErrorGuardado(Boolean(mensaje)));

  const actual = useRef({}); actual.current = { plan, seguimiento, onPlan, activo: equipo.activo };
  const ultimaFirma = useRef(''), enCurso = useRef(false), ultimoIntento = useRef(0);

  // Otra pestaña del mismo navegador: se une en lugar de sobrescribir.
  useEffect(() => {
    const alCambiar = e => { if (e.key === CLAVE && e.newValue) setSeguimiento(s => fusionarSeguimiento(s, leer(e.newValue))); };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, []);

  const sincronizar = useCallback(async () => {
    if (enCurso.current) return null;
    enCurso.current = true; ultimoIntento.current = Date.now();
    setEquipo(e => ({ ...e, estado: 'sincronizando', error: '' }));
    try {
      const enviado = actual.current;
      const enviar = plan => llamarApi('/api/campanas', { accion: 'sincronizar', espacio: { plan, seguimiento: enviado.seguimiento } });
      // Al unirse, el plan que ya usa el equipo tiene prioridad sobre el de este navegador.
      let { espacio } = await enviar(enviado.activo ? enviado.plan : null);
      const adoptar = !enviado.activo && Boolean(espacio?.plan);
      if (!enviado.activo && !espacio?.plan && enviado.plan) ({ espacio } = await enviar(enviado.plan));
      const recibido = sanearSeguimiento(espacio?.seguimiento);
      ultimaFirma.current = firmar(espacio?.plan, recibido);
      setSeguimiento(s => fusionarSeguimiento(s, recibido));
      if (espacio?.plan && (adoptar || espacio.plan.actualizado > (actual.current.plan?.actualizado || ''))) actual.current.onPlan(espacio.plan);
      try { localStorage.setItem(CLAVE_EQUIPO, 'si'); } catch { /* Se preguntará en la próxima visita. */ }
      setEquipo({ activo: true, estado: 'listo', error: '', hora: new Date() });
      return espacio;
    } catch (error) {
      setEquipo(e => ({ ...e, estado: 'error', error: error.message }));
      return null;
    } finally { enCurso.current = false; }
  }, []);

  const dejarDeCompartir = () => { try { localStorage.removeItem(CLAVE_EQUIPO); } catch { /* Sin almacenamiento. */ } setEquipo({ activo: false, estado: '', error: '', hora: null }); };

  // Los cambios se envían tras una pausa; al volver a la ventana se buscan los del equipo.
  useEffect(() => {
    if (!equipo.activo || firmar(plan, seguimiento) === ultimaFirma.current) return undefined;
    const espera = setTimeout(sincronizar, ultimaFirma.current ? 3000 : 0);
    return () => clearTimeout(espera);
  }, [equipo.activo, plan, seguimiento, sincronizar]);
  useEffect(() => {
    if (!equipo.activo) return undefined;
    const alVolver = () => { if (Date.now() - ultimoIntento.current > 30000) sincronizar(); };
    window.addEventListener('focus', alVolver);
    return () => window.removeEventListener('focus', alVolver);
  }, [equipo.activo, sincronizar]);

  const cambiar = useCallback((pieza, cambios) => setSeguimiento(s => {
    try { return anotar(s, pieza, cambios); } catch { return s; } // Un cambio no válido deja la publicación como estaba.
  }), []);
  const restaurar = useCallback(copia => setSeguimiento(s => fusionarSeguimiento(s, sanearSeguimiento(copia))), []);
  return { seguimiento, setSeguimiento, cambiar, restaurar, equipo, sincronizar, dejarDeCompartir, errorGuardado };
}
