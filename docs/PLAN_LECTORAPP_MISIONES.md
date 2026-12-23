# LectorApp · El valle de las pistas

## Qué queremos comprobar

¿Puede una persona leer un relato breve, explicar lo esencial sin mirar, aplicar la idea en otro contexto y recuperarla días después? La primera expedición ofrece siete oportunidades de practicar. El siguiente paso es comprobar si el lector quiere volver y si entiende mejor textos nuevos.

LectorApp tiene identidad propia. Siete figuras geométricas acompañan la práctica con gestos breves. Calm es un arco azul con un hueco central. Peter pertenece al universo editorial de LectorLab. La inspiración de Duolingo y Brilliant se concreta en una acción principal, decisiones frecuentes, corrección inmediata y una ruta corta que se puede explorar libremente.

## Fases implementadas en la rama piloto

1. **Medición.** Revisar puntuaciones, tiempos de lectura, preguntas y recompensas. Separar práctica libre, primer intento y repaso. Conservar el acceso a la ruta y el historial clásicos.
2. **Experiencia.** Empezar sin registro, elegir una misión, pausar y recuperar el borrador local. Apilar el contenido en móvil. Mostrar misión y ruta en paralelo en escritorio y comparar respuesta y cita lado a lado si hay espacio. El personaje y las transiciones respetan la preferencia de movimiento reducido.
3. **Juego.** Leer a ritmo propio, ocultar el relato, escribir o pedir ayuda, comprobar dos ideas y resolver un caso nuevo. Una estrella por misión y por repaso programado. La práctica libre mantiene la medición inicial. Sin penalización por equivocarse.
4. **Memoria.** Priorizar los repasos pendientes por antigüedad. A las 24 horas y a los siete días de completar la misión se plantea otra pregunta sin enseñar el texto. Si el primer repaso llega tarde, dejar al menos 24 horas hasta el siguiente. Tras responder se puede comparar la explicación actual con la inicial.

| Misión | Qué se practica | Interacción en el primer intento |
| --- | --- | --- |
| La cola del sábado | Identificar la causa | Elegir dónde intervenir |
| El último ferry | Separar cuándo ocurrió algo de cuándo se comunicó | Ordenar hechos |
| Las butacas vacías | Detectar a quién falta escuchar | Elegir a quién preguntar |
| Doce tazas rotas | Comparar proporciones | Ordenar tres tasas |
| La mesa de la azotea | Distinguir condiciones y garantías | Interpretar un cartel |
| El invitado invisible | Aislar una variable | Elegir una prueba |
| El traje de boda | Combinar restricciones | Elegir un trayecto |

Las fichas se pueden retirar y volver a colocar antes de confirmar. Las misiones con fichas ofrecen un caso de elección diferente en práctica libre. Los relatos y casos son originales. Las citas proceden de cada relato.

## Continuidad con la aplicación original

La barra conserva el orden e iconos de Ruta, Progreso, Libros, Tienda y Perfil. En móvil está abajo y en escritorio arriba. Desde Ruta, la cuenta mantiene acceso a los ejercicios clásicos con su dificultad adaptativa. El perfil de invitado solo muestra la partida local.

Las misiones y la biblioteca de invitado permiten lectura libre, páginas, guía, bloques de tres y palabra fija. El usuario elige el ritmo. Abrir el tutor pausa la reproducción. El lector de libros de la cuenta conserva sus modos originales. Probar textos largos, cambios de orientación y regreso desde segundo plano con personas reales.

| Tramo | Cambio en la tarea | Qué comprobar |
| --- | --- | --- |
| 1 y 2 | Una consigna antes de leer orienta la atención. | El lector puede decir qué buscaba. |
| 3 y 4 | Desaparece la consigna inicial. | Decide qué comparar por sí mismo. |
| 5 a 7 | Elige una respuesta y la regla que la justifica. Se admite «Aún no lo sé». | La corrección distingue decisión y argumento. Solo la decisión cuenta en la métrica histórica de aplicación. |

### Premios

El valle concede 50 XP por primera misión y 25 por cada repaso programado. Cuenta la participación, incluso si hubo errores. Una práctica libre o un intento duplicado no otorgan puntos adicionales. El cálculo usa los registros consolidados y no envía incrementos al perfil. Con 50, 200 y 400 XP se pueden aplicar Laguna, Cereza e Índigo en Tienda. El máximo de la expedición es 700 XP. El saldo canjeable de la ruta clásica sigue financiando los artículos originales. Estos umbrales son hipótesis para el piloto. Observar si aumentan los repasos y si la distinción entre progreso y saldo se entiende.

