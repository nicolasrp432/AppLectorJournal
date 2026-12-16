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

## Cambios a partir de la revisión visual

- **Primer día.** Ofrecer una visita breve que se pueda saltar y repetir. Mantener una acción principal en Hoy y dar acceso directo a Biblioteca y Progreso. Reservar la personalización para el avatar y la tienda.
- **Interacción.** Incluir ejemplos animados para las siete misiones y nueve ejercicios clásicos, con pausa y movimiento reducido. Revisar si la persona puede resolver un ejemplo distinto tras ver la explicación.
- **Voz.** Permitir dictar respuestas, preguntas, textos y contenido para tarjetas de estudio. En navegadores compatibles, explicar la posible intervención del proveedor de voz y permitir corregir antes de insertar. Para iOS y Android nativos se usa el dictado del teclado. Probar permiso denegado, ruido, interrupción y corrección de nombres sin perder el borrador.
- **Ayuda.** Ofrecer una estrategia local en el ejercicio y abrir el tutor de IA con sesión iniciada. Enviar solo la pregunta voluntaria y el contexto didáctico mínimo. Probar la función de Supabase en un entorno de ensayo con sesión real, límites de uso, desconexión y preguntas que intentan obtener la solución. El temporizador clásico sigue corriendo durante la consulta.
- **Progreso.** Usar colores para diferenciar las métricas y permitir explorar los días del calendario. La actividad local se complementa con las últimas 50 sesiones clásicas disponibles de la cuenta. Las rachas largas pueden quedar incompletas. Verificar los cambios de día y separar el hábito de la precisión.
- **Biblioteca y tienda.** Abrir lecturas y guardar textos propios incluso como invitado. Permitir aplicar colores, guía y fondo de lectura localmente. Mantener los artículos de XP de la cuenta. Validar que se pueda volver al aspecto inicial y que distintas cuentas conserven sus elecciones.

## Qué miden los resultados

- **Aplicación** cuenta casos nuevos resueltos al primer intento sobre misiones completadas. La persona ya ha visto la corrección del relato. Un acierto aislado aporta información limitada.
- **Recuerdo diferido** suma ideas que el lector marcó tras escribir en los repasos sobre las ideas posibles de esos repasos. Elegir «No lo recuerdo» equivale a cero ideas recuperadas. Consultar el tutor no equivale a omitir y puede influir en el resultado. Es una autoevaluación y está sujeta a sesgo.
- **Estrellas** cuentan sesiones acreditadas. Siete misiones y catorce repasos dan como máximo 21. El historial clásico conserva sus propias métricas.
- Los textos y las respuestas de las misiones permanecen en almacenamiento local, separados por cuenta e invitado. Cambiar de navegador, dominio o dispositivo puede dejar el progreso fuera de alcance. Registrar una cuenta no importa la partida invitada.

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
| Continuidad | Ingeniería de datos | Definir consentimiento para importar la partida invitada, borrado y sincronización opcional. Probar dos cuentas y dos dispositivos, desconexión y conflictos sin duplicar estrellas. Revisar funciones de Supabase en un entorno de prueba antes del despliegue. |
| Piloto de aprendizaje | Contenido e investigación | Revisar las preguntas con lectores, contrastar autoevaluación con puntuación independiente y evaluar recuerdo y aplicación con textos nuevos a los siete días. |
| Segunda expedición | Producto, ilustración y movimiento | Elegir las mecánicas que aportaron más. Probar gestos específicos para cada guía y ampliar solo las habilidades que lo necesiten. |

## Verificación de la rama

Ejecutar TypeScript, Jest y ESLint. En la vista previa de la rama, probar una respuesta fallida y una secuencia correcta, guardar a mitad de un intento, recargar, comprobar la puntuación y repetir. Las pruebas del motor simulan el paso de los días. Falta observar el uso durante una semana real. La rama de revisión mantiene la publicación de producción como una decisión separada.
