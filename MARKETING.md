# Planificador TSCP · Uso de marketing

La pantalla principal organiza el trabajo semanal del equipo. El diagnóstico y la guía de los pasos 0 y 1 están en **Estrategia**. La herramienta redacta borradores que una persona aprueba; no produce diseños, no publica y no envía mensajes.

## Trabajo semanal

| Pantalla | Para qué sirve |
| --- | --- |
| Semana | Siguiente paso y publicaciones de cada día |
| Calendario | Vista mensual, descarga en CSV y `.ics` con los textos aprobados o en borrador |
| Resultados | Datos por anotar, hallazgos, prueba de horarios y resumen semanal |
| Estrategia | Configuración de la campaña, mensaje, segmentos, referentes y guía |

**Redacción.** `POST /api/redactar-pieza` escribe cada publicación según red, formato, público y tono de marca. Parte de lo que ofrece TSCP y no debe afirmar precios, verificación, resultados ni alianzas sin confirmar. Cuando detecta una afirmación de ese tipo lo intenta de nuevo y, si persiste, muestra el aviso «Confirma antes de publicar». Los datos que faltan quedan como huecos entre corchetes y bloquean la aprobación.

**Casos de éxito.** Se entrega una plantilla con los datos que debe aportar el equipo. La IA solo interviene después, para mejorar la redacción de esos hechos.

**Alcance.** «Para que la vea más gente» aparece en cada publicación y combina tres ayudas:

- *Lo que publica el sector:* organizaciones que trataron el mismo tema en el último mes y un ejemplo con enlace. Si no hay coincidencia, no se muestra. El borrador lo usa como ángulo, sin copiarlo ni citar a esa organización.
- *Hashtags:* salen de un catálogo propio por tema, público y fecha señalada (`src/lib/alcance-tscp.js`, editable por marketing). Se ordenan por sus usos de los últimos siete días en Mastodon, porque Instagram, LinkedIn, Facebook y TikTok no ofrecen ese dato sin permisos. Es una referencia, no una medición de esas redes.
- *Revisión del texto:* primera línea visible en el móvil, palabras de búsqueda y cantidad de hashtags. Instagram admite cinco desde diciembre de 2025; los máximos de las demás redes y los caracteres visibles son criterios aproximados.

Las tendencias se renuevan solas cada dos días al abrir la aplicación, sin cambiar los temas ni las horas del plan. Ninguna sugerencia garantiza más visualizaciones.

**Aprendizaje.** Se comparan publicaciones con resultados anotados. Un hallazgo aparece con al menos tres publicaciones por opción y una diferencia del 15 %. «Probar dos horarios» alterna semanas durante ocho semanas. Son diferencias observadas en muestras pequeñas, no pruebas de causa.

## Paso 0 · Configuración

Los campos iniciales son destinatario (ONG, voluntario o empresa; ONG es el valor inicial, según el flujo de marketing), descripción del objetivo, fecha de inicio y duración. Los cuatro canales propuestos son LinkedIn, Instagram, Facebook y TikTok, y se pueden seleccionar por campaña.

La duración mínima es un día y la máxima un año, hasta 366 días. Se puede introducir en días, semanas o meses; por defecto son tres meses. El período se calcula en el servidor, sin delegar fechas a la IA.

**Marca, lenguaje y contexto** reutiliza el perfil guardado. Permite revisar misión, vocabulario, lenguaje del copy por canal, idioma y zona horaria. La misión inicial procede del brief TSCP y debe confirmarla marketing; las palabras inferidas del perfil no se convierten automáticamente en vocabulario aprobado. La confirmación humana queda separada del análisis de IA.

El manual PDF admite hasta 2 MiB. Se analiza mediante la ruta de marca existente y se conservan los campos extraídos, nombre y fecha del manual. No se guarda el PDF original en el navegador. Si la misión o el vocabulario no están expresamente indicados, su extracción queda vacía y el equipo los completa o valida.

La configuración y el diagnóstico utilizan `agente-feedback:tscp:v2` en `localStorage`; los textos, estados y resultados de cada publicación, `agente-feedback:tscp-seguimiento:v1`. Así, preparar un plan nuevo no borra el trabajo hecho. Las campañas y perfiles anteriores permanecen en sus claves. Cambiar la configuración no modifica el diagnóstico ya obtenido: la pantalla y sus descargas conservan la consulta anterior y avisan que hay cambios pendientes.

## Paso 1 · Diagnóstico

**Referentes para el diagnóstico** permite configurar hasta tres candidatos por canal. Al generar se completan automáticamente los perfiles iniciales desde un catálogo contrastado con sitios oficiales: Good360, TechSoup y charity: water para LinkedIn, Instagram y Facebook. En TikTok se proponen American Red Cross, Doctors Without Borders y UNICEF, porque no se localizaron perfiles oficiales de los dos candidatos iniciales. La sustitución y su procedencia quedan visibles. Se preservan los perfiles y observaciones manuales del equipo. Localizar un perfil no significa haber leído sus métricas.

