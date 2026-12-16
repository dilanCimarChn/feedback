import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import ResultadoFeedback from './components/ResultadoFeedback';
import CodigoAccesoModal from './components/CodigoAccesoModal';
import { Icono } from './components/ui';
import {
  borrarConfiguracion,
  cargarConfiguracion,
  guardarConfiguracion,
  normalizarConfiguracion
} from './lib/configuracion';
import { registrarSolicitudCodigo } from './lib/api';
import { guardarIdioma, idiomaInicial } from './lib/idioma';
import { ContextoIdioma } from './lib/useIdioma';
import './components/planificador.css';

const VISTAS = ['semana', 'calendario', 'resultados', 'estrategia'];
const FormularioPublicacion = lazy(() => import('./components/FormularioPublicacion'));
const ConfiguracionModal = lazy(() => import('./components/ConfiguracionModal'));
const Tendencias = lazy(() => import('./components/Tendencias'));
const ConexionesApis = lazy(() => import('./components/ConexionesApis'));
const AgenteTscp = lazy(() => import('./components/AgenteTscp'));

export default function App() {
  const [pantalla, setPantalla] = useState('semana');
  const [visitadas,setVisitadas]=useState(['semana']);
  useEffect(()=>{setVisitadas(v=>v.includes(pantalla)?v:[...v,pantalla]);},[pantalla]);
  const [idioma, setIdioma] = useState(idiomaInicial);
  const T = (es, en) => idioma === 'en' ? en : es;
  useEffect(() => { document.documentElement.lang = idioma; document.title = T('Planificador TSCP', 'TSCP Planner'); }, [idioma]); // eslint-disable-line react-hooks/exhaustive-deps
  const [borrador, setBorrador] = useState(null);
  const [contextoMarketing, setContextoMarketing] = useState(null);
  const [configGuardada, setConfigGuardada] = useState(() => cargarConfiguracion());
  const [modalAbierto, setModalAbierto] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [solicitudCodigo, setSolicitudCodigo] = useState(null);
  const resolverCodigo = useRef(null);

  const configurado = Boolean(configGuardada);
  const configuracion = configGuardada || normalizarConfiguracion(null);
  const { perfil, comportamiento } = configuracion;

  // Cuando el servidor pide código de acceso, se muestra el modal y la solicitud espera la respuesta
  useEffect(() => {
    registrarSolicitudCodigo(
      mensaje =>
        new Promise(resolve => {
          resolverCodigo.current = resolve;
          setSolicitudCodigo({ mensaje });
        })
    );
    return () => registrarSolicitudCodigo(null);
  }, []);

  const responderCodigo = codigo => {
    resolverCodigo.current?.(codigo);
    resolverCodigo.current = null;
    setSolicitudCodigo(null);
  };

  const handleGuardar = nueva => {
    if (!guardarConfiguracion(nueva)) return false;
    setConfigGuardada(nueva);
    setModalAbierto(false);
    return true;
  };

  const handleRestablecer = () => {
    borrarConfiguracion();
    setConfigGuardada(null);
    setModalAbierto(false);
  };

  const handleEvaluacionError = mensaje => {
    setError(mensaje);
    if (mensaje) setResultado(null);
  };

  const ir = destino => { setPantalla(destino); window.scrollTo(0, 0); };
  const planificador = VISTAS.includes(pantalla);
  const cambiarIdioma = nuevo => { setIdioma(nuevo); guardarIdioma(nuevo); };
  const pestanas = [['semana', T('Semana', 'This week')], ['calendario', T('Calendario', 'Calendar')], ['resultados', T('Resultados', 'Results')], ['estrategia', T('Estrategia', 'Strategy')]];
  const herramientas = [['revision', T('Revisar una pieza', 'Check a post')], ['tendencias', T('Fuentes', 'Sources')]];
  const boton = ([id, nombre]) => <button type="button" key={id} aria-current={pantalla === id ? 'page' : undefined} onClick={() => ir(id)}>{nombre}</button>;

  return (
    <ContextoIdioma.Provider value={idioma}>
    <header className="barra">
      <div className="barra-interior">
        <p className="barra-marca"><strong>TSCP</strong> {T('Planificador', 'Planner')}</p>
        <nav aria-label={T('Pantallas', 'Screens')}>{pestanas.map(boton)}<span className="barra-corte" aria-hidden="true" />{herramientas.map(boton)}</nav>
        <div className="barra-lado">
          <button type="button" onClick={() => setModalAbierto(true)}>{configurado && perfil.nombre ? perfil.nombre : T('Marca', 'Brand')}</button>
          <div className="barra-idioma" role="group" aria-label={T('Idioma', 'Language')}>{[['en', 'English'], ['es', 'Español']].map(([codigo, nombre]) => <button type="button" key={codigo} lang={codigo} aria-pressed={idioma === codigo} aria-label={nombre} onClick={() => cambiarIdioma(codigo)}>{codigo.toUpperCase()}</button>)}</div>
        </div>
      </div>
    </header>
    <div className="app-container">
      {!planificador && <div className="pl-encabezado"><div>
        <h1>{pantalla === 'tendencias' ? T('Fuentes y tendencias', 'Sources and trends') : T('Revisa una pieza antes de publicarla', 'Check a post before it goes out')}</h1>
        <p>{pantalla === 'tendencias' ? T('Busca referencias y llévalas a tu estrategia.', 'Find references and bring them into your strategy.') : T('Sube la imagen y el texto para comprobar que respetan la marca.', 'Upload the image and text to check they follow the brand.')}{idioma === 'en' && ' This screen is in Spanish for now.'}</p>
      </div></div>}

      {!configurado && pantalla === 'revision' && (
        <div className="bienvenida">
          <div className="bienvenida-icono">
            <Icono nombre="chispa" tamano={22} />
          </div>
          <div className="bienvenida-texto">
            <h2>Primero, enséñale tu marca</h2>
            <p>
              Sube algunas publicaciones o tu manual de marca y la herramienta aprenderá tus colores, tipografías y tono.
              Toma unos 2 minutos.
            </p>
          </div>
          <button type="button" className="btn-guardar" onClick={() => setModalAbierto(true)}>
            Configurar mi marca
          </button>
        </div>
      )}

      {import.meta.env.DEV && import.meta.env.API_REMOTA_DESARROLLO && <p className="marketing-nota" role="status">Modo local conectado a producción: las consultas y campañas usan el mismo servidor que la web.</p>}
      <main hidden={!planificador}>
        <Suspense fallback={<p role="status">{T('Cargando…', 'Loading…')}</p>}>
          <AgenteTscp vista={planificador ? pantalla : 'semana'} onVista={ir} perfil={perfil} comportamiento={comportamiento} contexto={contextoMarketing} onConfigurar={() => setModalAbierto(true)} onActualizarMarca={nuevoPerfil => handleGuardar({ perfil: nuevoPerfil, comportamiento })} onRevisarTexto={texto => { setBorrador({ texto, id: Date.now() }); setResultado(null); setError(null); ir('revision'); }} />
        </Suspense>
      </main>
      <div hidden={pantalla !== 'tendencias'}>
        {visitadas.includes('tendencias')&&<Suspense fallback={<p role="status">Cargando fuentes…</p>}>
        <Tendencias perfil={perfil} onPlanificar={entrada => { const contexto=typeof entrada==='string'?{texto:entrada}:entrada; if (contexto?.texto?.trim()||contexto?.referencias?.length) setContextoMarketing({...contexto,id:Date.now()}); setPantalla('estrategia'); }} onUsar={texto => { setBorrador({ texto, id: Date.now() }); setPantalla('revision'); setResultado(null); setError(null); }} />
        <ConexionesApis />
        </Suspense>}
      </div>
      <div className="main-grid" hidden={pantalla !== 'revision'}>
        <section aria-label="Publicación a revisar">
          {visitadas.includes('revision')&&<Suspense fallback={<p role="status">Cargando revisión…</p>}><FormularioPublicacion
            borrador={borrador}
            configuracion={configuracion}
            onEvaluacionExitosa={data => {
              setResultado(data);
              setError(null);
            }}
            onEvaluacionError={handleEvaluacionError}
            cargando={cargando}
            setCargando={setCargando}
          /></Suspense>}
        </section>

        <section aria-label="Resultado de la revisión">
          <ResultadoFeedback resultado={resultado} error={error} cargando={cargando} />
        </section>
      </div>

      {modalAbierto && (
        <Suspense fallback={<p role="status">Cargando configuración…</p>}>
        <ConfiguracionModal
          configuracion={configuracion}
          configurado={configurado}
          onCerrar={() => setModalAbierto(false)}
          onGuardar={handleGuardar}
          onRestablecer={handleRestablecer}
        />
        </Suspense>
      )}

      {solicitudCodigo && (
        <CodigoAccesoModal
          mensaje={solicitudCodigo.mensaje}
          onConfirmar={responderCodigo}
          onCancelar={() => responderCodigo(null)}
        />
      )}
      <footer className="pie-informativo" aria-label={T('Enlaces informativos', 'Information links')}>
        <a href="/privacidad">{T('Política de privacidad', 'Privacy policy')}</a>
        <a href="/eliminacion-de-datos">{T('Eliminación de datos', 'Data deletion')}</a>
      </footer>
    </div>
    </ContextoIdioma.Provider>
  );
}
