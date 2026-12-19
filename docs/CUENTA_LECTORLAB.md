# Cuenta LectorLab · piloto de acceso

La cuenta reside en LectorApp, en la ruta `/cuenta`. La tienda enlaza al portal. El sitio no copia cookies ni tokens de la app, ni necesita guardar la contraseña. El laboratorio local de la web continúa siendo local. El lector puede usar su cuenta actual. El correo que cuenta para el canje es el confirmado por Auth, nunca el editable en el perfil.

## Alcance

- La suscripción existente en `profiles` sigue bajo control de su proveedor. La consulta del plan reúne pagos y beneficios vigentes. Las compras de objetos, XP, progreso y datos del libro son independientes.
- La prueba opcional de 168 horas empieza solo al aceptarla y tiene un único uso por cuenta. El interruptor de la base se crea apagado.
- Un cargo verificado de Después de leer genera un beneficio de 720 horas. Si ya hay acceso, el lector puede volver a reclamarlo cuando termine. No hay renovación automática ni se modifica la facturación de terceros.
- Al reclamar se elimina la huella del correo y se conserva la referencia del cargo para impedir duplicados. Un reembolso o una disputa bloquean ese beneficio, incluso si llegan antes del aviso de pago. La resolución favorable de una disputa requiere revisión manual.
- Los cuatro casos de Memo trabajan inferencia, orden temporal, atención al detalle y evaluación de evidencia. El servidor comprueba el plan al abrir y responder. La primera respuesta por cuenta y caso fija el resultado. Repetir permite consultar la explicación sin alterar la puntuación. El siguiente caso pendiente se recupera al volver a entrar. Se conservan todos los ejercicios anteriores. Los casos del piloto no acreditan XP.
- La promoción de LectorLab aparece al final de una sesión diaria completada y se puede cerrar de inmediato. El botón de entrenamiento permanece disponible. Solo la reciben cuentas gratuitas verificadas con un beneficio disponible. Se prioriza el libro sobre la prueba. La reserva en el servidor consume como máximo un espacio por día UTC y tres en siete días naturales, compartidos entre sesiones. Si falla la red tras reservar, puede contarse un espacio sin mostrar el mensaje. La tabla purga los días anteriores al intervalo cuando se reserva una nueva promoción.
- El piloto no incluye regalos transferibles, Amazon, suscripción recurrente de Stripe, administración, cuota mensual del tutor ni anuncios de terceros.

## Orden de integración

1. Usar proyectos de ensayo separados para Supabase, el Worker y Stripe. Confirmar que Auth exige verificar la dirección y que no se autoconsidera verificada. Añadir la URL exacta del portal al listado de redirecciones de Auth. La dirección que se proporciona al pagar debe coincidir con la cuenta.
2. Comprobar que existen las columnas protegidas de la migración 012 y la función de registro de perfiles. Aplicar en orden `20261219153000_lectorlab_access.sql` y `20261219160500_premium_cases.sql`. La segunda sustituye el prototipo lectorlab_lesson por lectorlab_case y lectorlab_answer. Usar la versión de la app correspondiente. Ejecutar `supabase/tests/lectorlab_access.sql` y `supabase/tests/premium_cases.sql` en la base de pruebas desechable. Ambos usan transacción y rollback. El esquema lectorlab debe permanecer fuera de los esquemas expuestos.
3. En la función y en el Worker, configurar `LECTORLAB_BOOK_MODE=test` y un secreto aleatorio independiente `LECTORLAB_BOOK_SECRET` de al menos 32 caracteres, distinto por entorno. Desplegar únicamente la función `lectorlab-book` con `--no-verify-jwt`. Esta entrada verifica la firma y la antigüedad de cada petición del Worker. El resto de funciones mantienen su configuración. La clave de servicio queda en Supabase.
4. Configurar en el Worker `LECTORLAB_BOOK_URL` con la URL HTTPS de la función. Seguir las instrucciones de la tienda para el destino de eventos. El canje no necesita que el usuario siga en el navegador de compra. El estado de la descarga vuelve a intentar entregar el beneficio si el webhook se retrasa.
5. Para habilitar la prueba en la base aislada, ejecutar como administrador `update lectorlab.launch set trials_open=true where singleton`. Cambiar a false detiene nuevas pruebas sin invalidar las vigentes. El control de promociones independiente se habilita con `update lectorlab.launch set campaigns_open=true where singleton`. Ambos controles están desactivados de origen. El modo de prueba del Worker solo puede apuntar a la base de ensayo.
6. Publicar primero la aplicación de prueba y después la tienda de prueba con el enlace al portal correspondiente. Verificar inicio y alta con correo y Google, compra de ensayo, reintento, doble canje, caducidad, reembolso y acceso desde otro dispositivo. Confirmar que una segunda cuenta sin compra no recibe la actividad. Comprobar que la descarga del libro funciona aunque la función falle.
7. La apertura comercial requiere configurar credenciales independientes, confirmar los permisos reales, revisar las condiciones del beneficio y probar la descarga privada. No usar eventos de ensayo en producción. Si se detiene la venta, conservar la recepción de reembolsos de ventas anteriores.

