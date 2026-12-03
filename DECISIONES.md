# Decisiones

Decisiones tomadas durante el desarrollo de la demo de ESS Planner, con el motivo de cada una.

## Sobre el encargo

1. **El encargo llegó cortado.** El texto termina en "Tutor: Lista de sus alumnos (unos 6-8 en la demo)". No tengo lo que se pedía para el resto del tutor, la familia ni coordinación. He definido esas funciones con lo más razonable para enseñar el producto (puntos 14 a 17). Si hay un texto completo, conviene contrastarlo.
2. **Instagram no se ha consultado.** Bloquea el acceso automático sin sesión (igual que en la auditoría). El estilo sale solo de la web.

## Estilo

3. **Colores y tipografías reales.** Están sacados de las variables de su hoja de estilos (`--color-grafito`, `--color-coral-600`, `--font-titular`…), no estimados a ojo. Montserrat y Karla son libres, así que se usan tal cual, servidas desde el propio proyecto y no desde Google.
4. **Áreas:** Deporte = coral (su color de botón), Educación = grafito (su color de texto), Residencia = amarillo (su color de las horas en "A day at ESS"). Todas pasan WCAG AA y llevan icono, para no depender solo del color.
5. **Verde para "Aprobada".** ESS no tiene verde en su paleta. Lo añado (apagado, `#2F6B4F`) porque un "aprobado" necesita una señal inequívoca.
6. **Rosa más oscuro para "Propuesta de otro horario".** Su `rosa-700` no llega a AA sobre fondo claro (4,05 : 1). Uso `#A3404F` (5,21 : 1).
7. **Logotipo.** Al principio, sin logo (hueco configurable en `src/config/brand.ts`). El 1-12-2026, a petición de Juan, se añadió el logo de ESS (portada y cabecera) y su icono del sol (icono de la app y de la pestaña), tomados de ess.school. Para quitarlo: `logoUrl: null` en `src/config/brand.ts`.
8. **Fotos de Unsplash descargadas al proyecto**, no enlazadas, para que la demo no dependa de un servicio externo. Unsplash bloquea las búsquedas automáticas, así que las elegí por identificador y las revisé una a una. Su licencia no exige atribución; aun así, la guía de estilo lista el origen de cada una.
9. **Sombras casi inexistentes**, como en su web: se separa con bordes finos y cambios de fondo. Solo los paneles flotantes llevan una sombra suave.

## Producto

10. **Datos relativos a la semana actual.** Los datos de ejemplo se generan a partir del lunes de la semana en curso. Si la demo se abre otra semana, todo se desplaza para que siempre haya actividad "esta semana" y "la próxima", sin perder lo que se haya hecho.
11. **Una franja libre** es una hora en la que (a) el alumno no tiene nada en su calendario, (b) el profesional trabaja ese día y a esa hora, (c) el profesional no tiene otra cita y (d) faltan al menos 2 horas. Las horas de llegada a la residencia no cuentan como ocupadas. Las franjas van cada 30 minutos.
12. **Duración de las citas:** psicólogo 60 min, nutricionista 45, fisio 45, refuerzo 60, tutoría académica 30.
13. **Profesional asignado automáticamente** según el servicio. En refuerzo, según la asignatura (Andrés: Matemáticas, Física y Química; Sarah: Inglés y Español). La tutoría académica la da el tutor del alumno.
14. **Tutor:** bandeja con las solicitudes pendientes (aprobar una de las franjas propuestas, proponer otra hora o rechazar con motivo obligatorio), cancelaciones por revisar, tarjetas de alumnos por deporte (como las tarjetas de su web), calendario de cada alumno, agendar cita directa y crear horarios fijos semanales. Al aprobar, se avisa también a la familia.
15. **Familia:** solo lectura. Ve el calendario, "Mi día" de su hijo o hija, lo importante de la semana (partidos, exámenes, salidas), las citas y el estado de las solicitudes. **No ve las notas de las citas con el psicólogo**: la cita aparece, pero su contenido es confidencial. Tampoco ve las franjas que el alumno ha pedido y aún no están aprobadas. El botón "Escribir al tutor" no envía nada en la demo.
16. **Coordinación:** resumen de horas por área de cada alumno (el equilibrio de la "carrera dual"), horas de cita de cada profesional, solicitudes abiertas por tutor, y el mismo calendario y formularios que el tutor pero con todos los alumnos (y selección rápida por deporte).
17. **Indicador de coordinación.** Probé "ocupación de profesionales", pero con solo 8 alumnos de ejemplo salía un 6 % que da mala impresión. Lo sustituí por "horas de cita esta semana". Con datos reales, la ocupación sí sería un buen indicador.
18. **Cancelaciones:** el alumno pide cancelar (con motivo) y el tutor aprueba o mantiene la cita. El tutor puede cancelar directamente. Las citas canceladas desaparecen de "Mi día" y quedan tachadas en el calendario.
19. **Horario fijo que choca** con lo que ya hay: se avisa de cuántos eventos coinciden, pero se deja guardar (a veces se quiere sustituir algo).
20. **Eliminar un horario fijo** lo quita para todos los alumnos que lo comparten. En la demo no hay "eliminar solo este día".
21. **Plantillas de horario** por deporte basadas en su horario de tenis ("A day at ESS": desayuno 8:00, pista 9:00-12:00, comida y traslado 13:00, colegio por la tarde, cena y estudio). Fútbol con colegio por la mañana; universitarios con clases de mañana o tarde.
22. **8 alumnos** (6 con la tutora Laura y 2 con Marc) de 8 países, entre 14 y 22 años, para que coordinación tenga más de un tutor. Mateo no tiene residencia, para enseñar cómo queda un alumno sin esa área.

