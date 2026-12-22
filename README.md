# TipTrip

Diario de ingresos y gastos de reparto en pesos colombianos. El nombre combina *tip* (propina) y *trip* (viaje).

<img src="preview.png" width="300" alt="Registro de jornada en TipTrip">

## Probar

Abre index.html en un navegador, o descarga TipTrip.html de Releases. El prototipo incluye datos ficticios y conserva los cambios solo mientras la página siga abierta. No lo uses para guardar cuentas reales todavía.

- Elige Ingreso o Gasto, marca el importe y guarda.
- Toca un movimiento para corregirlo. Deshacer revierte el último cambio.
- Revisa el neto diario y el total por categoría en Resumen.

## Plan para Android

1. Registro con una mano y almacenamiento local. Separar ganancias propias de dinero recaudado para terceros. Evitar doble conteo de propinas.
2. Jornadas con pausas y kilometraje opcional. Calcular neto por hora activa y por kilómetro con datos completos.
3. Historial, metas, exportación CSV y copias de respaldo. Comprobar persistencia y turnos que cruzan medianoche.

## Distribución

Ejecuta python pack.py con Python 3 para generar TipTrip.html autocontenido. No requiere conexión ni dependencias externas. Las fuentes y sus licencias están en assets. Proyecto personal independiente de Rappi.