### Vídeos de LectorLab

Las 16 actividades ofrecen un ejemplo reproducible con una explicación final. Para añadir un vídeo, completar `videos` en `constants/explainers.ts` con el identificador de la actividad, la URL HTTPS publicada en `url` y la transcripción en `transcript`. El enlace abre el vídeo externo y la transcripción acompaña al ejemplo. No se muestra un botón vacío. Antes de publicar, añadir subtítulos y comprobar el retorno al ejercicio en iOS, Android y web.

Grabar un ejemplo distinto del evaluado. Mostrar primero la decisión, después la pista y cerrar con una pregunta para que el lector pruebe la estrategia. Evitar promesas de velocidad o resultados sin validar.

## Cambios a partir de la revisión visual

- **Primer día.** Ofrecer una visita breve que se pueda saltar y repetir. Mantener una acción principal en Ruta y dar acceso directo a Progreso, Libros, Tienda y Perfil. Reservar la personalización para el avatar y la tienda.
- **Interacción.** Incluir ejemplos animados para las siete misiones y nueve ejercicios clásicos, con pausa y movimiento reducido. Revisar si la persona puede resolver un ejemplo distinto tras ver la explicación.
- **Voz.** Permitir dictar respuestas, preguntas, textos y contenido para tarjetas de estudio. En navegadores compatibles, explicar la posible intervención del proveedor de voz y permitir corregir antes de insertar. Para iOS y Android nativos se usa el dictado del teclado. Probar permiso denegado, ruido, interrupción y corrección de nombres sin perder el borrador.
- **Ayuda.** Ofrecer una estrategia local en el ejercicio y abrir el tutor de IA con sesión iniciada. Enviar solo la pregunta voluntaria y el contexto didáctico mínimo. Probar la función de Supabase en un entorno de ensayo con sesión real, límites de uso, desconexión y preguntas que intentan obtener la solución. El temporizador clásico sigue corriendo durante la consulta.
- **Progreso.** Usar colores para diferenciar las métricas y permitir explorar los días del calendario. La actividad local se complementa con las últimas 50 sesiones clásicas disponibles de la cuenta. Las rachas largas pueden quedar incompletas. Verificar los cambios de día y separar el hábito de la precisión.
- **Biblioteca y tienda.** Abrir lecturas y guardar textos propios incluso como invitado. Permitir aplicar colores, guía y fondo de lectura localmente. Mantener los artículos de XP de la cuenta. Validar que se pueda volver al aspecto inicial y que distintas cuentas conserven sus elecciones.

## La última edición

En Ruta → Practicar ejercicios → Abrir caso, el lector se encarga de una redacción ficticia. Cada sección tiene una portada ilustrada y una figura del valle. Puede salir y volver durante cualquiera de las tres decisiones.

1. **Pruebas.** Subrayar las dos o tres frases pertinentes. Un fallo indica cuántas encajan y propone una estrategia. Se puede desmarcar, corregir o ver la solución.
2. **Memoria.** Ocultar la nota y reconocer tres datos. La selección de pruebas y el desempeño del caso anterior regulan si se muestran dos o tres alternativas por dato. Consultar la nota, el ejemplo o el tutor cuenta como ayuda.
3. **Titular.** Revisar la primera interpretación cuando llega un dato nuevo. Cada alternativa tiene una explicación específica. El cierre distingue aciertos independientes, ayuda, corrección y solución consultada. El lector puede seguir con el siguiente caso o practicar la habilidad que necesitó apoyo.

«Mis portadas» conserva el último cierre de cada sección en este dispositivo. Una segunda vuelta reemplaza esa portada. Se guarda por usuario o invitado el estado de selección y las categorías de resultado. No hay envío al servidor, XP ni cambios en la racha. Se mantiene la sincronización independiente de las misiones. El tutor recibe la habilidad de la misión equivalente y la fase de laboratorio. No conoce la noticia ni la elección. La cadena clásica cambia de palabras y ajusta la longitud de tres a siete dentro de la sesión.

### Prueba con lectores pendiente

