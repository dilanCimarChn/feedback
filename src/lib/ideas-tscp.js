// Repertorio editorial por pilar (sección 4.2 del flujo). Cada entrada: [tema, mensaje de una frase].
export const [DESCUBRIR, CASOS, VALOR, EQUIPO, UNIRSE] = ['Discover the Platform', 'Success Stories', 'Why Join', 'Behind the Project', 'Join Now'];

export const ETAPA_PILAR = { [DESCUBRIR]: 'Awareness', [CASOS]: 'Consideration', [VALOR]: 'Consideration', [EQUIPO]: 'Awareness', [UNIRSE]: 'Conversion' };

// Tres ideas semanales. Mes 1: predomina Awareness; mes 2: Consideration; mes 3: Conversion (paso 5 del flujo).
export const MEZCLA_MENSUAL = [
  [DESCUBRIR, EQUIPO, DESCUBRIR, DESCUBRIR, VALOR, EQUIPO, DESCUBRIR, CASOS, DESCUBRIR, EQUIPO, VALOR, UNIRSE],
  [CASOS, VALOR, DESCUBRIR, CASOS, VALOR, EQUIPO, VALOR, CASOS, UNIRSE, CASOS, VALOR, CASOS],
  [UNIRSE, CASOS, UNIRSE, VALOR, UNIRSE, UNIRSE, CASOS, UNIRSE, UNIRSE, UNIRSE, VALOR, UNIRSE],
];

export const ESTRUCTURA_PILAR = {
  [DESCUBRIR]: ['Abrir con el problema que reconoce el público.', 'Explicar qué hace TSCP con un ejemplo sencillo.', 'Cerrar con un solo paso para conocer más.'],
  [CASOS]: ['Presentar la organización y su necesidad, con autorización.', 'Mostrar qué se movilizó y con quién.', 'Dar el resultado comprobado y su fuente.', 'Invitar a una acción.'],
  [VALOR]: ['Plantear la situación de hacerlo en solitario.', 'Comparar con trabajar dentro de la red, sin exagerar.', 'Proponer una acción.'],
  [EQUIPO]: ['Mostrar a una persona o una decisión del proyecto.', 'Explicar por qué importa para el público.', 'Enlazar con la misión.'],
  [UNIRSE]: ['Decir el beneficio en la primera línea.', 'Mostrar los pasos para participar.', 'Cerrar con un único llamado a la acción.'],
};

