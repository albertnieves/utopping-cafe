# UTOPPING · Viladecans

Propuesta privada de Albert Nieves para enseñar cómo pasar del vídeo de producto a una recogida organizada.

## Guion de 90 segundos

Empieza en la portada. Invita a Mohammed a tocar el grano sobre la taza o deslizar la página hacia abajo. Tras la salpicadura, puede tocar la taza o pulsar «Repetir la caída». Con la reducción de movimiento activada, la portada se mantiene estática. También tienes el [vídeo con la repetición a cámara lenta](mieludo.mp4).

«Vamos a acompañar el Café Mieludo con dos croissants diferentes. ¿Cómo los prepararías tú?»

Abre Descubrir el café, despliega El secado y El tueste. Pulsa Toppings y enseña el vídeo de la barra. Añade Kinder con Oreo y chocolate con Lotus. El subtotal de referencia es de 10,60 €. Elige la recogida con un alias de prueba y revisa las dos combinaciones en el panel para la fecha elegida. Para enseñar el reparto usa una dirección ficticia. Just Eat requiere repetir la selección y confirmar allí. No se transfieren pedidos ni datos.

«Cuando alguien ve el mango en TikTok, ¿cómo sabe si quedará uno cuando llegue? Vamos a probarlo desde el móvil.»

1. En el pie de página, abre Panel de cafetería. En Cupos y horarios deja una unidad de mango para el primer día disponible y guarda. Si usas una única pestaña, pulsa **Ver web**.
2. En el móvil, cambia a catalán, reserva ese mango, elige hora y usa el alias Sol. Enseña el ticket. Vuelve a abrir la reserva para mostrar que aparece agotado.
3. En el ordenador abre **Reservas** en el panel, elige el mismo día y pulsa Actualizar. Enseña el recuento y pulsa Confirmar, Marcar lista y Entregar por orden. Confirma la entrega en la tarjeta. Si eliges Cancelar en su lugar, se libera la unidad.
4. En el móvil, en Reseñas, abre Mis reservas y deja una opinión de prueba. En el panel pulsa Reseñas, Actualizar y Publicar. Recarga la portada del móvil para verla.
5. Enseña el vídeo del cruasán de pistacho y pregunta qué crujiente elegirían. Prepara la combinación en pantalla. El enlace abre Just Eat, donde se elige de nuevo. Evita completar un pedido real.

## El cierre de la presentación

Abre el [panel de Mohammed](negocio.md) con datos ficticios. Elige **Por confirmar**, abre una reserva y enseña cómo pasa a preparación. Vuelve a **Resumen**, pulsa **Seguimientos** y abre la ficha de Laia para revisar sus visitas y su saldo de puntos. En la copia portátil `dist/Utopping-CRM.html` puedes hacer este recorrido directamente, sin PIN.

## Dos formas de enseñar la web

- Para ensayar sin servidor, genera el archivo con `npm run build` usando Node.js 24 o superior y abre `dist/Utopping.html` en el navegador de escritorio. Usa una sola pestaña para ambos papeles. Se guarda en ese navegador si permite almacenamiento local. Los enlaces externos necesitan internet.
- Para conectar móvil y ordenador usa Node.js 24 o superior. Descomprime y abre Abrir.command en Mac desde Terminal con bash Abrir.command dentro de la carpeta utopping-cafe. Usa la URL del Mac y la del móvil que imprime. El PIN se genera al arrancar. Ambos dispositivos deben estar en la misma red privada de confianza. Si la red aísla los dispositivos usa la demo de un navegador.
- En otros sistemas lanza npm start desde la carpeta y abre http://127.0.0.1:3286 para uso local. Configura HOST y PORT para cambiar la interfaz y el puerto. El panel requiere el PIN que aparece en la consola. Control+C detiene el servicio. Los datos permanecen en data/utopping.sqlite. Para una sesión temporal usa DB_FILE=:memory:.
- Desde la raíz usa `npm run offline` para regenerar el HTML y `npm test` para probar la API con una base temporal en memoria.

## Antes de vender la puesta en marcha

Albert ha identificado el café como Mieludo. La información del método procede de la marca. Confirmar con el local la variedad servida y los precios de tienda. La taza naranja con marca es una recreación. Confirmar también precios, alérgenos, disponibilidad, horarios de temporada, festivos y turnos. Las imágenes se recrearon con IA y el logotipo se redibujó para la propuesta. Sustituir por materiales aprobados. Los cupos por sabor y día y las horas son ejemplos. Los siete días de reserva excluyen fines de semana. No se envían pedidos, avisos ni pagos. Las opiniones solo proceden de pruebas entregadas y moderadas. No se importan reseñas de Google.

Usar alias de prueba. El servidor de demostración utiliza HTTP local, un PIN compartido y SQLite para un único proceso. No exponer a internet. Para producción hacen falta HTTPS, cuentas del personal, protección frente a abuso, política de privacidad, borrado de datos, copias de seguridad y un canal de confirmación acordado con el local.

## Referencias

- https://www.instagram.com/utopping.cafe/ — identidad, frase de marca y horario entre semana en las capturas aportadas.
- https://www.tiktok.com/@utopping/video/7630093270814559510 — seis sabores publicados, sin garantía de existencias actuales.
- https://www.tiktok.com/@utopping/video/7574386871640378646 — preparación del cruasán.
- https://www.tiktok.com/@utopping/video/7630765604739304726 — degustación del postre.
- https://www.just-eat.es/restaurants-utopping-viladecans/menu — combinaciones y precios de plataforma, sujetos a cambios.
- https://xarxacomercial.cat/listings/utopping/ — teléfono, dirección y oferta.
- https://miramar.junior-report.media/una-nova-cafeteria-a-viladecnas/ — entrevista local.
- https://github.com/davidjerleke/embla-carousel — carrusel táctil. Licencias de la biblioteca y las fuentes en archivos TXT.

- https://mieludo.com/ — origen y elaboración según Café Mieludo.

## Demostración visual

Desplázate despacio desde la portada para dejar caer el grano sobre el espresso. El movimiento se desactiva si el sistema solicita reducir animaciones. En Toppings elige croissant, donut, vaso de fresas o porción de cheesecake y cambia las cremas y los crujientes. En el móvil la vista previa acompaña a los selectores. La simulación utiliza 5,90 € para las fresas y 5,50 € para la porción de cheesecake. Son importes ficticios. Validar formato, combinaciones y tarifas con el local. Las imágenes son recreaciones y los trocitos se superponen por software. El aspecto del pistacho se inspira en la pieza verde mostrada en el vídeo de degustación de @utopping. El relleno es ilustrativo.

## Personalizador fotográfico

En el móvil la foto queda visible mientras eliges la crema y el crujiente. Cada base recuerda la última combinación durante la sesión. Cambia varias veces de topping para comprobar cómo se cancela la caída anterior. Con movimiento reducido se muestra directamente la foto terminada.
