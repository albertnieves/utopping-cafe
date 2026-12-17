# UTOPPING · Del prototipo al mostrador

[Volver a la portada](../README.md) · [Guion para la reunión](demo.md) · [Operativa de reservas](reservas.md)

![Avance por hitos](progreso.svg)

Cada casilla pesa lo mismo. La barra mide hitos demostrables del plan propuesto. El esfuerzo, el coste y el tiempo que queda pueden variar mucho entre hitos.

## Ya se puede enseñar

- [x] **01 · Presentación de la cafetería.** La [portada](portada.png) presenta el Café Mieludo. La web permite cambiar entre castellano y catalán y respeta la preferencia de movimiento reducido.
- [x] **02 · Postres a medida.** El [personalizador](personalizador.png) muestra la crema y el crujiente sobre cuatro bases. Conserva cada elección durante la sesión. Las [pruebas de distribución](../tests/toppings.cjs) cubren 44 parejas de base y crujiente.
- [x] **03 · Reservas de frutas.** El cliente elige [sabores y unidades](seleccion.png) y [hora de recogida](horas.png). El servidor comprueba existencias y plazas en una misma transacción.
- [x] **04 · Trabajo en barra.** El equipo ajusta [cupos](cupos.png), cierra turnos y tramita pedidos en el [panel](panel.png). Los datos se conservan en SQLite al reiniciar.
- [x] **05 · Seguimiento y reseñas.** Desde el [ticket](ticket.png) se consulta el estado y se puede modificar o cancelar dentro de plazo. Tras la entrega se habilita la valoración, que el equipo puede moderar.
- [x] **06 · Ensayo reproducible.** Hay un [guion para dos dispositivos](demo.md), una versión portátil y [pruebas](../tests/) de permisos, concurrencia, migración y devolución de cupos.

## Antes de aceptar pedidos reales

- [ ] **07 · Validar la carta con Mohammed.** Registrar la fecha y versión aprobadas de fotos, textos, precios, alérgenos, combinaciones, horarios, festivos y existencias iniciales por sabor.
- [ ] **08 · Acordar y probar la operativa.** Definir el canal de confirmación, cobro, cancelaciones y pedidos sin recoger. Ensayar un ciclo completo con el equipo. Si se empieza solo con recogida, desactivar el reparto simulado.
- [ ] **09 · Preparar el entorno público.** Verificar HTTPS, accesos individuales, límites contra abuso, privacidad y borrado. Restaurar una copia de seguridad de prueba y retirar los datos de demostración.
- [ ] **10 · Completar un piloto supervisado.** Probar un turno con el personal, conciliar los tickets con las unidades entregadas y resolver incidencias críticas. Registrar la decisión del local sobre la apertura.

## Prueba propuesta para la reunión

Deja un solo mango disponible y abre dos móviles en la misma red privada. Intenta reservarlo desde ambos. Comprueba los resultados en el panel.

| Acción | Resultado esperado |
| --- | --- |
| Reservar la última unidad | Solo un cliente obtiene un ticket válido para ese mango. |
| Cancelar en plazo | Vuelven a estar disponibles una unidad y una plaza. |
| Reservar de nuevo y entregar | El mango sigue agotado y se permite valorar la experiencia. |

En el piloto conviene contar sobreventas, reservas sin recoger y minutos de espera. Acordar con el equipo qué resultados permitirían ampliar el servicio.

## Mantener la barra al día

Marca cada hito con `[x]` cuando se cumpla su criterio y añade una referencia verificable sin datos privados. Ejecuta `npm run progreso` y después `npm test`. Guarda juntos este documento y `docs/progreso.svg`. La prueba falla si la barra se queda desactualizada.