## Selector de perfil (añadido el 1-12-2026)

30. **Sin registro ni inicio de sesión, por decisión tuya.** Se valoró un registro con elección de perfil y aprobación por tu parte (con un servidor gratuito, Supabase), pero al ser todavía una demo se descartó. Al entrar se elige desde qué perfil verla.
31. **Aviso visible de demo** en la pantalla de entrada ("En la versión final, cada persona entrará con su propia cuenta"), además de la etiqueta DEMO de la cabecera y el pie.
32. **Coordinación sigue como cuarta opción**, aunque se pidió alumno, tutor o familia, porque esa vista ya estaba en la demo. Se quita en un momento si no interesa.
33. **"Cambiar de perfil"** (menú con tu nombre, arriba a la derecha) vuelve a la pantalla de entrada. Las citas y solicitudes de la demo se conservan; "Restablecer demo" las devuelve al inicio.
34. **Si en el futuro se quiere el registro con aprobación**, el plan es: cuentas reales en Supabase, cada persona elige su perfil al registrarse, queda "pendiente", y solo la cuenta administradora puede aprobarla desde un panel en la app.

## Cambios, cancelaciones y sugerencias (añadido el 2-12-2026)

35. **El alumno puede pedir cambiar o cancelar cualquier evento**, no solo las citas: entrenamientos, clases, comidas, actividades… Siempre para un día concreto. Pedirlo para "todos los lunes" sería un cambio de horario y lo decide el tutor con "Nuevo horario fijo".
36. **Un cambio de hora mantiene la duración.** El alumno elige el nuevo día y la hora de inicio, y la app le avisa si ya tiene algo a esa hora. Puede enviarlo igualmente: lo decide el tutor.
37. **Qué pasa al aprobar.** Si el evento es solo de ese alumno, se mueve o se cancela. Si es compartido (por ejemplo, el entrenamiento de tenis de Lucía y Noah), solo cambia para quien lo pidió: ese día desaparece de su calendario y, si es un cambio, se le crea el evento a la nueva hora. Los demás no se ven afectados.
38. **El tutor ve si la nueva hora es posible**: si el alumno está libre y, en las citas, si el profesional está disponible. Rechazar exige escribir una respuesta, que el alumno ve.
39. **El sistema anterior de "pedir cancelación" de citas se sustituyó por este**, que sirve para todo. El tutor puede seguir cancelando una cita directamente desde su ficha.
40. **Sugerencias en cualquier evento, también en los pasados** (tiene sentido valorar un entrenamiento después de hacerlo). Dos tipos: "Algo positivo" y "Algo a mejorar".
41. **Anonimato real.** Si el alumno marca "anónima", no se guarda quién la envía, solo a qué tutor le llega. Ni el tutor ni coordinación pueden saber de quién es. En la demo se ha comprobado en los datos guardados.
42. **Las sugerencias llegan al tutor del alumno** (pestaña "Sugerencias", con filtro) y coordinación ve un resumen de todas. Se marcan como leídas al salir de la pestaña.
43. **Al actualizar a esta versión, los datos de la demo se regeneran** en cada navegador (para incluir los ejemplos nuevos).

## Mes visual y coordinación con el profesional (añadido el 2-12-2026)

