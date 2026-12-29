# Cuenta LectorLab · piloto de acceso

La cuenta reside en LectorApp, en la ruta `/cuenta`. La tienda enlaza al portal. El sitio no copia cookies ni tokens de la app, ni necesita guardar la contraseña. El laboratorio local de la web continúa siendo local. El lector puede usar su cuenta actual. El correo que cuenta para el canje es el confirmado por Auth, nunca el editable en el perfil.

## Alcance

- La suscripción existente en `profiles` sigue bajo control de su proveedor. La consulta del plan reúne pagos y beneficios vigentes. Las compras de objetos, XP, progreso y datos del libro son independientes.
- La prueba opcional de 168 horas empieza solo al aceptarla y tiene un único uso por cuenta. El interruptor de la base se crea apagado.
- Un cargo verificado de Después de leer genera un beneficio de 720 horas. El de «Leer con criterio · Completo» genera 365 días. La duración depende del producto firmado y se guarda en el vale (`lectorlab.vouchers.days`). Aplicar `20261229120000_lectorlab_voucher_days.sql` antes de desplegar `lectorlab-book`. Si ya hay acceso, el lector puede volver a reclamarlo cuando termine. No hay renovación automática ni se modifica la facturación de terceros.
- Al reclamar se elimina la huella del correo y se conserva la referencia del cargo para impedir duplicados. Un reembolso o una disputa bloquean ese beneficio, incluso si llegan antes del aviso de pago. La resolución favorable de una disputa requiere revisión manual.
- Los cuatro casos de Memo trabajan inferencia, orden temporal, atención al detalle y evaluación de evidencia. El servidor comprueba el plan al abrir y responder. La primera respuesta por cuenta y caso fija el resultado. Repetir permite consultar la explicación sin alterar la puntuación. El siguiente caso pendiente se recupera al volver a entrar. Se conservan todos los ejercicios anteriores. Los casos del piloto no acreditan XP.
- La promoción de LectorLab aparece al final de una sesión diaria completada y solo la tarjeta de prueba tiene una animación de cuatro segundos antes del cierre. Se puede navegar durante la animación. Con movimiento reducido el cierre es inmediato. El botón de entrenamiento permanece disponible. Solo la reciben cuentas gratuitas verificadas. Se prioriza el beneficio del libro, seguido de la prueba. Con el piloto de planes activo, si ninguno está disponible se puede presentar el comparador de LectorApp. La reserva en el servidor consume como máximo un espacio por día UTC y tres en siete días naturales, compartidos entre sesiones. Si falla la red tras reservar, puede contarse un espacio sin mostrar el mensaje. La tabla purga los días anteriores al intervalo cuando se reserva una nueva promoción.
- El piloto no incluye regalos transferibles, Amazon, cobros reales de Stripe, administración, cuota mensual del tutor ni anuncios de terceros.

## Orden de integración

1. Usar proyectos de ensayo separados para Supabase, el Worker y Stripe. Confirmar que Auth exige verificar la dirección y que no se autoconsidera verificada. Añadir la URL exacta del portal al listado de redirecciones de Auth. La dirección que se proporciona al pagar debe coincidir con la cuenta.
2. Comprobar que existen las columnas protegidas de la migración 012 y la función de registro de perfiles. Aplicar en orden `20261219153000_lectorlab_access.sql` y `20261219160500_premium_cases.sql`. La segunda sustituye el prototipo lectorlab_lesson por lectorlab_case y lectorlab_answer. Usar la versión de la app correspondiente. Ejecutar `supabase/tests/lectorlab_access.sql` y `supabase/tests/premium_cases.sql` en la base de pruebas desechable. Ambos usan transacción y rollback. El esquema lectorlab debe permanecer fuera de los esquemas expuestos.
3. En la función y en el Worker, configurar `LECTORLAB_BOOK_MODE=test` y un secreto aleatorio independiente `LECTORLAB_BOOK_SECRET` de al menos 32 caracteres, distinto por entorno. Desplegar la función `lectorlab-book` con `--no-verify-jwt`. Esta entrada verifica la firma y la antigüedad de cada petición del Worker. El resto de funciones mantienen su configuración. La clave de servicio queda en Supabase.
4. Configurar en el Worker `LECTORLAB_BOOK_URL` con la URL HTTPS de la función. Seguir las instrucciones de la tienda para el destino de eventos. El canje no necesita que el usuario siga en el navegador de compra. El estado de la descarga vuelve a intentar entregar el beneficio si el webhook se retrasa.
5. Para habilitar la prueba en la base aislada, ejecutar como administrador `update lectorlab.launch set trials_open=true where singleton`. Cambiar a false detiene nuevas pruebas sin invalidar las vigentes. El control de promociones independiente se habilita con `update lectorlab.launch set campaigns_open=true where singleton`. Ambos controles están desactivados de origen. El modo de prueba del Worker solo puede apuntar a la base de ensayo.
6. Publicar primero la aplicación de prueba y después la tienda de prueba con el enlace al portal correspondiente. Verificar inicio y alta con correo y Google, compra de ensayo, reintento, doble canje, caducidad, reembolso y acceso desde otro dispositivo. Confirmar que una segunda cuenta sin compra no recibe la actividad. Comprobar que la descarga del libro funciona aunque la función falle.
7. La apertura comercial requiere configurar credenciales independientes, confirmar los permisos reales, revisar las condiciones del beneficio y probar la descarga privada. El canal del libro de producción solo acepta el modo live. Si se detiene la venta, conservar la recepción de reembolsos de ventas anteriores.