| Canal | Lectura de competencia |
| --- | --- |
| Instagram | Business Discovery de una cuenta profesional identificada, con el acceso aprobado que requiera Meta; seguidores y hasta diez publicaciones |
| Facebook | Perfil y hasta diez posts de una página externa, con ID y `FACEBOOK_PUBLIC_ACCESS_TOKEN`; no reutiliza el token de la página propia |
| LinkedIn | Enlaces y observaciones aportadas por el equipo; el conector de organización propia no se presenta como competencia |
| TikTok | Enlaces y observaciones aportadas por el equipo; no se presume acceso externo por tener un token de la cuenta propia |

Las cuentas para pruebas y los permisos deben obtenerse por los flujos oficiales. Un enlace, nombre o token guardado no acredita una consulta correcta. Configuración en [CONFIGURAR_REDES.md](CONFIGURAR_REDES.md).

Cada referente puede incluir seguidores observados, fecha de observación y hasta diez publicaciones aportadas como JSON. Los datos manuales se identifican como aportados por el equipo. El servidor no descarga las URLs arbitrarias recibidas: solo consulta los endpoints oficiales admitidos.

El diagnóstico muestra seguidores, publicaciones por semana en la muestra y reacciones medias cuando existen. Un dato desconocido queda sin dato; cero significa un conteo observado de cero. Likes y comentarios permanecen separados de reacciones. La frecuencia se calcula sobre publicaciones fechadas de una muestra limitada; no representa el histórico completo ni la eficacia del referente.

El resultado contiene:

- Estado, identificación, métricas y fuentes por referente y canal.
- Qué considerar en CTA, tipo de contenido y canal, con evidencia o una hipótesis explícita.
- Segmentos con necesidad, objetivo, canal y tono propuesto.
- Mensaje estratégico central, tres apoyos por validar y variantes por segmento.
- Una sugerencia por canal con tema, formato, idea de contenido, gancho, copy de ejemplo, CTA, estructura y hashtags temáticos. Son borradores pendientes de revisión, con referencias al brief o al texto observado; no acreditan rendimiento ni popularidad.
- Datos, accesos y decisiones pendientes.

Gemini recibe el brief y un catálogo de fuentes. El servidor valida los IDs citados, los canales y referentes utilizados; las métricas se obtienen de los datos, nunca de la respuesta del modelo. No se declara observado el contenido de una publicación cuyo texto no se recibió. Si la IA falla o devuelve una estructura inválida, se conservan las observaciones y la guía estratégica queda pendiente.

En paralelo se buscan referencias temáticas con las APIs disponibles: YouTube, RSS de Google Trends y acceso externo autorizado de Instagram, Facebook y TikTok Discovery. YouTube busca ejemplos de captación o colaboración sin límite de antigüedad y conserva sus fechas; no se presentan como tendencias recientes ni se presupone haber visto el video o una transcripción. El radar conserva su filtro reciente independiente. Trends aporta solo coincidencias temáticas. TikTok Discovery aporta términos, no publicaciones. Estas fuentes alimentan enfoques y sugerencias, con enlaces y origen visibles, aunque otras APIs fallen. Los perfiles localizados y las métricas disponibles se cuentan por separado; los resultados de YouTube no completan perfiles de Instagram. Al renovar las credenciales, las consultas habilitadas se activan automáticamente al preparar un nuevo diagnóstico y la caché se invalida por cambio de acceso.

## Cronograma orientativo y paso 2

La guía incluye un cronograma provisional mientras Marketing define el workflow. Utiliza como propuesta inicial la frecuencia del PDF: Instagram tres, LinkedIn dos, Facebook dos y TikTok dos salidas por semana completa, filtrando los canales seleccionados. LinkedIn toma dos de las dos a tres propuestas; esta elección requiere confirmación de marketing.

La sección 4.3 fija cantidades, no días. El sistema elige los tres días con más interacción para el conjunto de canales y, dentro de ellos, la hora de cada red. Parte de las ventanas publicadas por Sprout Social 2026 (datos de ONGs para Instagram, LinkedIn y Facebook; generales para TikTok). La respuesta de cuentas comparables en Bluesky ajusta la hora sin salir de esa ventana. Dos redes no coinciden en la misma hora. Cada salida incluye una hora alternativa para comparar.

Las horas son locales de la audiencia, en la zona horaria de la campaña. Si una fecha cae en feriado nacional, la salida pasa a otro día de la misma semana y queda avisada.

El cronograma aplica estas reglas del flujo:

- **Nueve campos** de la sección 4.4, con sus valores permitidos. Se añaden hora, pilar y enlace UTM.
- **Etapas:** predomina Awareness el primer mes, Consideration el segundo y Conversion el tercero.
- **Una idea por día de publicación,** adaptada a las redes de ese día: unas tres ideas por semana en lugar de nueve piezas distintas.
- **Apertura con «What is TSCP?»,** la prioridad del paso 9. Después entran los temas que la IA propone a partir de las tendencias y el repertorio de `src/lib/ideas-tscp.js`.
- **Casos de éxito:** la IA no los propone; quedan marcados hasta contar con un caso real y autorizado.

