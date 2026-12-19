# Cuenta LectorLab · piloto de acceso

La cuenta reside en LectorApp, en la ruta `/cuenta`. La tienda enlaza al portal. El sitio no copia cookies ni tokens de la app, ni necesita guardar la contraseña. El laboratorio local de la web continúa siendo local. El lector puede usar su cuenta actual. El correo que cuenta para el canje es el confirmado por Auth, nunca el editable en el perfil.

## Alcance

- La suscripción existente en `profiles` sigue bajo control de su proveedor. La consulta del plan reúne pagos y beneficios vigentes. Las compras de objetos, XP, progreso y datos del libro son independientes.
- La prueba opcional de 168 horas empieza solo al aceptarla y tiene un único uso por cuenta. El interruptor de la base se crea apagado.
- Un cargo verificado de Después de leer genera un beneficio de 720 horas. Si ya hay acceso, el lector puede volver a reclamarlo cuando termine. No hay renovación automática ni se modifica la facturación de terceros.
- Al reclamar se elimina la huella del correo y se conserva la referencia del cargo para impedir duplicados. Un reembolso o una disputa bloquean ese beneficio, incluso si llegan antes del aviso de pago. La resolución favorable de una disputa requiere revisión manual.
- La primera actividad protegida es La biblioteca de Mara. El servidor entrega el material tras comprobar la vigencia. Todos los ejercicios anteriores siguen disponibles. Esta actividad de muestra no acredita XP.
- El piloto no incluye regalos transferibles, Amazon, suscripción recurrente de Stripe, administración, cuota mensual del tutor ni publicidad.

## Orden de integración

1. Usar proyectos de ensayo separados para Supabase, el Worker y Stripe. Confirmar que Auth exige verificar la dirección y que no se autoconsidera verificada. Añadir la URL exacta del portal al listado de redirecciones de Auth. La dirección que se proporciona al pagar debe coincidir con la cuenta.
2. Comprobar que existen las columnas protegidas de la migración 012 y la función de registro de perfiles. Aplicar `20261219153000_lectorlab_access.sql` y ejecutar `supabase/tests/lectorlab_access.sql` en la base de pruebas desechable. El archivo SQL usa transacción y rollback. El esquema lectorlab debe permanecer fuera de los esquemas expuestos.
3. En la función y en el Worker, configurar `LECTORLAB_BOOK_MODE=test` y un secreto aleatorio independiente `LECTORLAB_BOOK_SECRET` de al menos 32 caracteres, distinto por entorno. Desplegar únicamente la función `lectorlab-book` con `--no-verify-jwt`. Esta entrada verifica la firma y la antigüedad de cada petición del Worker. El resto de funciones mantienen su configuración. La clave de servicio queda en Supabase.
4. Configurar en el Worker `LECTORLAB_BOOK_URL` con la URL HTTPS de la función. Seguir las instrucciones de la tienda para el destino de eventos. El canje no necesita que el usuario siga en el navegador de compra. El estado de la descarga vuelve a intentar entregar el beneficio si el webhook se retrasa.
5. Para habilitar la prueba en la base aislada, ejecutar como administrador `update lectorlab.launch set trials_open=true where singleton`. Cambiar a false detiene nuevas pruebas sin invalidar las vigentes. El modo de prueba del Worker solo puede apuntar a la base de ensayo.
6. Publicar primero la aplicación de prueba y después la tienda de prueba con el enlace al portal correspondiente. Verificar inicio y alta con correo y Google, compra de ensayo, reintento, doble canje, caducidad, reembolso y acceso desde otro dispositivo. Confirmar que una segunda cuenta sin compra no recibe la actividad. Comprobar que la descarga del libro funciona aunque la función falle.
7. La apertura comercial requiere configurar credenciales independientes, confirmar los permisos reales, revisar las condiciones del beneficio y probar la descarga privada. No usar eventos de ensayo en producción. Si se detiene la venta, conservar la recepción de reembolsos de ventas anteriores.