44. **Vista de mes propia.** En lugar de la cuadrícula de FullCalendar con textos, cada día muestra una barra con sus horas por área (llena = 14 h), iconos de lo importante (partidos, exámenes, citas, salidas), un aviso si hay un cambio pendiente y el nombre de lo más destacado. Arriba, el resumen del mes. Al pulsar un día se abre la vista de ese día.
45. **Más datos de ejemplo en las semanas 3 y 4** (partidos, exámenes, salidas, una charla y citas) para que el mes tenga vida.
46. **Nuevo perfil "Profesional"** (psicóloga, nutricionista, fisio y los dos profesores de refuerzo). Sin él, el profesional no podría responder dentro de la app. El mentor de residencia y los tutores no aparecen como profesionales.
47. **Recorrido de una cita, como pediste:** el alumno la pide → el tutor ve su horario completo y le pasa al profesional sus **franjas libres** (no horas sueltas) → el profesional marca dentro de esas franjas las horas concretas que puede → el tutor elige cuáles ofrece al alumno → el alumno elige una → al tutor le aparece en "Por revisar" para cerrarla con el profesional → la cita entra en el calendario del alumno, de la familia y en la agenda del profesional.
48. **"Por revisar" del tutor** incluye las solicitudes nuevas, las respuestas de los profesionales y las horas ya elegidas por los alumnos. Lo que espera a otros (al profesional o al alumno) va en "En curso".
49. **La app comprueba en cada paso que las horas sigan libres** (para el alumno y para el profesional). Si una hora deja de estar libre, se marca y no se puede elegir ni confirmar; el tutor puede volver a consultar.
50. **Se mantiene un atajo**: el tutor puede aprobar directamente una de las horas que propuso el alumno si está libre para los dos. Queda plegado, como opción secundaria.
51. **Se retira "Proponer otra hora"** (el tutor elegía una hora y el alumno aceptaba o no). El nuevo recorrido lo sustituye.
52. **La línea del día** del tutor va de 07:00 a 23:00 y los huecos libres se calculan entre 08:00 y 21:30, con al menos la duración de la cita y empezando como pronto 2 horas después del momento actual.

## Ampliación del 2-12-2026: lo que añadimos por nuestra cuenta

El encargo original lo hizo un compañero (calendario por áreas, perfiles, pedir citas). Todo lo de esta sección son **extras propuestos por nosotros** y aprobados por Juan.

53. **Sin perfil para profesionales externos.** Coordinar con la agenda del nutricionista, la psicóloga, etc. es tarea del tutor. Al "Buscar horas con…", el tutor ve en cada día el horario del alumno y, debajo, cuándo está disponible el profesional, y solo puede ofrecer horas libres para los dos. Recorrido: el alumno pide → el tutor ofrece alternativas → el alumno elige → el tutor la confirma con el profesional ("Por revisar") → entra en el calendario.
54. **Informe trimestral** (solo familia y tutor). Se genera solo: horas por área, citas, competición, exámenes, media de bienestar, permisos y cambios. El tutor añade su comentario y lo envía a la familia. Se descarga en PDF con la impresión del navegador.
55. **Tutoría mensual.** El tutor ve qué alumnos ya la tienen (hecha o agendada) este mes y un botón "Agendar las que faltan", que busca el primer hueco libre para alumno y tutor.
56. **Bienestar diario** en 4 escalas del 1 al 5 (sueño, energía, ánimo, dolor) con nota opcional. Lo ve el tutor, no la familia (es para cuidar, no para evaluar). Alertas: dolor alto, ánimo bajo o poco sueño en los últimos días. Además, botón "Escribir a mi tutor" en la cabecera del alumno.
57. **Choques examen–competición.** Se detectan solos (mismo día, próximas 6 semanas). El tutor puede copiar una petición ya redactada para el centro, apuntar la nueva fecha (el examen se mueve en el calendario) o marcarlo como resuelto.
58. **Permisos de salida.** Los pide el alumno y le llegan a la vez a familia y tutor. Solo se desbloquean cuando aceptan los dos; entonces entran en el calendario. Si uno rechaza, queda rechazado con su motivo.
59. **Chat.** Cada alumno tiene un grupo (alumno, familia y tutor) y un privado alumno–tutor. Mensajes sin leer en cada perfil.
60. **Idiomas:** francés, alemán e italiano además de español e inglés (selector desplegable). El árabe queda pendiente porque se escribe de derecha a izquierda y habría que adaptar todo el diseño.
61. **Carpeta de documentos** por alumno, visible y editable por alumno, familia y tutor: descargar uno o todo (ZIP), subir cualquier archivo (máx. 10 MB) y borrar los propios (el tutor, cualquiera). En la demo, los archivos subidos se guardan solo en el navegador; los de ejemplo se generan como PDF.
62. **Pagos** para familias y coordinación, con **importes de ejemplo**, no los precios reales de ESS. La familia ve el plan, el próximo pago, lo vencido y descarga recibos. Coordinación ve lo cobrado, lo que vence en 30 días y lo vencido, y puede marcar como cobrado.
63. **Añadir al calendario del móvil:** descarga un .ics con las próximas 8 semanas (Google, Apple, Outlook). En la versión final sería una suscripción que se actualiza sola.
64. **Panel de dirección realista:** "Alumnos a vigilar" con señales que la app ya tiene (bienestar, tutoría del mes, choques, pagos vencidos, muchos cambios) y "Satisfacción" (media de la encuesta y % de sugerencias positivas). No se incluyen asistencia ni notas porque no se registran.
65. **Encuesta trimestral anónima** para alumnos y familias (5 preguntas del 1 al 5 y comentario). Solo se guarda que alguien ya respondió, no qué respondió. Dirección ve medias, participación y comentarios.
66. **Ideas descartadas por ahora:** pase de lista y carga deportiva (habría que dar acceso a mucha gente externa), torneos y viajes, rankings (no todos los deportes tienen), registro de llegada, menú, transporte, notas y deberes (hay que pensarlo más), ruta NCAA y botón de urgencia 24 h.