## Comparador de suscripción

Desde Perfil → Cuenta LectorLab → Comparar planes Premium se abre `/premium`. Se puede consultar como invitado. La selección mensual o anual es temporal. La vista solo consulta `lectorlab_account` y deriva el beneficio aplicable. La activación voluntaria sigue en `/cuenta`. La prueba y el mes del libro no crean una suscripción.

## Stripe Checkout de prueba

El producto de suscripción en LectorLab es independiente del pago único del libro. Los dos precios de ensayo son en EUR, con IVA incluido y código de producto `txcd_10103000`. El valor equivalente por mes se redondea únicamente para mostrarlo. El ahorro se calcula sobre doce mensualidades.

| Intervalo | Importe | Identificador de prueba |
| --- | --- | --- |
| Mensual | 4,99 € | `price_1UoPSAHEDV8FYrLZel02I8HB` |
| Anual | 29,99 € | `price_1UoPSHHEDV8FYrLZNyz8ngKX` |

### Configuración del piloto

1. Aplicar las migraciones de acceso y casos, seguidas de `20261220005500_lectorlab_billing.sql`. En AppLector_Journal figuran con las versiones remotas 20261219234635, 20261219234657 y 20261219235009. Comprobar el nombre antes de aplicar cada una para evitar repetirlas.
2. Desplegar `lectorlab-checkout` con validación JWT y `lectorlab-billing` con autenticación por firma Stripe del cuerpo original. Incluir las dependencias de `_shared`. El canal para el libro conserva su propia firma.
3. En los secretos de las funciones, guardar `LECTORLAB_STRIPE_TEST_KEY` de pruebas con lectura de productos, precios, suscripciones y facturas y escritura de Checkout Sessions. Guardar la firma del destino de pruebas como `LECTORLAB_STRIPE_TEST_WEBHOOK`. No incluir credenciales en Expo, repositorios, capturas ni mensajes.
4. En Stripe de pruebas usar un destino independiente para `/functions/v1/lectorlab-billing` con `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` e `invoice.payment_failed`. Verificar una entrega firmada en Workbench. Una petición sin firma devuelve 401 cuando hay configuración y 503 si faltan secretos. Nunca apuntar el destino del libro a esta función.
5. Con ambos secretos, Checkout admite por defecto el origen exacto `http://localhost:4220`. Para una vista previa de confianza definir `LECTORLAB_TEST_ORIGIN` sin barra final. El modo predeterminado es test. Definir `LECTORLAB_CHECKOUT_MODE=off` para cerrar nuevas sesiones. Las notificaciones siguen funcionando.
6. Compilar la vista previa web con `EXPO_PUBLIC_LECTORLAB_CHECKOUT=test`. El botón queda oculto por defecto. Un administrador de base de datos debe añadir el UUID de una cuenta de ensayo confirmada a `lectorlab.billing_testers(owner_id)`. Usar una cuenta dedicada sin otros beneficios ni canjes pendientes. La lista se crea vacía. Cancelar la suscripción de prueba antes de retirar la fila para que se registre su estado final. Al retirar la fila, se deja de reconocer ese beneficio de ensayo.
7. El servidor reserva un plan por lector durante una hora. Los reintentos del mismo plan reutilizan una clave de idempotencia. Confirmar el pago en Stripe de pruebas. Al volver, la app vuelve a consultar el acceso durante unos segundos. La URL de regreso nunca concede acceso. El receptor consulta la suscripción vigente con su última factura y valida producto, importe, recurrencia, cliente, cuenta y reserva. Solo una factura pagada y una suscripción activa con vigencia futura habilitan los casos. Un impago suspende ese beneficio. Una baja programada respeta la fecha de fin.

