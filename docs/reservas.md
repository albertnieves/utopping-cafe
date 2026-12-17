# Reservas de UTOPPING · Piloto local 0.3

## Probar en cinco minutos

Con Node.js 24 o superior, abre una terminal en la carpeta del proyecto y ejecuta `npm start`. Entra en http://127.0.0.1:3286 y abre otra ventana privada para hacer de cliente. Para probar con el móvil en una red privada, en Mac ejecuta `bash Abrir.command` en lugar de `npm start`. Deja la terminal abierta y usa la dirección que imprime para el móvil.

1. Abre **Panel de cafetería** en el pie. Introduce el PIN de la terminal. La sesión caduca a las ocho horas y se cierra al salir del panel.
2. En **Cupos y horarios**, selecciona el primer día disponible, deja una unidad de mango y una plaza a las 10:00. Guarda.
3. En el móvil reserva un mango a esa hora con un alias de prueba. En el ticket puedes cambiar la fecha, cancelar o copiar el enlace privado. Cualquiera con ese enlace puede gestionar la reserva. Funciona en dispositivos con acceso al mismo servidor y dirección.
4. Abre **Reservas** en el panel para esa fecha. El selector muestra los pedidos abiertos por día. La cola y los tickets visibles se actualizan cada diez segundos. También puedes pulsar Actualizar.
5. Pulsa **Confirmar**, **Marcar lista** y **Entregar**. En el móvil abre **Mis reservas** en Reseñas para dejar una valoración. En el panel elige **Reseñas** para publicarla u ocultarla.

![Panel de reservas](panel.png)
![Configuración diaria](cupos.png)

## Reglas configuradas

- Se ofrecen los siete próximos días laborables, sin incluir hoy. El calendario usa Europe/Madrid. El panel incluye hoy y los catorce días anteriores.
- Cada reserva de frutas o pedido de postres ocupa una plaza por turno independientemente del número de unidades. Se proponen seis plazas por turno. El equipo puede cambiar los topes diarios por sabor y por turno, cerrar un turno con cero plazas si está vacío o cerrar el día sin cancelar compromisos previos.
- El cliente puede cambiar su reserva hasta el día anterior mientras siga pendiente o confirmada. Cambiarla requiere una nueva confirmación. El equipo puede cancelar hasta la entrega. Cancelar devuelve existencias y plaza. Entregar mantiene el consumo de ambos cupos.
- Los pedidos de postres y las reservas de frutas se tramitan por separado. La entrega a domicilio usa direcciones ficticias. Los estados se consultan en la web. No se envían SMS, correos ni avisos a terceros.

## Almacenamiento y puesta en marcha

El servidor usa SQLite, una fila por pedido y una por agenda diaria. Una transacción comprueba el stock y el turno antes de escribir. La tabla events conserva las acciones con fecha e identificador. Los enlaces se identifican mediante SHA-256 en las reservas nuevas. La base antigua se migra automáticamente a la primera apertura y la tabla demo_archive conserva los datos originales, incluidas las claves antiguas. Protege las copias igual que la base de datos.

Antes de actualizar una instalación, detén el proceso y guarda una copia privada de la carpeta data completa. Para restaurar, con el proceso detenido, conserva la carpeta actual aparte y coloca la copia en su ubicación original. No mezcles datos de prueba con datos de clientes.

Este piloto funciona en una red privada. La versión HTML portátil solo guarda datos en ese navegador y carece de enlaces compartidos y autenticación de equipo. Antes de abrir el servicio a clientes hacen falta tarifas, horarios, límites y políticas acordadas con el local, HTTPS, usuarios individuales, límites contra abuso de reservas, protección de datos, copias periódicas y un canal de atención. No publiques el servidor de desarrollo.
