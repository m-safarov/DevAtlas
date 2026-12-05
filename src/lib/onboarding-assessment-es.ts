const output = '¿Qué muestra este código?';
const state =
  '¿Por qué console.log(count) muestra el valor anterior justo después de setCount(count + 1) en el mismo manejador?';
const key = '¿Para qué se usa key={item.id} en una lista?';
const nextRender = 'El nuevo valor estará disponible en el siguiente renderizado';
const awaitState = 'Hay que usar await con setCount';
const bug = 'Es un error de React sin corregir';
const identify = 'React puede identificar qué elemento cambió';
const click = 'Sin esa clave no funcionará onClick';
const css = 'Para asignar estilos CSS distintos a cada elemento';

// A question followed by its translated options, in the order used by the placement bank.
// Omitted option translations retain the original code, tag or number.
export const ASSESSMENT_ES: Record<string, [string, ...string[]]> = {
  'fe-1a': ['¿Qué etiqueta enlaza con otra página?'],
  'fe-1b': [
    '¿Qué hace .card { display: flex; } con los elementos dentro de .card?',
    'Los coloca en una fila',
    'Los oculta',
    'Pone su texto en negrita',
  ],
  'fe-2a': [output],
  'fe-2b': [output],
  'fe-3a': [state, nextRender, awaitState, bug],
  'fe-3b': [key, click, css, identify],
  'be-1a': ['¿Qué método HTTP suele crear un registro nuevo?'],
  'be-1b': [
    '¿Qué significa una respuesta 404?',
    'No se encontró el recurso solicitado',
    'El servidor se cayó',
    'La solicitud se completó correctamente',
  ],
  'be-2a': ['¿Qué devuelve GET /users/7?'],
  'be-2b': [
    '¿Qué cuenta esta consulta?',
    'El importe total de los pedidos pagados',
    'La lista completa de pedidos impagados',
    'El número de pedidos pagados',
  ],
  'be-3a': [
    '¿Por qué se guarda un hash bcrypt de una contraseña en lugar del texto?',
    'Una filtración de la base de datos no expone directamente las contraseñas',
    'El hash ocupa menos espacio',
    'El inicio de sesión es más rápido',
  ],
  'be-3b': [
    'Dos solicitudes intentan comprar la última unidad a la vez. ¿Cómo evitas venderla dos veces?',
    'Ocultar el botón de compra en la interfaz',
    'Hacer una actualización atómica: UPDATE … WHERE stock > 0',
    'Añadir setTimeout antes de la compra',
  ],
  'mo-1a': [output],
  'mo-1b': [output, 'undefined', '{ name: "Сара" }', 'Сара'],
  'mo-2a': [state, awaitState, nextRender, bug],
  'mo-2b': [key, identify, click, css],
  'mo-3a': ['¿Qué sustituye a <div> en React Native?'],
  'mo-3b': [
    'En React Native, escribir texto directamente dentro de <View> causa un error. ¿Por qué?',
    'El texto debe estar dentro de <Text>',
    '<View> solo admite imágenes',
    'El texto debe empezar con mayúscula',
  ],
  'da-1a': ['¿Cuál es la media de 2, 4, 6 y 8?'],
  'da-1b': [
    '¿Qué gráfico permite comparar mejor las ventas de cinco ciudades?',
    'Un gráfico de barras',
    'Un diagrama de dispersión sin etiquetas',
    'Una tabla de cinco cifras sin encabezados',
  ],
  'da-2a': [output],
  'da-2b': [
    '¿Qué muestra esta consulta?',
    'El total de usuarios',
    'El número de usuarios de cada ciudad',
    'Una lista de ciudades sin cifras',
  ],
  'da-3a': [
    'Sueldos de 3, 3, 4, 4 y 100 mil. ¿Qué valor representa mejor un sueldo típico?',
    'La mediana: 4',
    'La media: 22,8',
    'El máximo: 100',
  ],
  'da-3b': [output],
  'de-1a': [
    '¿Qué haces antes de diseñar una maqueta detallada?',
    'Elegir animaciones de transición',
    'Dibujar un esquema sencillo',
    'Encargar un logotipo',
  ],
  'de-1b': [
    '¿Qué problema tiene el texto gris #AAAAAA sobre fondo blanco?',
    'El contraste es bajo y dificulta la lectura',
    'El gris está prohibido en la web',
    'Ninguno',
  ],
  'de-2a': [
    'Cuatro de cinco personas no encontraron el botón de pago. ¿Qué haces?',
    'Nada, cinco personas son pocas',
    'Hacer que el botón parpadee',
    'Averiguar el motivo, hacer un cambio y volver a probar',
  ],
  'de-2b': ['¿Qué tamaño es adecuado como referencia para un botón táctil en móviles?'],
  'de-3a': [
    'Una persona pide un botón de exportación. ¿Qué haces primero?',
    'Preguntar qué necesita conseguir con la exportación',
    'Añadir el botón de inmediato',
    'Rechazarlo porque no es una tarea de diseño',
  ],
  'de-3b': [
    '¿Por qué un equipo de cinco diseñadores crea un sistema de diseño?',
    'Para mejorar su portafolio',
    'Para compartir componentes y reglas',
    'Para prescindir de desarrolladores',
  ],
  'bu-1a': [
    'Los ingresos son de 10.000 somonis y los costes de 7.000. ¿Cuál es el beneficio?',
    '17.000',
    '7.000',
    '3.000',
  ],
  'bu-1b': [
    '¿Quién es el cliente objetivo?',
    'Un grupo cuyo problema resuelve el producto',
    'Todo el mundo en la ciudad',
    'Las amistades y la familia del dueño',
  ],
  'bu-2a': ['Un anuncio tuvo 1.000 impresiones y 50 clics. ¿Cuál es el CTR?'],
  'bu-2b': ['De 200 visitantes, 10 hicieron una compra. ¿Cuál es la tasa de conversión?'],
  'bu-3a': [
    'Captar a un cliente cuesta 20 somonis (CAC) y deja un beneficio de 15 durante toda la relación (LTV). ¿Qué puedes concluir?',
    'Se pierde dinero: captar cuesta más de lo que aporta el cliente',
    'Es rentable porque siguen llegando clientes',
    'Las dos cifras no guardan relación',
  ],
  'bu-3b': [
    '¿Cómo compruebas la demanda antes de desarrollar el producto?',
    'Preguntar a tus amistades si lo comprarían',
    'Lanzar una página o preventa y medir acciones reales',
    'Construir primero todo el producto',
  ],
};