Los temas de la IA deben citar una fuente consultada y se descartan si prometen gratuidad, costos o garantías. Aun así requieren revisión. El texto de cada salida se redacta desde Semana o Calendario. Se descarga en CSV y en `.ics`. Las fuentes y sus límites están en [REDES_SOCIALES.md](REDES_SOCIALES.md).

Los días y horas son un punto de partida: los estudios no coinciden entre sí y ninguno mide la audiencia de TSCP. Tras unas cuatro semanas conviene sustituirlos por las estadísticas propias.

La guía de email incluye cinco estructuras de contacto en los días relativos 0, 3, 7, 13 y 20, con objetivos y condiciones. No son correos redactados ni programados. Antes de ampliar esa función, marketing debe acordar destinatarios, contenido esperado, responsable, enlaces y condiciones de salida y baja.

El paso 2 debe aclarar cómo comienza el trabajo después de aprobar el diagnóstico, los casos de uso y resultados esperados, la frecuencia definitiva, las entregas y sus responsables. La interfaz conserva estas decisiones como pendientes y no ejecuta el workflow por su cuenta.

## Entrega y herramientas de apoyo

**Descargar diagnóstico JSON** conserva configuración, referentes, observaciones, estrategia y guía. **Descargar guía Markdown** prepara una entrega legible con las métricas, fuentes y pendientes. Las descargas corresponden a la consulta mostrada, aunque luego se edite la configuración.

**Conexiones y APIs**, dentro de Fuentes, consulta `POST /api/estado-apis`: muestra los nombres de variables requeridas, presentes y faltantes del backend activo y la documentación oficial. No devuelve sus valores ni realiza consultas externas. Tener configuración no significa contar con permisos, cuota o acceso comprobados. Para comprobar fuentes se utiliza el radar; Gemini se comprueba al generar el diagnóstico. Si falla, se muestra una causa controlada y se conservan las observaciones.

**Fuentes y tendencias** conserva Google Trends, YouTube, Instagram por hashtag y las demás fuentes disponibles como apoyo. Una tendencia temática no sustituye el diagnóstico de una organización competidora. **Revisar una pieza** compara una imagen y su texto con la marca; se puede abrir con el texto de una publicación.

Los módulos anteriores de generación y almacenamiento de calendarios se conservan para compatibilidad con datos y APIs existentes; no son la pantalla principal del agente ni se invocan al preparar este diagnóstico. El almacenamiento compartido previo se documenta en [CALENDARIO_EQUIPO.md](CALENDARIO_EQUIPO.md).

## Implementación y comprobación

- Modelo y guía: `src/lib/agente-tscp.js`.
- Cronograma: `src/lib/cronograma-tscp.js`; horarios: `src/lib/horarios-tscp.js`; repertorio: `src/lib/ideas-tscp.js`.
- Interfaz: `src/components/AgenteTscp.jsx` reúne `SemanaTscp`, `CalendarioTscp`, `ResultadosTscp`, `EstrategiaTscp` y el panel `PiezaTscp`.
- Idioma: `src/lib/idioma.js` y `useIdioma.js`; repertorio en inglés: `src/lib/ideas-tscp-en.js`.
- Seguimiento: `src/lib/seguimiento-tscp.js` y `useSeguimientoTscp.js`; aprendizaje: `src/lib/aprendizaje-tscp.js`.
- Redacción: `POST /api/redactar-pieza`, con reglas en `api/_lib/redaccion-tscp.js`.
- Endpoint: `POST /api/diagnostico-tscp`, protegido mediante el código de acceso existente.
- Diagnóstico y validación: `api/_lib/diagnostico-tscp.js`.
- Identificación inicial: `api/_lib/perfiles-referentes-tscp.js`; referencias temáticas: `api/_lib/referencias-automaticas.js`; tendencias sin claves: `api/_lib/tendencias-abiertas.js`.

`npm test` cubre fechas, límites, selección de canales, referencias, métricas ausentes, acceso, fuentes inventadas, fallos parciales y guía sin piezas finales con proveedores simulados. `npm run build` compila el cliente. Las pruebas no acreditan permisos actuales de Meta ni calidad editorial de una campaña real.

Referencia de diseño: [p-tscp, revisión 908d226](https://github.com/adrianbutsos/p-tscp/tree/908d22665b28c79255104512b37c0dff37ae23fe). El diagnóstico adapta la separación entre benchmarking, estrategia y propuesta creativa, las fuentes con identificador, URL, fecha y estado, y las entregas con idea, CTA y estructura para producción. Los componentes, esquemas, dependencias e infraestructura del repositorio de referencia no forman parte de esta aplicación. Las frecuencias proceden del flujo de marketing de TSCP.
