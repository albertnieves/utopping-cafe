# UTOPPING Café · Viladecans

[Preparación para publicar, privacidad, seguridad y rendimiento](docs/publicacion.md)

**CRM de negocio** · [Guía de finanzas, inventario, fidelización, campañas y equipo](docs/negocio.md) · Ejecuta `npm run demo` con Node.js 24 para probar los perfiles.

**Del vídeo de un croissant a un pedido listo para recoger.** Una propuesta para que quien descubre UTOPPING en redes pueda elegir sus toppings o reservar una fruta helada desde el móvil, y para que el equipo sepa qué preparar y a qué hora.

[Ver la caída del grano · 8 s](docs/mieludo.mp4) · [Ver el personalizador · 10 s](docs/personalizador.mp4) · [Presentar la demo en 90 segundos](docs/demo.md) · [Probar las reservas](docs/reservas.md) · [Hoja de ruta](docs/hoja-de-ruta.md)

[![Una gota se eleva sobre la crema del Café Mieludo en la portada de UTOPPING](docs/portada.png)](docs/mieludo.mp4)

## ¿Dónde estamos?

[![Progreso por hitos del proyecto](docs/progreso.svg)](docs/hoja-de-ruta.md)

**Demo funcional en red privada · v0.3.0 · Castellano y catalán.** El siguiente paso es validar la carta, los alérgenos, los horarios y los cupos con Mohammed. La barra cuenta hitos del [plan propuesto](docs/hoja-de-ruta.md), cada uno con el mismo peso. No estima horas de trabajo.

## La experiencia del cliente

### Un café y un postre a tu manera

Desliza la portada o toca el grano para que caiga en la taza de Café Mieludo. La crema se abre, una gota se eleva y las ondas se disipan. Toca la taza para repetir. La [animación en 3D](scripts/coffee) se prepara de antemano y respeta la preferencia del dispositivo de reducir el movimiento.

Después puedes elegir entre croissant, donut, vaso de fresas y cheesecake. La foto cambia con la crema y el crujiente cae sobre el postre. Si vuelves a la base anterior, recuperas tu combinación.

![Configurador fotográfico con selección de base, crema y crujiente](docs/personalizador.png)

[Ver la versión móvil](docs/movil.png) · [Ver la caída de los toppings en vídeo](docs/personalizador.mp4)

### ¿Queda mango para mañana?

El escaparate muestra seis sabores de frutas heladas *trompe-l’œil*. Para reservar, elige el día, consulta cuántas unidades quedan y selecciona una hora con plazas libres.

![Carrusel de frutas heladas con mango, pistacho y frambuesa](docs/frutas.png)

| 1 · Elige las frutas | 2 · Busca una hora | 3 · Sigue tu reserva |
| :---: | :---: | :---: |
| ![Sabores y cantidades](docs/seleccion.png) | ![Turnos en catalán](docs/horas.png) | ![Ticket de prueba](docs/ticket.png) |

El ticket permite consultar el estado y cambiar o cancelar la reserva dentro de plazo. Tras la entrega, el cliente puede dejar una reseña para que el equipo la revise.

## Detrás del mostrador

El equipo ve los pedidos del día, confirma cada reserva y la marca como lista y entregada. Al reservar el último mango, se agota en la web. Si se cancela la reserva, se recuperan el mango y la plaza del turno.

![Panel del equipo con agenda y estados de los pedidos](docs/panel.png)

<details>
<summary><strong>Ver cómo se ajustan las unidades por sabor y las plazas por turno</strong></summary>

![Configuración de cupos y horarios](docs/cupos.png)

Los pedidos de postres y las reservas de frutas comparten las plazas del turno. El equipo puede cerrar un día y mantener las reservas existentes. Consulta las [reglas de disponibilidad](docs/reservas.md).

</details>

Las capturas muestran la aplicación de prueba. Las imágenes de producto son recreaciones con IA y el logotipo se redibujó para la propuesta. Los precios, los cupos y las opiniones de prueba son ilustrativos. [Referencias y materiales pendientes de aprobación](docs/demo.md#referencias).

## Arranque local

Con Node.js 24 o superior, ejecuta `npm start` desde esta carpeta. Abre [la web local](http://127.0.0.1:3286), pulsa **Panel de cafetería** en el pie e introduce el PIN que aparece en la terminal. Para probar en Mac y móvil en una misma red privada usa `bash Abrir.command`.

El [guion de demostración](docs/demo.md) explica cómo presentar una reserva y su recogida. Con `npm run build` se genera `dist/Utopping.html` para trabajar sin servidor en una sola pestaña. Este modo guarda los pedidos en el navegador y no comparte datos con el servidor.

## Desarrollo

- `npm test` comprueba la API en memoria sin modificar las reservas locales.
- `npm run progreso` actualiza la barra desde las casillas de la hoja de ruta.
- `npm run dev` reinicia el servidor cuando cambian los módulos de Node. Recarga el navegador para ver cambios en la web.
- `npm run offline` genera el HTML autónomo.
- `npm run build` genera la misma versión autónoma sin dependencias externas.

| Ruta | Contenido |
| --- | --- |
| `web/` | Diseño, textos ES/CA, catálogo, imágenes y personalizador |
| `web/toppings.js` | Distribución y movimiento del crujiente sobre cada foto |
| `web/logic.js` | Reglas de pedidos, fechas y reservas compartidas con el servidor |
| `system/server.cjs` | API HTTP, controles de personal y almacenamiento SQLite |
| `system/storage.cjs` | Persistencia, migración y transacciones SQLite |
| `web/reservations.js` | Turnos, gestión de tickets y panel del equipo |
| `tests/` | Pruebas de integración |
| `data/utopping.sqlite` | Datos locales que Git excluye |
| `scripts/` | Generación de la demo portátil y la barra de progreso |

El servidor acepta las variables opcionales `HOST`, `PORT`, `STAFF_PIN` y `DB_FILE`. Si omites el PIN genera uno al arrancar. Usa `DB_FILE=:memory:` para descartar los datos al cerrar el proceso.

## Alcance actual

Demostración privada. Usa alias ficticios y una red de confianza. El reparto y los cobros se simulan. Los enlaces a plataformas externas no transfieren el carrito. Antes de abrir al público hay que validar precios, imágenes, horarios y alérgenos con la cafetería, configurar HTTPS, cuentas del personal, protección frente a abuso, privacidad y copias de seguridad.

---

Desarrollado por [Albert Nieves](https://github.com/albertnieves).
