# La caída del grano

La web ya incluye `web/splash.mp4`. Para probarla basta con Node.js 24 y `npm start`. El vídeo de presentación en `docs/mieludo.mp4` incluye una segunda toma ampliada a media velocidad y queda fuera de las descargas de la web.

## Regenerar el efecto

Desde la raíz, ejecuta `bash scripts/coffee/render.sh` con Bash, g++ con C++17 y FFmpeg con libx264. Después ejecuta `npm run build` para incorporar el cambio a las demos portátiles. El render usa los recursos locales de la portada.

- La foto mide 1536 × 1024. El centro del café está en (884, 446). El clip de 480 × 384 empieza en (644, 206). El recorte deja espacio vertical para la gota y conserva la textura de la crema hasta el borde.
- `splash.cpp` construye la superficie en 3D con ondas y una cavidad, modela la rotura del chorro y calcula trayectorias balísticas para las gotas. Es una recreación dirigida. La profundidad oculta el grano al hundirse y el segundo pase calcula sombras desde la luz principal.
- `startMotion()` en `web/app.js` sitúa las capas con la escala de la foto. El último punto del movimiento interactivo coincide con `bean()` a −0,10 s. El contacto empieza en el fotograma 6 a 60 fps. Si cambias la foto, el recorte o el sprite de `bits.webp`, revisa también ese encaje.

## Verificar

1. Desliza lentamente, vuelve arriba a mitad de camino y después suelta el grano con un gesto rápido. Comprueba el borde de la taza durante el acercamiento.
2. Prueba el toque en el grano, la repetición sobre la taza y la tecla Intro en el control. Cambia de idioma y gira el dispositivo.
3. Con la reducción de movimiento activa, recarga la web desde el servidor y comprueba que no solicita el MP4. Con reproducción automática bloqueada, el navegador puede avanzar por posiciones del vídeo. Si tampoco puede decodificarlo, se conserva una caída breve del grano.
4. Ejecuta `npm test` para comprobar los rangos de vídeo del servidor y el resto del sistema.
