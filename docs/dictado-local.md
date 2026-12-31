# Dictado en español

En la web el botón de dictado ofrece TinyASR local. El lector puede elegir a propósito el servicio del navegador, que puede procesar la voz fuera del dispositivo. En el cliente nativo de Expo sigue disponible el micrófono del teclado. Los ejercicios de opción múltiple no cambian.

## Preparación

Para desarrollo, desde la raíz, con Node 22 o posterior, ejecutar `node scripts/prepare-voice.mjs` y luego `node scripts/check-voice.mjs`. Los builds web preparan los recursos directamente en la carpeta de salida. El build privado de Academia debe regenerarse con su script habitual, que también copia los archivos de voz y el instalador. Al construir, el código verifica los tres archivos por SHA-256. Si cambia un archivo se detiene el build. Para trabajar sin descargar de nuevo puede usarse VOICE_SOURCE con una carpeta local que contenga los tres archivos originales verificados. No incluirlos en Git.

## Funcionamiento

- Motor WebAssembly de un solo hilo, modelo en-es-it-pt y Silero VAD. Ver public/voz/NOTICE.txt. No hay peticiones de reconocimiento a terceros. El build verifica y empaqueta los recursos. Se preparan en segundo plano desde el propio sitio al mostrar un campo con dictado o entrar en el aula. Si el navegador indica ahorro de datos o conexión 2G, se esperan las acciones del lector. No se enciende el micrófono durante la preparación.
- El aula vinculada pide a LectorApp los cuatro archivos públicos (35 MB) por el canal ya autenticado. Se reutilizan en la misma página. Si el anfitrión es antiguo o no responde, se usa la copia propia. Se intenta conservar en Cache Storage. Si el navegador borra los recursos, se descargan otra vez. El motor queda en un worker que se destruye al terminar.
- La captura se hace en primer plano, durante un máximo de 90 segundos. El audio en memoria no se guarda. El texto sigue el tratamiento propio del campo, incluidas las notas sincronizadas. No se publica automáticamente en el Club.
- La Academia necesita permiso de micrófono en el marco y en la página contenedora. El sitio debe servir los JS de /voz/ como JavaScript y los archivos .bin sin alterar sus bytes. El worker debe poder ejecutar WebAssembly. Se conservan las políticas del documento.
- Comprobar la vista web en iPhone Safari y como aplicación instalada. Medir primera descarga y segundo uso en wifi y datos, pausas, dictado con música, interrupción por llamada, cambio de pestaña, permiso rechazado, cancelación, almacenamiento insuficiente y textos largos. Probar en la Academia embebida y en LectorApp.
- Para comprobar la calidad, comparar con el dictado existente usando las mismas frases reales, voces y ruido. Registrar errores en nombres propios y números, tiempo hasta la primera palabra, demora al detener y correcciones por frase. No guardar grabaciones de lectores sin su consentimiento.
