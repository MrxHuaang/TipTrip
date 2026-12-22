# TipTrip · Android

Registra lo que ganas en cada reparto y lo que gastas en la moto. La pantalla de inicio muestra el neto en pesos colombianos, el avance hacia tu meta diaria y tus últimos movimientos.

**[Descargar TipTrip.apk](https://github.com/MrxHuaang/TipTrip/releases/latest/download/TipTrip.apk)** · [Versiones](https://github.com/MrxHuaang/TipTrip/releases) · [Código de Android](android)

<img src="docs/tripmain.png" width="30%" alt="Neto y meta del día"> <img src="docs/tripadd.png" width="30%" alt="Ingreso con valores recientes"> <img src="docs/tripstats.png" width="30%" alt="Resultados de siete días">

Las capturas usan datos ficticios. La aplicación inicia vacía y funciona sin conexión ni permisos de Internet, ubicación o acceso a Rappi. Es un proyecto independiente.

## Primeros pasos

1. Con la moto detenida, toca **Ingreso**, elige el importe sugerido o usa el teclado y guarda. La categoría inicial es Pedido. Para ahorrar toques, cada categoría ofrece sus últimos valores.
2. Registra solo lo que ganaste por el pedido. Si la propina ya está incluida, no vuelvas a sumarla. Para anotar combustible, elige **Gasto**.
3. Toca un registro para corregirlo o eliminarlo. El aviso de guardado permite deshacer el cambio.
4. En **Jornada de hoy** añade horas activas y kilómetros. En **Historial** puedes elegir otra fecha. Divide manualmente los turnos que cruzan medianoche.
5. En **Resumen**, compara hoy, los últimos siete días y los últimos treinta. Toca una barra para abrir su fecha. El neto descuenta los gastos registrados. Cada tasa usa únicamente los días con horas o distancia informadas. La cuenta de días cumplidos se calcula con la meta actual.

## Registro desde la notificación

En Ajustes activa **Notificación rápida** y permite las notificaciones de Android. Despliega la notificación y pulsa **+ Ingreso** o **− Gasto**. Escribe el monto en pesos, cambia la categoría si hace falta y pulsa Guardar o la tecla de confirmación del teclado. El panel se cierra y vuelves a la pantalla anterior. Tocar el cuerpo de la notificación abre un ingreso. La notificación no muestra importes.

Los registros rápidos usan la hora local y aparecen en el mismo historial. Puedes desactivar el acceso en Ajustes. Si el sistema retira la notificación, abre TipTrip para recuperarla. Android puede exigir desbloquear el teléfono.

## Actualizaciones y respaldo

Android 12 o posterior. Instala el APK sobre la versión existente para mantener los datos. En Ajustes puedes exportar movimientos a CSV o crear una copia JSON que también incluye las jornadas y la meta. Restaurar sustituye los datos locales tras una confirmación. Guarda una copia fuera de la app antes de desinstalar, borrar sus datos o cambiar de teléfono.

## Desarrollo

Desde la versión 1.3, la primera apertura importa los datos de WebView a un archivo privado de Android. La pantalla principal y el panel rápido comparten ese archivo y comprueban si cambió antes de guardar.

La carpeta android contiene la actividad Java, el selector de archivos de Android y la interfaz local para WebView. El archivo index.html en la raíz sigue siendo la demo web anterior, sin persistencia.

Para compilar en Windows usa PowerShell 7, JDK 21, Android SDK Platform 35 y Build Tools 36.0.0. Desde la raíz ejecuta `./android/build.ps1`. El APK queda en android/build. La primera compilación crea una clave local y solicita contraseña. Puedes indicar la ruta de la clave mediante TIPTRIP_KEYSTORE y la contraseña mediante TIPTRIP_SIGN_PASS. Una firma diferente no permite actualizar el APK publicado.

Para comprobar la actualización, crea un pedido en la versión anterior, instala el nuevo APK sin borrar datos y confirma que el importe no cambió. Prueba guardado, deshacer, edición, cambio de fecha, meta, respaldo y restauración con datos de prueba.

Las fuentes Instrument Sans y Funnel Display incluyen sus licencias en android/assets. Los datos personales y las claves de firma quedan fuera del repositorio.