Alternar el orden de dos recorridos de duración similar entre participantes, uno con ejercicios sueltos y otro con noticias. Dar la opción de terminar o seguir sin instrucciones. Registrar el inicio voluntario de un segundo caso, el abandono, el uso de ayudas y el regreso al día siguiente. Preguntar qué decisión repetirían y qué les resultó confuso. Observar si pueden distinguir «a la primera» de «solución vista».

El reconocimiento inmediato entre opciones no demuestra retención. Al día siguiente pedir un relato libre sin opciones. A los siete días, presentar un caso inédito de dificultad comparable y pedir una justificación. Evaluar por separado hechos correctos, inferencias justificadas y afirmaciones inventadas. La primera ronda de cinco personas sirve para localizar problemas de interacción. No permite afirmar equivalencia con otras aplicaciones ni mejora del aprendizaje.

## Práctica libre y personajes

En Ruta, «Practicar ejercicios» abre 16 ensayos sin XP, estrellas ni racha. Repetir una misión del valle sí suma actividad al calendario. Cada figura reacciona al momento del ejercicio y admite un saludo en las pantallas donde tiene sentido. La preferencia de movimiento reducido desactiva esos gestos.

| Reto de transferencia | Decisión observable |
| --- | --- |
| Abre las puertas | Distribuir refuerzos y ver la capacidad de cada puesto y el crecimiento de la cola |
| Tres relojes | Ajustar las horas de un hecho, un envío y una recepción |
| La encuesta incompleta | Combinar dos fuentes que incluyan las voces ausentes |
| Por cada cien | Convertir dos muestras a una base comparable |
| El último asiento | Clasificar solicitudes por condición necesaria y resultado garantizado |
| Dos macetas | Modificar una sola variable de una comparación |
| La conexión imposible | Elegir todos los trayectos compatibles con tres restricciones |

Los nueve ensayos clásicos cubren ritmo y detalle, enfoque, búsqueda visual, lectura por bloques, memoria secuencial, asociación espacial, selección de evidencia, explicación libre y una ronda combinada. La práctica de búsqueda visual solo informa sobre el desempeño en la tarea. No se presupone que mejore por sí misma la comprensión.

## Prueba de voz y lectura con personas