## Versión real con cuentas (3-12-2026)

67. **Servidor: Supabase** (gratuito para empezar, servidores en Europa). Guarda las cuentas, los datos de la app y los archivos de la carpeta de documentos.
68. **Sin registro abierto: el administrador da los accesos** (cambio pedido por Juan el 3-12-2026, sustituye al registro con aprobación). Primero da de alta a la persona y prepara su horario; después crea su usuario y contraseña, asociado a su perfil (alumno, familia de un alumno, tutor o coordinación). La app propone usuario y contraseña y prepara el mensaje para enviárselos. Si alguien olvida la contraseña, el administrador le genera otra. Internamente el usuario es un correo ficticio `usuario@essplanner.example` (no se envía ningún correo).
69. **Administradores por correo**, en una tabla del servidor que no se sube a GitHub (el código es público).
70. **Datos compartidos en tiempo real.** La app sigue funcionando igual por dentro; cada cambio se envía al servidor y llega al momento a los demás. Si dos personas cambian lo mismo a la vez, gana el último.
71. **Arranca con los datos de ejemplo**, a petición de Juan: se cargan la primera vez que entra el administrador. El administrador puede restablecerlos.
72. **Versión de prueba, no de producción.** Las reglas del servidor solo distinguen "cuenta aprobada" o no: cualquier cuenta aprobada podría leer técnicamente todos los datos. Suficiente para probar con cuentas de test y datos de ejemplo; no para datos reales de menores, que además necesitan el respaldo de ESS (RGPD).
73. **La demo sin servidor se conserva**: si no hay claves de Supabase en `.env`, la app funciona como antes.
74. **Alumnos y tutores pasan a ser datos**, no código: se pueden dar de alta desde Administración. Un alumno nuevo puede copiar el horario de otro (sus fijos semanales y los eventos de grupo futuros); después se ajusta desde el calendario de Coordinación.
75. **Países:** a los ocho de los datos de ejemplo se añade "Otro país".

## Interfaz

23. **Móvil:** pestañas Mi día / Calendario / Solicitudes; "Mi día" primero. El calendario arranca en vista de día, con agenda (lista) y mes. **Ordenador:** todo a la vez, con la semana completa a la izquierda y "Mi día" y solicitudes a la derecha.
24. **Las solicitudes pendientes se ven en el calendario del alumno** con rayas y borde discontinuo, para que sepa qué horas tiene "en el aire".
25. **El selector "Ver como"** se sustituyó por la pantalla de entrada con elección de perfil (ver puntos 30-34).
26. **Accesibilidad:** todo se usa con teclado (los bloques del calendario se abren con Enter), hay enlace "Saltar al contenido", las ventanas atrapan el foco y bloquean lo de detrás, los botones de solo icono tienen etiqueta, y se respeta "reducir movimiento" del sistema.
27. **Formato europeo:** 24 h, semana desde el lunes, fechas "martes 1 de diciembre" en español y "Tuesday 1 December" en inglés británico.
28. **Persistencia:** `localStorage` del navegador. En navegación privada (donde puede estar bloqueado), la demo funciona igual pero sin guardar.
29. **El calendario se carga aparte** (es la parte más pesada). Mientras llega se ve un esqueleto con los colores de las áreas.
