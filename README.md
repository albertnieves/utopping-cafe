# UTOPPING · Viladecans

Web en castellano y catalán para configurar postres con fotografías y reservar frutas heladas. El panel permite ajustar cupos, tramitar pedidos y moderar reseñas.

![Personalizador de postres](docs/personalizador.png)

[Guía del sistema de reservas y panel](docs/reservas.md)

## Arranque local

Con Node.js 24 o superior, ejecuta `npm start` desde esta carpeta. Abre [la web local](http://127.0.0.1:3286), pulsa **Panel de cafetería** en el pie e introduce el PIN que aparece en la terminal. Para probar en Mac y móvil en una misma red privada usa `bash Abrir.command`.

El [guion de demostración](docs/demo.md) explica cómo presentar una reserva y su recogida. El ZIP incluye `dist/Utopping.html` para trabajar sin servidor en una sola pestaña. Este modo guarda los pedidos en el navegador y no comparte datos con el servidor.

## Desarrollo

- `npm test` comprueba la API en memoria sin modificar las reservas locales.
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
| `scripts/` | Generación de la demo portátil |

El servidor acepta las variables opcionales `HOST`, `PORT`, `STAFF_PIN` y `DB_FILE`. Si omites el PIN genera uno al arrancar. Usa `DB_FILE=:memory:` para descartar los datos al cerrar el proceso.

## Alcance actual

Demostración privada. Usa alias ficticios y una red de confianza. El reparto y los cobros se simulan. Los enlaces a plataformas externas no transfieren el carrito. Antes de abrir al público hay que validar precios, imágenes, horarios y alérgenos con la cafetería, configurar HTTPS, cuentas del personal, protección frente a abuso, privacidad y copias de seguridad.
