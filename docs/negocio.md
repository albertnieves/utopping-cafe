# UTOPPING · Gestión de la cafetería

Con Node.js 24 o superior, ejecuta `npm run demo` y entra en [el panel local](http://127.0.0.1:3298/panel). Deja el usuario vacío e introduce el PIN que aparece en la terminal. La demo conserva los cambios en `data/negocio-demo.sqlite`, separada de la base de `npm start`. El PIN cambia al reiniciar. Usa únicamente información ficticia.

La alternativa portátil se genera con `npm run build`. Abre `dist/Utopping-CRM.html` para ensayar en un navegador sin servidor. Los permisos individuales requieren el servidor.

## Panel de Mohammed

Desde la tienda, pulsa **Panel de cafetería** en el pie. En el ordenador, la barra izquierda muestra las secciones disponibles para tu perfil. En el móvil, pulsa el menú de arriba a la izquierda. Puedes recargar la página o guardar el enlace de una sección. La sesión del servidor dura hasta ocho horas. Para terminarla usa **Salir del panel** junto al nombre de usuario o **Ver web** para volver a la cafetería. Cerrar la pestaña puede dejar la sesión activa.

![Resumen de ventas y próximas reservas de Utopping](resumen.png)

[Acceso del equipo](acceso.png) · [Resumen en móvil](panel-movil.png) · [Finanzas en móvil](finanzas.png) · [Clientes](crm.png)

En **Resumen**, el selector de 7, 14 o 30 días cambia las ventas, el ticket medio y los productos más vendidos. Los pedidos abiertos, la reposición y los seguimientos indican el trabajo pendiente independientemente de ese periodo. Elige una reserva para localizarla en la agenda de su día. Pulsa **Por confirmar** para abrir la primera fecha con pendientes y **Seguimientos** para filtrar los contactos de hoy o atrasados.

La demo carga ejemplos solo en una base nueva. Las cifras del recorrido corresponden a su primera apertura. Para empezar sin ejemplos usa `npm start` con una base vacía y abre [el panel del servidor local](http://127.0.0.1:3286/panel).

## Recorrido para Mohammed

1. **Finanzas.** Muestra los siete tickets de ejemplo. La demo arranca con 57,90 € en ventas, 20,70 € de coste directo y 3,50 € de gastos. El resultado estimado es de 33,70 €. Registra un gasto de hoy para ver cómo cambia. Los periodos siguen la hora de Madrid.
2. **Análisis.** Cambia entre hoy, siete días, catorce días, treinta días e histórico. Los productos se ordenan por unidades entregadas. Una ficha cuenta como recurrente a partir de dos tickets entregados en ese periodo.
3. **Inventario.** Abre Croissant y modifica el recuento o el mínimo. Una alerta aparece cuando el disponible alcanza el mínimo o queda por debajo. Los pedidos abiertos comprometen unidades, cancelar las libera y entregar descuenta el stock una sola vez. Un saldo negativo señala un descuadre. El inventario por producto es informativo y los cupos de reserva siguen gestionándose por separado.
4. **Club.** Cada ticket entregado y vinculado aporta un punto. Canjea los tres de Laia por un café. Los identificadores consumidos no se pueden reutilizar aunque se cambie la vinculación.
5. **WhatsApp.** Solo si existe autorización expresa, registra el teléfono internacional con + y marca el permiso del cliente en su ficha. Desmarca la casilla y guarda para revocarlo. Crea una plantilla con `{nombre}` para todos los autorizados o para recurrentes históricos. Se comprueba de nuevo el permiso al abrir el borrador individual en WhatsApp. El envío es manual y abrir el enlace transfiere el teléfono y texto a WhatsApp. No uses números reales durante la demo.
6. **Equipo.** El titular crea, reemplaza o revoca accesos. Usa un usuario de 3 a 31 caracteres y una contraseña de 10 a 100 caracteres. Reemplazar o revocar una cuenta cierra sus sesiones en el servidor. Prueba los roles desde una segunda ventana privada.

| Perfil | Pedidos | Cupos y reseñas | CRM y finanzas | Cuentas |
| --- | --- | --- | --- | --- |
| Barra | Sí | Sin edición | Sin acceso | Sin acceso |
| Responsable | Sí | Sí | Sí | Sin acceso |
| Titular | Sí | Sí | Sí | Sí |

## Límites del piloto

Los precios internos y costes se expresan en céntimos en la base de datos. Cada entrega nueva conserva la valoración y la fecha de entrega. Los tickets anteriores a este módulo se estiman con las tarifas actuales y su fecha de recogida. No se descuentan otra vez del inventario. Los cambios de tarifa interna no modifican la carta pública.

Las cifras son orientativas. No hay conciliación bancaria, impuestos, facturación fiscal ni integración con el TPV. Los gastos se registran manualmente, incluidos los costes de recompensas si procede. Antes del lanzamiento, acordar con el negocio las tarifas, el programa de puntos, el tratamiento de datos, las autorizaciones y los controles de acceso descritos en la [guía de reservas](reservas.md).