### Verificación

- Ejecutar `node --test scripts/*.test.cjs` y los tres scripts de SQL en una base desechable.
- Para ensayar dos sesiones independientes, ejecutar `node scripts/billing-local.cjs` con `QA_ADMIN` y `QA_ANON` exclusivamente locales. Requiere Auth y PostgREST en 127.0.0.1 puerto 56434, PostgreSQL desechable en el puerto 56432 y psql en PATH. Crea un lector sintético. Se simulan las respuestas de Stripe y la firma. Se comprueban reserva, duplicados, renovación, impago, recuperación, baja, reenvíos y acceso de ambos dispositivos a los casos.
- Antes de abrir ventas, repetir el recorrido desde la interfaz móvil en una vista previa, verificar la configuración comercial del portal y revisar reembolsos, disputas y cambios de plan. Separar datos, catálogo, secretos y destinos de producción. La implementación actual rechaza credenciales y eventos de pago real.

### Comprobación del 20 de diciembre de 2026

Se usaron una cuenta temporal autorizada en AppLector_Journal y dos sesiones independientes de Supabase Auth. Se abrió Stripe Checkout desde la función de la app y se verificó la vuelta con una página de prueba local. Los precios de Stripe de pruebas fueron 4,99 € al mes y 29,99 € al año con IVA incluido para la dirección de ensayo española.

- Las dos sesiones recibieron la misma URL mensual. Una solicitud de otro plan durante la reserva quedó bloqueada. Se corrigió el HTTP 503 genérico para distinguir el bloqueo de la reserva (409) de un fallo de servicio (503).
- Se corrigió el secreto del destino de Premium tras recibir HTTP 401. Al reenviar desde Stripe la factura mensual y después el alta, ambas devolvieron HTTP 204. Las dos sesiones pudieron abrir un caso de Memo. La baja programada conservó el beneficio y la inmediata lo retiró.
- El alta y la factura anual llegaron automáticamente. Las dos sesiones recuperaron el acceso de pago y volvieron al plan gratuito al cancelar. Ambos ensayos quedaron cancelados.
- Ante una entrega fallida, revisar en Stripe Workbench el destino que termina en `/lectorlab-billing`. Comprobar la firma de ese destino y el modo de prueba antes de reenviar el evento original. El destino del libro tiene otra firma. Verificar tanto el estado de la factura como el acceso efectivo en `lectorlab_account` y `lectorlab_case`. Una respuesta HTTP 204 por sí sola puede corresponder a un evento descartado.

## Mi suscripción

Perfil → Mi suscripción abre `/suscripcion`. También hay accesos desde Cuenta LectorLab y el comparador. El plan de la cuenta se consulta con `lectorlab_account`. Los accesos por canje y los de prueba terminan sin renovación automática. El historial de cada suscripción de Stripe se conserva aunque caduque el acceso.

### Configuración

- Aplicar después de billing la migración `20261220021000_lectorlab_portal.sql` (versión remota `20261220002933`). Verificarla solo en una base desechable con `supabase/tests/lectorlab_portal.sql`. Desplegar `lectorlab-portal` con JWT y actualizar `lectorlab-billing` para reconocer las facturas prorrateadas de un cambio de modalidad.
- El piloto web usa el mismo origen exacto y el mismo indicador de compilación que Checkout. El navegador recibe referencias aleatorias. El servidor comprueba la sesión y la cuenta confirmada y resuelve el cliente de Stripe mediante una función reservada al servidor. Antes de abrir cualquier gestión vuelve a comprobar en Stripe el propietario, el producto, el precio y el modo de prueba.
- Configuración de pruebas `bpc_1UoXvvHEDV8FYrLZSF9kFx61`. Fue la primera configuración de este entorno y Stripe la marcó como predeterminada. Se pasa explícitamente en cada solicitud. Mantener el acceso por enlace público desactivado. La clave restringida requiere además crear sesiones de portal de cliente. No registrar ni guardar los enlaces de factura o portal en el almacenamiento de la app.
- En la cuenta mensual, Stripe calcula el ajuste por tiempo sin consumir y muestra el total antes de confirmar. La vuelta de anual a mensual se programa al final del periodo. Si existe un cambio pendiente, la baja se gestiona desde el plan activo en el portal. La cancelación mantiene el acceso al periodo ya pagado. Una URL de regreso nunca concede acceso.
- Las promociones propias están limitadas al final de la práctica, como máximo una por día UTC y tres en siete días. El interruptor de campañas sigue apagado. El ensayo local comprueba que tampoco se muestren durante una baja programada con días pagados pendientes.