Abrir [el piloto privado](https://app-lector-journal-git-codex-lect-4692a2-nicolasrp432s-projects.vercel.app/piloto). Mantener el mismo enlace, navegador, dispositivo y perfil durante la semana. Usar cuentas de prueba o invitados en dispositivos personales. Pedir consentimiento y evitar datos identificativos. El piloto guarda su estado en el dispositivo y se puede borrar desde su propia pantalla. El servicio de voz del navegador o teclado podría procesar audio.

1. Probar primero en Safari de iPhone y Chrome de Android físicos. Anotar versión, modo de dictado, permiso, errores y necesidad de volver al teclado. En la app nativa probar el micrófono del teclado. En una segunda ronda técnica, probar permiso denegado, ruido, interrupción y cancelación sin perder texto. La medida de la frase es el número de ediciones por palabras sobre la transcripción aceptada. Las correcciones manuales sesgan la medida. Anotar por separado los fallos de arranque y las omisiones voluntarias.
2. En la primera sesión, asignar al azar el orden de las historias y cuál se practica de memoria. Pedir unos 30 segundos por método. Registrar los tiempos observados y cualquier interrupción. El lector conserva el enlace y no ve una respuesta modelo.
3. Pasados siete días, recuperar ambos relatos antes de ver los casos nuevos. Pedir a un evaluador que desconozca el método de cada texto que marque las dos ideas de cada respuesta. Si corrige el propio participante, anotar que hubo autoevaluación.
4. Si el lector decide compartir sus resultados, recoger solo código anónimo, plataforma, incidencias, tiempo, método, texto, ideas de 0 a 2 y aplicación de 0 a 1. Registrar cuántos empezaron y cuántos volvieron. No se envían respuestas automáticamente. Comparar dentro de cada participante, por texto y por orden. Las diferencias de dificultad, los tiempos y el tamaño de la muestra limitan las conclusiones. Cinco sesiones de usabilidad sirven para detectar bloqueos. Una afirmación de eficacia requerirá más textos, una muestra calculada y un análisis previamente definido.

## Estado del backend · 17 de diciembre de 2026

El proyecto original de LectorLab conserva sus 18 tablas anteriores y añade `mission_events`. La migración registrada por Supabase es `20261217171517_mission_events.sql`. Evitar volver a aplicarla en producción. La versión 14 de `ai-chat` conserva la verificación JWT, comprueba la sesión y exige una reserva de cuota antes de consultar al proveedor. La app clásica puede enviar historiales largos dentro del límite de 32 KiB. Solo los tres intercambios recientes y la nueva pregunta llegan al modelo.

Se verificaron los permisos de lectura e inserción por propietario, la denegación de acceso anónimo y el plan de inserción sin ejecutar escrituras de prueba en producción. El tutor responde 200 a OPTIONS y 401 a una petición sin sesión. Queda por verificar el recorrido con sesiones reales y el proveedor de IA. La web que incluye las misiones sigue en la rama piloto.

### Orden del próximo ciclo

1. **Continuidad con sesión.** Usar dos dispositivos y una cuenta de prueba. Activar la sincronización en ambos y completar La cola del sábado en el primero. El segundo debe mostrar una estrella y 50 XP, sin copiar el texto. Repetir sin red, volver a conectar, aplicar Laguna y comprobar que la otra cuenta conserva su aspecto anterior. Probar también el primer repaso al día siguiente. El total esperado es 75 XP, incluso tras reintentos.
2. **Tutor con sesión.** Enviar una pregunta de prueba sin datos privados. Comprobar que la respuesta ayuda a razonar sin resolver el ejercicio. Continuar hasta la quinta pregunta en la versión clásica. Revisar la guía local cuando el proveedor no responde. Las pruebas de agotamiento de cuota se hacen con simulación.
3. **Tienda y experiencia.** La colección local se separa por cuenta. Las compras antiguas sin identificador local se recuperan del servidor. Queda por hacer transaccional el gasto de XP clásicos y comprobar compras simultáneas. Después revisar los gestos de los siete guías, el dictado físico y los ejemplos interactivos. Revisar la pantalla de estadísticas con lectores antes de añadir más métricas.
4. **Piloto.** Seguir el protocolo de voz y lectura de este documento. Conservar por separado los resultados de comprensión y los incentivos por participar. Decidir la publicación del rediseño tras resolver incidencias de acceso, pérdida de progreso y usabilidad.

## Comprobación de configuración

La aplicación usa `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`. La segunda admite la clave publicable actual o la clave anon anterior. No usar secretos administrativos en la exportación de Expo. La vista previa se configura en Vercel para la rama correspondiente. Dar una configuración propia a la rama no crea una base nueva.

- Ejecutar `node --test scripts/*.test.cjs` para comprobar los controles de exportación y la función del tutor con Auth, cuota y proveedor simulados. La exportación web verifica que la configuración pública llegue al JavaScript y se detiene si encuentra una clave privada moderna en los archivos de texto.
- Con Node 20.6 o posterior y un archivo local de variables públicas, ejecutar `node --env-file=.env scripts/check-supabase.cjs`. Comprueba Auth, JWKS, la denegación de lectura anónima en la tabla de misiones y las respuestas del tutor a OPTIONS y a un POST vacío sin sesión (se espera 401). No lee filas ni invoca al modelo. Una migración pendiente devuelve un estado de salida distinto de cero. Estas señales no verifican la experiencia autenticada.

## Activación en un entorno de prueba

Para comprobar PostgreSQL de forma repetible, usar solo una base desechable con los roles de Supabase, `auth.uid()`, `auth.users` y las migraciones 009 y de misiones. Ejecutar `supabase/tests/missions.sql` con parada ante errores. Crea dos identidades sintéticas dentro de una transacción y termina con ROLLBACK. No ejecutarlo en producción ni en un entorno con integraciones de registro activas.

1. Confirmar que la vista previa apunte a un proyecto Supabase de prueba distinto de producción y que la configuración de autenticación permita su URL. Revisar la migración previa de cuota `009_ai_rate_limit.sql` y la función `consume_ai_quota`.
2. Aplicar `supabase/migrations/20261217171517_mission_events.sql` en la base de prueba. En dos dispositivos con la misma cuenta ir a Progreso, abrir «Cómo sincronizar» y pulsar «Activar y combinar». Probar sin red, reintentos, cambio de usuario y dos primeros intentos concurrentes. El primero válido se conserva y el otro queda como práctica. Verificar que la descarga no exponga el texto en el otro dispositivo.
3. Configurar en el servidor `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_AI_TOKEN` (ver `docs/IA_CLOUDFLARE.md`). Incluir el dominio de prueba si hay una lista de orígenes permitidos. Desplegar `ai-chat` con `tutor.ts` y el módulo compartido `_shared/guard.ts`. Verificar sesión válida, respuesta útil, cuota agotada y proveedor inaccesible. El tutor recibe el tipo de actividad, la fase y hasta tres intercambios previos al enviar una pregunta. No adjunta el relato ni las respuestas de la misión.
4. La sincronización voluntaria guarda fechas, intentos, omisiones, aciertos e ideas marcadas. No sube grabaciones, respuestas, opciones elegidas ni borradores. Pausar detiene envíos posteriores desde el dispositivo. Para el piloto debe acordarse el plazo de conservación y borrado en el servidor antes de usar cuentas reales.

## Qué miden los resultados

- **Aplicación** cuenta casos nuevos resueltos al primer intento sobre misiones completadas. La persona ya ha visto la corrección del relato. Un acierto aislado aporta información limitada.
- **Recuerdo diferido** suma ideas que el lector marcó tras escribir en los repasos sobre las ideas posibles de esos repasos. Elegir «No lo recuerdo» equivale a cero ideas recuperadas. Consultar el tutor no equivale a omitir y puede influir en el resultado. Es una autoevaluación y está sujeta a sesgo.
- **Estrellas** cuentan sesiones acreditadas. Siete misiones y catorce repasos dan como máximo 21. El historial clásico conserva sus propias métricas.
- Los textos y las respuestas de las misiones permanecen en almacenamiento local, separados por cuenta e invitado. La sincronización opcional solo cubre resultados y actividad. Cambiar de navegador, dominio o dispositivo puede dejar el progreso fuera de alcance. Registrar una cuenta no importa la partida invitada.

## Evidencia y límites

- [Roediger y Karpicke, 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/) estudiaron la recuperación de textos en pruebas posteriores. Aquí se pide recordar antes de ver la evidencia.
- [Cepeda y colaboradores, 2006](https://pubmed.ncbi.nlm.nih.gov/16719566/) revisaron la práctica distribuida. Los intervalos de 1 y 7 días son una hipótesis de producto que debe probarse.
- [Rayner y colaboradores, 2016](https://pubmed.ncbi.nlm.nih.gov/26769745/) revisaron la relación entre velocidad y comprensión. La expedición permite leer al ritmo propio y evita usar palabras por minuto como medida de aprendizaje.

Falta evaluar la eficacia de esta aplicación. Para estimar una mejora habrá que usar textos nuevos comparables, evaluar a ciegas con una rúbrica y comparar con una condición de relectura de igual duración. Registrar por separado cuántas personas vuelven y quiénes quedan fuera de la evaluación.

## Próximas fases y criterios de salida

| Fase | Responsable | Comprobación antes de avanzar |
| --- | --- | --- |
| Prueba de usabilidad | Diseño y accesibilidad | Cinco lectores intentan empezar, pausar, volver y explicar el resultado sin instrucciones. Registrar dónde necesitan ayuda. Corregir bloqueos antes de ampliar contenido. |
| Calidad móvil | Ingeniería y animación | Probar en iOS y Android físicos, con teclado, ampliación de texto, lector de pantalla y movimiento reducido. Revisar también el escritorio con teclado. Probar cuentas y continuidad de la ruta clásica. |
| Continuidad | Ingeniería de datos | Verificar la sincronización opcional y definir la importación voluntaria de la partida invitada y el borrado. Probar dos cuentas y dos dispositivos, desconexión y conflictos sin duplicar estrellas. Revisar funciones de Supabase en un entorno de prueba antes del despliegue. |
| Piloto de aprendizaje | Contenido e investigación | Revisar las preguntas con lectores, contrastar autoevaluación con puntuación independiente y evaluar recuerdo y aplicación con textos nuevos a los siete días. |
| Segunda expedición | Producto, ilustración y movimiento | Elegir las mecánicas que aportaron más. Probar gestos específicos para cada guía y ampliar solo las habilidades que lo necesiten. |

## Verificación de la rama

Ejecutar TypeScript, Jest y ESLint. En la vista previa de la rama, probar una respuesta fallida y una secuencia correcta, guardar a mitad de un intento, recargar, comprobar la puntuación y repetir. Las pruebas del motor simulan el paso de los días. Falta observar el uso durante una semana real. La rama de revisión mantiene la publicación de producción como una decisión separada.