export const IDEAS_TSCP = {
  ong: {
    [DESCUBRIR]: [
      ['What is TSCP? En menos de un minuto', 'TSCP conecta excedentes y capacidad logística con las organizaciones que los necesitan.'],
      ['Cómo funciona el marketplace, paso a paso', 'Creas una cuenta, publicas tu necesidad y la red ayuda a encontrar apoyo.'],
      ['The Second Supply Chain: la idea detrás', 'Hay una segunda cadena de suministro: la que mueve capacidad sin usar hacia necesidades humanas.'],
      ['No falta ayuda, falta coordinación', 'El problema no siempre es la escasez, sino la visibilidad y la coordinación.'],
      ['Cuatro tipos de apoyo para tu ONG', 'Logística, tecnología, capacitación y consultoría en un mismo lugar.'],
      ['Just 1%: qué cambiaría', 'Si solo el 1% de la capacidad logística mundial se dedicara a ayuda humanitaria, el mundo cambiaría.'],
      ['See, Assess, Match, Mobilize, Measure', 'Cinco pasos para llevar el recurso correcto al lugar correcto.'],
    ],
    [CASOS]: [
      ['De la necesidad a la entrega: un caso real', 'Así se resolvió una necesidad concreta gracias a la red.'],
      ['Una ONG cuenta su experiencia', 'La voz de una organización que ya trabajó con la red.'],
      ['Antes y después de una coordinación logística', 'Qué cambió cuando la organización dejó de resolverlo sola.'],
      ['El socio que hizo posible la entrega', 'Detrás de cada entrega hay un socio que puso su capacidad.'],
      ['Un caso en tres datos', 'Necesidad, movilización y resultado, explicados con datos comprobados.'],
      ['Lo que aprendimos de un envío difícil', 'Los obstáculos reales también enseñan a coordinar mejor.'],
      ['Una coalición, varias organizaciones', 'Un solo contacto puede abrir la puerta a toda una red.'],
      ['Pregunta a una ONG de la red', 'Las dudas más comunes, respondidas por quien ya pasó por ahí.'],
    ],
    [VALOR]: [
      ['Buscar proveedor solo o con una red', 'Con la red no empiezas de cero cada vez que necesitas apoyo.'],
      ['Señales de que tu ONG necesita apoyo logístico', 'Si cada envío se vuelve una urgencia, es momento de pedir apoyo.'],
      ['Equipo pequeño, necesidad grande', 'Una organización pequeña también puede buscar apoyo especializado.'],
      ['Qué mirar antes de unirse a una plataforma', 'Elegibilidad, costo, proceso y respaldo: preguntas que conviene hacer.'],
      ['El costo oculto de coordinar por correo', 'El tiempo que se va en coordinar es tiempo que no llega a la comunidad.'],
      ['Prepararse antes de la emergencia', 'La coordinación que se construye antes es la que responde a tiempo.'],
      ['Más que donaciones: conocimiento', 'A veces lo que falta no es un producto, sino alguien que sepa cómo moverlo.'],
      ['Para redes y federaciones', 'Una alianza puede acercar apoyo a todas las organizaciones miembro.'],
    ],
    [EQUIPO]: [
      ['Por qué nació The Supply Chain Project', 'La historia de una idea: conectar lo que sobra con lo que falta.'],
      ['Conoce al equipo', 'Las personas que conectan recursos con organizaciones.'],
      ['Un día coordinando la red', 'Qué pasa entre que una ONG pide apoyo y alguien responde.'],
      ['Quiénes forman la red', 'Transportistas, almacenes, proveedores y profesionales con un mismo propósito.'],
      ['Cómo medimos el impacto', 'Medir es parte del trabajo: qué se movió, a dónde y para quién.'],
    ],
    [UNIRSE]: [
      ['Únete en tres pasos', 'Crea tu cuenta, cuenta qué necesitas y conecta con la red.'],
      ['Publica tu primera necesidad', 'Un pequeño paso: escribe qué necesita tu organización y para cuándo.'],
      ['Checklist para registrar tu ONG', 'Ten esto a mano y el registro será más sencillo.'],
      ['¿Tu ONG cumple los requisitos?', 'Consulta la elegibilidad antes de empezar.'],
      ['Tres dudas antes de registrarse', 'Cómo funciona, quién puede entrar y qué cuesta, con respuestas claras.'],
      ['Presenta TSCP a tu dirección', 'Comparte esta información con quien toma la decisión en tu organización.'],
      ['Tu próxima necesidad logística', '¿Qué tendrás que mover en los próximos 90 días? Empieza hoy.'],
      ['Invita a otra organización', 'Si conoces una ONG que lo necesita, compártele este paso.'],
      ['Lo que viene después del registro', 'Qué ocurre una vez que tu organización crea su cuenta.'],
      ['Resuelve tus dudas en 20 minutos', 'Una conversación breve con el equipo aclara si la red es para ti.'],
    ],
  },
  voluntario: {
    [DESCUBRIR]: [['Qué es TSCP y a quién ayuda', 'TSCP conecta recursos y capacidad logística con organizaciones que los necesitan.'], ['Dónde entra un voluntario', 'Tu tiempo y tu experiencia también son un recurso que hace falta.'], ['No falta ayuda, falta coordinación', 'Coordinar mejor permite que lo que ya existe llegue a quien lo necesita.']],
    [CASOS]: [['Una persona voluntaria cuenta su experiencia', 'Así aportó su experiencia a una necesidad real.'], ['De una habilidad a una entrega', 'Cómo una habilidad concreta ayudó a resolver un problema.'], ['Lo que cambia con unas horas', 'El aporte de un voluntario, contado con datos comprobados.']],
    [VALOR]: [['Ayudar solo o con una red', 'En red, tu aporte puede llegar a donde hace falta.'], ['Habilidades que hacen falta', 'Logística, tecnología, capacitación: distintas formas de aportar.'], ['Presenta TSCP en tu organización', 'Puedes abrir la puerta para que tu organización conozca la red.']],
    [EQUIPO]: [['Por qué nació el proyecto', 'La historia de una idea: conectar lo que sobra con lo que falta.'], ['Conoce al equipo', 'Las personas con las que trabajarías.'], ['Cómo se organiza el trabajo', 'Qué pasa desde que alguien pide apoyo.']],
    [UNIRSE]: [['Da el primer paso como voluntario', 'Cuéntanos qué sabes hacer y cuánto tiempo tienes.'], ['Resuelve tus dudas en una llamada', 'Conversa con el equipo antes de comprometerte.'], ['Comparte TSCP con tu organización', 'Reenvía esta información a quien toma las decisiones.'], ['Qué ocurre después de escribirnos', 'Los pasos que siguen a tu primer contacto.']],
  },
  empresa: {
    [DESCUBRIR]: [['Qué es TSCP y cómo participa una empresa', 'TSCP conecta la capacidad que no usas con organizaciones que la necesitan.'], ['The Second Supply Chain', 'Tu capacidad sin usar puede mover ayuda.'], ['Just 1%: qué puede aportar tu empresa', 'Una pequeña parte de tu capacidad logística puede tener otro uso.']],
    [CASOS]: [['Una empresa cuenta su colaboración', 'Qué aportó, a quién llegó y qué resultado se comprobó.'], ['De excedente a recurso', 'El recorrido de un excedente hasta una organización.'], ['El socio detrás de la entrega', 'La capacidad de un socio hizo posible el envío.']],
    [VALOR]: [['Excedentes: costo o impacto', 'Lo que hoy ocupa espacio puede resolver una necesidad.'], ['Colaborar solo o con una red', 'La red ayuda a encontrar a quién le sirve lo que ofreces.'], ['Formas de aportar', 'Bienes, transporte, almacenamiento, tecnología o conocimiento.']],
    [EQUIPO]: [['Por qué nació el proyecto', 'La historia de una idea: conectar lo que sobra con lo que falta.'], ['Conoce al equipo', 'Las personas que coordinan la colaboración.'], ['Cómo medimos el impacto', 'Qué se movió, a dónde y para quién.']],
    [UNIRSE]: [['Propón una colaboración', 'Cuéntanos qué capacidad podría aportar tu empresa.'], ['Agenda una llamada de 20 minutos', 'Revisa las opciones de colaboración con el equipo.'], ['Solicita el paquete informativo', 'Cómo funciona y qué se necesita para participar.'], ['Tu próximo excedente', 'Antes de descartarlo, pregúntanos si alguien lo necesita.']],
  },
};