### Prueba del 20 de diciembre de 2026

Desde la compilación web local, con una cuenta temporal, se verificaron la consulta de la factura mensual, las opciones de descarga en Stripe y el cambio al plan anual con ajuste de 25,00 €. Se comprobó el retorno automático, se programó la vuelta al plan mensual y se canceló la renovación desde el plan activo. Ambos inicios de sesión mantuvieron el acceso hasta que se finalizó la suscripción de ensayo. Después, el plan gratuito conservó las dos facturas. Se retiraron la cuenta y sus sesiones de Supabase. Se probó el ancho de 390 píxeles en navegador. Quedan la validación en teléfono físico, la revisión de permisos mínimos y la configuración independiente para cobros reales.

## Piloto de planes de aprendizaje

La versión local se compila con `EXPO_PUBLIC_LECTORLAB_PLANS=pilot`. Sin este valor se conserva el recorrido anterior. La interfaz vuelve a consultar `lectorlab_account` al salir de la gestión de la cuenta, al recuperar la aplicación, al vencer el acceso y cada cinco minutos. Ante una respuesta tardía o de otro lector, se conservan las actividades básicas y se ocultan las promociones.

- El reto gratuito rota por diez parejas en días locales. Con 10 XP de aventura y el reto diario completado se abre una pareja adicional de 5 minutos al día. No se descuentan XP. Los intentos del modo libre también cuentan para la segunda pareja. La sesión se completa al registrar los dos ejercicios del día, también desde el catálogo. La meta móvil cuenta tres días de práctica distintos entre los últimos siete. No consume monedas ni duplica los premios.
- La primera serie incluye los cuatro tramos. Cada una de las otras cinco incluye un tramo. Los episodios completados, sus repasos y los retos alcanzados siguen disponibles al caducar Premium. El diario personal y los ajustes de entrenamiento se conservan.
- Con Premium, prueba o beneficio del libro se ofrecen las seis series, el entrenamiento con duración y objetivo, la priorización de repasos y el análisis por intervalos. Los cuatro casos de Memo mantienen sus controles de servidor.
- En la compilación con planes, Metro empaqueta 18 episodios y los títulos y habilidades del resto. El archivo editorial se encuentra en el repositorio y las versiones anteriores pudieron incluirlo. El acceso a los otros 30 textos se comprueba por cuenta en `lectorlab_episode`. Se autoriza la relectura de los episodios abiertos con Premium. Las estadísticas y la ronda extra se calculan localmente con los resultados sincronizados. Los dispositivos sin sincronización mantienen sus propios resultados.
- Para reproducir la carga de contenido en otra base, aplicar `20261220060000_private_episodes.sql` y ejecutar en la misma base el SQL emitido por `node scripts/serial-catalog.cjs`. Comprobar `supabase/tests/private_episodes.sql` en la base aislada. La exportación web del piloto comprueba que no se distribuyan los textos privados.
- Se aceptan únicamente los identificadores internos `book`, `trial` y `premium`. Todo el contenido y las rutas se definen en la app. Sin anuncios para invitados ni durante la actividad. El lector puede cerrar la tarjeta de inmediato.
- Para ensayar el servidor en un entorno aislado, aplicar `20261220050000_learning_plans.sql` antes de actualizar `ai-chat`. La función autenticada `lectorlab_tutor_access()` conserva el presupuesto anterior mientras `lectorlab.launch.plans_open` esté desactivado. Al activarlo, el tutor exige Premium y reserva hasta diez consultas por cuenta y día UTC antes de llamar al proveedor. Una llamada fallida del proveedor consume una reserva. Las pistas y los ejemplos locales siguen disponibles. `campaigns_open` y `trials_open` son independientes.
- Antes de publicar, probar en la misma vista previa el cliente, la función y la base de ensayo con las opciones coordinadas. Confirmar la caducidad y el regreso desde el portal con dos dispositivos físicos. El cliente por sí solo no activa límites de servidor. Para revertir el ensayo, desactivar los interruptores del piloto y reconstruir el cliente sin la variable del piloto.
- La batería SQL incluye `supabase/tests/learning_plans.sql`, que crea y revierte datos sintéticos en una base aislada. El resto de pruebas cubre los topes de promociones, la denegación del tutor antes de consumir IA y las respuestas tardías al cambiar de cuenta.
