# UTOPPING · Preparación de la web

**Estado actual** — demo sin publicar. Usa Node.js 24 y `npm start` para probar la portada. El panel del equipo se abre desde el pie o en `/panel`. La página de acceso se sirve con `noindex` y `no-store`, y se excluye del sitemap. La API valida la sesión y el perfil en el servidor antes de entregar datos del CRM. El HTML portátil de `npm run build` sirve para enseñar la experiencia sin servidor. Los controles de red, las cuentas, el SEO dinámico y las métricas requieren el servidor.

## Antes de exponerla

1. Confirmar con el titular dominio, razón social, NIF, domicilio fiscal y correo de privacidad. Completar y revisar los borradores de `web/legal.js` en ambos idiomas, en especial alojamiento, transferencias, conservación, gestión de derechos y prueba de consentimiento. Adaptar las condiciones al cobro, entrega, cancelación y reclamaciones reales si se habilitan ventas. Revisar también el aviso legal y las obligaciones aplicables al negocio.
2. Validar alérgenos, carta, fotos, precios y horarios. Separar la base de producción de las pruebas, preparar copias, restauración y borrado. Revisar [la hoja de ruta](hoja-de-ruta.md).
3. Configurar el entorno del servidor. El modo de producción aplica HTTPS directamente en Node y requiere configuración completa. Usar un certificado válido con renovación y reinicio programados. No subir secretos, claves ni datos personales a Git. El modo local mantiene HTTP para pruebas privadas.
4. Verificar los enlaces desde el dispositivo del negocio, en especial Google Maps, que respondió 429 en la comprobación automática. Probar envío, cancelación y gestión de una reserva. Revisar también los enlaces externos en móvil. Uber Eats abre su buscador y puede pedir ubicación.
5. Tras validar los textos y aprobar la apertura, activar la indexación explícitamente. Probar la tarjeta social y enviar el sitemap del dominio verificado a Google Search Console.

## Variables del servidor

| Variable | Uso |
| --- | --- |
| `NODE_ENV` | `production` exige HTTPS, HSTS y cookie segura de personal. |
| `PUBLIC_URL` | Origen HTTPS sin ruta ni barra final. Se usa para redirecciones, canonical, Open Graph y sitemap. |
| `LEGAL_OWNER`, `LEGAL_NIF`, `LEGAL_ADDRESS`, `PRIVACY_EMAIL` | Datos públicos aprobados por el titular. |
| `TLS_CERT`, `TLS_KEY` | Rutas privadas a cadena de certificados y clave PEM, fuera del repositorio. |
| `STAFF_PIN` | Secreto aleatorio del titular de al menos 16 caracteres en producción. |
| `DB_FILE` | SQLite privado y persistente. Nunca reutilizar la base de demostración. |
| `HOST`, `PORT`, `HTTP_PORT` | Dirección de escucha y puertos. Por defecto en producción 127.0.0.1, 443 y 80. Publicar mediante mapeo seguro de puertos. No confiar en cabeceras de proxy. |
| `ENABLE_INDEX` | Solo el valor `yes` en producción habilita rastreo. No sustituye a un control de acceso. |

La redirección 308 solo afecta a GET y HEAD. Las escrituras HTTP se rechazan. El servidor usa límites por IP en memoria para reservas, reseñas, cambios, accesos y métricas. Con múltiples procesos o un proxy hay que adaptar el control de IP y centralizar límites y sesiones.

## Verificaciones

- `npm test` comprueba la API, sesiones y permisos, páginas, enlaces internos, métricas privadas y protección ante abuso.
- Las rutas `/privacidad`, `/terminos` y `/cookies` disponen de versión catalana con prefijo `/ca`. El servidor genera `/robots.txt` y `/sitemap.xml` y entrega una página propia con estado 404.
- El CRM muestra en **Análisis** los eventos voluntarios por día. Visitas cuenta cargas, abrir reserva cuenta aperturas del selector de frutas y confirmaciones cuenta solicitudes de frutas o postres registradas por el cliente. Son recuentos orientativos, sin visitantes únicos ni atribución de ventas. Rechazar y retirar detiene nuevos eventos.
- Mediana local de tres cargas en Chromium, sin caché, 390 × 844, 5 Mbps de descarga, 2 Mbps de subida, 80 ms de latencia, sin limitación de CPU. Con la salpicadura, el evento de carga llegó a los 2,60 s y el contenido principal (LCP) a los 0,56 s. Se transfirieron 1,86 MB, incluidos los 435 kB del vídeo. Antes de añadirlo eran 2,51 s, 0,57 s y 1,42 MB. Repetir con el alojamiento y el certificado reales.
- Probar en iPhone y Android con desplazamiento, toque y ahorro de energía. Si hay un proxy o una CDN, comprobar que admite solicitudes parciales de vídeo y respeta las cabeceras de rango. La versión web omite la descarga de la animación al arrancar con la reducción de movimiento activada. La versión portátil incluye el archivo para funcionar sin red.