## Comparador de suscripción

Desde Perfil → Cuenta LectorLab → Comparar planes Premium se abre `/premium`. Se puede consultar como invitado. La selección mensual o anual es temporal. La vista solo consulta `lectorlab_account` y deriva el beneficio aplicable. La activación voluntaria sigue en `/cuenta`. La prueba y el mes del libro no crean una suscripción.

## Stripe Checkout de prueba

El producto de suscripción en LectorLab es independiente del pago único del libro. Los dos precios de ensayo son en EUR, con IVA incluido y código de producto `txcd_10103000`. El valor equivalente por mes se redondea únicamente para mostrarlo. El ahorro se calcula sobre doce mensualidades.

| Intervalo | Importe | Identificador de prueba |
| --- | --- | --- |
| Mensual | 4,99 € | `price_1UoPSAHEDV8FYrLZel02I8HB` |
| Anual | 29,99 € | `price_1UoPSHHEDV8FYrLZNyz8ngKX` |

La vista previa de diciembre utilizó dos sesiones de prueba temporales precreadas en Stripe, restringidas a una cuenta sintética por el servidor de ensayo local. Los enlaces de sesión son efímeros y quedan fuera de Git. Esta comprobación cubre la apertura y el regreso desde Checkout. Las pruebas automatizadas simulan la creación dinámica de las sesiones.

Para crear sesiones nuevas desde una instalación independiente de pruebas:

1. Usar Supabase de ensayo con las dos migraciones anteriores. Configurar la función `lectorlab-checkout` con `LECTORLAB_CHECKOUT_MODE=test`, `LECTORLAB_TEST_ORIGIN` igual al origen exacto del navegador sin barra final y `LECTORLAB_STRIPE_TEST_KEY` como secreto restringido de Stripe de pruebas con lectura de productos y precios y escritura de Checkout. Mantener la comprobación de JWT y el contexto del lector al consultar `lectorlab_account`.
2. Compilar la web de prueba con `EXPO_PUBLIC_LECTORLAB_CHECKOUT=test`. Por defecto queda desactivado. No se admiten claves de producción. No guardar claves de Stripe en Expo, repositorios, capturas ni mensajes.
3. Probar con una cuenta gratuita verificada sin un canje de libro pendiente. El servidor selecciona los precios de su catálogo privado. Verifica producto, código fiscal, importe, recurrencia e impuestos incluidos. Solo devuelve enlaces de Checkout de prueba. La interfaz nunca envía un importe ni una URL de retorno.
4. Ejecutar `node --test scripts/premium-checkout.test.cjs`. Verificar ambos importes en Stripe y el retorno sin modificar el acceso. El parámetro de regreso solo presenta un aviso.

Pendiente antes de una venta real: asociar clientes y suscripciones a las cuentas de lector, impedir suscripciones duplicadas entre planes y sesiones, verificar pagos, renovaciones, impagos y bajas mediante eventos firmados e idempotentes, y añadir la gestión de cancelación. No reutilizar el webhook del libro. Un regreso desde Checkout no acredita el pago. No habilitar ventas mediante un simple cambio de entorno.
